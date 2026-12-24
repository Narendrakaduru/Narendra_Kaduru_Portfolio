import { useEffect, useRef, useState } from "react";
import { motion as Motion, useInView } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Pause, Play } from "lucide-react";
import "./Philosophy.css";

gsap.registerPlugin(ScrollTrigger);

const PILLARS = [
  {
    index: "01",
    short: "Automate",
    phrase: "Automate Everything.",
    tag: "CI/CD & IaC",
    summary:
      "Every manual deployment step is a future incident waiting to happen. From builds and database migrations to server provisioning, repeatable automation eliminates human variance.",
    stack: "Jenkins · Ansible · Flyway · Terraform",
    outcome: "Repeatable builds & zero-drift environments",
  },
  {
    index: "02",
    short: "Secure",
    phrase: "Secure Every Release.",
    tag: "DevSecOps Gates",
    summary:
      "Security checks belong inside the commit pipeline rather than in a post-release audit. Static analysis, dependency scanning, and quality gates stop vulnerable artifacts early.",
    stack: "SonarQube · Fortify · Black Duck · Bandit",
    outcome: "Issues caught at build time before promotion",
  },
  {
    index: "03",
    short: "Deploy",
    phrase: "Deploy with Confidence.",
    tag: "GitOps & Rollbacks",
    summary:
      "When Git is the single source of truth and releases are packaged declaratively with Helm, promotions and rollbacks become predictable, auditable engineering operations.",
    stack: "Argo CD · Helm · Docker · Git",
    outcome: "Consistent sync state & fast recovery",
  },
  {
    index: "04",
    short: "Observe",
    phrase: "Observe What Matters.",
    tag: "Metrics & Alerts",
    summary:
      "Shipping code is half the job. Host telemetry, container health, latency percentiles, and actionable alerts reveal system behavior before customers notice degradation.",
    stack: "Prometheus · Grafana · Node Exporter",
    outcome: "Clear operational visibility across layers",
  },
  {
    index: "05",
    short: "Scale",
    phrase: "Scale Without Complexity.",
    tag: "Kubernetes",
    summary:
      "Resilient systems grow gracefully under load without brittle scripts. Clean Kubernetes abstractions, health probes, and autoscaling keep workloads balanced and self-healing.",
    stack: "Kubernetes · HPA · Ingress · Docker",
    outcome: "Self-healing workloads under real traffic",
  },
];

const TERMS = [
  "Immutable Artifacts",
  "Declarative Infrastructure",
  "Shift-Left Security",
  "Zero-Downtime Rollouts",
  "Git as Source of Truth",
  "Idempotent Playbooks",
  "Continuous Observability",
];

