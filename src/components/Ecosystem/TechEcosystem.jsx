import { useState } from "react";
import "./Ecosystem.css";

const DOMAINS = [
  {
    id: "vcs",
    label: "Version Control",
    x: 110,
    y: 80,
    color: "#38BDF8",
    tools: ["Git", "GitHub", "GitLab"],
    role: "Source of truth for application code, infrastructure playbooks, and declarative GitOps manifests.",
    connectsTo: ["cicd", "config", "gitops"],
  },
  {
    id: "cicd",
    label: "CI/CD",
    x: 310,
    y: 80,
    color: "#38BDF8",
    tools: ["Jenkins", "GitHub Actions", "GitLab CI", "Maven", "JFrog Artifactory"],
    role: "Automated build, test, and artifact promotion orchestration across unified delivery pipelines.",
    connectsTo: ["devsecops", "containers", "db", "config"],
  },
  {
    id: "devsecops",
    label: "DevSecOps",
    x: 520,
    y: 80,
    color: "#8B5CF6",
    tools: ["SonarQube", "Fortify", "Black Duck", "Bandit", "Docker Scout", "Authentik"],
    role: "Automated SAST, SCA, dependency vulnerability gates, and code quality checks before release.",
    connectsTo: ["containers", "cicd"],
  },
  {
    id: "containers",
    label: "Containers",
    x: 110,
    y: 215,
    color: "#38BDF8",
    tools: ["Docker", "Portainer"],
    role: "Immutable multi-stage container builds ensuring parity from local development to production.",
    connectsTo: ["orchestration", "gitops"],
  },
  {
    id: "gitops",
    label: "GitOps",
    x: 310,
    y: 215,
    color: "#22C55E",
    tools: ["Argo CD", "Helm"],
    role: "Declarative Helm chart releases continuously reconciled into Kubernetes by Argo CD.",
    connectsTo: ["orchestration"],
  },
  {
    id: "orchestration",
    label: "Orchestration",
    x: 520,
    y: 215,
    color: "#22C55E",
    tools: ["Kubernetes"],
    role: "Self-healing container scheduling, rolling deployments, Ingress routing, and HPA autoscaling.",
    connectsTo: ["monitoring", "cloud"],
  },
  {
    id: "config",
    label: "Config Mgmt",
    x: 110,
    y: 350,
    color: "#F59E0B",
    tools: ["Ansible", "Molecule", "Semaphore"],
    role: "Idempotent playbook execution for server hardening, provisioning, and deployment automation.",
    connectsTo: ["cloud", "db"],
  },
  {
    id: "cloud",
    label: "Cloud & Infra",
    x: 310,
    y: 350,
    color: "#38BDF8",
    tools: ["AWS", "Terraform", "Packer", "Vagrant", "Linux", "Windows", "Nginx", "Tomcat", "IIS"],
    role: "Reproducible cloud, VM, and web-server runtime topologies across hybrid environments.",
    connectsTo: ["monitoring"],
  },
  {
    id: "monitoring",
    label: "Monitoring",
    x: 520,
    y: 350,
    color: "#22C55E",
    tools: ["Prometheus", "Grafana"],
    role: "Time-series metrics scraping, host telemetry, alert routing, and operational dashboards.",
    connectsTo: [],
  },
  {
    id: "db",
    label: "Databases",
    x: 210,
    y: 445,
    color: "#8B5CF6",
    tools: ["Flyway"],
    role: "Automated, versioned SQL schema migrations integrated directly into release pipelines.",
    connectsTo: ["cloud"],
  },
  {
    id: "scripting",
    label: "Scripting & Docs",
    x: 430,
    y: 445,
    color: "#94A3B8",
    tools: ["Shell Scripting (Bash)", "PowerShell", "Python", "Groovy", "JavaScript", "YAML", "Markdown", "Sphinx"],
    role: "Pipeline shared libraries, operational CLI tooling, automation glue, and technical documentation.",
    connectsTo: ["cicd", "config"],
  },
];

const EDGES = DOMAINS.flatMap((d) =>
  d.connectsTo.map((targetId) => ({
    from: d.id,
    to: targetId,
  }))
);

