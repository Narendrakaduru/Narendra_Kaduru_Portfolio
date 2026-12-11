import { useEffect, useRef, useState } from "react";
import { GitBranch, RefreshCw, Terminal } from "lucide-react";
import "./InfraViz.css";

const GITOPS_STEPS = [
  {
    id: "git",
    title: "Git Repository",
    sub: "gitops-manifests / main",
    detail: "Commit b4c91e2 pushed to values-prod.yaml",
  },
  {
    id: "helm",
    title: "Helm Charts",
    sub: "app-chart v1.9.0",
    detail: "Templates rendered with updated image tag & replicas",
  },
  {
    id: "argocd",
    title: "Argo CD",
    sub: "Controller Reconciliation",
    detail: "Detects OutOfSync state & initiates automated sync",
  },
  {
    id: "k8s",
    title: "Kubernetes Cluster",
    sub: "ns/production",
    detail: "Resources patched; Deployment reaches Healthy & Synced",
  },
];

const GitOpsWorkflow = () => {
  const [phase, setPhase] = useState("synced"); // synced | drift | syncing
  const [stepIdx, setStepIdx] = useState(3);
  const [logs, setLogs] = useState([
    "[ARGO-CD] App 'production-app' revision b4c91e2",
    "[ARGO-CD] HealthStatus: Healthy | SyncStatus: Synced",
  ]);
  const timersRef = useRef([]);

  const clearAll = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => () => clearAll(), []);

  const simulateGitCommitSync = () => {
    clearAll();
    setPhase("drift");
    setStepIdx(0);
    setLogs([
      "[GIT] New commit detected: b4c91e2 (update image tag 2.4.1 -> 2.4.2, replicas 3 -> 4)",
    ]);

    const t1 = setTimeout(() => {
      setStepIdx(1);
      setLogs((prev) => [
        ...prev,
        "[HELM] Rendering chart app-chart-1.9.0 with production/values.yaml...",
      ]);
    }, 550);

    const t2 = setTimeout(() => {
      setStepIdx(2);
      setLogs((prev) => [
        ...prev,
        "[ARGO-CD] Configuration drift detected (SyncStatus: OutOfSync)",
        "[ARGO-CD] Starting automated sync operation...",
      ]);
      setPhase("syncing");
    }, 1150);

    const t3 = setTimeout(() => {
      setStepIdx(3);
      setLogs((prev) => [
        ...prev,
        "[K8S] deployment.apps/app configured (replicas: 4, image: registry/app:v2.4.2)",
        "[ARGO-CD] Sync succeeded — Status: Synced | Health: Healthy",
      ]);
      setPhase("synced");
    }, 1900);

    timersRef.current.push(t1, t2, t3);
  };

  return (
    <section
      className="eng-section eng-section--surface"
      id="gitops"
      aria-labelledby="gitops-heading"
    >
      <div className="eng-shell">
        <div className="eng-section-header">
          <div className="eng-section-meta">
            <span className="eng-section-index">06 ·</span>
            <span>GitOps — Argo CD &amp; Helm</span>
            <span className="eng-sim-badge">Interactive Sync Demo</span>
          </div>
          <h2 id="gitops-heading" className="eng-section-title">
            Git as the Source of Truth.
          </h2>
          <p className="eng-section-subtitle">
            Every environment change starts with a commit. Helm renders the release,
            Argo CD catches configuration drift, and Kubernetes converges cleanly to
            the declared state.
          </p>
        </div>

        <div className="cicd-controls-bar">
          <div className="cicd-controls-left">
            <button
              type="button"
              className="eng-btn eng-btn--primary"
              onClick={simulateGitCommitSync}
              disabled={phase === "syncing"}
            >
              <GitBranch size={14} />
              <span>
                {phase === "syncing" ? "Synchronizing..." : "Simulate Git Commit & Sync"}
              </span>
            </button>
          </div>
          <div style={{ display: "flex", gap: "1rem", fontFamily: "var(--font-mono)", fontSize: "0.75rem" }}>
            <span>
              SYNC:{" "}
              <strong
                style={{
                  color:
                    phase === "synced"
                      ? "#22C55E"
                      : phase === "drift"
                      ? "#F59E0B"
                      : "#38BDF8",
                }}
              >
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

        {/* 4-Node GitOps Chain */}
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
                    fontSize: "0.68rem",
                    color: "#64748B",
                    marginBottom: "0.4rem",
                  }}
                >
                  <span>0{idx + 1}</span>
                  <span style={{ color: isDone ? "#22C55E" : "#38BDF8" }}>
                    {isDone ? "RECONCILED" : isCurrent ? "ACTIVE" : "WAITING"}
                  </span>
                </div>
                <h3 style={{ fontSize: "1rem", fontWeight: 600, margin: "0 0 0.2rem" }}>
                  {node.title}
                </h3>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.72rem", color: "#38BDF8", marginBottom: "0.4rem" }}>
                  {node.sub}
                </div>
                <p style={{ fontSize: "0.8rem", color: "#94A3B8", margin: 0 }}>{node.detail}</p>
              </div>
            );
          })}
        </div>

        {/* Before / After Diff + GitOps Terminal */}
        <div className="gitops-split">
          <div className="gitops-diff-grid">
            <div className="gitops-diff-col">
              <div style={{ color: "#94A3B8", marginBottom: "0.6rem", fontSize: "0.7rem" }}>
                BEFORE SYNC (LIVE CLUSTER DRIFT)
              </div>
              <div style={{ color: "#64748B" }}>replicaCount: <span style={{ color: "#EF4444" }}>- 3</span></div>
              <div style={{ color: "#64748B" }}>image:</div>
              <div style={{ color: "#64748B", paddingLeft: "0.75rem" }}>repository: registry/app</div>
              <div style={{ color: "#64748B", paddingLeft: "0.75rem" }}>
                tag: <span style={{ color: "#EF4444" }}>- &quot;v2.4.1&quot;</span>
              </div>
              <div style={{ color: "#64748B" }}>
                status: <span style={{ color: "#F59E0B" }}>OutOfSync</span>
              </div>
            </div>

            <div className="gitops-diff-col">
              <div style={{ color: "#94A3B8", marginBottom: "0.6rem", fontSize: "0.7rem" }}>
                AFTER ARGO CD SYNC (DESIRED GIT STATE)
              </div>
              <div style={{ color: "#CBD5E1" }}>replicaCount: <span style={{ color: "#22C55E" }}>+ 4</span></div>
              <div style={{ color: "#CBD5E1" }}>image:</div>
              <div style={{ color: "#CBD5E1", paddingLeft: "0.75rem" }}>repository: registry/app</div>
              <div style={{ color: "#CBD5E1", paddingLeft: "0.75rem" }}>
                tag: <span style={{ color: "#22C55E" }}>+ &quot;v2.4.2&quot;</span>
              </div>
              <div style={{ color: "#CBD5E1" }}>
                status: <span style={{ color: "#22C55E" }}>Synced · Healthy</span>
              </div>
            </div>
          </div>

          <div className="eng-terminal">
            <div className="eng-terminal-bar">
              <span>argocd-sync.log</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <RefreshCw size={12} />
                <Terminal size={12} />
              </span>
            </div>
            <div className="eng-terminal-body" style={{ fontSize: "0.75rem" }}>
              <div style={{ color: "#38BDF8", marginBottom: "0.4rem" }}>
                $ argocd app sync production-app --prune
              </div>
              {logs.map((line, i) => (
                <div
                  key={i}
                  style={{
                    color: line.includes("Healthy") || line.includes("succeeded")
                      ? "#22C55E"
                      : line.includes("OutOfSync")
                      ? "#F59E0B"
                      : "#CBD5E1",
                    marginBottom: "0.2rem",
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
