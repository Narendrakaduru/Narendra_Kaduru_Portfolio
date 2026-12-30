# Kiri vs Docker Desktop on Windows

Docker Desktop is the default answer for running Linux containers on Windows. It is mature, well documented and familiar, but it is also a large desktop application with a licence that requires a paid subscription for larger organisations. [Kiri](https://runkiri.com/container-runtime/) is a new challenge to that default: a free, Apache-2.0 container runtime written in Rust that speaks the Docker Engine API and runs its Linux engine inside WSL 2 on Windows.

The Windows build is in beta. Kiri's [latest documented release](https://docs.runkiri.com/kiri-runtime/whats-new/) is 0.3.4, published on 22 December 2026, adding Docker Engine API 1.48 and beta GPU passthrough. So the question is not simply "is Kiri faster?" It is whether a beta runtime with an unsigned installer is ready to replace Docker Desktop on a real Windows development machine.

I have not installed Kiri on my Windows machine. This guide is based on Kiri's official documentation, release notes and security notes checked on 30 December 2026. It separates what the vendor documents from what you should verify yourself, and gives the PowerShell checks I would run before changing the default container runtime on a work PC.

## What Kiri is, and what "one daemon" means on Windows

On macOS and Linux, Kiri replaces the usual `dockerd`, `containerd`, per-container shim and `runc` chain with one Rust daemon. It unpacks OCI image layers, configures Linux namespaces, cgroups, overlayfs and seccomp, and starts the container with a `clone3` system call. There is no resident shim process per container. Kiri implements the Docker Engine API itself, so the `docker` CLI, Compose and buildx can talk to it.

On Windows, that story needs one extra sentence. Kiri does not remove the virtual machine: its Linux engine runs inside WSL 2. A Windows process, `kiri-win.exe`, provides the Win32/WebView2 window and tray icon and serves the Docker API on the named pipe `\\.\pipe\kiri`. A persistent `wsl.exe -u root -- kiri bridge` process carries Docker connections between Windows and the daemon inside WSL 2. The "one daemon" claim applies to the container runtime stack inside Linux; on Windows you still have WSL 2 and a Windows-to-WSL bridge.

That architecture has real advantages. The Windows installer is per user, does not need administrator approval, and does not install a Windows service. The API is exposed over a named pipe rather than a TCP port, and the pipe is restricted to your Windows account, `SYSTEM` and Administrators. Kiri's Linux distribution also disables WSL interop, so processes inside containers cannot start Windows programs. If you choose an existing Ubuntu distribution during setup instead, Ubuntu keeps its default interop settings.

## Kiri vs Docker Desktop at a glance

| | Kiri 0.3.4 | Docker Desktop |
| --- | --- | --- |
| Licence | Free and open source, Apache-2.0 | Free for personal, small-business, education and open-source use; paid subscription for larger organisations. Check Docker's current terms. |
| Windows containers | No. Linux containers in WSL 2 only | Yes, through Windows containers mode |
| Engine | Kiri's own Rust daemon implementing Docker Engine API 1.48 | Docker's full `dockerd` stack in a VM |
| Docker CLI, Compose, buildx | Bundled; separate `kiri` Docker context | Bundled |
| Gaps | Docker Extensions, Docker's integrated desktop tools, central administration and commercial vendor support are not included | Mature ecosystem, extensions, administration and support options |
| Windows installer | Beta, per-user, not Authenticode-signed | Signed, established installer |
| API completeness | Unsupported endpoints or flags return a "not implemented" error | Full `dockerd` feature set |

Kiri is not trying to clone every part of Docker Desktop. It is a smaller runtime with its own extras, such as `.kiri.localhost` names, Kiri Share, USB passthrough and beta GPU support. The comparison that matters is narrower: for the Linux containers you run every day, does the Docker-compatible surface work well enough, and is the beta risk acceptable?

## Before you install: requirements and risks

Kiri supports Windows 10 and 11 on x64 and ARM. The [Windows documentation](https://docs.runkiri.com/kiri-runtime/windows/) lists separate MSI installers: `Kiri-<version>-x86_64.msi` for Intel and AMD PCs and `Kiri-<version>-arm64.msi` for Snapdragon and other ARM machines. Download only from [runkiri.com/download](https://runkiri.com/download/).

The important caveats come before the first command:

- **The installer is not Authenticode-signed.** Windows will ask for confirmation before running it. The installer itself is per-user and needs no administrator rights, but enabling WSL 2 if it is missing requires one administrator prompt and a restart. From 0.3.2 onward, unsigned builds verify updates against a SHA-256 feed and check the MSI's upgrade code, architecture and version, but they cannot verify a publisher signature. If your organisation blocks unsigned software, stop here.
- **Kiri on Windows is beta.** It is pre-release software, not a finished Docker Desktop replacement. Keep Docker Desktop installed during any trial so you have a working fallback.
- **Kiri has no Windows-container support.** Everything runs as Linux containers inside WSL 2.
- **There is no commercial vendor support.** Kiri is open source; Docker Desktop comes with Docker's commercial terms and support options. Those are different risks, not just different prices.
- **Setup chooses a Linux distribution.** The recommended Kiri Linux option is a minimal Alpine-based distribution bundled with the installer, about 15 MB and around 30 seconds to set up. Ubuntu 26.04 is a 418 MB download, uses about 1.6 GB of disk and takes two to four minutes according to Kiri's docs. An existing Ubuntu installation can also be reused.

Kiri's installer does not modify an existing Docker engine, and it can run alongside Docker Desktop. Its `docker` binary is appended to the end of your user `PATH`, so an existing Docker Desktop CLI keeps priority. That is deliberate: installing Kiri does not silently redirect your existing `docker` commands. You have to switch contexts on purpose.

## How to install Kiri and switch contexts

1. Download the installer for your architecture from [runkiri.com/download](https://runkiri.com/download/) and check the filename and source before running it.
2. Run the MSI. Accept the Windows confirmation only after you are satisfied with the download. Kiri starts when setup finishes, unless you clear that checkbox.
3. Complete the five-step setup in Kiri's window: WSL 2, Linux distribution, Kiri's engine, Docker tools, and Ready. If WSL 2 is not installed, allow the restart and let Kiri reopen automatically.
4. Open a new terminal so the updated `PATH` and Docker context are visible.
5. Record the exact version you installed and switch to Kiri:

```powershell
kiri --version
docker context ls
docker context use kiri
docker version
```

If you already have Docker Desktop, Kiri should not change your active context during setup. Use `docker --context kiri` or a `kiri` subcommand such as `kiri run` for one-off commands, or switch the whole CLI with `docker context use kiri`.

When you want Docker Desktop back, use the context name shown by `docker context ls`. On most Docker Desktop installations that is `desktop-linux`:

```powershell
docker context use desktop-linux
docker context show
```

If your Docker Desktop was using `default`, switch back with `docker context use default` instead. Kiri officially recommends `docker context use desktop-linux` for returning to Docker Desktop.

One coexistence detail is worth knowing: when Docker Desktop starts, Kiri releases `\\.\pipe\docker_engine` so Docker Desktop can use it, and commands connected to that pipe end. Kiri's own API stays on `\\.\pipe\kiri`.

## Smoke test: does the CLI actually work?

Start with the basics. Run both commands, then confirm the result and exit code:

```powershell
docker run --rm hello-world
docker run --rm alpine echo "kiri works"
```

`docker version` should report the installed Kiri version and the Docker Engine API version; `docker context show` confirms the context in use. If you run a `docker` command before first-run setup is complete, Kiri returns a message telling you to finish setup in the Kiri window.

## The real-work checklist

A hello-world run proves almost nothing. Before trusting Kiri with a real project, run the same checks against Kiri and Docker Desktop on the same Windows machine and keep the outputs.

### 1. Measure startup on your own hardware

Warm the `alpine` image first, then run the command five times and take the median. Do the same on Docker Desktop by switching contexts.

```powershell
docker run --rm alpine true | Out-Null

$runs = 1..5 | ForEach-Object {
  [math]::Round((Measure-Command { docker run --rm alpine true }).TotalMilliseconds, 1)
}

$median = ($runs | Sort-Object)[2]
"Runs: $($runs -join ', ') ms; median: $median ms"
```

Record the Windows build, CPU, RAM, WSL version, exact Kiri and Docker Desktop versions, and whether the image was already pulled. A cold pull or first run is not a comparable startup measurement.

Kiri's [comparison page](https://docs.runkiri.com/kiri-runtime/compare/docker-desktop/) advertises a 22 ms median for `docker run --rm alpine true` and a 2.55 ms API lifecycle figure, against 178 ms and 213 ms for Docker Desktop; its summary table later lists 3.1 ms and 163 ms for the API test. Those are **vendor benchmarks from one Apple silicon Mac**, with 2 vCPUs, 8 GB of RAM and warm `alpine` images; the page dates its main comparison to 2 November 2026. They are not independent results and they are not Windows measurements. On Windows the request also crosses a named pipe and the WSL 2 bridge, so treat the Mac figures as a reason to measure, not as an answer.

### 2. Test ports, logs, exec and cleanup

This checks the everyday container lifecycle: a published port reachable from Windows, logs, `exec` and forced removal.

```powershell
docker run -d --name kiri-nginx -p 8080:80 nginx:alpine
Invoke-WebRequest http://localhost:8080 -UseBasicParsing | Select-Object StatusCode
docker logs kiri-nginx
docker exec kiri-nginx sh -c "echo exec works"
docker rm -f kiri-nginx
```

You should get an HTTP 200, nginx access logs, the `exec works` output and a clean removal. If port 8080 is already in use, pick another host port. Kiri's docs also list binding to a specific host IP, forwarded UDP ports and `host.docker.internal` for reaching Windows services; test those if your stack depends on them.

### 3. Run Compose and buildx with your own stack

Check the bundled tools first:

```powershell
docker compose version
docker buildx version
docker buildx ls
```

Then use a real project, not only the docs' sample. Set the Windows path-conversion variable when your Compose file mounts Windows drives, because Kiri documents conversion under that setting:

```powershell
$env:COMPOSE_CONVERT_WINDOWS_PATHS = "1"
docker compose -f .\compose.yaml up -d --build
docker compose ps
docker compose logs --tail 50
docker compose down
```

Verify that service names resolve on the user-defined network, published ports respond, named volumes keep data across a restart, and `docker compose down` removes the containers. If you use `docker buildx build` in scripts, run a real build for your target platform, such as `docker buildx build --platform linux/amd64 -t kiri-check:local .`, and confirm the image runs.

### 4. Check Windows bind mounts and hot reload

This is the test most likely to expose a Windows-only surprise. Kiri's engine runs inside WSL 2, so a bind mount from `C:\...` crosses the Windows/Linux boundary. Kiri documents two settings that matter:

- Windows bind-mount file events are **off by default**. Enable **Settings → Resources → WSL integration → Windows bind-mount file events** if you want edits on Windows drives to appear in containers as `inotify` events for dev-server hot reload. The docs say the setting is overridden by `KIRI_WIN_WATCH_BINDS`.
- Compose converts Windows drive mounts when `COMPOSE_CONVERT_WINDOWS_PATHS=1` is set.

Mount a real Windows source folder into a dev-server container, edit a file on the Windows side and watch the container logs. Confirm the server reloads without a manual restart. If it does not, check that the file-events setting is on and retest before changing the application's watcher configuration. Also run a dependency install and a production build from the Windows-mounted checkout, because file-heavy work is where cross-filesystem bind mounts often hurt. If it feels slow, compare the same checkout inside the WSL distribution; that is the standard WSL 2 trade-off, not something unique to Kiri.

### 5. Measure idle memory after two minutes

With no containers running, leave Kiri idle for two minutes, then look at Task Manager → Details or Performance. On Windows, the memory you need to account for is spread across Kiri's window and WebView2 processes, `kiri-win.exe`, `wsl.exe` and the WSL 2 virtual machine's `vmmem` process. This PowerShell snippet gives a starting point:

```powershell
Get-Process |
  Where-Object { $_.ProcessName -match 'kiri|wsl|vmmem|webview' } |
  Sort-Object WorkingSet64 -Descending |
  Format-Table ProcessName, Id, @{n='MB';e={[math]::Round($_.WorkingSet64/1MB)}}
```

Be careful with `vmmem`: WSL 2 can share memory accounting across distributions, so `WorkingSet64` is not a perfect product-level total. Measure one engine at a time with the other quit, and use Task Manager's memory view to sanity-check the sum. Then repeat the same test with Docker Desktop. Quitting Kiri's engine from the tray terminates its WSL distribution, and closing the window while keeping the engine running frees WebView2 memory if you enable that setting. Kiri's published memory-reclamation figures are for its macOS backend, so do not assume them for Windows.

### 6. Try unsupported Docker features

Kiri implements the Engine API itself rather than running `dockerd`. Kiri's docs are explicit that an endpoint or flag it does not support returns an error saying it is not implemented. That is better than silently doing the wrong thing, but it means scripts can fail in ways Docker Desktop never does.

Run the commands your team actually uses: CI scripts, Makefiles, health-check scripts, Compose overrides, registry login, image import and export, and anything that talks to the Docker socket. Known missing areas include Windows containers, Docker Extensions, Docker's integrated desktop tools, central administration of many installations and commercial vendor support. Keep a list of every "not implemented" error you hit and decide whether each one blocks your workflow.

### 7. Switch back and check the exit path

Before you finish the trial, switch back to Docker Desktop and verify it still works:

```powershell
docker context use desktop-linux   # or the Docker Desktop context shown by docker context ls
docker context show
docker ps
```

Uninstalling Kiri is also part of the risk check. Removing it from Installed apps reverts the `PATH`, Docker context, builder, kubectl context and start-at-sign-in changes. Do that from your own account rather than an elevated session. If Kiri created the WSL distribution, uninstalling unregisters it and **deletes its images, containers and volumes**. If you pointed Kiri at your own Ubuntu distribution, only the engine is removed and data remains in `/var/lib/kiri` and `/var/lib/kiri-daemon`.

## Where Kiri has an edge, and where Docker Desktop still wins

Kiri's strongest argument is not raw speed. It is the combination of a free Apache-2.0 runtime, a small single-daemon design, a Docker-compatible CLI and a context switch that lets it sit beside Docker Desktop instead of replacing it by force. `kiri import desktop-linux` or Settings → Import can copy images, volumes and containers from a running Docker Desktop installation without modifying Docker Desktop, and imported containers start stopped. For a developer who mainly runs Linux containers and wants to test a lighter runtime, that is a low-friction trial.

Kiri also bundles useful extras: `docker` CLI, Compose and buildx are included, `.kiri.localhost` gives containers local names, Kiri Share exposes ports over HTTPS, and USB passthrough and beta GPU access are available. Some of those features are still beta even on macOS, and they do not make up for missing Docker Desktop features if your team relies on them.

Docker Desktop still wins on completeness and operational maturity: Windows containers, full `dockerd` compatibility, Extensions, integrated desktop tooling, central administration, signed installers and commercial support. For a managed fleet, a regulated environment or a team that needs a vendor to call when a build breaks, those matter more than a lower container-startup median.

## Verdict: should you replace Docker Desktop?

**Not yet as your only Windows runtime. Yes as a side-by-side trial if your workflow is Linux containers only.**

Kiri looks credible for a narrow case: you use `docker`, Compose and buildx for Linux containers, you are comfortable with beta software, your organisation allows an unsigned installer, and you keep Docker Desktop as a fallback. Run the checks above on your own machine, capture startup time, idle memory, bind-mount hot reload and any API gaps, and give it a week of real work before changing team defaults.

Wait if any of these apply: you need Windows containers, Docker Extensions, central administration, commercial support, signed software on managed PCs, or a runtime that will not change under you mid-project. For those teams, Docker Desktop remains the safer choice today. Kiri is worth watching, and worth testing in a spare context, but "Docker-compatible" is not yet the same as "drop-in replacement" on Windows.

## Frequently asked questions

### Is Kiri free?

Yes. Kiri is open source under the Apache-2.0 licence. There is no paid Kiri Desktop tier described in its documentation today. Docker Desktop is free for some uses, but requires a paid subscription for larger organisations; check Docker's current licence terms.

### Can Kiri run Windows containers?

No. Kiri on Windows runs Linux containers inside WSL 2 only. If you need Windows containers, keep Docker Desktop.

### Can Kiri and Docker Desktop both be installed?

Yes. They use separate Docker contexts. Existing `docker` commands keep using Docker Desktop's CLI until you run `docker context use kiri`, and you can switch back with `docker context use desktop-linux` or whichever context your Docker Desktop uses.

### Is Kiri faster than Docker Desktop on Windows?

Nobody has published an independent Windows benchmark in the material I reviewed. Kiri's published figures are vendor benchmarks from one Apple silicon Mac, not Windows. Measure both engines on the same PC with the startup test above.

### Is the Kiri Windows installer signed?

Not as of 0.3.4. Kiri's docs say the MSI installers are not Authenticode-signed yet, so Windows asks for confirmation. Updates from 0.3.2 onward are checked against a SHA-256 feed, and unsigned builds verify the MSI's metadata, but they do not verify a publisher signature.

### What happens when Kiri does not support a Docker feature?

Kiri returns an error saying the endpoint or flag is not implemented. Kiri does not run `dockerd` behind the API, so unsupported parts of Docker's API can fail where Docker Desktop would continue.
