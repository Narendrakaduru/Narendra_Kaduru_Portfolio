import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Activity, AlertTriangle, Pause, Play, TrendingUp } from "lucide-react";
import { prefersReducedMotion } from "../../design/designDNA";
import "./ObservabilitySection.css";

const ObservabilityThreeCanvas = lazy(() => import("./ObservabilityThreeCanvas"));

const SCENARIOS = {
  nominal: {
    label: "Nominal Steady State",
    alertState: "0 Firing Alerts",
    alertColor: "#22C55E",
    cpuRange: [30, 46],
    memRange: [54, 62],
    latencyRange: [22, 34],
    rpsRange: [440, 520],
    podHealth: "6 / 6 Ready (0 restarts)",
    deploymentStatus: "Available · v2.4.2",
    logs: (lat) => [
      { level: "ok", text: "[PROMETHEUS] scrape_job=k8s-pods status=UP duration=12ms" },
      { level: "info", text: `[APP-LOG] GET /api/health 200 OK (${lat}ms p95)` },
      { level: "muted", text: "[ALERTMANAGER] rule=HighP95Latency state=inactive" },
    ],
  },
  spike: {
    label: "Traffic Spike (2.4x)",
    alertState: "HPA Scaling Active",
    alertColor: "#38BDF8",
    cpuRange: [62, 78],
    memRange: [66, 76],
    latencyRange: [38, 56],
    rpsRange: [980, 1240],
    podHealth: "9 / 9 Scaling (HPA 2.4x)",
    deploymentStatus: "Autoscaling · v2.4.2",
    logs: (lat) => [
      { level: "info", text: "[INGRESS] Request rate surged above 1,000 req/s baseline" },
      { level: "info", text: `[HPA] Scaling deployment/app 6 -> 9 replicas (${lat}ms p95)` },
      { level: "ok", text: "[PROMETHEUS] All 9 scrape targets healthy — 0 dropped requests" },
    ],
  },
  anomaly: {
    label: "Latency Anomaly",
    alertState: "1 Alert Firing",
    alertColor: "#F59E0B",
    cpuRange: [74, 89],
    memRange: [72, 84],
    latencyRange: [118, 172],
    rpsRange: [510, 610],
    podHealth: "5 / 6 Ready (1 slow upstream)",
    deploymentStatus: "Degraded · Investigating",
    logs: (lat) => [
      { level: "warn", text: `[ALERTMANAGER] FIRING HighP95Latency: ${lat}ms > 100ms threshold` },
      { level: "warn", text: "[APP-LOG] Upstream DB connection pool wait detected (142ms)" },
      { level: "info", text: "[GRAFANA] Annotation added — trace correlation active" },
    ],
  },
};

function buildWaveGeometry(values, width = 420, height = 120, min = 0, max = 200) {
  const stepX = width / (values.length - 1);
  const pts = values.map((val, idx) => {
    const clamped = Math.max(min, Math.min(max, val));
    const norm = (clamped - min) / (max - min || 1);
    const x = idx * stepX;
    const y = height - norm * (height - 18) - 9;
    return { x, y };
  });
  const line = pts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;
  const last = pts[pts.length - 1];
  return { line, area, last };
}

function nextInRange(prevVal, [min, max], step = 6) {
  const delta = (Math.random() - 0.5) * step * 2;
  return Math.round(Math.max(min, Math.min(max, prevVal + delta)));
}

