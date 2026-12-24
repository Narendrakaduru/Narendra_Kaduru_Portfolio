import { useEffect, useRef, useState } from "react";
import { Lock, Play, ShieldAlert, ShieldCheck } from "lucide-react";
import "./Engineering.css";

const SECURITY_STAGES = [
  {
    id: "sast",
    name: "Static Application Security Testing",
    tool: "Fortify SAST",
    detail: "Scans source AST for injection, XSS, and insecure cryptographic patterns.",
  },
  {
    id: "sca",
    name: "Software Composition Analysis",
    tool: "Black Duck SCA",
    detail: "Inventories open-source libraries, transitive dependencies, and license compliance.",
  },
  {
    id: "vuln",
    name: "Dependency Vulnerability Scanning",
    tool: "Black Duck / CVE Feed",
    detail: "Cross-references SBOM components against known CVEs and exploitability scores.",
  },
  {
    id: "quality",
    name: "Code Quality Analysis",
    tool: "SonarQube",
    detail: "Enforces reliability ratings, security hotspots, and test coverage thresholds.",
  },
  {
    id: "policy",
    name: "Security Policy Validation",
    tool: "Quality & Security Gate",
    detail: "Evaluates 0 Critical / 0 High policy rules before artifact promotion.",
  },
  {
    id: "approval",
    name: "Release Approval",
    tool: "Artifact Promotion Gate",
    detail: "Permits signed artifact promotion to Helm / Argo CD only when all checks pass.",
  },
];

const SCENARIOS = {
  blocked: {
    label: "Critical Vulnerability Detected",
    severities: { critical: 1, high: 2, medium: 4, low: 7 },
    stopAt: 4,
    report: [
      "[FORTIFY] Scanned 318 source files — 0 Critical SAST findings.",
      "[BLACKDUCK] Detected CVE-2024-38816 (CRITICAL) in transitive library.",
      "[SONARQUBE] Quality Gate: PASSED (Coverage 88.4%, 0 Bugs).",
      "[POLICY] Rule 'max_critical_cve == 0' violated.",
      "[GATE] RELEASE BLOCKED — Artifact promotion denied until remediation.",
    ],
  },
  approved: {
    label: "Clean Validation (Release Approved)",
    severities: { critical: 0, high: 0, medium: 2, low: 5 },
    stopAt: 5,
    report: [
      "[FORTIFY] Scanned 318 source files — 0 Critical / 0 High findings.",
      "[BLACKDUCK] 148 dependencies verified — 0 Critical / 0 High CVEs.",
      "[SONARQUBE] Quality Gate: PASSED (Coverage 88.4%, Security Rating A).",
      "[POLICY] All enterprise DevSecOps policy rules satisfied.",
      "[GATE] RELEASE APPROVED — Artifact signed and promoted to deployment.",
    ],
  },
};

