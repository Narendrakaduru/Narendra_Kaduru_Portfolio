import { useEffect, useRef, useState } from "react";
import { AlertTriangle, GitBranch, RotateCcw, Terminal } from "lucide-react";
import "./InfraViz.css";

const GITOPS_STEPS = [
  {
    id: "git",
    title: "Git Repo",
    sub: "main",
    detail: "Commit b4c91e2 pushed",
    x: 90,
  },
  {
    id: "helm",
    title: "Helm Charts",
    sub: "v1.9.0",
    detail: "Rendered values-prod",
    x: 270,
  },
  {
    id: "argocd",
    title: "Argo CD",
    sub: "Controller",
    detail: "Reconciles state diff",
    x: 450,
  },
  {
    id: "k8s",
    title: "Kubernetes",
    sub: "production",
    detail: "Healthy & Synced",
    x: 630,
  },
];

const K8S_RESOURCES = [
  { kind: "Deployment", name: "app" },
  { kind: "Service", name: "app-svc" },
  { kind: "Ingress", name: "app.prod" },
  { kind: "ConfigMap", name: "app-env" },
];

const INITIAL_LOGS = [
  "[10:01:12] [GIT] Watching repo gitops-manifests (branch: main, HEAD: b4c91e2)",
  "[10:01:13] [HELM] Chart app-chart-1.9.0 rendered with production/values-prod.yaml",
  "[10:01:14] [ARGO-CD] Comparing desired manifests vs live cluster in ns/production",
  "[10:01:14] [K8S] Deployment/app: 4/4 replicas ready (image: registry/app:v2.4.2)",
  "[10:01:15] [K8S] Service/app-svc: endpoints active (4 pods)",
  "[10:01:15] [K8S] Ingress/app.prod: TLS route synchronized",
  "[10:01:15] [K8S] ConfigMap/app-env: checksum verified",
  "[10:01:16] [ARGO-CD] HealthStatus: Healthy | SyncStatus: Synced (0 diffs)",
];

const PRESET_COMMANDS = {
  "argocd app diff production-app": [
    "[CLI] Comparing live manifests against target revision b4c91e2...",
    "===== apps/Deployment production/app ======",
    "--- live-cluster/Deployment/app",
    "+++ git-head/Deployment/app (rev b4c91e2)",
    "  spec:",
    "-   replicas: 3",
    "+   replicas: 4",
    "    template.spec.containers[0]:",
    "-     image: registry/app:v2.4.1",
    "+     image: registry/app:v2.4.2",
    "===== networking.k8s.io/Ingress production/app.prod ======",
    "No diff detected on Ingress/app.prod",
  ],
  "helm template app ./charts/app -f values-prod.yaml": [
    "---",
    "# Source: app/templates/configmap.yaml",
    "apiVersion: v1",
    "kind: ConfigMap",
    "metadata: { name: app-env, namespace: production }",
    "---",
    "# Source: app/templates/deployment.yaml",
    "apiVersion: apps/v1",
    "kind: Deployment",
    "metadata: { name: app, namespace: production }",
    "spec:",
    "  replicas: 4",
    "  strategy: { type: RollingUpdate, maxSurge: 1, maxUnavailable: 0 }",
    "  template.spec.containers[0].image: registry/app:v2.4.2",
    "---",
    "# Source: app/templates/service.yaml",
    "kind: Service | metadata.name: app-svc | port: 80 -> 8080",
  ],
  "argocd app history production-app": [
    "ID  DEPLOYED AT          REVISION   CHART             STATUS",
    "11  2026-12-09 11:04:18  7c2d10a    app-chart-1.8.2   Succeeded",
    "12  2026-12-10 16:45:02  9e41b8c    app-chart-1.8.4   Succeeded",
    "13  2026-12-11 14:20:09  a19e40f    app-chart-1.9.0   Succeeded (v2.4.1)",
    "14  2026-12-12 09:58:14  b4c91e2    app-chart-1.9.0   Active (v2.4.2)",
  ],
};

