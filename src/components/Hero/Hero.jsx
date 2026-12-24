import { Fragment, Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Download, Pause, Play, RotateCcw, Terminal } from "lucide-react";
import portraitAvif96 from "../../assets/portrait/portrait-96.avif";
import portraitAvif160 from "../../assets/portrait/portrait-160.avif";
import portraitAvif224 from "../../assets/portrait/portrait-224.avif";
import portraitAvif320 from "../../assets/portrait/portrait-320.avif";
import portraitWebp96 from "../../assets/portrait/portrait-96.webp";
import portraitWebp160 from "../../assets/portrait/portrait-160.webp";
import portraitWebp224 from "../../assets/portrait/portrait-224.webp";
import portraitWebp320 from "../../assets/portrait/portrait-320.webp";
import portraitPng from "../../assets/portrait/portrait-224.png";
import { trackEvent } from "../../lib/analytics";
import { DecryptText } from "../Motion/OpticalPrimitives";
import "./Hero.css";

const HeroThreeCanvas = lazy(() => import("./HeroThreeCanvas"));
const PORTRAIT_SIZES =
  "(max-width: 640px) 78px, (max-height: 1000px) and (min-width: 1121px) 92px, 112px";

const PIPELINE_NODES = [
  { id: "developer", label: "Developer", sub: "git commit", x: 85, y: 78, row: 0 },
  { id: "github", label: "GitHub", sub: "push main", x: 245, y: 78, row: 0 },
  { id: "jenkins", label: "Jenkins", sub: "build #418", x: 405, y: 78, row: 0 },
  { id: "build", label: "Build", sub: "test 142/142", x: 565, y: 78, row: 0 },
  { id: "sonarqube", label: "SonarQube", sub: "gate: pass", x: 565, y: 218, row: 1 },
  { id: "security", label: "Security Scan", sub: "0 critical", x: 405, y: 218, row: 1 },
  { id: "docker", label: "Docker", sub: "img v2.4.1", x: 245, y: 218, row: 1 },
  { id: "helm", label: "Helm", sub: "chart rev14", x: 85, y: 218, row: 1 },
  { id: "argocd", label: "Argo CD", sub: "gitops sync", x: 85, y: 358, row: 2 },
  { id: "kubernetes", label: "Kubernetes", sub: "pods 3/3", x: 315, y: 358, row: 2 },
  { id: "production", label: "Production", sub: "200 OK live", x: 555, y: 358, row: 2 },
];

const STAGE_LOGS = [
  "Developer commits feat/zero-downtime-rollout (8f4a21c)",
  "GitHub webhook triggers Jenkins pipeline on branch main",
  "Jenkins agent provisioned — running Maven build & tests",
  "Build progress 100% — 142 unit tests passed, 0 failed",
  "SonarQube Quality Gate evaluated: coverage 88.4% (Passed)",
  "Fortify SAST & Black Duck SCA completed — 0 critical issues",
  "Docker image built & pushed: registry/app:v2.4.1",
  "Helm chart packaged & upgraded to release rev-14",
  "Argo CD detected manifest diff and synced cluster state",
  "Kubernetes rolling update healthy — 3/3 pods running",
  "Production endpoint serving live traffic smoothly",
];

const TRACE_PATH =
  "M 85 78 L 565 78 L 565 218 L 85 218 L 85 358 L 555 358";

const NODE_DISTANCES = [0, 160, 320, 480, 620, 780, 940, 1100, 1240, 1470, 1710];
const TOTAL_TRACE = 1710;

