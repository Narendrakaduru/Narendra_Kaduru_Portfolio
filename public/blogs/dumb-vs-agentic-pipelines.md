# Dumb Pipelines vs Agentic Pipelines: I Gave an AI Agent Tools, Not a Terminal

---

Every failed pipeline pages a human.
The human reads logs.
The human already knows the answer.

If you have run Jenkins releases for any length of time, you know this scene. The build goes red at the worst possible moment. Someone opens the console output, scrolls through thousands of lines, and starts the archaeology: was it the test, the agent, the network, the registry, the last commit? Twenty minutes later the answer is something you have seen five times before: a flaky test, a missing secret, a node that ran out of disk.

The pipeline did its job. It detected the failure. What it could not do was *investigate* it.

That is the gap agentic CI/CD is trying to close. And after building a small Model Context Protocol (MCP) server myself this week, I think the interesting part is not the AI. It is the contract you put around it.

## Dumb pipelines vs agentic pipelines

Scripts execute. Agents investigate.

A traditional (dumb) pipeline is a script with good manners. It runs steps in order, and when a step fails, it stops and tells you. That is deterministic, auditable, and exactly what you want for building, testing, scanning and deploying.

But triage is not deterministic. Triage is: look at the failure, check what changed, compare it with the last green build, glance at the cluster, and form a hypothesis. That is the work a senior engineer does in their head, and it is the work you keep paging humans for at 2 a.m.

An agent is useful precisely there, in the messy middle between "build failed" and "here is the fix." The mistake is giving that agent a terminal and hoping for the best. A large language model (LLM) with an unrestricted shell in your production environment is not automation. It is a new, confident incident waiting to happen.

| Aspect | Dumb pipeline | Agentic pipeline |
| --- | --- | --- |
| On failure | Stops, reports red | Investigates, forms a hypothesis |
| Logs | Dumps thousands of lines on a human | Reads the relevant slice, correlates changes |
| Fix | Human writes it from scratch | Agent drafts a PR, human approves |
| Authority | Script rules only | Scoped tools, human keeps merge rights |
| Best at | Build, test, scan, deploy | Triage, correlation, first draft |

Keep the dumb pipeline for everything deterministic. Add the agent only where judgement lives.

## MCP in plain English: tools, not a shell

This is where [MCP](https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro) earns its keep. Instead of handing the agent raw access, you expose a small set of named tools, each with a defined input and output:

- `get_failed_stage_logs(build_id)`: returns the last 200 lines, nothing else
- `list_recent_commits(since)`: who changed what
- `get_commit_diff(commit_sha)`: the actual patch, one commit at a time
- `get_pod_events(namespace)`: read-only cluster state
- `open_draft_pr(branch, patch, summary)`: a write action, but a reviewable one

The agent can only call what you have defined. It cannot invent a command, cannot wander into a namespace you did not expose, and every call is logged. Think of it as an API contract between the AI and your infrastructure, the same discipline you would apply to any other service, finally applied to the model.

```text
CI runner ──► Agent ──► MCP server ──► GitHub / Kubernetes / Grafana
                        │
                        └── scoped, logged, read-only by default
```

## A worked example I would actually trust

Say a deployment times out. Here is the flow I would be comfortable with:

1. The pipeline fails and hands the agent the build ID: not credentials, only an ID.
2. The agent calls `get_failed_stage_logs` and sees a rollout stuck at 60%.
3. It checks `get_pod_events` and finds pods crash-looping on a missing ConfigMap key.
4. It checks `list_recent_commits`, spots the commit from two hours ago, and pulls its diff with `get_commit_diff`: there is the renamed ConfigMap key.
5. It drafts the fix (a one-line ConfigMap change) and opens a draft pull request with the patch and its reasoning attached.
6. A human reads the PR, agrees or does not, and merges.

Notice what the agent never did: it never touched production, never merged anything, never held a long-lived credential. It did the twenty minutes of log archaeology and left the decision where it belongs. That is the whole pitch. Not "AI runs your pipeline" but "AI does the boring investigation, humans keep the authority."

## What I built to learn this

Theory is cheap, so this week I built a small MCP server of my own, not for a pipeline, but for my job-application tracker. Three tools:

- `tracker_summary`: totals by status and site
- `check_duplicate`: has this company/role already been applied to?
- `search_applications`: find applications by company, role or status

It is a dependency-free Python server speaking JSON-RPC over stdio. A tool is a name, a description the model can read, a schema, and a function:

```python
{
    "name": "check_duplicate",
    "description": "Check whether a company/role has already been applied to, to avoid re-applying.",
    "inputSchema": {
        "type": "object",
        "properties": {
            "company": {"type": "string"},
            "role": {"type": "string"},
        },
        "required": ["company"],
    },
    "fn": check_duplicate,
}
```

That `fn` entry is server-side convenience, not protocol. Before answering `tools/list`, the server serializes each tool without it: a function is not JSON, and `json.dumps` would raise `TypeError`.