const TechEcosystem = () => {
  const [activeDomainId, setActiveDomainId] = useState("cicd");
  const [hoveredTool, setHoveredTool] = useState(null);

  const activeDomain = DOMAINS.find((d) => d.id === activeDomainId) || DOMAINS[0];

  const isConnected = (domainId) => {
    if (domainId === activeDomainId) return true;
    return EDGES.some(
      (e) =>
        (e.from === activeDomainId && e.to === domainId) ||
        (e.to === activeDomainId && e.from === domainId)
    );
  };

  return (
    <section
      className="eng-section eng-section--surface"
      id="technologies"
      aria-labelledby="tech-heading"
    >
      {/* Backwards-compatible anchor for #skills */}
      <span id="skills" aria-hidden="true" />
      <div className="eng-shell">
        <div className="eng-section-header">
          <div className="eng-section-meta">
            <span className="eng-section-index">10 ·</span>
            <span>Technologies</span>
          </div>
          <h2 id="tech-heading" className="eng-section-title">
            Tools That Work Together.
          </h2>
          <p className="eng-section-subtitle">
            Good DevOps is about how tools connect. Select any domain below to explore
            how version control, CI/CD, security, containers, cloud, and monitoring fit
            into the delivery flow.
          </p>
        </div>

        <div className="eco-domain-bar" role="tablist" aria-label="Technology domains">
          {DOMAINS.map((domain) => (
            <button
              type="button"
              key={domain.id}
              role="tab"
              aria-selected={activeDomainId === domain.id}
              className={`eco-domain-btn ${
                activeDomainId === domain.id ? "eco-domain-btn--active" : ""
              }`}
              onClick={() => {
                setActiveDomainId(domain.id);
                setHoveredTool(null);
              }}
            >
              {domain.label}
            </button>
          ))}
        </div>

        <div className="eco-layout">
          {/* Interactive SVG Constellation */}
          <div className="eco-canvas">
            <svg
              viewBox="0 0 640 500"
              className="eco-svg"
              role="img"
              aria-label="Interactive DevOps technical ecosystem graph"
            >
              {/* Edges */}
              {EDGES.map((edge) => {
                const fromNode = DOMAINS.find((d) => d.id === edge.from);
                const toNode = DOMAINS.find((d) => d.id === edge.to);
                if (!fromNode || !toNode) return null;
                const active =
                  edge.from === activeDomainId || edge.to === activeDomainId;

                return (
                  <line
                    key={`${edge.from}-${edge.to}`}
                    x1={fromNode.x}
                    y1={fromNode.y}
                    x2={toNode.x}
                    y2={toNode.y}
                    stroke={active ? "#38BDF8" : "rgba(148, 163, 184, 0.16)"}
                    strokeWidth={active ? "1.8" : "1"}
                    strokeDasharray={active ? "5 3" : undefined}
                  />
                );
              })}

              {/* Nodes */}
              {DOMAINS.map((node) => {
                const selected = node.id === activeDomainId;
                const related = isConnected(node.id);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => {
                      setActiveDomainId(node.id);
                      setHoveredTool(null);
                    }}
                    style={{ cursor: "pointer" }}
                  >
                    <rect
                      x="-74"
                      y="-24"
                      width="148"
                      height="48"
                      rx="3"
                      fill={selected ? "#111C33" : "#0B101B"}
                      stroke={
                        selected
                          ? node.color
                          : related
                          ? "rgba(56, 189, 248, 0.45)"
                          : "rgba(148, 163, 184, 0.2)"
                      }
                      strokeWidth={selected ? "1.8" : "1"}
                      opacity={related ? 1 : 0.45}
                    />
                    <circle
                      cx="-58"
                      cy="-7"
                      r="3.2"
                      fill={node.color}
                    />
                    <text
                      x="-48"
                      y="-3"
                      fill="#F1F5F9"
                      fontSize="11"
                      fontWeight="600"
                      fontFamily="Inter, sans-serif"
                    >
                      {node.label}
                    </text>
                    <text
                      x="-58"
                      y="13"
                      fill="#94A3B8"
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.tools.slice(0, 2).join(" · ")}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Domain Architectural Inspector */}
          <aside className="eco-inspector" aria-live="polite">
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.7rem",
                letterSpacing: "0.12em",
                color: activeDomain.color,
                marginBottom: "0.4rem",
              }}
            >
              Domain · {activeDomain.label}
            </div>

            <h3 style={{ fontSize: "1.25rem", fontWeight: 700, margin: "0 0 0.5rem" }}>
              {activeDomain.label}
            </h3>

            <p style={{ fontSize: "0.9rem", color: "#94A3B8", margin: 0 }}>
              {activeDomain.role}
            </p>

            <div className="eco-tool-list">
              {activeDomain.tools.map((tool) => (
                <button
                  type="button"
                  key={tool}
                  className={`eco-tool-chip ${hoveredTool === tool ? "eco-tool-chip--active" : ""}`}
                  onMouseEnter={() => setHoveredTool(tool)}
                  onClick={() => setHoveredTool(tool)}
                >
                  {tool}
                </button>
              ))}
            </div>

            <div
              style={{
                borderTop: "1px solid var(--line-hairline)",
                paddingTop: "0.85rem",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.68rem",
                  color: "#64748B",
                  marginBottom: "0.45rem",
                }}
              >
                PIPELINE INTERACTIONS
              </div>
              {EDGES.filter(
                (e) => e.from === activeDomainId || e.to === activeDomainId
              ).map((e) => {
                const peerId = e.from === activeDomainId ? e.to : e.from;
                const peer = DOMAINS.find((d) => d.id === peerId);
                if (!peer) return null;
                return (
                  <div className="eco-conn-row" key={`${e.from}-${e.to}`}>
                    <span>{e.from === activeDomainId ? "Feeds into →" : "Triggered by ←"}</span>
                    <span style={{ color: "#38BDF8" }}>{peer.label}</span>
                  </div>
                );
              })}
              {hoveredTool && (
                <div
                  style={{
                    marginTop: "0.85rem",
                    padding: "0.6rem 0.75rem",
                    background: "rgba(56, 189, 248, 0.06)",
                    border: "1px solid rgba(56, 189, 248, 0.25)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.73rem",
                    color: "#F1F5F9",
                  }}
                >
                  Active focus: <strong style={{ color: "#38BDF8" }}>{hoveredTool}</strong>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default TechEcosystem;
