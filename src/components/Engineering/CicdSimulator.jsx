import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Play, RotateCcw, ShieldCheck, Terminal } from "lucide-react";
import "./Engineering.css";

const STAGES = [
  {
    id: "source",
    title: "Source Control",
    tools: "Git / GitHub",
    duration: "0.8s",
    artifact: "commit 8f4a21c (main)",
    summary: "Webhook receives push event and checks out repository cleanly.",
    logs: [
      { level: "info", text: "[INFO] Checking out source code from github.com/narendrakaduru/service..." },
      { level: "pass", text: "[OK] Verified HEAD commit 8f4a21c on branch main." },
    ],
  },
  {
    id: "ci",
    title: "Continuous Integration",
    tools: "Jenkins / GitHub Actions / GitLab CI",
    duration: "1.4s",
    artifact: "pipeline-run #418",
    summary: "Jenkins agent provisioned with JDK 21, Docker socket, and credentials.",
    logs: [
      { level: "info", text: "[INFO] Starting Jenkins pipeline (agent: linux-docker-builder-02)..." },
      { level: "info", text: "[INFO] Loaded declarative Jenkinsfile & pipeline shared library." },
    ],
  },
  {
    id: "build",
    title: "Build & Test",
    tools: "Maven / Gradle / Unit Testing",
    duration: "4.2s",
    artifact: "target/app-2.4.1.jar",
    summary: "Compiles application JAR and runs 142 JUnit / Mockito tests.",
    logs: [
      { level: "info", text: "[INFO] Executing mvn -B clean verify..." },
      { level: "pass", text: "[INFO] Maven build completed." },
      { level: "info", text: "[INFO] Running unit tests... (142/142 passed, 0 skipped)" },
    ],
  },
  {
    id: "quality",
    title: "Code Quality",
    tools: "SonarQube",
    duration: "2.3s",
    artifact: "Coverage 88.4% | 0 Bugs",
    summary: "Evaluates static analysis, duplication, coverage, and Quality Gate.",
    logs: [
      { level: "info", text: "[INFO] SonarQube analysis completed." },
      { level: "pass", text: "[INFO] Quality Gate: PASSED." },
    ],
  },
  {
    id: "security",
    title: "Security Scanning",
    tools: "Fortify / Black Duck",
    duration: "3.1s",
    artifact: "0 Critical | 0 High CVEs",
    summary: "SAST static analysis via Fortify and open-source SCA scan via Black Duck.",
    logs: [
      { level: "info", text: "[INFO] Fortify security scan completed." },
      { level: "info", text: "[INFO] Black Duck dependency scan completed." },
    ],
    failLogs: [
      { level: "info", text: "[INFO] Fortify security scan completed." },
      { level: "err", text: "[ERROR] Black Duck policy violation: Critical CVE detected in transitive dependency." },
      { level: "err", text: "[GATE] Pipeline halted at DevSecOps gate — release blocked." },
    ],
  },
  {
    id: "artifact",
    title: "Artifact Management",
    tools: "JAR / Docker Images",
    duration: "2.6s",
    artifact: "registry/app:v2.4.1",
    summary: "Builds multi-stage Docker image and publishes signed artifacts to registry.",
    logs: [
      { level: "info", text: "[INFO] Docker image successfully created (registry/app:v2.4.1)." },
      { level: "pass", text: "[OK] Pushed JAR & container digest sha256:9d3e81b4 to artifact registry." },
    ],
  },
  {
    id: "deploy",
    title: "Deployment Automation",
    tools: "Ansible / Shell",
    duration: "1.9s",
    artifact: "helm-values-updated",
    summary: "Ansible updates deployment manifests and upgrades Helm chart release.",
    logs: [
      { level: "info", text: "[INFO] Running Ansible release playbook for Helm chart bump..." },
      { level: "pass", text: "[INFO] Helm release upgraded (revision 14)." },
    ],
  },
  {
    id: "gitops",
    title: "GitOps",
    tools: "Argo CD",
    duration: "2.1s",
    artifact: "SyncStatus: Synced",
    summary: "Argo CD detects Git state change and reconciles live Kubernetes cluster.",
    logs: [
      { level: "info", text: "[INFO] Argo CD detected revision 8f4a21c in gitops-manifests repo..." },
      { level: "pass", text: "[INFO] Argo CD synchronization completed." },
    ],
  },
  {
    id: "k8s",
    title: "Orchestration",
    tools: "Kubernetes",
    duration: "2.5s",
    artifact: "3/3 Pods Ready",
    summary: "Zero-downtime rolling update shifts traffic onto healthy new pods.",
    logs: [
      { level: "info", text: "[INFO] Waiting for deployment/app rollout status..." },
      { level: "pass", text: "[INFO] Kubernetes deployment healthy." },
    ],
  },
  {
    id: "monitoring",
    title: "Monitoring",
    tools: "Prometheus / Grafana",
    duration: "1.1s",
    artifact: "SLO 99.98% | 0 Alerts",
    summary: "Prometheus scrapes new pod targets; Grafana confirms error rate & latency nominal.",
    logs: [
      { level: "info", text: "[INFO] Prometheus scrape targets verified (3/3 UP)." },
      { level: "pass", text: "[OK] Grafana post-deploy health check nominal — pipeline complete." },
    ],
  },
];

