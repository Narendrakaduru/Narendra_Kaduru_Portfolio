import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { CornerDownLeft, RefreshCw, Server, Terminal, Zap } from "lucide-react";
import "./InfraViz.css";

const K8sThreeTopology = lazy(() => import("./K8sThreeTopology"));

const INITIAL_NODES = [
  {
    name: "worker-node-01",
    cpu: "38%",
    mem: "52%",
    pods: [
      { id: "app-7c9d4-a1", status: "Running", version: "v2.4.1" },
      { id: "ingress-ctrl-1", status: "Running", version: "v1.11" },
    ],
  },
  {
    name: "worker-node-02",
    cpu: "41%",
    mem: "49%",
    pods: [
      { id: "app-7c9d4-b2", status: "Running", version: "v2.4.1" },
      { id: "prom-exporter-2", status: "Running", version: "v1.8" },
    ],
  },
  {
    name: "worker-node-03",
    cpu: "35%",
    mem: "46%",
    pods: [
      { id: "app-7c9d4-c3", status: "Running", version: "v2.4.1" },
      { id: "fluent-bit-3", status: "Running", version: "v3.1" },
    ],
  },
];

const COMMAND_OUTPUTS = {
  "kubectl get nodes": `NAME             STATUS   ROLES           AGE   VERSION
control-plane    Ready    control-plane   84d   v1.31.1
worker-node-01   Ready    <none>          84d   v1.31.1
worker-node-02   Ready    <none>          84d   v1.31.1
worker-node-03   Ready    <none>          84d   v1.31.1`,

  "kubectl get pods -A": `NAMESPACE     NAME                             READY   STATUS    RESTARTS   AGE
production    app-7c9d4b8f9-a1x2z              1/1     Running   0          12m
production    app-7c9d4b8f9-b2y4k              1/1     Running   0          12m
production    app-7c9d4b8f9-c3m9p              1/1     Running   0          12m
ingress       ingress-nginx-controller-1       1/1     Running   0          42d
monitoring    prometheus-node-exporter-2       1/1     Running   0          42d`,

  "kubectl get deployments": `NAME   READY   UP-TO-DATE   AVAILABLE   AGE
app    3/3     3            3           60d`,

  "helm list -A": `NAME          NAMESPACE    REVISION  STATUS    CHART              APP VERSION
app-release   production   14        deployed  app-chart-1.9.0    2.4.1
prometheus    monitoring   6         deployed  kube-prom-58.2.0   0.73.0`,

  "kubectl rollout status deployment/app": `Waiting for deployment "app" rollout to finish: 3 of 3 updated replicas are available...
deployment "app" successfully rolled out`,
};

