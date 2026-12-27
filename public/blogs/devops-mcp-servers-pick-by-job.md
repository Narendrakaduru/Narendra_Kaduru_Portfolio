# DevOps MCP Servers: Pick by Job, Not Hype

Connecting an AI agent to Kubernetes, Terraform, GitHub or Grafana is now a config-file exercise. A few lines of JSON and the agent can list pods, read failed workflow logs or search the Terraform Registry. That convenience hides the real decision: every MCP server you add is another credential with a tool list attached.

A "top 10" list makes it tempting to connect all ten. Don't. Most teams get further with one well-scoped server than with five connected "just in case". Every extra server spends context, widens the blast radius and gives the model another way to pick the wrong tool.

This guide groups ten DevOps MCP servers by the job they own: cluster operations, infrastructure as code, delivery, GitOps, on-call and runtime isolation. It uses the official repos and docs for setup details, plus [AgentStack's November 2026 comparison](https://agentopsguide.com/devops-mcp-servers/), which started nine of the ten servers and tested their guardrails against a Kubernetes API server. Versions and tool counts move quickly, so recheck the linked repo before rollout.

## What a DevOps MCP server is, and what it is not

A DevOps MCP server exposes infrastructure actions as typed tools. An agent can use those tools to read or change Kubernetes resources, Terraform workspaces, container images, pipelines or dashboards without being handed a raw shell.

That is the useful part, and it is also the limit. A DevOps MCP server is not a policy engine. It acts with the kubeconfig, IAM role, API token or service-account token you give it. Most safety switches hide or filter tools; they do not reduce the permissions of the underlying identity. That single sentence separates a useful assistant from an incident report.

I made the case in [Agentic Pipelines: Tools, Not a Terminal](/blog/dumb-vs-agentic-pipelines/) that MCP is valuable because it gives an agent a scoped surface instead of an unrestricted terminal. The same rule applies here one layer down: scope the tools and the identity, and keep deterministic checks around them. The pipeline discipline in [Why Boring Pipelines Ship More](/blog/jenkins-vs-gitlab-ci/) still applies. An agent does not replace branch protection, policy checks or a human approval gate.

## The shortlist: ten DevOps MCP servers by job

Use this table as the map; the sections below cover the setup and the caveats.

| Server | Job | Default safety flag | Real identity boundary |
| --- | --- | --- | --- |
| Kubernetes MCP Server | Kubernetes and OpenShift clusters | TOML `read_only = true`; `denied_resources` for Secrets | Kubernetes RBAC |
| mcp-server-kubernetes | kubectl and Helm workflows | `ALLOW_ONLY_NON_DESTRUCTIVE_TOOLS=true` or stricter read-only mode | kubeconfig and Kubernetes RBAC |
| Amazon EKS MCP Server | EKS and AWS resources | Read-only by default; `--allow-write` opts in | IAM role and policy |
| Azure MCP Server | AKS and Azure services | `--read-only` | Azure RBAC |
| Terraform MCP Server | Terraform Registry and HCP Terraform | Registry-only without a token; `ENABLE_TF_OPERATIONS` off | HCP team token and workspace permissions |
| Pulumi MCP Server | Pulumi Cloud stacks | Deny `neo-bridge` for query-only use | Pulumi token role |
| GitHub MCP Server | Pull requests and Actions | `--read-only`, `--toolsets actions`, `--lockdown-mode` | GitHub App or fine-grained PAT and branch protection |
| Argo CD MCP Server | GitOps drift and sync | `MCP_READ_ONLY=true` | Argo CD token RBAC role |
| Grafana MCP Server | Incident triage | `--disable-write` | Grafana service account permissions |
| Docker MCP Toolkit and Gateway | Runtime isolation for other servers | Profiles and container isolation | Container limits plus the wrapped server's credential |

### 1. Kubernetes MCP Server — clusters you run

The [Kubernetes MCP Server](https://github.com/containers/kubernetes-mcp-server) from the containers project is the default pick for clusters you operate. It is a single Go binary that talks to the Kubernetes API directly, so it is not limited to a hard-coded list of resources and works with OpenShift as well as upstream Kubernetes. It runs over stdio locally or Streamable HTTP with OAuth and OIDC when hosted in a cluster.

Version 0.1.x moved runtime settings out of CLI flags and into TOML. If a tutorial still tells you to pass `--read-only`, it is out of date.

```toml
# kubernetes-mcp-server.toml
read_only = true
confirmation_fallback = "deny"

[[denied_resources]]
group = ""
version = "v1"
kind = "Secret"
```

```bash
kubernetes-mcp-server --config kubernetes-mcp-server.toml
```

**Lock it down:** start from the config above, and still bind the server to a Kubernetes identity that cannot read Secrets. `read_only` hides write tools, not sensitive reads. In AgentStack's test, `read_only` without `denied_resources` still returned the test Secret's base64 password; adding the deny rule refused it.

**Watch out:** `confirmation_fallback` defaults to `allow`, so when the MCP client cannot show a confirmation prompt, the call can proceed. Set it to `deny`.

### 2. mcp-server-kubernetes — kubectl and Helm workflows

The [Flux159/mcp-server-kubernetes](https://github.com/Flux159/mcp-server-kubernetes) is the Node.js option for teams that want kubectl-style tools, Helm installs and upgrades, and port forwarding in one package. It shells out to `kubectl` and `helm` on the host and uses your kubeconfig, which makes it quick to try locally.

```bash
ALLOW_ONLY_NON_DESTRUCTIVE_TOOLS=true npx mcp-server-kubernetes
```

**Lock it down:** that setting removes delete, exec and Helm uninstall, but it is not read-only. Apply, patch, scale, rollout and Helm upgrade remain, and AgentStack's test scaled a deployment to zero replicas with it enabled. The repo now also documents a stricter read-only mode with a much smaller tool surface; use that when the agent only needs to inspect, and still use a kubeconfig bound to a read-only RBAC role.

**Watch out:** this server uses your local kubeconfig by default. A developer laptop with an admin context is the wrong place to test how much damage the agent can do. Point it at a staging context first.

### 3. Amazon EKS MCP Server — EKS and AWS resources

The [Amazon EKS MCP Server](https://awslabs.github.io/mcp/servers/eks-mcp-server) lives in `awslabs/mcp` and covers more than pods: EKS cluster resources, CloudFormation stacks, CloudWatch logs and metrics, and IAM. It runs locally through `uvx`, and AWS also documents a [managed EKS MCP server](https://docs.aws.amazon.com/eks/latest/userguide/eks-mcp-introduction.html).

**Lock it down:** the server is read-only by default. `--allow-write` enables mutating operations, and `--allow-sensitive-data-access` is required before the agent can read pod logs and Kubernetes events. Use a dedicated IAM role and write a narrow policy. The write policy in the docs' example grants `eks:*` on `*`, which is far too broad for an agent.

**Watch out:** logs and events are where sensitive data leaks. Enable `--allow-sensitive-data-access` only for the environment and namespaces that need it, not for every cluster in the account.

### 4. Azure MCP Server — AKS and Azure services

The [Azure MCP Server](https://learn.microsoft.com/en-us/azure/developer/azure-mcp-server/overview) from Microsoft covers AKS, Container Registry, Monitor, Key Vault and dozens of other Azure services through service-specific tool namespaces. It fits teams whose clusters and pipelines already live in Azure.

**Lock it down:** pass `--read-only` and limit the namespaces and tools to the services the task uses. The server acts with your Azure credential, so Azure RBAC decides what it can read or change. Give it a dedicated managed identity or service principal with only the roles it needs.

**Watch out:** in AgentStack's test the default list exposed 73 tools and `--read-only` brought that down to 70. Read-only removed write tools; it did not make the context cost small. The project also moves quickly, so pin a release you have tested instead of tracking a beta tag.

### 5. Terraform MCP Server — infrastructure as code

The [Terraform MCP Server](https://github.com/hashicorp/terraform-mcp-server) from HashiCorp grounds an agent in live Terraform Registry data for providers and modules. With no HCP Terraform token it loads only the Registry toolset, which is the safest and cheapest way to use it. Adding a token unlocks workspace, variable, policy-set and run tools.

```bash
terraform-mcp-server --toolsets=registry
```

**Lock it down:** keep `ENABLE_TF_OPERATIONS` unset unless you deliberately need the approval-gated operation tools, and use a team token scoped to plan-only workspaces with auto-apply off if you connect HCP Terraform. Do not assume that flag makes the server read-only; it gates some operations, not the whole run path.

**Watch out:** AgentStack found that a token alone added 56 tools, including `create_run`, which was not marked destructive and defaulted to `plan_and_apply`. A human may never see a confirmation if the workspace allows auto-apply. Treat every Terraform token as a write credential.

### 6. Pulumi MCP Server — Pulumi stacks

The [Pulumi MCP Server](https://www.pulumi.com/docs/ai/guides/set-up-mcp-server/) is hosted by Pulumi at `https://mcp.ai.pulumi.com/mcp`, so there is no local process to install. It queries Pulumi Cloud stacks and policy violations, searches resources and provider schemas, and exposes a `neo-bridge` tool that can create Pulumi Agents tasks and send approvals.

**Lock it down:** authenticate with an organization token or user token that has only the access you want. If the agent is for queries only, deny `neo-bridge` in the client's tool permissions. It can start tasks, continue work and send approvals, and task usage is billed to your organization. Start from the hosted endpoint rather than the older local npm package.

**Watch out:** because it is a hosted endpoint, your data boundary is Pulumi Cloud plus whatever your token can read. Review token scope and organization settings before connecting production stacks.

### 7. GitHub MCP Server — pull requests and Actions

The [GitHub MCP Server](https://github.com/github/github-mcp-server) is the natural fit for pipeline work: pull requests, issues, repositories and Actions logs. It runs locally or as GitHub's hosted remote server with OAuth.

**Lock it down:** narrow the toolset and enable read-only. The default toolsets do not include Actions, so a pipeline-debugging agent needs that toolset explicitly:

```bash
GITHUB_TOOLSETS=actions GITHUB_READ_ONLY=1 github-mcp-server stdio
```

Use `--lockdown-mode` (or `GITHUB_LOCKDOWN_MODE=1`) when the agent reads public repository content. It reduces prompt-injection risk from authors without push access, but it is a best-effort content filter, not a guarantee. Prefer a fine-grained PAT or a GitHub App with access to only the repositories and scopes the task needs.

**Watch out:** in AgentStack's test the default toolsets loaded 46 tools and about 32,500 tokens, while `actions` alone loaded 4 tools and about 3,100 tokens. The default list also had only `delete_file` marked destructive, so do not rely on the client to warn before a push or merge. Branch protection and required reviews are still your gate.

### 8. Argo CD MCP Server — GitOps and drift

The [Argo CD MCP Server](https://github.com/argoproj-labs/mcp-for-argocd) from the Argo project labs helps an agent explain drift: application health, resource trees, events, workload logs and, when enabled, sync actions. It runs over stdio or HTTP with an Argo CD API token.

```json
{
  "mcpServers": {
    "argocd": {
      "command": "npx",
      "args": ["argocd-mcp@latest", "stdio"],
      "env": {
        "ARGOCD_BASE_URL": "https://argocd.example.com",
        "ARGOCD_API_TOKEN": "<read-only-token>",
        "MCP_READ_ONLY": "true"
      }
    }
  }
}
```

**Lock it down:** `MCP_READ_ONLY=true` removes the five write tools: `create_application`, `update_application`, `delete_application`, `sync_application` and `run_resource_action`. In AgentStack's test none of those write tools carried a destructive hint, so a client relying on hints would not warn before a delete or sync. The Argo CD token's RBAC role is the real limit; scope it to a project and read-only actions.

**Watch out:** local Argo CD installs with self-signed certificates are a common setup snag. Fix the trust chain instead of disabling TLS verification in the server.

### 9. Grafana MCP Server — incident triage

The [Grafana MCP Server](https://github.com/grafana/mcp-grafana) is built for incident triage: query Prometheus and Loki, read dashboards and alert rules, use Grafana Incident and OnCall, and correlate logs with metrics without leaving the agent session.

**Lock it down:** pass `--disable-write`, use a dedicated Grafana service account with read-only permissions, and enable only the tool groups your workflow needs. Many groups, including SQL, CloudWatch and Elasticsearch, stay off until you opt in. Keep it that way unless the task requires them.

**Watch out:** it needs Grafana 9.0 or later for full functionality, and its default tool list is large: 80 tools and about 30,400 tokens in AgentStack's test, cut to 63 tools with `--disable-write`. Turn off groups and tools rather than shipping the whole observability stack into context.

### 10. Docker MCP Toolkit and Gateway — runtime isolation

The [Docker MCP Toolkit and Gateway](https://docs.docker.com/ai/mcp-catalog-and-toolkit/) is a different kind of pick: it does not manage Kubernetes or Terraform itself. It runs other MCP servers from Docker's catalog in containers, injects credentials at runtime, and groups servers into profiles. The [MCP Gateway](https://docs.docker.com/ai/mcp-catalog-and-toolkit/mcp-gateway/) sits between clients and servers, starts a container on first tool call, and applies limits on privileges, network access and resources.

**Lock it down:** still review each server image and its tool list. Container isolation limits blast radius, but it does not make a server trustworthy. Pin versions, keep secrets out of committed config, and keep one profile per project or agent role. Docker's catalog feature carried a Beta label when AgentStack checked it in November 2026, so test updates before rolling them out to the whole team.

**Watch out:** it secures how you run servers, not what the credential inside the container can do. Pair it with the per-server scoping above.

## Read-only is a tool filter, not a security boundary

AgentStack's test is worth reading for the guardrail table alone. The pattern across servers was consistent:

- The Kubernetes MCP Server deleted a pod with no prompt in its default setup when given an admin token.
- `read_only` removed the delete tool but still returned a Secret's base64 password until `denied_resources` blocked Secret reads.
- `ALLOW_ONLY_NON_DESTRUCTIVE_TOOLS` on `mcp-server-kubernetes` blocked delete and exec but still scaled a deployment to zero.
- A Terraform HCP token added `create_run` on a `plan_and_apply` path with `ENABLE_TF_OPERATIONS` off; the flag gated delete tools, not runs.
- Argo CD's write tools were not marked destructive, so hint-based clients had nothing to warn about.

None of that is a reason to skip the flags. It is a reason to stack controls: narrow tool lists, server-side deny rules, client confirmation and an identity that cannot exceed the intended blast radius.

For Kubernetes, the last layer looks like this. A namespaced Role with read verbs, bound to a dedicated service account:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: mcp-readonly
  namespace: staging
rules:
  - apiGroups: [""]
    resources: ["pods", "services", "events"]
    verbs: ["get", "list", "watch"]
  - apiGroups: ["apps"]
    resources: ["deployments", "replicasets"]
    verbs: ["get", "list", "watch"]
```

```bash
kubectl create rolebinding mcp-readonly \
  --role=mcp-readonly \
  --serviceaccount=platform:mcp-agent \
  --namespace=staging
```

Then issue a short-lived token with `kubectl create token mcp-agent -n platform` and point the MCP server's kubeconfig at it. If the agent does not need logs, leave out `pods/log`; if it does, grant that subresource only in staging. Secrets stay out of the Role and stay listed in `denied_resources`. For the IAM, Azure and API-token servers, the same principle applies: the credential must be unable to do what the tool filter hides. The [Kubernetes RBAC docs](https://kubernetes.io/docs/reference/access-authn-authz/rbac/) and the [Terraform MCP deployment guide](https://developer.hashicorp.com/terraform/mcp-server/deploy) are the references worth keeping open.

## Every server you add spends context

Tool definitions are loaded before the agent reads a single log line. That cost is easy to ignore on a toy repo with one server and becomes obvious when an agent has to choose between dozens of overlapping tools.

In AgentStack's November 2026 test, GitHub's default toolsets loaded 46 tools for about 32,500 tokens, while the `actions` toolset loaded 4 tools for about 3,100. Grafana's default list was 80 tools for about 30,400 tokens. Running GitHub, Grafana and Azure at their defaults together would have loaded roughly 83,000 tokens before the agent read any log or plan. Those counts are estimates from one snapshot and will change with versions and toolsets, but the direction holds.

Context cost is also a quality problem. More tools mean more choices, more similar names and more chances for the model to pick a write tool when a read tool would do. Treat the exposed tool list the way you treat an API surface: every addition needs an owner and a job. If a server offers a toolset for the task, enable that toolset and leave the rest off.

## A rollout checklist that survives an audit

1. **Start with one server per job.** Add a second server only when the first cannot answer. Write down which credential each server holds and which job it exists for.
2. **Give every server its own identity.** A Kubernetes service account per namespace, an IAM role per AWS server, a scoped HCP team token, a GitHub App or fine-grained PAT, a Grafana service account, an Argo CD project token. No shared personal credentials, and no admin kubeconfig in a developer's MCP config.
3. **Turn off writes by default.** `read_only = true`, `denied_resources` for Secrets, `confirmation_fallback = "deny"`, `ENABLE_TF_OPERATIONS` off, `MCP_READ_ONLY=true`, GitHub `--read-only` and lockdown, Grafana `--disable-write`, Azure `--read-only`. For EKS, replace the sample `eks:*` policy with the narrowest policy that still answers the question.
4. **Stage first, production second.** Use a separate kubeconfig context, Terraform workspace, Argo CD project or cloud account for the first rollout. Production access should be a deliberate second step with an approval, not a context switch on a laptop.
5. **Put a gateway in front when you scale.** When several agents share servers, use Docker MCP Gateway or an enterprise MCP gateway for per-agent allowlists, audit logs and rate limits. Pin server versions and scan community images before approving them.
6. **Test the deny path.** Listing tools is not enough. Try an action the agent should not be able to take, with the real credential the server uses, and confirm that RBAC, IAM or the server's deny rule rejects it.

## The bottom line

Pick the server that owns the system you need help with, give it the least privilege that still answers the question, and make read-only the starting point rather than an afterthought. The best DevOps MCP setup is not the one with ten servers; it is the one where you can explain every tool and every permission in one sentence.

Which layer of your stack would you connect first, and which permission would you still refuse to hand to an agent?