And the function behind it is deliberately boring (boring is the point). `load_rows()` reads a CSV export of the tracker:

```python
APPLIED_STATUSES = {"applied", "interviewing", "offer"}

def check_duplicate(args):
    company = (args.get("company") or "").strip().lower()
    role = (args.get("role") or "").strip().lower()
    if not company:
        raise ValueError("company is required")
    matches = [
        r for r in load_rows()
        if r["company"].strip().lower() == company
        and (not role or r["role"].strip().lower() == role)
    ]
    return {
        "already_applied": any(
            r["status"].strip().lower() in APPLIED_STATUSES for r in matches
        ),
        "matches": matches,
    }
```

The server itself is a small JSON-RPC loop: `initialize` to handshake, `tools/list` to advertise the tools, `tools/call` to run one. Unknown tools and missing arguments come back as protocol errors, and a tool that throws comes back as a tool error, not a crash:

```python
if method == "tools/call":
    params = msg.get("params") or {}
    tool = next((t for t in TOOLS if t["name"] == params.get("name")), None)
    if tool is None:
        return {"jsonrpc": "2.0", "id": mid,
                "error": {"code": -32602, "message": f"unknown tool {params.get('name')}"}}

    arguments = params.get("arguments") or {}
    missing = [k for k in tool["inputSchema"].get("required", []) if k not in arguments]
    if missing:
        return {"jsonrpc": "2.0", "id": mid,
                "error": {"code": -32602, "message": f"missing arguments: {missing}"}}

    try:
        result = tool["fn"](arguments)
    except Exception as exc:
        return {"jsonrpc": "2.0", "id": mid, "result": {
            "content": [{"type": "text", "text": f"tool failed: {exc}"}],
            "isError": True,
        }}

    return {"jsonrpc": "2.0", "id": mid, "result": {
        "content": [{"type": "text", "text": json.dumps(result, indent=2)}],
        "isError": False,
    }}
```

So when an agent asks "have I already applied to Infosys for AWS Cloud Engineer?", it does not guess from chat history. It calls the tool and gets a fact:

```json
{ "already_applied": true, "matches": [ { "company": "Infosys", "role": "AWS Cloud Engineer", "status": "applied" } ] }
```

Each match is the full tracker row; the example is trimmed to the fields that answer the question.

Swap the CSV reads for authenticated API calls (key from an environment variable, never hardcoded), keep the tool schemas, and the same pattern works for GitHub, Kubernetes, Grafana or your cloud provider.

The interesting lesson was not the code. It was how naturally the guardrails fell out of the design: the agent can *check* for a duplicate, but it has no tool to delete a row. It can *search*, but it cannot rewrite history. The safety is not a prompt saying "please be careful." The safety is that the dangerous operations do not exist as tools.

That is the mindset shift. When you design the tool surface, you are designing the blast radius.

## The guardrails that actually matter

If you are bringing agents anywhere near delivery, these five are non-negotiable for me:

1. **Read-only first.** Investigation tools before action tools. Earn write access.
2. **Human approval for writes.** Draft PRs, proposed changes, suggested rollbacks: never silent execution.
3. **No long-lived credentials.** Short-lived, scoped tokens, issued per task.
4. **Audit everything.** Every tool call logged with inputs and outputs. For a stdio server, log to stderr or a file: stdout is the JSON-RPC channel, and one stray log line corrupts the stream. If you cannot replay it, you cannot trust it.
5. **Cost and loop limits.** Agents that retry forever burn money and hide real failures. Cap both.

I have spent years putting security gates into pipelines: SonarQube, Fortify, Black Duck, image scanning. The principle is identical: you do not trust the change, you verify it, and you make the verification automatic. Agents do not get an exemption from that culture. They get *more* of it.

## Where agents still fail

Honesty section, because the hype needs it. Agents hallucinate root causes with total confidence. They will blame the last commit because it is the last commit. They optimise for a plausible story, not a true one. And there is a deeper risk: if an agent makes shipping faster but nobody watches stability, you have not improved delivery, only increased the rate of change your system has to absorb.

So no, I would not let an agent auto-merge to production. I would not let it roll back on its own judgement. The day it earns that trust is the day it can show me a year of audit logs where its hypotheses were right, and that day is not here.

## The takeaway

[The next DevOps skill isn't a tool](/blog/devops-beyond-tooling/). It is designing the boundary between what a machine may investigate and what a human must decide.

Give the agent tools, not a terminal. Make the tools small, scoped, and logged. Let it do the archaeology. Keep the merge button human.

Would you let an AI agent open a fix PR in your pipeline if every step it took was logged and you still approved the merge? I am genuinely curious where other engineers draw that line.

---

*I'm Narendra Kaduru, a DevOps and cloud engineer working with Jenkins, Ansible, Kubernetes and AWS. I write about CI/CD, DevSecOps and where AI actually fits in delivery.*