const GitOpsWorkflow = () => {
  const [phase, setPhase] = useState("synced"); // synced | drift | syncing
  const [stepIdx, setStepIdx] = useState(3);
  const [targetVersion, setTargetVersion] = useState({ tag: "v2.4.2", replicas: 4, rev: "b4c91e2" });
  const [liveState, setLiveState] = useState({ tag: "v2.4.2", replicas: 4, status: "Synced" });
  const [activeCmd, setActiveCmd] = useState("argocd app sync production-app --prune");
  const [logs, setLogs] = useState(INITIAL_LOGS);
  const timersRef = useRef([]);
  const logContainerRef = useRef(null);

  const clearAll = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => () => clearAll(), []);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const simulateGitCommitSync = () => {
    clearAll();
    setActiveCmd("argocd app sync production-app --prune");
    setTargetVersion({ tag: "v2.4.2", replicas: 4, rev: "b4c91e2" });
    setLiveState({ tag: "v2.4.1", replicas: 3, status: "OutOfSync" });
    setPhase("drift");
    setStepIdx(0);
    setLogs([
      "[10:02:01] [GIT] Webhook received: push to main (commit b4c91e2)",
      "[10:02:01] [GIT] Changed file: environments/prod/values-prod.yaml",
      "[10:02:02] [GIT] Diff: image.tag v2.4.1 -> v2.4.2 | replicaCount 3 -> 4",
    ]);

    const t1 = setTimeout(() => {
      setStepIdx(1);
      setLogs((prev) => [
        ...prev,
        "[10:02:03] [HELM] Fetching chart app-chart-1.9.0 dependencies...",
        "[10:02:03] [HELM] Rendering 4 Kubernetes manifests with values-prod.yaml",
        "[10:02:04] [HELM] Validated schema & resource limits (0 warnings)",
      ]);
    }, 520);

    const t2 = setTimeout(() => {
      setStepIdx(2);
      setPhase("syncing");
      setLogs((prev) => [
        ...prev,
        "[10:02:05] [ARGO-CD] SyncStatus: OutOfSync — 1 resource diff found",
        "[10:02:05] [ARGO-CD] Starting sync operation (prune=true, dryRun=false)",
        "[10:02:06] [ARGO-CD] Running PreSync checks & applying ConfigMap/app-env",
      ]);
    }, 1080);

    const t3 = setTimeout(() => {
      setStepIdx(3);
      setLiveState({ tag: "v2.4.2", replicas: 4, status: "Synced" });
      setPhase("synced");
      setLogs((prev) => [
        ...prev,
        "[10:02:07] [K8S] deployment.apps/app patched -> rolling update (4/4 Ready)",
        "[10:02:07] [K8S] service/app-svc & ingress/app.prod endpoints converged",
        "[10:02:08] [ARGO-CD] Sync succeeded — Status: Synced | Health: Healthy",
      ]);
    }, 1780);

    timersRef.current.push(t1, t2, t3);
  };

  const simulateManualDrift = () => {
    clearAll();
    setActiveCmd("argocd app sync production-app --self-heal");
    setTargetVersion({ tag: "v2.4.2", replicas: 4, rev: "b4c91e2" });
    setLiveState({ tag: "v2.4.2", replicas: 1, status: "OutOfSync" });
    setPhase("drift");
    setStepIdx(2);
    setLogs([
      "[10:03:10] [K8S-AUDIT] Manual imperative command detected: kubectl scale deploy/app --replicas=1",
      "[10:03:11] [ARGO-CD] Controller watch triggered on ns/production",
      "[10:03:11] [ARGO-CD] DRIFT DETECTED: live replicaCount (1) != Git HEAD b4c91e2 (4)",
      "[10:03:12] [ARGO-CD] App 'production-app' marked SyncStatus: OutOfSync",
    ]);

    const t1 = setTimeout(() => {
      setPhase("syncing");
      setLogs((prev) => [
        ...prev,
        "[10:03:13] [ARGO-CD] Automated self-heal policy triggered...",
        "[10:03:13] [HELM] Re-applying desired manifest from Git rev b4c91e2",
        "[10:03:14] [K8S] Scaling deployment.apps/app 1 -> 4 replicas",
      ]);
    }, 850);

    const t2 = setTimeout(() => {
      setStepIdx(3);
      setLiveState({ tag: "v2.4.2", replicas: 4, status: "Synced" });
      setPhase("synced");
      setLogs((prev) => [
        ...prev,
        "[10:03:15] [K8S] Readiness probes passed on all 4 pods",
        "[10:03:15] [ARGO-CD] Drift eliminated — SyncStatus: Synced | HealthStatus: Healthy",
      ]);
    }, 1750);

    timersRef.current.push(t1, t2);
  };

  const simulateRollback = () => {
    clearAll();
    setActiveCmd("argocd app rollback production-app 13");
    setTargetVersion({ tag: "v2.4.1", replicas: 3, rev: "a19e40f" });
    setPhase("syncing");
    setStepIdx(2);
    setLogs([
      "[10:04:01] [ARGO-CD] Rollback requested -> Target revision #13 (a19e40f)",
      "[10:04:02] [HELM] Restoring chart values: image.tag=v2.4.1, replicaCount=3",
      "[10:04:02] [ARGO-CD] Generating reverse patch for ns/production...",
    ]);

    const t = setTimeout(() => {
      setStepIdx(3);
      setLiveState({ tag: "v2.4.1", replicas: 3, status: "Synced" });
      setPhase("synced");
      setLogs((prev) => [
        ...prev,
        "[10:04:03] [K8S] Deployment/app rolled back to v2.4.1 (3/3 pods ready)",
        "[10:04:04] [K8S] Old ReplicaSet scaled down cleanly (0 errors)",
        "[10:04:04] [ARGO-CD] Rollback complete — SyncStatus: Synced | Health: Healthy",
      ]);
    }, 1150);

    timersRef.current.push(t);
  };

  const runPreset = (cmd) => {
    clearAll();
    setActiveCmd(cmd);
    setLogs(PRESET_COMMANDS[cmd] || []);
  };

  const packetX = GITOPS_STEPS[stepIdx]?.x ?? 630;
  const lineColor =
    phase === "drift" ? "#F59E0B" : phase === "syncing" ? "#38BDF8" : "#22C55E";

  return (
    <section
      className="eng-section eng-section--surface"
      id="gitops"
      aria-labelledby="gitops-heading"
      style={{ paddingTop: "4.5rem", paddingBottom: "4.5rem" }}
    >
      <div className="eng-shell">
        <div className="eng-section-header" style={{ marginBottom: "1.75rem" }}>
          <div className="eng-section-meta">
            <span className="eng-section-index">06 ·</span>
            <span>GitOps — Argo CD &amp; Helm</span>
            <span className="eng-sim-badge">Interactive Reconciliation Demo</span>
          </div>
          <h2 id="gitops-heading" className="eng-section-title">
            Git as the Source of Truth.
          </h2>
          <p className="eng-section-subtitle">
            Every cluster change begins as a versioned commit. Helm templates the
            release, Argo CD continuously watches for drift, and Kubernetes converges
            cleanly to the declared Git state.
          </p>
        </div>

        {/* Interactive Controls */}
        <div className="cicd-controls-bar" style={{ marginBottom: "1rem" }}>
          <div className="cicd-controls-left">
            <button
              type="button"
              className="eng-btn eng-btn--primary"
              onClick={simulateGitCommitSync}
              disabled={phase === "syncing"}
            >
              <GitBranch size={14} />
              <span>Push Commit &amp; Sync</span>
            </button>

            <button
              type="button"
              className="eng-btn"
              onClick={simulateManualDrift}
              disabled={phase === "syncing"}
            >
              <AlertTriangle size={14} />
              <span>Simulate Drift &amp; Self-Heal</span>
            </button>

            <button
              type="button"
              className="eng-btn"
              onClick={simulateRollback}
              disabled={phase === "syncing"}
            >
              <RotateCcw size={14} />
              <span>Rollback Rev 13</span>
            </button>
          </div>

          <div style={{ display: "flex", gap: "1rem", fontFamily: "var(--font-mono)", fontSize: "0.74rem" }}>
            <span>
              SYNC:{" "}
              <strong style={{ color: lineColor }}>
                {phase === "synced"
                  ? "SYNCED"
                  : phase === "drift"
                  ? "OUT_OF_SYNC"
                  : "SYNCING"}
              </strong>
            </span>
            <span>
              HEALTH: <strong style={{ color: "#22C55E" }}>HEALTHY</strong>
            </span>
          </div>
        </div>

        {/* Single-Viewport Split Workspace */}
        <div className="gitops-workspace-grid">
          {/* Left Column: Schematic + Steps + Resource Status + State Diff */}
          <div className="gitops-left-col">
            <div className="gitops-schematic-panel genjutsu-frame">
              <div className="gitops-svg-wrap">
                <svg
                  viewBox="0 0 720 100"
                  className="gitops-svg"
                  role="img"
                  aria-label="GitOps Argo CD and Helm reconciliation loop"
                >
                  <line
                    x1="90"
                    y1="38"
                    x2="630"
                    y2="38"
                    stroke="rgba(148,163,184,0.18)"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <line
                    x1="90"
                    y1="38"
                    x2={packetX}
                    y2="38"
                    stroke={lineColor}
                    strokeWidth="2.5"
                    style={{ transition: "x2 0.45s cubic-bezier(0.22, 1, 0.36, 1)" }}
                  />

                  <path
                    d="M 630 52 C 630 84, 450 84, 450 52"
                    fill="none"
                    stroke={phase === "drift" ? "#F59E0B" : "rgba(56, 189, 248, 0.4)"}
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                  <text
                    x="540"
                    y="89"
                    textAnchor="middle"
                    fill={phase === "drift" ? "#F59E0B" : "var(--text-dim)"}
                    fontSize="8.2"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {phase === "drift" ? "DRIFT WATCH: OUT OF SYNC" : "CONTINUOUS DRIFT WATCH LOOP"}
                  </text>

                  <g
                    transform={`translate(${packetX}, 38)`}
                    style={{ transition: "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)" }}
                  >
                    <circle r="10" fill={phase === "drift" ? "rgba(245,158,11,0.16)" : "rgba(56,189,248,0.16)"} />
                    <circle r="4" fill={lineColor} />
                  </g>

                  {GITOPS_STEPS.map((node, idx) => {
                    const reached = phase === "synced" || idx <= stepIdx;
                    const active = idx === stepIdx && phase !== "synced";
                    return (
                      <g key={node.id} transform={`translate(${node.x}, 38)`}>
                        <rect
                          x="-56"
                          y="-20"
                          width="112"
                          height="40"
                          rx="3"
                          fill="#090D16"
                          stroke={active ? lineColor : reached ? "#22C55E" : "rgba(148,163,184,0.28)"}
                          strokeWidth={active ? "1.6" : "1.1"}
                        />
                        <text
                          x="0"
                          y="-3"
                          textAnchor="middle"
                          fill="#F1F5F9"
                          fontSize="10.2"
                          fontWeight="600"
                          fontFamily="Inter, sans-serif"
                        >
                          {node.title}
                        </text>
                        <text
                          x="0"
                          y="11"
                          textAnchor="middle"
                          fill={active ? lineColor : reached ? "#22C55E" : "#94A3B8"}
                          fontSize="8"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {idx === 0 ? `rev ${targetVersion.rev}` : idx === 3 ? liveState.status : node.sub}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="gitops-flow-bar">
                {GITOPS_STEPS.map((node, idx) => {
                  const isCurrent = idx === stepIdx && phase !== "synced";
                  const isDone = phase === "synced" || idx < stepIdx;
                  const modClass = isCurrent
                    ? phase === "drift"
                      ? "gitops-node--drift"
                      : "gitops-node--active"
                    : isDone
                    ? "gitops-node--synced"
                    : "";

                  return (
                    <div className={`gitops-node ${modClass}`} key={node.id}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.66rem",
                          color: "var(--text-dim)",
                          marginBottom: "0.2rem",
                        }}
                      >
                        <span>0{idx + 1}</span>
                        <span style={{ color: isCurrent ? lineColor : isDone ? "#22C55E" : "var(--text-dim)" }}>
                          {isCurrent ? (phase === "drift" ? "DRIFT" : "SYNCING") : isDone ? "SYNCED" : "WAIT"}
                        </span>
                      </div>
                      <div style={{ fontSize: "0.86rem", fontWeight: 600, color: "#F1F5F9" }}>
                        {node.title}
                      </div>
                      <div style={{ fontSize: "0.74rem", color: "#94A3B8" }}>{node.detail}</div>
                    </div>
                  );
                })}
              </div>

              <div className="gitops-resources-strip">
                {K8S_RESOURCES.map((res) => (
                  <div className="gitops-resource-cell" key={res.name}>
                    <span style={{ color: "#CBD5E1", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      <span style={{ color: "var(--text-dim)" }}>{res.kind}/</span>
                      {res.name}
                    </span>
                    <span
                      style={{
                        color:
                          phase === "synced"
                            ? "#22C55E"
                            : phase === "drift" && res.kind === "Deployment"
                            ? "#F59E0B"
                            : "#38BDF8",
                        flexShrink: 0,
                      }}
                    >
                      {phase === "synced"
                        ? "Healthy"
                        : phase === "drift" && res.kind === "Deployment"
                        ? "OutOfSync"
                        : "Syncing"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* State Diff directly under schematic */}
            <div className="gitops-diff-panel">
              <div className="eng-terminal-bar">
                <span>values-prod.yaml · State Diff</span>
                <span style={{ color: lineColor }}>
                  {phase === "synced" ? "0 Diffs" : "1 Pending Diff"}
                </span>
              </div>
              <div className="gitops-diff-grid">
                <div className="gitops-diff-col">
                  <div style={{ color: "#94A3B8", marginBottom: "0.35rem", fontSize: "0.66rem" }}>
                    LIVE CLUSTER STATE
                  </div>
                  <div style={{ color: "var(--text-dim)" }}>
                    replicaCount:{" "}
                    <span style={{ color: liveState.replicas !== targetVersion.replicas ? "#F59E0B" : "#CBD5E1" }}>
                      {liveState.replicas}
                    </span>
                  </div>
                  <div style={{ color: "var(--text-dim)" }}>
                    image.tag:{" "}
                    <span style={{ color: liveState.tag !== targetVersion.tag ? "#EF4444" : "#CBD5E1" }}>
                      &quot;{liveState.tag}&quot;
                    </span>
                  </div>
                  <div style={{ color: "var(--text-dim)" }}>
                    syncStatus:{" "}
                    <span style={{ color: liveState.status === "Synced" ? "#22C55E" : "#F59E0B" }}>
                      {liveState.status}
                    </span>
                  </div>
                </div>

                <div className="gitops-diff-col">
                  <div style={{ color: "#94A3B8", marginBottom: "0.35rem", fontSize: "0.66rem" }}>
                    GIT HEAD ({targetVersion.rev})
                  </div>
                  <div style={{ color: "#CBD5E1" }}>
                    replicaCount: <span style={{ color: "#22C55E" }}>{targetVersion.replicas}</span>
                  </div>
                  <div style={{ color: "#CBD5E1" }}>
                    image.tag: <span style={{ color: "#22C55E" }}>&quot;{targetVersion.tag}&quot;</span>
                  </div>
                  <div style={{ color: "#CBD5E1" }}>
                    desiredState: <span style={{ color: "#22C55E" }}>Synced · Healthy</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Full-height Interactive Argo CD & Helm Terminal */}
          <div className="eng-terminal" style={{ display: "flex", flexDirection: "column" }}>
            <div className="eng-terminal-bar">
              <span>argocd &amp; helm cli</span>
              <Terminal size={13} />
            </div>

            <div className="k8s-cmd-pills">
              {Object.keys(PRESET_COMMANDS).map((cmd) => (
                <button
                  type="button"
                  key={cmd}
                  onClick={() => runPreset(cmd)}
                  className={`k8s-cmd-pill ${activeCmd === cmd ? "k8s-cmd-pill--active" : ""}`}
                >
                  {cmd.split(" ").slice(0, 3).join(" ")}
                </button>
              ))}
            </div>

            <div ref={logContainerRef} className="eng-terminal-body gitops-log-body">
              <div style={{ color: "#38BDF8", marginBottom: "0.55rem" }}>
                $ {activeCmd}
              </div>
              {logs.map((line, i) => (
                <div
                  key={i}
                  style={{
                    color:
                      line.includes("Healthy") ||
                      line.includes("eliminated") ||
                      line.includes("Ready") ||
                      line.includes("Active") ||
                      line.startsWith("+")
                        ? "#22C55E"
                        : line.includes("OutOfSync") ||
                          line.includes("DRIFT") ||
                          line.includes("Drift") ||
                          line.includes("Rollback")
                        ? "#F59E0B"
                        : line.startsWith("-")
                        ? "#EF4444"
                        : line.includes("[HELM]") || line.includes("[GIT]")
                        ? "#94A3B8"
                        : "#CBD5E1",
                    marginBottom: "0.26rem",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default GitOpsWorkflow;
