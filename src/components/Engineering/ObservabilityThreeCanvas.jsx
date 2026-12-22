import { useEffect, useRef } from "react";
import * as THREE from "three";
import { DESIGN_DNA, isWebGLAvailable, prefersReducedMotion } from "../../design/designDNA";

const SCENARIO_PARAMS = {
  nominal: { amp: 0.55, speed: 1.4, color: DESIGN_DNA.webgl.greenHex, accent: DESIGN_DNA.webgl.blueHex },
  spike: { amp: 1.25, speed: 2.5, color: DESIGN_DNA.webgl.blueHex, accent: DESIGN_DNA.webgl.purpleHex },
  anomaly: { amp: 1.45, speed: 3.1, color: DESIGN_DNA.webgl.amberHex, accent: DESIGN_DNA.webgl.redHex },
};

const ObservabilityThreeCanvas = ({ scenario = "nominal", streaming = true }) => {
  const mountRef = useRef(null);
  const stateRef = useRef({ scenario, streaming });
  const renderOnceRef = useRef(null);

  useEffect(() => {
    stateRef.current = { scenario, streaming };
  }, [scenario, streaming]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !isWebGLAvailable()) return undefined;

    const reduced = prefersReducedMotion();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 250;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(DESIGN_DNA.webgl.voidHex, 0.055);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(0, 2.7, 7.8);
    camera.lookAt(0, 0.2, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const grid = new THREE.GridHelper(16, 20, 0x1e293b, 0x0f172a);
    grid.position.y = -0.8;
    grid.material.transparent = true;
    grid.material.opacity = 0.55;
    scene.add(grid);

    // Three layered 3D waveform traces representing Host, K8s, and App telemetry
    const sampleCount = 64;
    const spanX = 11.5;
    const zOffsets = [-1.6, 0, 1.6];
    const traces = zOffsets.map((z, idx) => {
      const positions = new Float32Array(sampleCount * 3);
      for (let i = 0; i < sampleCount; i += 1) {
        positions[i * 3] = (i / (sampleCount - 1) - 0.5) * spanX;
        positions[i * 3 + 1] = 0;
        positions[i * 3 + 2] = z;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

      const mat = new THREE.LineBasicMaterial({
        color: idx === 0 ? DESIGN_DNA.webgl.purpleHex : idx === 1 ? DESIGN_DNA.webgl.blueHex : DESIGN_DNA.webgl.greenHex,
        transparent: true,
        opacity: idx === 1 ? 0.95 : 0.72,
      });

      const line = new THREE.Line(geo, mat);
      scene.add(line);
      return { geo, mat, positions, z, idx };
    });

    // Subtle pointer parallax
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / (rect.width || 1) - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / (rect.height || 1) - 0.5) * 2;
    };
    container.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 250;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let isVisible = true;
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    let rafId = null;
    let phase = 0;
    let lastTime = performance.now();

    const renderFrame = (now) => {
      if (isVisible) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const { scenario: activeScenario, streaming: isStreaming } = stateRef.current;
        const cfg = SCENARIO_PARAMS[activeScenario] || SCENARIO_PARAMS.nominal;

        if (!reduced && isStreaming) {
          phase += dt * cfg.speed;
        }

        // Smooth camera response
        camera.position.x += (pointer.x * 0.85 - camera.position.x) * 0.06;
        camera.position.y += (2.7 - pointer.y * 0.35 - camera.position.y) * 0.06;
        camera.lookAt(0, 0.2, 0);

        traces.forEach(({ geo, mat, positions, idx }) => {
          for (let i = 0; i < sampleCount; i += 1) {
            const xNorm = i / (sampleCount - 1);
            const waveA = Math.sin(xNorm * 10 + phase + idx * 1.15) * 0.38 * cfg.amp;
            const waveB = Math.cos(xNorm * 22 - phase * 1.3 + idx) * 0.16 * cfg.amp;
            const spike =
              activeScenario === "anomaly" && idx === 1
                ? Math.exp(-Math.pow((xNorm - 0.72) * 8, 2)) * 1.15
                : activeScenario === "spike"
                ? Math.exp(-Math.pow((xNorm - 0.55) * 5, 2)) * 0.65
                : 0;
            positions[i * 3 + 1] = Math.max(-0.5, waveA + waveB + spike + (2 - idx) * 0.12);
          }
          geo.attributes.position.needsUpdate = true;

          if (idx === 1) {
            mat.color.setHex(cfg.color);
          } else if (idx === 2) {
            mat.color.setHex(cfg.accent);
          }
        });

        renderer.render(scene, camera);
      } else {
        lastTime = now;
      }

      if (!reduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    // With reduced motion the loop stops after this frame; keep a way to
    // repaint once when the scenario or stream state changes.
    renderOnceRef.current = renderFrame;

    return () => {
      renderOnceRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer.disconnect();
      container.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);

      grid.geometry.dispose();
      grid.material.dispose();
      traces.forEach(({ geo, mat }) => {
        geo.dispose();
        mat.dispose();
      });
      renderer.dispose();

      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // The animation loop above renders a single frame under reduced motion, so
  // state changes driven by the refs would otherwise never reach the canvas.
  useEffect(() => {
    if (!prefersReducedMotion()) return;
    renderOnceRef.current?.(performance.now());
  }, [scenario, streaming]);

  return (
    <div className="webgl-stage-wrap" style={{ height: "250px" }}>
      <div
        ref={mountRef}
        style={{ width: "100%", height: "100%" }}
        aria-label="Interactive 3D telemetry waveform projection"
      />
      <div className="webgl-hud-overlay" />
      <div className="webgl-badge-bar">
        <span>3D Signal Plane · Host / Kubernetes / Application Traces</span>
        <span style={{ color: "#38BDF8" }}>Move pointer to inspect depth</span>
      </div>
    </div>
  );
};

export default ObservabilityThreeCanvas;