const CicdSimulator = () => {
  const [statuses, setStatuses] = useState(() => STAGES.map(() => "idle"));
  const [logs, setLogs] = useState([
    { time: "00:00:00", level: "info", text: "[SIMULATOR] Ready. Click 'Run Pipeline' to execute simulated commit-to-production delivery." },
  ]);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedStageIdx, setSelectedStageIdx] = useState(0);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [runOutcome, setRunOutcome] = useState("idle"); // idle | running | success | failed
  const timersRef = useRef([]);
  const logContainerRef = useRef(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const formatOffset = (ms) => {
    const secs = Math.floor(ms / 1000);
    const mins = Math.floor(secs / 60);
    const remSecs = secs % 60;
    return `00:${String(mins).padStart(2, "0")}:${String(remSecs).padStart(2, "0")}`;
  };

  const resetPipeline = () => {
    clearTimers();
    setIsRunning(false);
    setStatuses(STAGES.map(() => "idle"));
    setSelectedStageIdx(0);
    setRunOutcome("idle");
    setLogs([
      { time: "00:00:00", level: "info", text: "[SIMULATOR] Pipeline reset. Ready for next simulated trigger." },
    ]);
  };

  const runPipeline = () => {
    clearTimers();
    setIsRunning(true);
    setRunOutcome("running");
    setStatuses(STAGES.map(() => "idle"));
    setSelectedStageIdx(0);
    setLogs([
      { time: "00:00:00", level: "info", text: "[SIMULATOR] Triggering simulated CI/CD pipeline run #418..." },
    ]);

    let elapsed = 350;
    const stopIndex = simulateFailure ? 4 : STAGES.length - 1;

    STAGES.forEach((stage, idx) => {
      if (idx > stopIndex) return;

      const startTimer = setTimeout(() => {
        setSelectedStageIdx(idx);
        setStatuses((prev) => prev.map((s, i) => (i === idx ? "running" : s)));
      }, elapsed);
      timersRef.current.push(startTimer);

      const stageLogs = simulateFailure && idx === 4 ? stage.failLogs : stage.logs;
      stageLogs.forEach((entry, logIdx) => {
        const logTime = elapsed + (logIdx + 1) * 320;
        const logTimer = setTimeout(() => {
          setLogs((prev) => [
            ...prev,
            { time: formatOffset(logTime), level: entry.level, text: entry.text },
          ]);
        }, logTime);
        timersRef.current.push(logTimer);
      });

      elapsed += stageLogs.length * 320 + 280;

      const finishTimer = setTimeout(() => {
        const failedHere = simulateFailure && idx === 4;
        setStatuses((prev) =>
          prev.map((s, i) => (i === idx ? (failedHere ? "failed" : "passed") : s))
        );
        if (failedHere) {
          setIsRunning(false);
          setRunOutcome("failed");
        } else if (idx === STAGES.length - 1) {
          setIsRunning(false);
          setRunOutcome("success");
        }
      }, elapsed);
      timersRef.current.push(finishTimer);

      elapsed += 120;
    });
  };

  const completedCount = statuses.filter((s) => s === "passed").length;
  const progressPct =
    runOutcome === "success"
      ? 100
      : Math.round((completedCount / STAGES.length) * 100);
  const inspectedStage = STAGES[selectedStageIdx];
  const inspectedStatus = statuses[selectedStageIdx];

  return (
    <section
      className="eng-section eng-section--void"
      id="engineering"
      aria-labelledby="cicd-heading"
    >
      <div className="eng-shell">
        <div className="eng-section-header">
          <div className="eng-section-meta">
            <span className="eng-section-index">03 ·</span>
            <span>CI/CD Pipeline Engineering</span>
            <span className="eng-sim-badge">Interactive Simulation</span>
          </div>
          <h2 id="cicd-heading" className="eng-section-title">
            From Commit to Production.
          </h2>
          <p className="eng-section-subtitle">
            Walk through a ten-stage release pipeline—from source checkout and Maven
            builds to SonarQube quality checks, Fortify and Black Duck security scans,
            Docker packaging, Ansible automation, Argo CD sync, and Kubernetes rollout.
          </p>
        </div>

        {/* Controls */}
        <div className="cicd-controls-bar">
          <div className="cicd-controls-left">
            <button
              type="button"
              className="eng-btn eng-btn--primary"
              onClick={runPipeline}
              disabled={isRunning}
            >
              <Play size={14} />
              <span>{isRunning ? "Running Pipeline..." : "Run Pipeline"}</span>
            </button>

            <button
              type="button"
              className="eng-btn"
              onClick={resetPipeline}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>

            <label className="cicd-mode-toggle">
              <input
                type="checkbox"
                checked={simulateFailure}
                disabled={isRunning}
                onChange={(e) => setSimulateFailure(e.target.checked)}
              />
              <span>Inject Security Gate Failure (Stage 05)</span>
            </label>
          </div>

          <div className="cicd-progress-wrap">
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.74rem",
                color: runOutcome === "failed" ? "#EF4444" : "#94A3B8",
              }}
            >
              {runOutcome === "failed" ? "HALTED" : `PROGRESS ${progressPct}%`}
            </span>
            <div className="cicd-progress-bar">
              <div
                className={`cicd-progress-fill ${runOutcome === "failed" ? "cicd-progress-fill--failed" : ""}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* 10-Stage Interactive Pipeline Track */}
        <div className="cicd-track-desktop">
          <div className="cicd-stage-grid">
            {STAGES.map((stage, idx) => {
              const st = statuses[idx];
              return (
                <button
                  type="button"
                  key={stage.id}
                  onClick={() => setSelectedStageIdx(idx)}
                  className={`cicd-stage-node cicd-stage-node--${st} ${
                    selectedStageIdx === idx ? "cicd-stage-node--selected" : ""
                  }`}
                >
                  <div className="cicd-stage-top">
                    <span className="cicd-stage-num">
                      STAGE {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className={`cicd-stage-status cicd-stage-status--${st}`}>
                      {st}
                    </span>
                  </div>
                  <h3 className="cicd-stage-title">{stage.title}</h3>
                  <div className="cicd-stage-tools">{stage.tools}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Terminal Logs & Stage Inspector */}
        <div className="cicd-console-grid">
          <div className="eng-terminal">
            <div className="eng-terminal-bar">
              <div className="eng-terminal-dots">
                <span className="eng-terminal-dot eng-terminal-dot--red" />
                <span className="eng-terminal-dot eng-terminal-dot--amber" />
                <span className="eng-terminal-dot eng-terminal-dot--green" />
              </div>
              <span>jenkins-build-418.log</span>
              <Terminal size={13} />
            </div>
            <div className="cicd-log-stream" ref={logContainerRef}>
              {logs.map((line, i) => (
                <div key={i} className="cicd-log-line">
                  <span className="cicd-log-time">{line.time}</span>
                  <span className={`cicd-log-level--${line.level}`}>{line.text}</span>
                </div>
              ))}
            </div>
          </div>

          <aside className="cicd-inspector" aria-label="Selected pipeline stage details">
            <div>
              <div className="eng-terminal-bar">
                <span>Stage {String(selectedStageIdx + 1).padStart(2, "0")} Details</span>
                <span style={{ color: "#38BDF8" }}>{inspectedStatus.toUpperCase()}</span>
              </div>
              <div className="cicd-inspector-body">
                <h3 style={{ fontSize: "1.1rem", fontWeight: 600, margin: "0 0 0.4rem" }}>
                  {inspectedStage.title}
                </h3>
                <p style={{ fontSize: "0.86rem", color: "#94A3B8", margin: "0 0 1rem" }}>
                  {inspectedStage.summary}
                </p>

                <div className="cicd-inspector-row">
                  <span style={{ color: "var(--text-dim)" }}>Toolchain</span>
                  <span>{inspectedStage.tools}</span>
                </div>
                <div className="cicd-inspector-row">
                  <span style={{ color: "var(--text-dim)" }}>Output Artifact</span>
                  <span style={{ color: "#38BDF8" }}>{inspectedStage.artifact}</span>
                </div>
                <div className="cicd-inspector-row">
                  <span style={{ color: "var(--text-dim)" }}>Simulated Duration</span>
                  <span>{inspectedStage.duration}</span>
                </div>
              </div>
            </div>
            <div
              style={{
                padding: "0.75rem 1.15rem",
                borderTop: "1px solid var(--line-hairline)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.7rem",
                color: "var(--text-dim)",
              }}
            >
              Client-side simulation modeled on enterprise CI/CD pipelines (not connected to live infrastructure).
            </div>
          </aside>
        </div>

        {/* Final Pipeline Verdict Banner */}
        {runOutcome === "success" && (
          <div className="cicd-final-banner" role="status">
            <div className="cicd-final-cell">
              <CheckCircle2 size={16} />
              <span>BUILD SUCCESSFUL</span>
            </div>
            <div className="cicd-final-cell">
              <ShieldCheck size={16} />
              <span>QUALITY GATE PASSED</span>
            </div>
            <div className="cicd-final-cell">
              <ShieldCheck size={16} />
              <span>SECURITY SCAN PASSED</span>
            </div>
            <div className="cicd-final-cell">
              <CheckCircle2 size={16} />
              <span>DEPLOYMENT SUCCESSFUL</span>
            </div>
          </div>
        )}

        {runOutcome === "failed" && (
          <div className="cicd-final-banner cicd-final-banner--failed" role="status">
            <div className="cicd-final-cell">
              <CheckCircle2 size={16} color="#22C55E" />
              <span style={{ color: "#22C55E" }}>BUILD COMPLETED</span>
            </div>
            <div className="cicd-final-cell">
              <CheckCircle2 size={16} color="#22C55E" />
              <span style={{ color: "#22C55E" }}>QUALITY GATE PASSED</span>
            </div>
            <div className="cicd-final-cell">
              <AlertTriangle size={16} />
              <span>SECURITY SCAN FAILED</span>
            </div>
            <div className="cicd-final-cell">
              <AlertTriangle size={16} />
              <span>DEPLOYMENT BLOCKED</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default CicdSimulator;