const Hero = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [buildPct, setBuildPct] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);

  // The decorative WebGL backdrop is not part of the initial render path:
  // three.js is ~135 KiB and its render loop competes with first paint. Load it
  // on the visitor's first interaction, or after the page has had time to settle.
  useEffect(() => {
    let timer = null;
    const activate = () => setCanvasReady(true);
    const onActivity = () => {
      window.clearTimeout(timer);
      activate();
    };
    const schedule = () => {
      timer = window.setTimeout(activate, 5500);
    };

    const events = ["pointerdown", "touchstart", "wheel", "keydown"];
    events.forEach((event) =>
      window.addEventListener(event, onActivity, { passive: true, once: true })
    );
    if (document.readyState === "complete") {
      schedule();
    } else {
      window.addEventListener("load", schedule, { once: true });
    }

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", schedule);
      events.forEach((event) => window.removeEventListener(event, onActivity));
    };
  }, []);

  useEffect(() => {
    if (isPaused) return undefined;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setActiveIndex(10);
      setBuildPct(100);
      return undefined;
    }

    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PIPELINE_NODES.length);
    }, 1500);

    return () => clearInterval(interval);
  }, [isPaused]);

  useEffect(() => {
    if (activeIndex < 2) {
      setBuildPct(0);
    } else if (activeIndex === 2) {
      setBuildPct(42);
      const timer = setTimeout(() => setBuildPct(78), 650);
      return () => clearTimeout(timer);
    } else {
      setBuildPct(100);
    }
    return undefined;
  }, [activeIndex]);

  const activeNode = PIPELINE_NODES[activeIndex];
  const progressRatio = NODE_DISTANCES[activeIndex] / TOTAL_TRACE;
  const podCount = activeIndex >= 9 ? 3 : activeIndex === 8 ? 2 : 0;

  const packetPos = useMemo(() => {
    return { x: activeNode.x, y: activeNode.y };
  }, [activeNode]);

  const handleRestart = () => {
    setActiveIndex(0);
    setBuildPct(0);
    setIsPaused(false);
  };

  const selectNode = (index) => {
    setActiveIndex(index);
    setIsPaused(true);
  };

  return (
    <section className="hero-command eng-grid-bg" id="home">
      {canvasReady && (
        <Suspense fallback={null}>
          <HeroThreeCanvas activeStage={activeIndex} />
        </Suspense>
      )}
      <div className="eng-shell">
        <div className="hero-grid">
          {/* Left Side: Portrait + Identity + Headline */}
          <div className="hero-intro">
            <div className="hero-profile-lockup">
              <div className="hero-portrait-frame">
                <picture>
                  <source
                    type="image/avif"
                    srcSet={`${portraitAvif96} 96w, ${portraitAvif160} 160w, ${portraitAvif224} 224w, ${portraitAvif320} 320w`}
                    sizes={PORTRAIT_SIZES}
                  />
                  <source
                    type="image/webp"
                    srcSet={`${portraitWebp96} 96w, ${portraitWebp160} 160w, ${portraitWebp224} 224w, ${portraitWebp320} 320w`}
                    sizes={PORTRAIT_SIZES}
                  />
                  <img
                    src={portraitPng}
                    alt="Narendra Kaduru"
                    className="hero-portrait-img"
                    width="720"
                    height="738"
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                  />
                </picture>
              </div>

              <div className="hero-identity">
                <div className="hero-eyebrow">
                  <span className="hero-eyebrow-dot" aria-hidden="true" />
                  <span>
                    <DecryptText text="Senior Software Engineer" />
                  </span>
                </div>
                <p className="hero-role">
                  VisionsDream Cloud · Platform &amp; Delivery Engineering
                </p>
                <p className="hero-availability">
                  <span className="hero-availability-mark" aria-hidden="true" />
                  Available for senior DevOps &amp; platform roles
                </p>
              </div>
            </div>

            <h1 className="hero-headline">
              <span className="hero-headline-name">Narendra Kaduru</span>{" "}
              <span className="hero-headline-accent">
                DevOps, Cloud &amp; DevSecOps Engineer.
              </span>
            </h1>

            <p className="hero-subheadline">
              I Engineer the Journey From Code to Production.
            </p>

            <p className="hero-description">
              Building reliable delivery pipelines, automating infrastructure,
              integrating security into CI/CD, and orchestrating scalable
              cloud-native deployments.
            </p>

            <p className="hero-about">
              Narendra Kaduru is a senior DevOps and cloud engineer who builds
              delivery pipelines, automated infrastructure and DevSecOps
              controls. He is currently a Senior Software Engineer at
              VisionsDream Cloud and is available for senior DevOps and
              platform roles.
            </p>

            <div className="hero-actions">
              <Link to="/#engineering" className="eng-btn eng-btn--primary">
                <span>Explore My Engineering Work</span>
                <ArrowRight size={15} />
              </Link>

              <Link to="/#contact" className="eng-btn">
                <span>Let&apos;s Connect</span>
              </Link>

              <a
                href="/resume/narendra-kaduru-devops-resume-updated.docx"
                className="hero-resume-link"
                download
                onClick={() => {
                  trackEvent("download_resume", {
                    event_category: "engagement",
                    event_label: "Narendra Kaduru Resume 2026",
                  });
                }}
              >
                <Download size={13} />
                <span>Resume (.docx)</span>
              </a>
            </div>

            <div className="hero-telemetry-strip">
              <div>
                <span className="hero-telemetry-label">Delivery</span>
                <span className="hero-telemetry-value">Jenkins · GitHub Actions · Argo CD</span>
              </div>
              <div>
                <span className="hero-telemetry-label">Security</span>
                <span className="hero-telemetry-value">SonarQube · Fortify · Black Duck</span>
              </div>
              <div>
                <span className="hero-telemetry-label">Infrastructure</span>
                <span className="hero-telemetry-value">Kubernetes · Helm · Ansible</span>
              </div>
            </div>
          </div>

          {/* Right Side: Custom Animated SVG Delivery Pipeline */}
          <div className="hero-schematic">
            <div className="hero-schematic-header">
              <div className="hero-schematic-title">
                <Terminal size={13} color="#a14224" />
                <span>Release Pipeline</span>
                <span className="eng-sim-badge">Interactive Demo</span>
              </div>
              <div className="hero-schematic-controls">
                <button
                  type="button"
                  className="hero-mini-btn"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? "Resume pipeline animation" : "Pause pipeline animation"}
                >
                  {isPaused ? <Play size={11} /> : <Pause size={11} />}
                  <span>{isPaused ? "Resume" : "Pause"}</span>
                </button>
                <button
                  type="button"
                  className="hero-mini-btn"
                  onClick={handleRestart}
                  aria-label="Restart pipeline animation"
                >
                  <RotateCcw size={11} />
                </button>
              </div>
            </div>

            <div className="hero-svg-wrap">
              <svg
                viewBox="0 0 650 440"
                className="hero-svg"
                role="group"
                aria-label="Interactive CI/CD pipeline trace"
              >
                <defs>
                  <linearGradient id="heroTraceActive" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#85510f" />
                    <stop offset="55%" stopColor="#a14224" />
                    <stop offset="100%" stopColor="#2f6b45" />
                  </linearGradient>
                  <filter id="heroGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <text x="20" y="24" fill="#6b645a" fontSize="9.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1">
                  01–04 · Source &amp; Build
                </text>
                <text x="20" y="164" fill="#6b645a" fontSize="9.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1">
                  05–08 · Quality, Security &amp; Packaging
                </text>
                <text x="20" y="304" fill="#6b645a" fontSize="9.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1">
                  09–11 · GitOps &amp; Production
                </text>

                <path
                  d={TRACE_PATH}
                  fill="none"
                  stroke="rgba(25,23,20, 0.18)"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />

                <path
                  d={TRACE_PATH}
                  fill="none"
                  stroke="url(#heroTraceActive)"
                  strokeWidth="2.5"
                  strokeDasharray={TOTAL_TRACE}
                  strokeDashoffset={TOTAL_TRACE * (1 - progressRatio)}
                  style={{ transition: "stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1)" }}
                />

                <g
                  transform={`translate(${packetPos.x}, ${packetPos.y})`}
                  style={{ transition: "transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)" }}
                >
                  <circle r="11" fill="rgba(161,66,36, 0.14)" />
                  <circle r="4.5" fill="#a14224" filter="url(#heroGlow)" />
                </g>

                {PIPELINE_NODES.map((node, idx) => {
                  const isDone = idx < activeIndex || (idx === 10 && activeIndex === 10);
                  const isCurrent = idx === activeIndex;
                  const strokeColor = isDone
                    ? "#2f6b45"
                    : isCurrent
                    ? "#a14224"
                    : "rgba(25,23,20, 0.25)";
                  const fillColor = isCurrent
                    ? "#f6ebe4"
                    : isDone
                    ? "#ecf1e9"
                    : "#f3eee4";
                  // Keep the accessible name in sync with the text that is
                  // actually painted (axe requires visible text in the name).
                  const nodeNumber = String(idx + 1).padStart(2, "0");
                  const nodeSub =
                    node.id === "build" && isCurrent
                      ? `build ${buildPct}%`
                      : node.id === "kubernetes"
                      ? `pods ${podCount}/3`
                      : node.sub;

                  return (
                    <Fragment key={node.id}>
                      <g
                        transform={`translate(${node.x}, ${node.y})`}
                        role="button"
                        tabIndex={0}
                        aria-label={`${nodeNumber} ${node.label}: ${nodeSub}${
                          isCurrent ? ", current stage" : ""
                        }`}
                        aria-pressed={isCurrent}
                        onClick={() => selectNode(idx)}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          selectNode(idx);
                        }}
                        style={{ cursor: "pointer" }}
                      >
                        {isCurrent && (
                          <rect
                            x="-58"
                            y="-29"
                            width="116"
                            height="58"
                            rx="4"
                            fill="none"
                            stroke="#a14224"
                            strokeWidth="1"
                            opacity="0.45"
                          />
                        )}

                        <rect
                          x="-54"
                          y="-25"
                          width="108"
                          height="50"
                          rx="3"
                          fill={fillColor}
                          stroke={strokeColor}
                          strokeWidth={isCurrent ? "1.6" : "1.1"}
                        />

                        <circle
                          cx="-41"
                          cy="-12"
                          r="3"
                          fill={isDone ? "#2f6b45" : isCurrent ? "#a14224" : "#d8d0c2"}
                        />

                        {node.id === "kubernetes" && (
                          <g transform="translate(22, 14)">
                            {[0, 1, 2].map((p) => (
                              <rect
                                key={p}
                                x={p * 8}
                                y="-5"
                                width="5"
                                height="5"
                                rx="1"
                                fill={p < podCount ? "#2f6b45" : "#b3aa9c"}
                              />
                            ))}
                          </g>
                        )}
                      </g>

                      {/* Painted text lives outside the button so the visible
                          text cannot contradict the accessible name. */}
                      <text
                        x={node.x + 44}
                        y={node.y - 10}
                        textAnchor="end"
                        fill="#6b645a"
                        fontSize="8.5"
                        fontFamily="JetBrains Mono, monospace"
                        aria-hidden="true"
                        style={{ pointerEvents: "none" }}
                      >
                        {nodeNumber}
                      </text>

                      <text
                        x={node.x - 42}
                        y={node.y + 5}
                        fill="#191714"
                        fontSize="11"
                        fontWeight="600"
                        fontFamily="Inter, sans-serif"
                        aria-hidden="true"
                        style={{ pointerEvents: "none" }}
                      >
                        {node.label}
                      </text>

                      <text
                        x={node.x - 42}
                        y={node.y + 18}
                        fill={isDone ? "#2f6b45" : isCurrent ? "#a14224" : "#6b645a"}
                        fontSize="8.5"
                        fontFamily="JetBrains Mono, monospace"
                        aria-hidden="true"
                        style={{ pointerEvents: "none" }}
                      >
                        {nodeSub}
                      </text>
                    </Fragment>
                  );
                })}
              </svg>
            </div>

            <div className="hero-schematic-footer">
              <div className="hero-stage-readout">
                <div className="hero-stage-readout-top">
                  <span>{String(activeIndex + 1).padStart(2, "0")}/11</span>
                  <span>{activeNode.label}</span>
                  <span style={{ color: activeIndex === 10 ? "#2f6b45" : "#a14224" }}>
                    {activeIndex === 10 ? "Live" : "Running"}
                  </span>
                </div>
                <span className="hero-stage-readout-sub">
                  {STAGE_LOGS[activeIndex]}
                </span>
              </div>

              <div className="hero-progress-meta">
                <div className="hero-progress-row">
                  <span>Build Progress</span>
                  <span>{buildPct}%</span>
                </div>
                <div className="hero-progress-track">
                  <div
                    className="hero-progress-fill"
                    style={{ width: `${Math.round(((activeIndex + 1) / PIPELINE_NODES.length) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