const ObservabilitySection = () => {
  const [scenarioKey, setScenarioKey] = useState("nominal");
  const [activeLayer, setActiveLayer] = useState("host");
  const tabRefs = useRef([]);
  const [streaming, setStreaming] = useState(true);
  const [tick, setTick] = useState(0);
  const [series, setSeries] = useState({
    cpu: [34, 38, 41, 39, 44, 42, 40, 39, 43, 41, 38, 40],
    mem: [56, 57, 57, 58, 59, 58, 60, 59, 59, 61, 60, 59],
    latency: [28, 31, 29, 34, 30, 27, 29, 32, 28, 26, 29, 27],
    rps: [450, 465, 482, 474, 495, 510, 498, 485, 502, 512, 496, 508],
  });

  const switchScenario = (key) => {
    setScenarioKey(key);
    const cfg = SCENARIOS[key];
    setSeries((prev) => ({
      cpu: [...prev.cpu.slice(1), Math.round((cfg.cpuRange[0] + cfg.cpuRange[1]) / 2)],
      mem: [...prev.mem.slice(1), Math.round((cfg.memRange[0] + cfg.memRange[1]) / 2)],
      latency: [...prev.latency.slice(1), Math.round((cfg.latencyRange[0] + cfg.latencyRange[1]) / 2)],
      rps: [...prev.rps.slice(1), Math.round((cfg.rpsRange[0] + cfg.rpsRange[1]) / 2)],
    }));
  };

  useEffect(() => {
    if (!streaming || prefersReducedMotion()) return undefined;

    const id = setInterval(() => {
      setTick((t) => t + 1);
      setSeries((prev) => {
        const cfg = SCENARIOS[scenarioKey];
        return {
          cpu: [...prev.cpu.slice(1), nextInRange(prev.cpu[prev.cpu.length - 1], cfg.cpuRange, 4)],
          mem: [...prev.mem.slice(1), nextInRange(prev.mem[prev.mem.length - 1], cfg.memRange, 2)],
          latency: [...prev.latency.slice(1), nextInRange(prev.latency[prev.latency.length - 1], cfg.latencyRange, 6)],
          rps: [...prev.rps.slice(1), nextInRange(prev.rps[prev.rps.length - 1], cfg.rpsRange, 35)],
        };
      });
    }, 1300);

    return () => clearInterval(id);
  }, [streaming, scenarioKey]);

  const activeCfg = SCENARIOS[scenarioKey];
  const latestCpu = series.cpu[series.cpu.length - 1];
  const latestMem = series.mem[series.mem.length - 1];
  const latestLatency = series.latency[series.latency.length - 1];
  const latestRps = series.rps[series.rps.length - 1];

  const latencyGeo = useMemo(
    () => buildWaveGeometry(series.latency, 420, 120, 10, 190),
    [series.latency]
  );

  const chartStroke =
    scenarioKey === "anomaly"
      ? "#F59E0B"
      : scenarioKey === "spike"
      ? "#38BDF8"
      : "#22C55E";

  const layers = [
    {
      id: "host",
      num: "01",
      title: "Host Layer",
      source: "Node Exporter :9100",
      value: `CPU ${latestCpu}%`,
      sub: `Memory ${latestMem}% · 3/3 nodes`,
      meter: latestCpu,
      color: latestCpu > 75 ? "#F59E0B" : "#38BDF8",
      promql: "100 - avg(rate(node_cpu_seconds_total[5m])) * 100",
    },
    {
      id: "cluster",
      num: "02",
      title: "Cluster Layer",
      source: "kube-state-metrics",
      value: activeCfg.podHealth,
      sub: activeCfg.deploymentStatus,
      meter: scenarioKey === "anomaly" ? 83 : 100,
      color: scenarioKey === "anomaly" ? "#F59E0B" : "#22C55E",
      promql: "kube_deployment_status_replicas_available{namespace='production'}",
    },
    {
      id: "app",
      num: "03",
      title: "App Layer",
      source: "Ingress & /metrics",
      value: `${latestRps} req/s`,
      sub: `${latestLatency}ms p95 · Scrape #${140 + tick}`,
      meter: Math.min(100, Math.round((latestLatency / 180) * 100)),
      color: chartStroke,
      promql: "histogram_quantile(0.95, rate(http_request_duration_bucket[5m]))",
    },
  ];

  const selectedLayer = layers.find((l) => l.id === activeLayer) || layers[0];

  const focusLayerTab = (index) => {
    const normalized = (index + layers.length) % layers.length;
    setActiveLayer(layers[normalized].id);
    tabRefs.current[normalized]?.focus();
  };

  const handleLayerKeyDown = (event, index) => {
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
        nextIndex = layers.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    focusLayerTab(nextIndex);
  };

  return (
    <section
      className="eng-section eng-section--surface"
      id="observability"
      aria-labelledby="obs-heading"
    >
      <div className="eng-shell">
        <div className="eng-section-header">
          <div className="eng-section-meta">
            <span className="eng-section-index">08 ·</span>
            <span>Monitoring &amp; Observability</span>
            <span className="eng-sim-badge">Simulated Demo Telemetry</span>
          </div>
          <h2 id="obs-heading" className="eng-section-title">
            Visibility Into Every Layer.
          </h2>
          <p className="eng-section-subtitle">
            Host telemetry from Node Exporter, Kubernetes cluster state, and
            application latency traces feed Prometheus and Grafana alerting rules.
            Switch scenarios below to see how signals and alerts react (simulated data).
          </p>
        </div>

        {/* Scenario & Stream Controls */}
        <div className="obs-controls-bar">
          <div className="obs-scenario-group">
            <button
              type="button"
              className={`eng-btn ${scenarioKey === "nominal" ? "eng-btn--green" : ""}`}
              onClick={() => switchScenario("nominal")}
            >
              <Activity size={14} />
              <span>Nominal Traffic</span>
            </button>
            <button
              type="button"
              className={`eng-btn ${scenarioKey === "spike" ? "eng-btn--primary" : ""}`}
              onClick={() => switchScenario("spike")}
            >
              <TrendingUp size={14} />
              <span>Traffic Spike</span>
            </button>
            <button
              type="button"
              className="eng-btn"
              style={
                scenarioKey === "anomaly"
                  ? { borderColor: "#F59E0B", color: "#F59E0B", background: "rgba(245, 158, 11, 0.08)" }
                  : undefined
              }
              onClick={() => switchScenario("anomaly")}
            >
              <AlertTriangle size={14} />
              <span>Latency Anomaly</span>
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.74rem", color: activeCfg.alertColor }}>
              {activeCfg.alertState}
            </span>
            <button
              type="button"
              className="hero-mini-btn"
              onClick={() => setStreaming((s) => !s)}
            >
              {streaming ? <Pause size={12} /> : <Play size={12} />}
              <span>{streaming ? "Pause" : "Resume"}</span>
            </button>
          </div>
        </div>

        <div className="obs-main-grid">
          {/* Left: Unified 3D Telemetry Console */}
          <div className="obs-left-stack">
            <div className="eng-terminal-bar">
              <span>Prometheus Multi-Layer Telemetry</span>
              <span>Scrape #{140 + tick}</span>
            </div>

            <Suspense fallback={<div className="webgl-stage-wrap" style={{ height: "250px" }} />}>
              <ObservabilityThreeCanvas scenario={scenarioKey} streaming={streaming} />
            </Suspense>

            <div className="obs-layer-tabs" role="tablist" aria-label="Telemetry layers">
              {layers.map((layer, index) => (
                <button
                  type="button"
                  role="tab"
                  key={layer.id}
                  id={`obs-tab-${layer.id}`}
                  aria-selected={activeLayer === layer.id}
                  aria-controls="obs-layer-panel"
                  tabIndex={activeLayer === layer.id ? 0 : -1}
                  ref={(element) => {
                    tabRefs.current[index] = element;
                  }}
                  className={`obs-layer-tab ${activeLayer === layer.id ? "obs-layer-tab--active" : ""}`}
                  onKeyDown={(event) => handleLayerKeyDown(event, index)}
                  onClick={() => setActiveLayer(layer.id)}
                >
                  <div className="obs-layer-tab-head">
                    <span>{layer.num} · {layer.title}</span>
                    <span>{layer.source}</span>
                  </div>
                  <div className="obs-layer-tab-val" style={{ color: layer.color }}>
                    {layer.value}
                  </div>
                  <div className="obs-layer-tab-sub">{layer.sub}</div>
                  <div className="obs-layer-meter">
                    <div
                      className="obs-layer-meter-fill"
                      style={{ width: `${layer.meter}%`, backgroundColor: layer.color }}
                    />
                  </div>
                </button>
              ))}
            </div>

            <div
              className="obs-promql-bar"
              id="obs-layer-panel"
              role="tabpanel"
              aria-labelledby={`obs-tab-${activeLayer}`}
              tabIndex={0}
            >
              <span style={{ color: "var(--text-dim)", flexShrink: 0 }}>PromQL</span>
              <code className="obs-promql-expr">{selectedLayer.promql}</code>
            </div>
          </div>

          {/* Right: Live Grafana Area Trace + Alertmanager Stream */}
          <div className="obs-right-stack">
            <div className="obs-chart-panel genjutsu-frame">
              <div className="obs-chart-head">
                <span style={{ fontSize: "0.72rem", color: "#94A3B8" }}>
                  GRAFANA TRACE · P95 LATENCY (MS)
                </span>
                <span style={{ fontSize: "1.1rem", fontWeight: 700, color: chartStroke }}>
                  {latestLatency} ms
                </span>
              </div>

              <svg viewBox="0 0 420 120" className="obs-chart-svg" role="img" aria-label="Simulated p95 latency trend">
                <defs>
                  <linearGradient id="obsAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={chartStroke} stopOpacity="0.32" />
                    <stop offset="100%" stopColor={chartStroke} stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* 100ms SLO threshold line */}
                <line
                  x1="0"
                  y1="56"
                  x2="420"
                  y2="56"
                  stroke="rgba(245, 158, 11, 0.4)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text x="6" y="51" fill="#F59E0B" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                  SLO 100ms
                </text>

                <path d={latencyGeo.area} fill="url(#obsAreaGrad)" />
                <path d={latencyGeo.line} fill="none" stroke={chartStroke} strokeWidth="2.2" />
                <circle
                  cx={latencyGeo.last.x}
                  cy={latencyGeo.last.y}
                  r="4"
                  fill={chartStroke}
                />
              </svg>

              <div className="obs-chart-meta">
                <span>Window: last 15m</span>
                <span>Target: &lt; 100ms p95</span>
              </div>
            </div>

            <div className="eng-terminal" style={{ flex: 1 }}>
              <div className="eng-terminal-bar">
                <span>alerts-and-logs.stream</span>
                <span style={{ color: activeCfg.alertColor }}>{activeCfg.alertState}</span>
              </div>
              <div className="eng-terminal-body" style={{ fontSize: "0.74rem" }}>
                {activeCfg.logs(latestLatency).map((entry, idx) => (
                  <div
                    key={idx}
                    style={{
                      color:
                        entry.level === "ok"
                          ? "#22C55E"
                          : entry.level === "warn"
                          ? "#F59E0B"
                          : entry.level === "muted"
                          ? "#94A3B8"
                          : "#CBD5E1",
                      marginBottom: "0.35rem",
                    }}
                  >
                    {entry.text}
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

export default ObservabilitySection;