function PillarDiagram({ index }) {
  return (
    <svg
      viewBox="0 0 360 110"
      className="philosophy-diagram-svg"
      role="img"
      aria-label={`Visual diagram for principle ${index}`}
    >
      <defs>
        <linearGradient id="philGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#a14224" />
          <stop offset="100%" stopColor="#2f6b45" />
        </linearGradient>
      </defs>

      {/* Subtle architectural baseline */}
      <line x1="16" y1="55" x2="344" y2="55" stroke="rgba(25,23,20,0.16)" strokeWidth="1" strokeDasharray="4 4" />

      {index === 0 && (
        <g>
          {["Commit", "Build", "Playbook", "Provisioned"].map((label, i) => {
            const x = 36 + i * 94;
            return (
              <g key={label} transform={`translate(${x}, 55)`}>
                <rect x="-34" y="-18" width="68" height="36" rx="3" fill="#fffdf8" stroke={i === 3 ? "#2f6b45" : "#a14224"} strokeWidth="1.2" />
                <text x="0" y="4" textAnchor="middle" fill="#191714" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                  {label}
                </text>
              </g>
            );
          })}
          <circle cx="83" cy="55" r="3" fill="#a14224" />
          <circle cx="177" cy="55" r="3" fill="#a14224" />
          <circle cx="271" cy="55" r="3" fill="#2f6b45" />
        </g>
      )}

      {index === 1 && (
        <g>
          <rect x="24" y="37" width="76" height="36" rx="3" fill="#fffdf8" stroke="#a14224" strokeWidth="1.2" />
          <text x="62" y="59" textAnchor="middle" fill="#191714" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Source</text>

          <polygon points="180,21 212,35 212,68 180,90 148,68 148,35" fill="#f6f1e8" stroke="#a14224" strokeWidth="1.5" />
          <text x="180" y="53" textAnchor="middle" fill="#191714" fontSize="8.5" fontFamily="JetBrains Mono, monospace">SAST/SCA</text>
          <text x="180" y="65" textAnchor="middle" fill="#2f6b45" fontSize="8" fontFamily="JetBrains Mono, monospace">GATE PASS</text>

          <rect x="260" y="37" width="76" height="36" rx="3" fill="#fffdf8" stroke="#2f6b45" strokeWidth="1.2" />
          <text x="298" y="59" textAnchor="middle" fill="#2f6b45" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Verified</text>
        </g>
      )}

      {index === 2 && (
        <g>
          <rect x="22" y="35" width="84" height="40" rx="3" fill="#fffdf8" stroke="#a14224" strokeWidth="1.2" />
          <text x="64" y="53" textAnchor="middle" fill="#191714" fontSize="9" fontFamily="JetBrains Mono, monospace">Git State</text>
          <text x="64" y="65" textAnchor="middle" fill="#a14224" fontSize="8" fontFamily="JetBrains Mono, monospace">rev 8f4a21c</text>

          <circle cx="180" cy="55" r="26" fill="#fffdf8" stroke="url(#philGrad)" strokeWidth="1.6" />
          <text x="180" y="58" textAnchor="middle" fill="#191714" fontSize="9" fontFamily="JetBrains Mono, monospace">Argo CD</text>

          <rect x="254" y="35" width="84" height="40" rx="3" fill="#fffdf8" stroke="#2f6b45" strokeWidth="1.2" />
          <text x="296" y="53" textAnchor="middle" fill="#191714" fontSize="9" fontFamily="JetBrains Mono, monospace">Cluster</text>
          <text x="296" y="65" textAnchor="middle" fill="#2f6b45" fontSize="8" fontFamily="JetBrains Mono, monospace">Synced</text>
        </g>
      )}

      {index === 3 && (
        <g>
          <path
            d="M 20 76 L 58 64 L 94 69 L 132 40 L 168 52 L 204 28 L 242 48 L 278 36 L 314 44 L 342 30"
            fill="none"
            stroke="url(#philGrad)"
            strokeWidth="2.2"
          />
          <circle cx="204" cy="28" r="4" fill="#a14224" />
          <circle cx="342" cy="30" r="4" fill="#2f6b45" />
          <text x="20" y="24" fill="var(--text-dim)" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            METRICS · TRACES · ALERTS
          </text>
        </g>
      )}

      {index === 4 && (
        <g>
          <rect x="28" y="35" width="82" height="40" rx="3" fill="#fffdf8" stroke="#a14224" strokeWidth="1.2" />
          <text x="69" y="59" textAnchor="middle" fill="#191714" fontSize="9" fontFamily="JetBrains Mono, monospace">HPA Trigger</text>

          {[0, 1, 2].map((pod) => (
            <g key={pod} transform={`translate(${160 + pod * 62}, 55)`}>
              <rect x="-22" y="-20" width="44" height="40" rx="3" fill="#fffdf8" stroke="#2f6b45" strokeWidth="1.2" />
              <circle cx="0" cy="-5" r="3" fill="#2f6b45" />
              <text x="0" y="11" textAnchor="middle" fill="#3f3a33" fontSize="8" fontFamily="JetBrains Mono, monospace">
                pod-{pod + 1}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

const Philosophy = () => {
  const sectionRef = useRef(null);
  const marqueeRef = useRef(null);
  const trackRef = useRef(null);
  const trackInView = useInView(trackRef, { once: true, amount: 0.2 });
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);
  const railRefs = useRef([]);

  useEffect(() => {
    if (!autoCycle) return undefined;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return undefined;

    const id = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PILLARS.length);
    }, 3400);

    return () => clearInterval(id);
  }, [autoCycle]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      if (marqueeRef.current) {
        gsap.to(marqueeRef.current, {
          xPercent: -25,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const activePillar = PILLARS[activeIndex];
  const activeRailX = 60 + activeIndex * 120;

  const selectPrinciple = (index) => {
    const normalized = (index + PILLARS.length) % PILLARS.length;
    setActiveIndex(normalized);
    setAutoCycle(false);
    railRefs.current[normalized]?.focus();
  };

  const handleRailKeyDown = (event, index) => {
    let nextIndex;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextIndex = index + 1;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        nextIndex = index - 1;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = PILLARS.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    selectPrinciple(nextIndex);
  };

  return (
    <section
      ref={sectionRef}
      className="philosophy-section"
      id="philosophy"
      aria-labelledby="philosophy-heading"
    >
      <div className="eng-shell">
        <div className="philosophy-top-grid">
          <div>
            <div className="eng-section-meta" style={{ marginBottom: "0.9rem" }}>
              <span className="eng-section-index">02 ·</span>
              <span>How I Work</span>
            </div>

            <h2 id="philosophy-heading" className="philosophy-lead">
              Automation is not just about speed. It&apos;s about{" "}
              <span className="philosophy-lead-em">
                reliability, consistency, and confidence.
              </span>
            </h2>
          </div>

          <div className="philosophy-counter-wrap">
            <div className="philosophy-counter">
              {activePillar.index} <span>/ 05</span>
            </div>
            <button
              type="button"
              className="philosophy-cycle-btn"
              onClick={() => setAutoCycle((c) => !c)}
              aria-label={
                autoCycle ? "Pause auto-cycle" : "Resume paused auto-cycle"
              }
            >
              {autoCycle ? <Pause size={11} /> : <Play size={11} />}
              <span>{autoCycle ? "Auto-cycle" : "Paused"}</span>
            </button>
          </div>
        </div>

        {/* Horizontal Signal Rail */}
        <div className="philosophy-rail">
          <svg viewBox="0 0 600 28" className="philosophy-rail-svg" aria-hidden="true">
            <line
              x1="60"
              y1="14"
              x2="540"
              y2="14"
              stroke="rgba(25,23,20, 0.18)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <line
              x1="60"
              y1="14"
              x2={activeRailX}
              y2="14"
              stroke="#a14224"
              strokeWidth="2"
              style={{ transition: "x2 0.45s cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
            {PILLARS.map((p, idx) => {
              const cx = 60 + idx * 120;
              const isPassed = idx <= activeIndex;
              return (
                <circle
                  key={p.index}
                  cx={cx}
                  cy="14"
                  r={idx === activeIndex ? 5 : 3.5}
                  fill={idx === activeIndex ? "#a14224" : isPassed ? "#2f6b45" : "#b3aa9c"}
                  style={{ transition: "all 0.3s ease" }}
                />
              );
            })}
          </svg>

          <div className="philosophy-rail-tabs" role="tablist" aria-label="Engineering principles">
            {PILLARS.map((item, idx) => (
              <button
                type="button"
                role="tab"
                key={item.index}
                id={`philosophy-tab-${item.index}`}
                aria-selected={activeIndex === idx}
                aria-controls="philosophy-panel"
                tabIndex={activeIndex === idx ? 0 : -1}
                ref={(element) => {
                  railRefs.current[idx] = element;
                }}
                className={`philosophy-rail-tab ${
                  activeIndex === idx ? "philosophy-rail-tab--active" : ""
                }`}
                onKeyDown={(event) => handleRailKeyDown(event, idx)}
                onFocus={() => setAutoCycle(false)}
                onClick={() => {
                  setActiveIndex(idx);
                  setAutoCycle(false);
                }}
              >
                <span>{item.index} · {item.short}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Editorial Split Stage */}
        <div className="philosophy-stage">
          <div className="philosophy-track" ref={trackRef}>
            {PILLARS.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  type="button"
                  key={item.index}
                  className={`philosophy-row ${isActive ? "philosophy-row--active" : ""}`}
                  aria-pressed={isActive}
                  onMouseEnter={() => {
                    setActiveIndex(idx);
                    setAutoCycle(false);
                  }}
                  onClick={() => {
                    setActiveIndex(idx);
                    setAutoCycle(false);
                  }}
                >
                  <span className="philosophy-row-bar" aria-hidden="true" />
                  <span className="philosophy-index">{item.index}</span>
                  <div className="philosophy-phrase-mask">
                    <Motion.p
                      className="philosophy-phrase"
                      initial={{ y: "100%", opacity: 0 }}
                      animate={trackInView ? { y: "0%", opacity: 1 } : { y: "100%", opacity: 0 }}
                      transition={{
                        duration: 0.55,
                        delay: idx * 0.06,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {item.phrase}
                    </Motion.p>
                  </div>
                  <span className="philosophy-tag">{item.tag}</span>
                </button>
              );
            })}
          </div>

          {/* Right: Editorial Principle Spotlight */}
          <aside
            className="philosophy-spotlight"
            id="philosophy-panel"
            role="tabpanel"
            aria-labelledby={`philosophy-tab-${activePillar.index}`}
            tabIndex={0}
          >
            <div className="philosophy-spotlight-meta">
              <span>Principle {activePillar.index}</span>
              <span>{activePillar.tag}</span>
            </div>

            <div className="philosophy-diagram-box">
              <PillarDiagram index={activeIndex} />
            </div>

            <div>
              <h3 className="philosophy-detail-title">{activePillar.phrase}</h3>
              <p className="philosophy-detail-copy">{activePillar.summary}</p>

              <div className="philosophy-practice-row">
                <div className="philosophy-practice-item">
                  <span>In Practice</span>
                  <span>{activePillar.stack}</span>
                </div>
                <div className="philosophy-practice-item">
                  <span>Result</span>
                  <span style={{ color: "#2f6b45" }}>{activePillar.outcome}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <div className="philosophy-marquee-strip" aria-hidden="true">
          <div className="philosophy-marquee-inner" ref={marqueeRef}>
            {[...TERMS, ...TERMS].map((term, i) => (
              <span key={i}>
                {term} <span style={{ color: "#a14224" }}>·</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Philosophy;
