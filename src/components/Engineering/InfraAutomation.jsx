import { useEffect, useRef, useState } from "react";
import { Play, ServerCog } from "lucide-react";
import "./InfraViz.css";

const TARGET_HOSTS = [
  { name: "app-srv-01", role: "Application Node", tasks: "Java 21 · Tomcat · Agent" },
  { name: "web-srv-02", role: "Reverse Proxy", tasks: "Nginx · TLS · Firewall" },
  { name: "db-srv-03", role: "Migration Host", tasks: "Flyway CLI · Vault Auth" },
];

const PLAYBOOK_STEPS = [
  "[JENKINS] Triggered job infra-deploy #109 from branch main (commit 4e91c0a)",
  "[ANSIBLE] Inventory discovery (inventory/hosts.ini) — 3 hosts matched",
  "[VAULT]   Decrypted group_vars/prod/vault.yml using Jenkins credential",
  "PLAY [Configure Production Infrastructure] *************************************",
  "TASK [Gathering Facts] *********************************************************",
  "ok: [app-srv-01]",
  "ok: [web-srv-02]",
  "ok: [db-srv-03]",
  "TASK [common : enforce baseline packages & harden SSH] *************************",
  "changed: [app-srv-01]",
  "ok: [web-srv-02]",
  "ok: [db-srv-03]",
  "TASK [web : configure Nginx TLS reverse proxy & firewall rules] ****************",
  "changed: [web-srv-02]",
  "TASK [app : deploy service artifact & validate Java 21 runtime] ****************",
  "changed: [app-srv-01]",
  "TASK [db : verify Flyway migration status against target schema] ***************",
  "ok: [db-srv-03]",
  "RUNNING HANDLER [web : reload nginx service] ***********************************",
  "changed: [web-srv-02]",
  "TASK [verify : probe health endpoints across provisioned nodes] ****************",
  "ok: [app-srv-01] => {\"status\": 200, \"health\": \"UP\"}",
  "ok: [web-srv-02] => {\"status\": 200, \"tls\": \"valid\"}",
  "PLAY RECAP *********************************************************************",
  "app-srv-01  : ok=6  changed=2  unreachable=0  failed=0  skipped=0",
  "web-srv-02  : ok=6  changed=2  unreachable=0  failed=0  skipped=0",
  "db-srv-03   : ok=4  changed=0  unreachable=0  failed=0  skipped=0",
];

function getLineColor(line) {
  if (line.startsWith("PLAY ") || line.startsWith("TASK ") || line.startsWith("RUNNING HANDLER")) {
    return "#a14224";
  }
  if (line.startsWith("changed:")) {
    return "#85510f";
  }
  if (line.startsWith("ok:") || line.includes("failed=0")) {
    return "#2f6b45";
  }
  if (line.startsWith("[JENKINS]") || line.startsWith("[ANSIBLE]") || line.startsWith("[VAULT]")) {
    return "#6b645a";
  }
  return "#3f3a33";
}

