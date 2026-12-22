import { useEffect, useRef } from "react";
import * as THREE from "three";
import { DESIGN_DNA, isWebGLAvailable, prefersReducedMotion } from "../../design/designDNA";

const HeroThreeCanvas = ({ activeStage = 0 }) => {
  const hostRef = useRef(null);
  const stageRef = useRef(activeStage);

  useEffect(() => {
    stageRef.current = activeStage;
  }, [activeStage]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container || !isWebGLAvailable()) return undefined;

    const reduced = prefersReducedMotion();

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(DESIGN_DNA.webgl.voidHex, 0.052);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 2.2, 13.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Subtle 3D architectural floor grid
    const grid = new THREE.GridHelper(46, 36, 0x1e293b, 0x111827);
    grid.position.y = -3.8;
    grid.material.transparent = true;
    grid.material.opacity = 0.34;
    scene.add(grid);

    // 3D Spline Delivery Conduit
    const curvePoints = [
      new THREE.Vector3(-9.5, -1.2, -3.5),
      new THREE.Vector3(-4.5, 1.4, -1.5),
      new THREE.Vector3(0.0, 0.3, 0.5),
      new THREE.Vector3(4.6, 1.8, -1.8),
      new THREE.Vector3(9.4, -0.8, -4.0),
    ];
    const spline = new THREE.CatmullRomCurve3(curvePoints);
    const tubeGeo = new THREE.TubeGeometry(spline, 64, 0.025, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: DESIGN_DNA.webgl.blueHex,
      transparent: true,
      opacity: 0.28,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(tubeMesh);

    // Architectural wireframe polyhedra nodes floating along horizon
    const nodeGroup = new THREE.Group();
    const octaGeo = new THREE.OctahedronGeometry(0.42, 0);
    const wireGeo = new THREE.EdgesGeometry(octaGeo);
    const nodeMeshes = [];

    curvePoints.forEach((pt, idx) => {
      const mat = new THREE.LineBasicMaterial({
        color:
          idx === 4
            ? DESIGN_DNA.webgl.greenHex
            : idx === 2
            ? DESIGN_DNA.webgl.purpleHex
            : DESIGN_DNA.webgl.blueHex,
        transparent: true,
        opacity: 0.55,
      });
      const seg = new THREE.LineSegments(wireGeo, mat);
      seg.position.copy(pt);
      nodeGroup.add(seg);
      nodeMeshes.push(seg);
    });
    scene.add(nodeGroup);

    // Ambient starfield / telemetry dust particles
    const particleCount = 160;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 28;
      positions[i * 3 + 1] = (Math.random() - 0.25) * 11;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 18 - 3;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: DESIGN_DNA.webgl.blueHex,
      size: 0.065,
      transparent: true,
      opacity: 0.45,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Traveling data packets along spline
    const packetGeo = new THREE.SphereGeometry(0.11, 12, 12);
    const packetMat = new THREE.MeshBasicMaterial({
      color: DESIGN_DNA.webgl.blueHex,
      transparent: true,
      opacity: 0.85,
    });
    const packets = [0, 0.33, 0.66].map((offset) => {
      const mesh = new THREE.Mesh(packetGeo, packetMat);
      scene.add(mesh);
      return { mesh, offset };
    });

    // Pointer parallax state
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / (rect.width || 1) - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / (rect.height || 1) - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Pause WebGL loop when scrolled out of viewport
    let isVisible = true;
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    let rafId = null;
    const startTime = performance.now();
    // Reused target for the per-frame scale lerp instead of allocating a
    // Vector3 for every node on every frame.
    const scaleTarget = new THREE.Vector3();

    const renderFrame = () => {
      if (isVisible) {
        const t = (performance.now() - startTime) / 1000;
        // Smooth camera parallax
        const targetCamX = pointer.x * 0.9;
        const targetCamY = 2.2 - pointer.y * 0.45;
        camera.position.x += (targetCamX - camera.position.x) * 0.04;
        camera.position.y += (targetCamY - camera.position.y) * 0.04;
        camera.lookAt(0, 0, -2);

        if (!reduced) {
          particles.rotation.y = t * 0.025;
          nodeMeshes.forEach((m, idx) => {
            m.rotation.y = t * 0.4 + idx;
            m.rotation.x = t * 0.25;
            const pulse = idx === Math.floor((stageRef.current / 10) * 4) ? 1.28 : 1;
            scaleTarget.set(pulse, pulse, pulse);
            m.scale.lerp(scaleTarget, 0.08);
          });

          packets.forEach((p) => {
            const u = (t * 0.14 + p.offset) % 1;
            const pos = spline.getPointAt(u);
            p.mesh.position.copy(pos);
          });
        }

        // Shift conduit color subtly toward green as pipeline nears Production
        const stageFrac = stageRef.current / 10;
        tubeMat.color.setHex(
          stageFrac >= 0.85
            ? DESIGN_DNA.webgl.greenHex
            : stageFrac >= 0.45
            ? DESIGN_DNA.webgl.purpleHex
            : DESIGN_DNA.webgl.blueHex
        );

        renderer.render(scene, camera);
      }

      if (!reduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);

      grid.geometry.dispose();
      grid.material.dispose();
      tubeGeo.dispose();
      tubeMat.dispose();
      octaGeo.dispose();
      wireGeo.dispose();
      nodeMeshes.forEach((m) => m.material.dispose());
      particleGeo.dispose();
      particleMat.dispose();
      packetGeo.dispose();
      packetMat.dispose();
      renderer.dispose();

      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="hero-three-layer" aria-hidden="true" />;
};

export default HeroThreeCanvas;
