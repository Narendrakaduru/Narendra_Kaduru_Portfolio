import { useEffect, useRef } from "react";
import * as THREE from "three";
import { DESIGN_DNA, isWebGLAvailable, prefersReducedMotion } from "../../design/designDNA";

const NODE_POSITIONS = [
  new THREE.Vector3(-3.3, -0.6, 1.3),
  new THREE.Vector3(0.0, -0.6, -1.9),
  new THREE.Vector3(3.3, -0.6, 1.3),
];

const K8sThreeTopology = ({ nodes }) => {
  const mountRef = useRef(null);
  const nodesRef = useRef(nodes);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !isWebGLAvailable()) return undefined;

    const reduced = prefersReducedMotion();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 270;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(DESIGN_DNA.webgl.voidHex, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 4.2, 8.6);
    camera.lookAt(0, -0.2, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Base grid
    const grid = new THREE.GridHelper(18, 18, 0x1e293b, 0x0f172a);
    grid.position.y = -1.6;
    grid.material.transparent = true;
    grid.material.opacity = 0.55;
    scene.add(grid);

    // Control Plane core (center elevated)
    const cpGeo = new THREE.OctahedronGeometry(0.68, 0);
    const cpWire = new THREE.EdgesGeometry(cpGeo);
    const cpMat = new THREE.LineBasicMaterial({
      color: DESIGN_DNA.webgl.blueHex,
      transparent: true,
      opacity: 0.9,
    });
    const cpMesh = new THREE.LineSegments(cpWire, cpMat);
    cpMesh.position.set(0, 1.45, 0);
    scene.add(cpMesh);

    const cpCoreMat = new THREE.MeshBasicMaterial({
      color: DESIGN_DNA.webgl.purpleHex,
      transparent: true,
      opacity: 0.25,
    });
    const cpCore = new THREE.Mesh(cpGeo, cpCoreMat);
    cpCore.position.copy(cpMesh.position);
    scene.add(cpCore);

    // Worker Node platforms & links from Control Plane
    const nodeGeo = new THREE.BoxGeometry(1.7, 0.28, 1.7);
    const nodeEdgeGeo = new THREE.EdgesGeometry(nodeGeo);
    const nodeMat = new THREE.MeshBasicMaterial({
      color: 0x0d1526,
      transparent: true,
      opacity: 0.9,
    });
    const nodeEdgeMat = new THREE.LineBasicMaterial({
      color: DESIGN_DNA.webgl.blueHex,
      transparent: true,
      opacity: 0.65,
    });

    const linkMat = new THREE.LineBasicMaterial({
      color: DESIGN_DNA.webgl.blueHex,
      transparent: true,
      opacity: 0.35,
    });
    const linkGeometries = [];

    NODE_POSITIONS.forEach((pos) => {
      const box = new THREE.Mesh(nodeGeo, nodeMat);
      box.position.copy(pos);
      scene.add(box);

      const edges = new THREE.LineSegments(nodeEdgeGeo, nodeEdgeMat);
      edges.position.copy(pos);
      scene.add(edges);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        cpMesh.position,
        new THREE.Vector3(pos.x, pos.y + 0.16, pos.z),
      ]);
      linkGeometries.push(lineGeo);
      scene.add(new THREE.Line(lineGeo, linkMat));
    });

    // Dynamic Pods Group (rebuilt only when pod state string changes)
    const podGroup = new THREE.Group();
    scene.add(podGroup);
    const podGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
    const podEdgeGeo = new THREE.EdgesGeometry(podGeo);
    let lastPodSignature = "";
    const podEntries = [];

    const syncPods = () => {
      const currentNodes = nodesRef.current || [];
      const sig = JSON.stringify(
        currentNodes.map((n) => n.pods.map((p) => `${p.id}:${p.status}`))
      );
      if (sig === lastPodSignature) return;
      lastPodSignature = sig;

      while (podGroup.children.length > 0) {
        const child = podGroup.children[0];
        podGroup.remove(child);
      }
      podEntries.forEach((e) => {
        e.fillMat.dispose();
        e.edgeMat.dispose();
      });
      podEntries.length = 0;

      currentNodes.forEach((node, nIdx) => {
        const base = NODE_POSITIONS[nIdx] || NODE_POSITIONS[0];
        const count = node.pods.length;
        node.pods.forEach((pod, pIdx) => {
          const angle = (pIdx / Math.max(1, count)) * Math.PI * 2;
          const radius = count > 2 ? 0.56 : 0.42;
          const colorHex =
            pod.status === "Running"
              ? DESIGN_DNA.webgl.greenHex
              : pod.status === "CrashLoopBackOff"
              ? DESIGN_DNA.webgl.redHex
              : DESIGN_DNA.webgl.blueHex;

          const fillMat = new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: pod.status === "ContainerCreating" ? 0.35 : 0.62,
          });
          const edgeMat = new THREE.LineBasicMaterial({ color: colorHex });

          const mesh = new THREE.Mesh(podGeo, fillMat);
          const edges = new THREE.LineSegments(podEdgeGeo, edgeMat);
          mesh.add(edges);

          mesh.position.set(
            base.x + Math.cos(angle) * radius,
            base.y + 0.52,
            base.z + Math.sin(angle) * radius
          );

          podGroup.add(mesh);
          podEntries.push({
            mesh,
            baseY: base.y + 0.52,
            phase: nIdx * 1.1 + pIdx * 0.9,
            status: pod.status,
            fillMat,
            edgeMat,
          });
        });
      });
    };

    syncPods();

    // Pointer orbit interaction
    const orbit = { drag: false, lastX: 0, yaw: 0, targetYaw: 0 };
    const onDown = (e) => {
      orbit.drag = true;
      orbit.lastX = e.clientX;
    };
    const onMove = (e) => {
      if (!orbit.drag) return;
      const dx = e.clientX - orbit.lastX;
      orbit.lastX = e.clientX;
      orbit.targetYaw += dx * 0.008;
    };
    const onUp = () => {
      orbit.drag = false;
    };

    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 270;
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
    const startTime = performance.now();

    const animate = () => {
      if (isVisible) {
        syncPods();
        const t = (performance.now() - startTime) / 1000;

        if (!reduced && !orbit.drag) {
          orbit.targetYaw += 0.0018;
        }
        orbit.yaw += (orbit.targetYaw - orbit.yaw) * 0.07;

        const camRadius = 8.6;
        camera.position.x = Math.sin(orbit.yaw) * camRadius;
        camera.position.z = Math.cos(orbit.yaw) * camRadius;
        camera.lookAt(0, 0.1, 0);

        if (!reduced) {
          cpMesh.rotation.y = t * 0.6;
          cpCore.rotation.y = t * 0.6;

          podEntries.forEach((p) => {
            if (p.status === "CrashLoopBackOff") {
              p.mesh.position.y = p.baseY + Math.sin(t * 24) * 0.05;
              p.mesh.rotation.z = Math.sin(t * 18) * 0.18;
            } else {
              p.mesh.position.y = p.baseY + Math.sin(t * 2 + p.phase) * 0.07;
              p.mesh.rotation.y = t * 0.8 + p.phase;
              p.mesh.rotation.z = 0;
            }
          });
        }

        renderer.render(scene, camera);
      }

      if (!reduced) {
        rafId = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("resize", onResize);

      grid.geometry.dispose();
      grid.material.dispose();
      cpGeo.dispose();
      cpWire.dispose();
      cpMat.dispose();
      cpCoreMat.dispose();
      nodeGeo.dispose();
      nodeEdgeGeo.dispose();
      nodeMat.dispose();
      nodeEdgeMat.dispose();
      linkMat.dispose();
      linkGeometries.forEach((g) => g.dispose());
      podGeo.dispose();
      podEdgeGeo.dispose();
      podEntries.forEach((e) => {
        e.fillMat.dispose();
        e.edgeMat.dispose();
      });
      renderer.dispose();

      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="webgl-stage-wrap" style={{ height: "250px", marginBottom: "0.9rem" }}>
      <div
        ref={mountRef}
        style={{ width: "100%", height: "100%", cursor: "grab" }}
        aria-label="Interactive 3D Kubernetes cluster topology"
      />
      <div className="webgl-hud-overlay" />
      <div className="webgl-badge-bar">
        <span>3D Cluster Mesh · Control Plane + 3 Worker Nodes</span>
        <span style={{ color: "#38BDF8" }}>Drag to orbit</span>
      </div>
    </div>
  );
};

export default K8sThreeTopology;