const InfraAutomation = () => {
  const [step, setStep] = useState(PLAYBOOK_STEPS.length - 1);
  const [running, setRunning] = useState(false);
  const timersRef = useRef([]);
  const logBodyRef = useRef(null);

  const clearAll = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => () => clearAll(), []);

  useEffect(() => {
    if (logBodyRef.current) {
      logBodyRef.current.scrollTop = logBodyRef.current.scrollHeight;
    }
  }, [step]);

  const runPlaybook = () => {
    clearAll();
    setRunning(true);
    setStep(0);

    PLAYBOOK_STEPS.forEach((_, idx) => {
      if (idx === 0) return;
      const t = setTimeout(() => {
        setStep(idx);
        if (idx === PLAYBOOK_STEPS.length - 1) {
          setRunning(false);
        }
      }, idx * 210);
      timersRef.current.push(t);
    });
  };

  const finalIdx = PLAYBOOK_STEPS.length - 1;
  const isComplete = step >= finalIdx;

  return (
    <section
      className="eng-section eng-section--void"
      id="automation"
      aria-labelledby="infra-heading"
    >
      <div className="eng-shell">
        <div className="eng-section-header">
          <div className="eng-section-meta">
            <span className="eng-section-index">07 ·</span>
            <span>Infrastructure Automation</span>
            <span className="eng-sim-badge">Interactive Playbook Demo</span>
          </div>
          <h2 id="infra-heading" className="eng-section-title">
            Infrastructure Should Be Reproducible.
          </h2>
          <p className="eng-section-subtitle">
            Version-controlled Ansible roles triggered from Jenkins keep Linux and
            Windows servers consistent, hardened, and ready without manual setup.
          </p>
        </div>

        <div className="cicd-controls-bar">
          <div className="cicd-controls-left">
            <button
              type="button"
              className="eng-btn eng-btn--primary"
              onClick={runPlaybook}
              disabled={running}
            >
              <Play size={14} />
              <span>{running ? "Executing Playbook..." : "Run Ansible Playbook"}</span>
            </button>
          </div>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.74rem", color: running ? "#a14224" : "#2f6b45" }}>
            {running ? "JENKINS -> ANSIBLE RUNNING" : "PLAY RECAP: IDEMPOTENT & VALIDATED"}
          </span>
        </div>

        <div className="ansible-flow">
          {/* Left: Workflow Chain + Target Hosts */}
          <div>
            <div className="k8s-plane-box" style={{ marginBottom: "1rem" }}>
              <div className="k8s-plane-title">
                <span>Execution Chain</span>
                <span style={{ color: "#a14224" }}>JENKINS + ANSIBLE</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", fontFamily: "var(--font-mono)", fontSize: "0.75rem" }}>
                <span className="k8s-chip k8s-chip--active">Git Repository</span>
                <span style={{ color: "var(--text-dim)" }}>→</span>
                <span className="k8s-chip k8s-chip--active">Jenkins Trigger</span>
                <span style={{ color: "var(--text-dim)" }}>→</span>
                <span className="k8s-chip k8s-chip--active">Ansible Playbook</span>
                <span style={{ color: "var(--text-dim)" }}>→</span>
                <span className="k8s-chip" style={{ borderColor: isComplete ? "#2f6b45" : undefined, color: isComplete ? "#2f6b45" : undefined }}>
                  Config Applied
                </span>
              </div>
            </div>

            <div className="ansible-targets-grid">
              {TARGET_HOSTS.map((host) => {
                const isOk = isComplete;
                const isExecuting = running && step >= 4 && !isComplete;
                return (
                  <div
                    key={host.name}
                    className={`ansible-host ${
                      isExecuting
                        ? "ansible-host--running"
                        : isOk
                        ? "ansible-host--ok"
                        : ""
                    }`}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                      <span style={{ color: "#191714", fontWeight: 600 }}>{host.name}</span>
                      <ServerCog size={14} color={isOk ? "#2f6b45" : "#a14224"} />
                    </div>
                    <div style={{ color: "#6b645a", marginBottom: "0.35rem" }}>{host.role}</div>
                    <div style={{ color: "var(--text-dim)", fontSize: "0.66rem", marginBottom: "0.55rem" }}>
                      {host.tasks}
                    </div>
                    <div style={{ color: isOk ? "#2f6b45" : "#a14224" }}>
                      {isExecuting ? "TASK: CHANGED" : isOk ? "STATE: APPLIED" : "DISCOVERED"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Playbook Terminal Output */}
          <div className="eng-terminal">
            <div className="eng-terminal-bar">
              <span>ansible-playbook-run.log</span>
              <span>Idempotent</span>
            </div>
            <div
              ref={logBodyRef}
              className="eng-terminal-body"
              style={{ fontSize: "0.73rem", maxHeight: "340px", overflowY: "auto" }}
            >
              <div style={{ color: "#a14224", marginBottom: "0.5rem" }}>
                $ ansible-playbook -i inventory/hosts.ini site.yml --diff
              </div>
              {PLAYBOOK_STEPS.slice(0, step + 1).map((line, i) => (
                <div
                  key={i}
                  style={{
                    color: getLineColor(line),
                    marginBottom: "0.22rem",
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

export default InfraAutomation;
