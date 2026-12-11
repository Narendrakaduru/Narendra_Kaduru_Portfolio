import { useEffect, useMemo, useState } from "react";
import { Activity, Pause, Play } from "lucide-react";
import "./ObservabilitySection.css";

const INITIAL_SERIES = {
  cpu: [34, 38, 41, 39, 44, 48, 45, 42, 46, 43, 40, 42],
  mem: [56, 57, 57, 58, 59, 58, 60, 59, 59, 61, 60, 59],
  latency: [28, 31, 29, 34, 30, 27, 29, 32, 28, 26, 29, 27],
  rps: [410, 435, 462, 448, 490, 512, 495, 478, 504, 520, 498, 515],
};

function buildSparkPath(values, width = 260, height = 74, min = 0, max = 100) {
  const stepX = width / (values.length - 1);
  return values
    .map((val, idx) => {
      const clamped = Math.max(min, Math.min(max, val));
      const norm = (clamped - min) / (max - min || 1);
      const x = idx * stepX;
      const y = height - norm * (height - 10) - 5;
      return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

const ObservabilitySection = () => {
  const [series, setSeries] = useState(INITIAL_SERIES);
  const [streaming, setStreaming] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!streaming) return undefined;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return undefined;

    const id = setInterval(() => {
      setTick((t) => t + 1);
      setSeries((prev) => {
        const nextCpu = Math.round(
          Math.max(24, Math.min(72, prev.cpu[prev.cpu.length - 1] + (Math.random() * 8 - 4)))
        );
        const nextMem = Math.round(
          Math.max(48, Math.min(74, prev.mem[prev.mem.length - 1] + (Math.random() * 4 - 2)))
        );
        const nextLatency = Math.round(
          Math.max(19, Math.min(48, prev.latency[prev.latency.length - 1] + (Math.random() * 6 - 3)))
        );
        const nextRps = Math.round(
          Math.max(360, Math.min(620, prev.rps[prev.rps.length - 1] + (Math.random() * 38 - 18)))
        );
        return {
          cpu: [...prev.cpu.slice(1), nextCpu],
          mem: [...prev.mem.slice(1), nextMem],
          latency: [...prev.latency.slice(1), nextLatency],
          rps: [...prev.rps.slice(1), nextRps],
        };
      });
    }, 1400);

    return () => clearInterval(id);
  }, [streaming]);

  const cpuPath = useMemo(() => buildSparkPath(series.cpu, 260, 74, 15, 85), [series.cpu]);
  const memPath = useMemo(() => buildSparkPath(series.mem, 260, 74, 30, 85), [series.mem]);
  const latencyPath = useMemo(() => buildSparkPath(series.latency, 260, 74, 15, 60), [series.latency]);
  const rpsPath = useMemo(() => buildSparkPath(series.rps, 260, 74, 300, 650), [series.rps]);

  const latestCpu = series.cpu[series.cpu.length - 1];
  const latestMem = series.mem[series.mem.length - 1];
  const latestLatency = series.latency[series.latency.length - 1];
  const latestRps = series.rps[series.rps.length - 1];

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
            <span className="eng-sim-badge">Simulated Demo Metrics</span>
          </div>
          <h2 id="obs-heading" className="eng-section-title">
            Visibility Into Every Layer.
          </h2>
          <p className="eng-section-subtitle">
            Host metrics from Node Exporter, cluster state, and application telemetry
            flow into Prometheus and Grafana so issues surface before users feel them.
            Metrics shown below are simulated.
          </p>
        </div>

        {/* Telemetry Pipeline Strip */}
        <div className="obs-pipeline-strip">
          <div className="obs-source-row">
            <span className="k8s-chip k8s-chip--active">Node Exporter :9100</span>
            <span className="k8s-chip k8s-chip--active">Application Metrics /metrics</span>
            <span className="k8s-chip k8s-chip--active">kube-state-metrics</span>
            <span style={{ color: "#64748B", fontFamily: "var(--font-mono)" }}>→</span>
            <span className="k8s-chip" style={{ borderColor: "#F59E0B", color: "#F59E0B" }}>
              Prometheus Scrape (15s)
            </span>
            <span style={{ color: "#64748B", fontFamily: "var(--font-mono)" }}>→</span>
            <span className="k8s-chip" style={{ borderColor: "#22C55E", color: "#22C55E" }}>
              Grafana &amp; Alerts
            </span>
          </div>

          <button
            type="button"
            className="hero-mini-btn"
            onClick={() => setStreaming((s) => !s)}
          >
            {streaming ? <Pause size={12} /> : <Play size={12} />}
            <span>{streaming ? "Pause Stream" : "Resume Stream"}</span>
          </button>
        </div>

        {/* Hairline Telemetry Wall (No heavy boxed cards) */}
        <div className="obs-wall">
          <div className="obs-metric-cell">
            <div className="obs-metric-head">
              <span>CPU UTILIZATION (NODE EXPORTER)</span>
              <span className="obs-metric-val" style={{ color: "#38BDF8" }}>
                {latestCpu}%
              </span>
            </div>
            <svg viewBox="0 0 260 74" className="obs-spark-svg" aria-hidden="true">
              <path d={cpuPath} fill="none" stroke="#38BDF8" strokeWidth="1.8" />
            </svg>
            <div className="obs-metric-foot">
              <span>target: cluster-workers</span>
              <span>threshold &lt; 80%</span>
            </div>
          </div>

          <div className="obs-metric-cell">
            <div className="obs-metric-head">
              <span>MEMORY UTILIZATION</span>
              <span className="obs-metric-val" style={{ color: "#8B5CF6" }}>
                {latestMem}%
              </span>
            </div>
            <svg viewBox="0 0 260 74" className="obs-spark-svg" aria-hidden="true">
              <path d={memPath} fill="none" stroke="#8B5CF6" strokeWidth="1.8" />
            </svg>
            <div className="obs-metric-foot">
              <span>heap + pagecache</span>
              <span>stable</span>
            </div>
          </div>

          <div className="obs-metric-cell">
            <div className="obs-metric-head">
              <span>APP RESPONSE TIME (P95)</span>
              <span className="obs-metric-val" style={{ color: "#22C55E" }}>
                {latestLatency} ms
              </span>
            </div>
            <svg viewBox="0 0 260 74" className="obs-spark-svg" aria-hidden="true">
              <path d={latencyPath} fill="none" stroke="#22C55E" strokeWidth="1.8" />
            </svg>
            <div className="obs-metric-foot">
              <span>http_request_duration</span>
              <span>SLO &lt; 100ms</span>
            </div>
          </div>

          <div className="obs-metric-cell">
            <div className="obs-metric-head">
              <span>REQUEST THROUGHPUT</span>
              <span className="obs-metric-val" style={{ color: "#38BDF8" }}>
                {latestRps} req/s
              </span>
            </div>
            <svg viewBox="0 0 260 74" className="obs-spark-svg" aria-hidden="true">
              <path d={rpsPath} fill="none" stroke="#38BDF8" strokeWidth="1.8" />
            </svg>
            <div className="obs-metric-foot">
              <span>ingress-nginx-controller</span>
              <span>0xx 5xx errors</span>
            </div>
          </div>
        </div>

        {/* Lower Pod Health & Alert Log Strip */}
        <div className="obs-lower-strip">
          <div className="obs-status-panel">
            <div className="obs-metric-head">
              <span>KUBERNETES &amp; DEPLOYMENT HEALTH</span>
              <Activity size={14} color="#22C55E" />
            </div>
            <div className="obs-kv-list">
              <div className="obs-kv-row">
                <span>POD HEALTH</span>
                <span style={{ color: "#22C55E" }}>6 / 6 READY (0 RESTARTS)</span>
              </div>
              <div className="obs-kv-row">
                <span>DEPLOYMENT STATUS</span>
                <span style={{ color: "#22C55E" }}>Available · v2.4.2</span>
              </div>
              <div className="obs-kv-row">
                <span>PROMETHEUS TARGETS</span>
                <span style={{ color: "#38BDF8" }}>12 / 12 UP (SCRAPE #{140 + tick})</span>
              </div>
            </div>
          </div>

          <div className="eng-terminal">
            <div className="eng-terminal-bar">
              <span>alerts-and-logs.stream</span>
              <span style={{ color: "#22C55E" }}>0 Firing Alerts</span>
            </div>
            <div className="eng-terminal-body" style={{ fontSize: "0.74rem" }}>
              <div style={{ color: "#22C55E" }}>
                [PROMETHEUS] scrape_job=k8s-pods status=UP duration=14ms
              </div>
              <div style={{ color: "#CBD5E1" }}>
                [APP-LOG] GET /api/health 200 OK ({latestLatency}ms)
              </div>
              <div style={{ color: "#94A3B8" }}>
                [ALERTMANAGER] rule=HighPodCPU state=inactive severity=warning
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ObservabilitySection;