const KubernetesCluster = () => {
  const [nodes, setNodes] = useState(INITIAL_NODES);
  const [modeLabel, setModeLabel] = useState("STEADY STATE");
  const [clusterStatus, setClusterStatus] = useState({
    cluster: "HEALTHY",
    nodes: "READY",
    pods: "RUNNING",
    deployment: "AVAILABLE",
  });
  const [activeCmd, setActiveCmd] = useState("kubectl get nodes");
  const [cmdInput, setCmdInput] = useState("");
  const [terminalOut, setTerminalOut] = useState(COMMAND_OUTPUTS["kubectl get nodes"]);
  const timersRef = useRef([]);

  const clearAll = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => () => clearAll(), []);

  const resetSteady = () => {
    clearAll();
    setNodes(INITIAL_NODES);
    setModeLabel("STEADY STATE");
    setClusterStatus({
      cluster: "HEALTHY",
      nodes: "READY",
      pods: "RUNNING",
      deployment: "AVAILABLE",
    });
  };

  const triggerHpaScale = () => {
    clearAll();
    setModeLabel("HPA AUTOSCALING (3 -> 6 REPLICAS)");
    setClusterStatus({
      cluster: "SCALING",
      nodes: "READY",
      pods: "CREATING",
      deployment: "PROGRESSING",
    });

    setNodes((prev) =>
      prev.map((n, idx) => ({
        ...n,
        cpu: `${68 + idx * 4}%`,
        pods: [
          ...n.pods.slice(0, 2),
          { id: `app-hpa-0${idx + 1}`, status: "ContainerCreating", version: "v2.4.1" },
        ],
      }))
    );

    const t = setTimeout(() => {
      setNodes((prev) =>
        prev.map((n, idx) => ({
          ...n,
          cpu: `${44 + idx * 2}%`,
          pods: n.pods.map((p) => ({ ...p, status: "Running" })),
        }))
      );
      setModeLabel("HPA SCALED (6/6 REPLICAS READY)");
      setClusterStatus({
        cluster: "HEALTHY",
        nodes: "READY",
        pods: "RUNNING",
        deployment: "AVAILABLE",
      });
    }, 1400);
    timersRef.current.push(t);
  };

  const triggerPodSelfHeal = () => {
    clearAll();
    setModeLabel("POD CRASH DETECTED — KUBELET SELF-HEALING");
    setClusterStatus({
      cluster: "DEGRADED",
      nodes: "READY",
      pods: "RESTARTING",
      deployment: "RECONCILING",
    });

    setNodes((prev) =>
      prev.map((n, idx) =>
        idx === 1
          ? {
              ...n,
              pods: [
                { id: "app-7c9d4-b2", status: "CrashLoopBackOff", version: "v2.4.1" },
                n.pods[1],
              ],
            }
          : n
      )
    );

    const t1 = setTimeout(() => {
      setNodes((prev) =>
        prev.map((n, idx) =>
          idx === 1
            ? {
                ...n,
                pods: [
                  { id: "app-7c9d4-b9r", status: "ContainerCreating", version: "v2.4.1" },
                  n.pods[1],
                ],
              }
            : n
        )
      );
    }, 1000);

    const t2 = setTimeout(() => {
      setNodes((prev) =>
        prev.map((n, idx) =>
          idx === 1
            ? {
                ...n,
                pods: [
                  { id: "app-7c9d4-b9r", status: "Running", version: "v2.4.1" },
                  n.pods[1],
                ],
              }
            : n
        )
      );
      setModeLabel("REPLICA RECOVERED — CLUSTER HEALTHY");
      setClusterStatus({
        cluster: "HEALTHY",
        nodes: "READY",
        pods: "RUNNING",
        deployment: "AVAILABLE",
      });
    }, 2100);

    timersRef.current.push(t1, t2);
  };

  const triggerRollingUpdate = () => {
    clearAll();
    setModeLabel("ROLLING UPDATE: v2.4.1 -> v2.4.2");
    setClusterStatus({
      cluster: "UPDATING",
      nodes: "READY",
      pods: "SURGING",
      deployment: "PROGRESSING",
    });

    [0, 1, 2].forEach((nodeIdx) => {
      const tStart = setTimeout(() => {
        setNodes((prev) =>
          prev.map((n, idx) =>
            idx === nodeIdx
              ? {
                  ...n,
                  pods: [
                    { id: `app-8f2a1-${nodeIdx + 1}`, status: "ContainerCreating", version: "v2.4.2" },
                    n.pods[1],
                  ],
                }
              : n
          )
        );
      }, nodeIdx * 700);

      const tDone = setTimeout(() => {
        setNodes((prev) =>
          prev.map((n, idx) =>
            idx === nodeIdx
              ? {
                  ...n,
                  pods: [
                    { id: `app-8f2a1-${nodeIdx + 1}`, status: "Running", version: "v2.4.2" },
                    n.pods[1],
                  ],
                }
              : n
          )
        );
        if (nodeIdx === 2) {
          setModeLabel("ROLLOUT COMPLETE — v2.4.2 LIVE");
          setClusterStatus({
            cluster: "HEALTHY",
            nodes: "READY",
            pods: "RUNNING",
            deployment: "AVAILABLE",
          });
        }
      }, nodeIdx * 700 + 550);

      timersRef.current.push(tStart, tDone);
    });
  };

  const runCommand = (cmd) => {
    const trimmed = cmd.trim();
    setActiveCmd(trimmed);
    if (COMMAND_OUTPUTS[trimmed]) {
      setTerminalOut(COMMAND_OUTPUTS[trimmed]);
    } else if (trimmed === "help") {
      setTerminalOut(
        `Available simulated commands:\n- ${Object.keys(COMMAND_OUTPUTS).join("\n- ")}`
      );
    } else {
      setTerminalOut(
        `[SIMULATOR] Unknown command "${trimmed}". Try: kubectl get nodes, kubectl get pods -A, kubectl get deployments, helm list -A, or kubectl rollout status deployment/app`
      );
    }
  };

  const handleSubmitCmd = (e) => {
    e.preventDefault();
    if (!cmdInput.trim()) return;
    runCommand(cmdInput);
    setCmdInput("");
  };

  return (
    <section
      className="eng-section eng-section--void"
      id="kubernetes"
      aria-labelledby="k8s-heading"
    >
      <div className="eng-shell">
        <div className="eng-section-header">
          <div className="eng-section-meta">
            <span className="eng-section-index">05 ·</span>
            <span>Containers &amp; Kubernetes</span>
            <span className="eng-sim-badge">Interactive Cluster Demo</span>
          </div>
          <h2 id="k8s-heading" className="eng-section-title">
            Containers. Clusters. Orchestration.
          </h2>
          <p className="eng-section-subtitle">
            Docker workloads packaged with Helm and scheduled across three worker
            nodes—handling autoscaling, rolling updates, Ingress routing, and
            automatic pod recovery.
          </p>
        </div>

        {/* Cluster Health Strip */}
        <div className="k8s-status-strip">
          <div className="k8s-status-cell">
            <span style={{ color: "var(--text-dim)" }}>CLUSTER</span>
            <span style={{ color: clusterStatus.cluster === "HEALTHY" ? "#2f6b45" : "#a14224" }}>
              {clusterStatus.cluster}
            </span>
          </div>
          <div className="k8s-status-cell">
            <span style={{ color: "var(--text-dim)" }}>NODES</span>
            <span style={{ color: "#2f6b45" }}>{clusterStatus.nodes} (3/3)</span>
          </div>
          <div className="k8s-status-cell">
            <span style={{ color: "var(--text-dim)" }}>PODS</span>
            <span style={{ color: clusterStatus.pods === "RUNNING" ? "#2f6b45" : "#85510f" }}>
              {clusterStatus.pods}
            </span>
          </div>
          <div className="k8s-status-cell">
            <span style={{ color: "var(--text-dim)" }}>DEPLOYMENT</span>
            <span style={{ color: clusterStatus.deployment === "AVAILABLE" ? "#2f6b45" : "#a14224" }}>
              {clusterStatus.deployment}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="cicd-controls-bar">
          <div className="cicd-controls-left">
            <button type="button" className="eng-btn eng-btn--primary" onClick={triggerHpaScale}>
              <Zap size={14} />
              <span>HPA Scale-Up</span>
            </button>
            <button type="button" className="eng-btn" onClick={triggerRollingUpdate}>
              <RefreshCw size={14} />
              <span>Rolling Update</span>
            </button>
            <button type="button" className="eng-btn" onClick={triggerPodSelfHeal}>
              <Server size={14} />
              <span>Simulate Pod Crash</span>
            </button>
            <button type="button" className="eng-btn" onClick={resetSteady}>
              <span>Reset Steady</span>
            </button>
          </div>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.74rem", color: "#a14224" }}>
            {modeLabel}
          </span>
        </div>

        <div className="k8s-topology-grid">
          {/* Left: Worker Nodes Grid + Control Plane Schematic */}
          <div className="k8s-cluster-canvas">
            {/* 3 Worker Nodes */}
            <div className="k8s-nodes-grid">
              {nodes.map((node) => (
                <div className="k8s-worker-node" key={node.name}>
                  <div className="k8s-worker-head">
                    <span style={{ color: "#191714", fontWeight: 600 }}>{node.name}</span>
                    <span style={{ color: "#2f6b45" }}>READY</span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.66rem",
                      color: "var(--text-dim)",
                      marginBottom: "0.55rem",
                    }}
                  >
                    <span>CPU {node.cpu}</span>
                    <span>MEM {node.mem}</span>
                  </div>
                  <div className="k8s-pod-list">
                    {node.pods.map((pod) => {
                      const podMod =
                        pod.status === "Running"
                          ? "running"
                          : pod.status === "CrashLoopBackOff"
                          ? "failed"
                          : "creating";
                      const statusColor =
                        podMod === "running"
                          ? "#2f6b45"
                          : podMod === "failed"
                          ? "#a52a1f"
                          : "#a14224";

                      return (
                        <div className={`k8s-pod-item k8s-pod-item--${podMod}`} key={pod.id}>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ color: "#191714", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {pod.id}
                            </div>
                            <div style={{ color: "var(--text-dim)", fontSize: "0.62rem" }}>
                              {pod.version}
                            </div>
                          </div>
                          <span style={{ color: statusColor, flexShrink: 0 }}>{pod.status}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Animated Ingress Traffic SVG Bridge */}
            <svg viewBox="0 0 600 34" style={{ width: "100%", height: "28px" }} aria-hidden="true">
              <line x1="300" y1="0" x2="300" y2="14" stroke="#a14224" strokeWidth="1.5" />
              <line x1="95" y1="14" x2="505" y2="14" stroke="rgba(161,66,36,0.45)" strokeWidth="1.2" />
              <line x1="95" y1="14" x2="95" y2="34" stroke="#a14224" strokeWidth="1.2" strokeDasharray="3 3" />
              <line x1="300" y1="14" x2="300" y2="34" stroke="#a14224" strokeWidth="1.2" strokeDasharray="3 3" />
              <line x1="505" y1="14" x2="505" y2="34" stroke="#a14224" strokeWidth="1.2" strokeDasharray="3 3" />
              <circle cx="95" cy="14" r="2.5" fill="#a14224" />
              <circle cx="300" cy="14" r="2.5" fill="#a14224" />
              <circle cx="505" cy="14" r="2.5" fill="#a14224" />
            </svg>

            <div className="k8s-layer-row">
              <div className="k8s-plane-box">
                <div className="k8s-plane-title">
                  <span>Control Plane</span>
                  <span style={{ color: "#2f6b45" }}>v1.31 READY</span>
                </div>
                <div className="k8s-chips">
                  <span className="k8s-chip k8s-chip--active">kube-apiserver</span>
                  <span className="k8s-chip">etcd</span>
                  <span className="k8s-chip">kube-scheduler</span>
                  <span className="k8s-chip">controller-manager</span>
                </div>
              </div>

              <div className="k8s-plane-box">
                <div className="k8s-plane-title">
                  <span>Networking &amp; Config</span>
                  <span style={{ color: "#a14224" }}>HELM REV 14</span>
                </div>
                <div className="k8s-chips">
                  <span className="k8s-chip k8s-chip--active">Ingress: app.prod</span>
                  <span className="k8s-chip k8s-chip--active">Svc: ClusterIP</span>
                  <span className="k8s-chip">ConfigMap</span>
                  <span className="k8s-chip">Secret</span>
                  <span className="k8s-chip">PVC / PV</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: 3D WebGL Cluster Mesh + Interactive kubectl/helm Terminal */}
          <div className="k8s-right-stack">
            <Suspense fallback={<div className="webgl-stage-wrap" style={{ height: "240px" }} />}>
              <K8sThreeTopology nodes={nodes} />
            </Suspense>

            <div className="eng-terminal" style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <div className="eng-terminal-bar">
                <span>kubectl — Simulated Cluster</span>
                <Terminal size={13} />
              </div>

              <div className="k8s-cmd-pills">
                {Object.keys(COMMAND_OUTPUTS).map((cmd) => (
                  <button
                    type="button"
                    key={cmd}
                    onClick={() => runCommand(cmd)}
                    className={`k8s-cmd-pill ${activeCmd === cmd ? "k8s-cmd-pill--active" : ""}`}
                  >
                    {cmd}
                  </button>
                ))}
              </div>

              <div
                className="eng-terminal-body"
                style={{ flex: 1, whiteSpace: "pre", fontSize: "0.73rem", minHeight: "190px" }}
              >
                <div style={{ color: "#a14224", marginBottom: "0.5rem" }}>
                  $ {activeCmd}
                </div>
                <div style={{ color: "#3f3a33" }}>{terminalOut}</div>
              </div>

              <form className="k8s-terminal-input-row" onSubmit={handleSubmitCmd}>
                <span style={{ color: "#2f6b45" }}>$</span>
                <input
                  type="text"
                  className="k8s-terminal-input"
                  value={cmdInput}
                  onChange={(e) => setCmdInput(e.target.value)}
                  placeholder="Type a kubectl or helm command (e.g. help)..."
                  aria-label="Simulated kubectl command input"
                />
                <button
                  type="submit"
                  className="k8s-terminal-submit"
                  aria-label="Run command"
                  title="Run command"
                >
                  <CornerDownLeft size={13} aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default KubernetesCluster;