const DevSecOpsGate = () => {
  const [scenarioKey, setScenarioKey] = useState("blocked");
  const [activeStep, setActiveStep] = useState(4);
  const [isScanning, setIsScanning] = useState(false);
  const timerRef = useRef([]);

  const clearAll = () => {
    timerRef.current.forEach((t) => clearTimeout(t));
    timerRef.current = [];
  };

  useEffect(() => () => clearAll(), []);

  const runGateSimulation = (targetKey = scenarioKey) => {
    clearAll();
    setScenarioKey(targetKey);
    setIsScanning(true);
    setActiveStep(0);

    const target = SCENARIOS[targetKey];
    for (let i = 0; i <= target.stopAt; i += 1) {
      const id = setTimeout(() => {
        setActiveStep(i);
        if (i === target.stopAt) {
          setIsScanning(false);
        }
      }, i * 420);
      timerRef.current.push(id);
    }
  };

  const scenario = SCENARIOS[scenarioKey];
  const isBlocked = scenarioKey === "blocked" && !isScanning && activeStep >= 4;
  const isApproved = scenarioKey === "approved" && !isScanning && activeStep >= 5;

  return (
    <section
      className="eng-section eng-section--surface"
      id="devsecops"
      aria-labelledby="devsecops-heading"
    >
      <div className="eng-shell">
        <div className="eng-section-header">
          <div className="eng-section-meta">
            <span className="eng-section-index">04 ·</span>
            <span>DevSecOps</span>
            <span className="eng-sim-badge">Interactive Policy Gate</span>
          </div>
          <h2 id="devsecops-heading" className="eng-section-title">
            Shift Security Left.
          </h2>
          <p className="eng-section-subtitle">
            Security belongs inside the delivery pipeline, not after deployment.
            Switch between a critical vulnerability block and a clean release to see
            how automated gates protect production.
          </p>
        </div>

        <div className="cicd-controls-bar">
          <div className="cicd-controls-left">
            <button
              type="button"
              className={`eng-btn ${scenarioKey === "blocked" ? "eng-btn--primary" : ""}`}
              onClick={() => runGateSimulation("blocked")}
              disabled={isScanning}
            >
              <ShieldAlert size={14} />
              <span>Test Critical Block</span>
            </button>

            <button
              type="button"
              className={`eng-btn ${scenarioKey === "approved" ? "eng-btn--green" : ""}`}
              onClick={() => runGateSimulation("approved")}
              disabled={isScanning}
            >
              <ShieldCheck size={14} />
              <span>Test Clean Approval</span>
            </button>

            <button
              type="button"
              className="eng-btn"
              onClick={() => runGateSimulation(scenarioKey)}
              disabled={isScanning}
            >
              <Play size={14} />
              <span>{isScanning ? "Scanning..." : "Re-run Gate"}</span>
            </button>
          </div>

          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.75rem",
              color: isBlocked ? "#a52a1f" : isApproved ? "#2f6b45" : "#a14224",
            }}
          >
            MODE: {scenario.label.toUpperCase()}
          </span>
        </div>

        <div className="sec-layout">
          {/* Security Stages */}
          <div className="sec-pipeline">
            {SECURITY_STAGES.map((stage, idx) => {
              const isCurrent = isScanning && activeStep === idx;
              const isBlockedHere = isBlocked && idx >= 4;
              const isPassed =
                !isBlockedHere && (idx < activeStep || (isApproved && idx <= 5));

              const rowClass = isCurrent
                ? "sec-stage-row--scanning"
                : isBlockedHere
                ? "sec-stage-row--blocked"
                : isPassed
                ? "sec-stage-row--passed"
                : "";

              const badgeText = isCurrent
                ? "SCANNING"
                : isBlockedHere
                ? idx === 4
                  ? "POLICY BLOCKED"
                  : "DENIED"
                : isPassed
                ? "PASSED"
                : "PENDING";

              const badgeColor = isCurrent
                ? "#a14224"
                : isBlockedHere
                ? "#a52a1f"
                : isPassed
                ? "#2f6b45"
                : "var(--text-dim)";

              return (
                <div className={`sec-stage-row ${rowClass}`} key={stage.id}>
                  <span className="sec-stage-idx">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="sec-stage-name">{stage.name}</h3>
                    <div className="sec-stage-tool">
                      {stage.tool} — {stage.detail}
                    </div>
                  </div>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      color: badgeColor,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {badgeText}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Gate Status, Severity Indicators & Report */}
          <div className="sec-gate-panel">
            <div
              className={`sec-gate-status ${
                isBlocked
                  ? "sec-gate-status--blocked"
                  : isApproved
                  ? "sec-gate-status--approved"
                  : ""
              }`}
            >
              {isBlocked ? (
                <Lock size={22} color="#a52a1f" />
              ) : (
                <ShieldCheck size={22} color={isApproved ? "#2f6b45" : "#a14224"} />
              )}
              <div>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.76rem",
                    fontWeight: 700,
                    color: isBlocked ? "#a52a1f" : isApproved ? "#2f6b45" : "#a14224",
                  }}
                >
                  {isScanning
                    ? "EVALUATING SECURITY POLICY..."
                    : isBlocked
                    ? "RELEASE GATE: BLOCKED"
                    : "RELEASE GATE: APPROVED"}
                </div>
                <div style={{ fontSize: "0.82rem", color: "#6b645a" }}>
                  {isBlocked
                    ? "Critical vulnerability detected in dependency tree. Deployment prevented."
                    : isApproved
                    ? "SonarQube, Fortify, and Black Duck checks satisfied. Promotion unlocked."
                    : "Running static, composition, and quality checks..."}
                </div>
              </div>
            </div>

            <div className="sec-severity-grid">
              <div className="sec-severity-cell">
                <span
                  className="sec-severity-count"
                  style={{ color: scenario.severities.critical > 0 ? "#a52a1f" : "#2f6b45" }}
                >
                  {scenario.severities.critical}
                </span>
                <span className="sec-severity-label">CRITICAL</span>
              </div>
              <div className="sec-severity-cell">
                <span
                  className="sec-severity-count"
                  style={{ color: scenario.severities.high > 0 ? "#85510f" : "#2f6b45" }}
                >
                  {scenario.severities.high}
                </span>
                <span className="sec-severity-label">HIGH</span>
              </div>
              <div className="sec-severity-cell">
                <span className="sec-severity-count" style={{ color: "#a14224" }}>
                  {scenario.severities.medium}
                </span>
                <span className="sec-severity-label">MEDIUM</span>
              </div>
              <div className="sec-severity-cell">
                <span className="sec-severity-count" style={{ color: "#6b645a" }}>
                  {scenario.severities.low}
                </span>
                <span className="sec-severity-label">LOW</span>
              </div>
            </div>

            <div className="eng-terminal">
              <div className="eng-terminal-bar">
                <span>security-gate-summary.json</span>
                <span>SonarQube · Fortify · Black Duck</span>
              </div>
              <div className="eng-terminal-body" style={{ fontSize: "0.75rem" }}>
                {scenario.report.map((line, i) => (
                  <div
                    key={i}
                    style={{
                      color:
                        line.includes("BLOCKED") || line.includes("CRITICAL")
                          ? "#a52a1f"
                          : line.includes("APPROVED") || line.includes("PASSED")
                          ? "#2f6b45"
                          : "#3f3a33",
                      marginBottom: "0.25rem",
                    }}
                  >
                    {line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DevSecOpsGate;
