# Docker Sandboxes: A VM for AI Agents

Docker taught us containers. Now Docker ships a virtual machine. That sounds backwards. It is not.

An AI coding agent is not a normal app. It runs commands, edits files, installs packages and calls tools. Give it your laptop and it has your keys. Put it in a container and it still shares your host kernel.

[Docker Sandboxes](https://docs.docker.com/sandboxes/) is Docker's answer: each coding agent runs in a lightweight virtual machine (microVM) with its own Linux kernel, filesystem and private Docker Engine. You decide which folder it sees, which credentials it can use and which hosts it can reach.

My rule for agents is simple: scripts execute, agents investigate, humans merge. Investigation still needs a shell, package installs and Docker builds. Approving every command kills the flow. Approving nothing risks the machine. Docker Sandboxes tries to make the boundary around the agent stronger instead.

I have not installed Docker Sandboxes on my Windows machine. This guide is based on Docker's official documentation checked on 30 December 2026. The commands below are the documented ones, not results from my own test lab. Treat the Windows walkthrough as a test plan you can run, and verify the deny path yourself.

## Why containers are not enough for agents

A container is a great packaging and deployment boundary. It is not a strong security boundary against hostile code. Containers share the host kernel. Namespaces, cgroups, seccomp and dropped capabilities reduce the attack surface; they do not remove the shared kernel.

The problem gets worse when you hand an agent a shell. It needs to install dependencies, run tests, build images and debug failures. If you give it the host Docker socket, it effectively has root on your machine. If you mount your home directory, it can read `~/.ssh` and every `.env` file on your disk. If you mount only one folder, everything in that folder is still in reach, including `.git/hooks` and CI config the agent can edit.

You can add approval prompts, but approval fatigue is real. After the hundredth "allow?" most people click yes. The better design is to give the agent a full machine of its own and then make the few doors to your machine explicit.

## What is a microVM sandbox?

A microVM is a lightweight virtual machine with its own Linux kernel, launched on top of a hypervisor rather than sharing your host kernel. Docker calls the architecture a "lightweight virtual machine (microVM)". It has kernel-level separation from your host, but it is not a full desktop operating system VM.

Inside a Docker Sandbox, the agent runs as a non-root user with `sudo`. Docker's security model is explicit that the hypervisor boundary is the isolation control, not privilege separation inside the VM. So it does not matter much if the agent gets root inside: the VM is the box it can break.

Each sandbox has:

- **Its own Linux kernel.** Processes inside the sandbox are isolated from your host and from other sandboxes.
- **Its own filesystem.** Installed packages, tools and files stay in the VM. Removing the sandbox removes them.
- **Its own Docker Engine.** The agent can run `docker build`, `docker compose` and containers against the sandbox's engine without touching your host Docker daemon.
- **Its own network.** Sandboxes cannot talk directly to each other or share the host network.

Stopping and restarting a sandbox reuses its VM. Installed packages, Docker images, agent history and files in its private workspace survive. `sbx rm` deletes the VM and everything inside it. A local sandbox has no expiration timer; it normally stops when its last session ends, and can be kept running in the background if you need it.

On Windows, local sandboxes need Windows 11, a 64-bit Intel or AMD CPU and Windows Hypervisor Platform. You do not need Docker Desktop or Docker Engine installed to use `sbx`. The CLI and local compute are free, including for commercial work. You do need to sign in with a Docker account. Cloud sandboxes exist too and run on Docker-managed infrastructure; this guide sticks to local sandboxes on your PC.

## The three walls that matter

Isolation is not one switch. What the agent can actually reach depends on three walls: files, credentials and network.

### 1. Folder wall: one shared directory, not your whole PC

When you run `sbx run`, the CLI mounts your current directory read-write by default. That is the intended workflow: the agent edits your project and you see the changes in your editor immediately. The wall is the mount boundary, and it is only as strong as the directory you choose.

Run from a narrow project folder, not your home directory. The default direct mount gives the agent read, write and delete access to every file in that directory, including hidden files such as `.env`, build files, IDE tasks and `.git/hooks`. Removing the sandbox does not undo changes in the shared folder, because those changes are live on your host.

Three workspace modes matter:

- **Direct mount** (default, or pass a path): read-write access to the folder. Fast feedback, least separation.
- **Clone mode** (`--clone`): the host repository is mounted read-only. The agent edits a private Git clone inside the VM, and its edits never reach your host until you fetch or push them.
- **Mountless** (`sbx create` without a path): no host workspace at all. The agent works only in the sandbox filesystem.

Clone mode is the right default for unfamiliar agents, parallel agents or any repo where a broken edit is expensive. But read the next sentence carefully: clone mode protects your host repository from modification, not from inspection. The repository is still mounted read-only, including untracked files, `.gitignore`d files and `.env`. The agent can read them. Keep real secrets out of the working directory.

### 2. Token wall: the proxy holds the real credential

With proxy-managed credentials, the agent never gets the real API key. You store the key as a secret on the host, for example with `sbx secret set anthropic`. Inside the sandbox, the agent sees a placeholder such as `proxy-managed`. When it makes a matching HTTPS request, the host-side proxy checks the destination, replaces the placeholder with the real credential and forwards the request. The key stays outside the VM.

That protects you from the obvious leak: the agent dumps its environment or gets tricked into sending a key to the wrong host. The proxy only injects into matching HTTPS requests for the approved service, and plaintext HTTP injection is off by default.

It is not a blanket guarantee for every secret:

- Credentials you put in sandbox environment variables or files are readable inside the VM.
- Some OAuth flows and clients need direct token access, or use passthrough mode, which puts tokens inside the sandbox.
- SSH agent forwarding is enabled by default. Private keys stay on the host, but processes in the sandbox can ask your SSH agent to authenticate or sign data. If you do not need commit signing or Git over SSH, turn it off.
- A local stdio MCP server runs on your host, outside the VM, with your host permissions. More on that in the gotchas.

### 3. Network wall: default deny, with an allowlist

Every outbound TCP connection from a sandbox goes through a proxy on your host. The proxy checks the destination against network policy before traffic leaves your machine. If no rule allows the destination under the active preset, the connection is blocked. Under the Balanced or Locked Down presets, the sandbox records an approval request so you can decide later.

Local policy starts from one of three presets:

- **Balanced** (`balanced`): default deny, with a baseline allowlist for AI provider APIs, package managers, OS repositories, code hosts, registries, cloud services and certificate validation. Docker recommends it for most workflows.
- **Locked Down** (`deny-all`): no baseline allow rules. You or a kit must allow each destination.
- **Open** (`allow-all`): every outbound TCP destination allowed. This effectively adds a wildcard allow rule and removes the allowlist wall.

Pick Balanced or Locked Down if you want a real allowlist. Use `sbx policy allow network --sandbox my-first-sandbox registry.npmjs.org` to add a rule for one sandbox, or omit `--sandbox` to apply it globally. Approval requests are scoped tightly: one destination, one port and one sandbox. Approving `api.example.com:443` does not approve `api.example.com:8443` or another sandbox. The request that triggered the approval is denied, and approval applies to later attempts.

UDP egress is disabled by default and marked experimental; ICMP is blocked. Sandboxes cannot talk directly to each other, and the host Docker daemon is blocked. Kits can add the network rules their agent needs, so inspect the active rules with `sbx policy ls` rather than assuming the preset is the whole story.

## How to try Docker Sandboxes on Windows

This walkthrough follows Docker's documented CLI flow. It installs the per-user CLI, signs in, starts a local sandbox in a scratch folder and checks the policy controls. It does not install Docker Desktop.

### 1. Prepare Windows

You need Windows 11 on a 64-bit Intel or AMD CPU, and Windows Hypervisor Platform for local sandboxes. ARM64 Windows is not in Docker's documented prerequisites. In an elevated PowerShell prompt, enable the feature:

```powershell
Enable-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform -All
```

Restart if Windows asks you to.

### 2. Install and sign in

Install the per-user CLI with WinGet:

```powershell
winget install -h Docker.sbx
```

WinGet installs the per-user package in `%LOCALAPPDATA%\DockerSandboxes` and adds its `bin` directory to your user PATH. You do not need administrator rights for the CLI install. Open a fresh terminal so PATH picks up `sbx`, then sign in:

```powershell
sbx login
```

### 3. Start a sandbox in a scratch folder

Do not test in your home directory or a work repository for the first run. Create a small scratch folder and put one file in it:

```powershell
New-Item -ItemType Directory -Path C:\sbx-demo -Force
Set-Location C:\sbx-demo
"hello from the host" | Set-Content README.md
```

Launch Claude Code in a named sandbox:

```powershell
sbx run --name my-first-sandbox claude
```

If you use a Claude subscription, enter `/login` at the Claude Code prompt. For an Anthropic API key, run `sbx secret set anthropic` before launching. For Docker AI Models, add `--kit docker/inference` and use prepaid inference credits. On first launch the CLI downloads the agent image and, in an interactive terminal, prompts you to choose a network preset. Choose **Balanced** or **Locked Down**. The current folder is shared read-write by default, so `README.md` is visible to the agent and edits land in `C:\sbx-demo`.

Ask the agent to run a simple command, such as `docker ps` or `docker build` on a small Dockerfile, and notice that it talks to the sandbox's Docker engine, not your host daemon.

From a second PowerShell window, list it:

```powershell
sbx ls
```

Stop it, reattach, and remove it when done:

```powershell
sbx stop my-first-sandbox
sbx run --name my-first-sandbox
sbx rm my-first-sandbox
```

`sbx stop` keeps the VM, installed packages and images for next time. `sbx rm` deletes them, along with sandbox-only files, while files in `C:\sbx-demo` remain because they live on your host.

### 4. Check what was blocked

Inspect the active network rules, then look for destinations waiting for approval:

```powershell
sbx policy ls
sbx policy approval ls
```

If an approval request appears, read it before you respond:

```powershell
sbx policy approval inspect <APPROVAL_ID>
sbx policy approval respond <APPROVAL_ID> --option allow
```

Use `--option dismiss` to keep the destination blocked. To allow a host in advance for this sandbox only, run:

```powershell
sbx policy allow network --sandbox my-first-sandbox registry.npmjs.org
```

The way to test the deny path is simple: in a Locked Down sandbox, ask the agent to fetch a host you have not allowed. The request should fail and appear in `sbx policy approval ls` as a pending request. Open is the wrong preset for this test because it allows all outbound TCP. A deny rule blocks without creating an approval request, so absence from the approval list is not proof that everything is allowed. Check `sbx policy ls`.

## Container, microVM or full VM?

| | Container | MicroVM sandbox | Full VM |
| --- | --- | --- | --- |
| Isolation | Shares the host kernel | Own Linux kernel behind a hypervisor | Full OS and kernel |
| What runs inside | Your app and dependencies | Agent with `sudo` and a private Docker Engine | Anything you install |
| Best fit | Packaging and running trusted code | Untrusted agent that needs a shell and Docker | Full OS, kernel work or maximum control |
| Cost | Lightest | Lightweight VM, with its own image cache and memory | Heaviest |

Pick by trust, not by habit. A container is fine for the app you built and deployed. A full VM is overkill when you just want an agent to edit a repo and run tests. A microVM is the middle ground: stronger than a container, lighter than a full desktop VM.

Docker Sandboxes is not a Docker Desktop replacement for running your own containers. It is a separate runtime for agents. If you are choosing a container engine on Windows, that is a different decision; my [Kiri vs Docker Desktop on Windows](/blog/kiri-vs-docker-desktop-windows/) guide covers that comparison.

## Gotchas before you trust it

1. **Direct mount is read-write and immediate.** The agent can change build scripts, Git hooks, CI config, IDE tasks and `.claude` or `.codex` settings that run later on your host. Changes in `.git/hooks` do not show up in `git diff`. Review the workspace like a pull request from a stranger before you commit, push or open the project in your IDE.
2. **Clone mode protects writes, not reads.** `.env`, untracked files and `.git/config` remain readable through the read-only mount. Clone mode is fixed at creation, requires a Git repository with its main checkout, follows whichever ref is checked out and does not create a branch automatically. Commit and fetch or push before `sbx rm`; fetching from the `sandbox-<name>` remote fails while the sandbox is stopped.
3. **Windows/WSL paths cross badly.** Use `sbx.exe` in PowerShell for projects on a Windows drive, and the Linux `sbx` inside WSL for projects on the WSL filesystem. Crossing the boundary can slow file access, break symlinks or permissions, and make clone mode hit Git's `dubious ownership` check.
4. **SSH agent forwarding is on by default.** That is convenient for Git and commit signing, but any sandbox process can ask your agent to authenticate. Disable it if you do not need it:

   ```powershell
   sbx settings set ssh.agentForwardingEnabled false
   sbx daemon restart
   ```

5. **Local MCP servers run on your host.** The local MCP gateway starts in dynamic mode by default: no servers are preloaded, but the agent can discover and attach servers you have registered. Local stdio servers run outside the VM with host permissions and can use host Docker. Start with `--static-mcp none` or a fixed list, and only register servers you trust. See [DevOps MCP Servers: Pick by Job, Not Hype](/blog/devops-mcp-servers-pick-by-job/) for scoping them.
6. **Not every credential is proxy-managed.** Environment variables and mounted files are readable inside the sandbox. OAuth passthrough and clients that need direct token access can expose the token. Only proxy-managed services get the placeholder swap.
7. **Each sandbox is a small computer.** Images, layers and packages live inside each VM and are not shared across sandboxes. CPU defaults to all host CPUs and memory to 50% of host memory, clamped between 512 MiB and 32 GiB. Cap `--cpus` and `--memory` if you run several, and remove sandboxes you no longer need.
8. **The CLI sends telemetry by default.** Docker's FAQ says it collects command names, success, duration, OS version and account ID, not prompts or code. If your policy requires it off:

   ```powershell
   sbx settings set telemetry.disabled true
   sbx daemon restart
   ```

9. **Some features are still marked experimental.** UDP egress, kit mixins (`--kit`), `sbx env`, `sbx setup` and `sbx skills` carry experimental labels in the docs. Do not build a team workflow on them without checking the current version.

## Takeaway

Do not give an agent your laptop. Give it a small computer it can break.

Docker Sandboxes makes that practical for agents that need a shell and Docker. Each microVM has its own kernel, filesystem, Docker engine and network; proxy-managed credentials and host-side network policy give you doors you can control. But a sandbox is not safe just because it is a VM. It is safe when you choose a narrow workspace, use clone mode when you need it, hold credentials outside the sandbox, pick Locked Down or Balanced instead of Open, and test the deny path.

Would you let an agent run with approval prompts off inside a sandbox, and which wall would you test first?

*Sources checked 30 December 2026: [Docker Sandboxes](https://docs.docker.com/sandboxes/), [Isolation layers](https://docs.docker.com/sandboxes/security/isolation/), [Default security posture](https://docs.docker.com/sandboxes/security/defaults/), [Install the CLI](https://docs.docker.com/sandboxes-cli/install/), [Local policy](https://docs.docker.com/ai-governance/local/), [Troubleshooting](https://docs.docker.com/sandboxes-cli/troubleshooting/) and the [Docker Sandboxes FAQ](https://docs.docker.com/sandboxes/faq/).*
