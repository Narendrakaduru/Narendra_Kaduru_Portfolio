import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { DESIGN_DNA, isWebGLAvailable, prefersReducedMotion } from "../../design/designDNA";

const DOMAIN_COORDS = {
  vcs: [-3.2, 1.4, -0.6],
  cicd: [-0.2, 1.6, 0.8],
  devsecops: [2.9, 1.3, -0.5],
  containers: [-2.8, 0.0, 1.4],
  gitops: [0.0, 0.1, 1.8],
  orchestration: [2.8, 0.0, 1.1],
  config: [-2.5, -1.4, -1.0],
  cloud: [0.2, -1.3, -0.4],
  monitoring: [2.9, -1.4, -0.8],
  db: [-1.1, -2.0, 1.2],
  scripting: [1.5, -2.0, 1.1],
};

function parseHexColor(cssHex) {
  return parseInt(cssHex.replace("#", ""), 16);
}

const EcosystemThreeGraph = ({ domains, edges, activeDomainId, onSelectDomain }) => {
  const mountRef = useRef(null);
  const activeIdRef = useRef(activeDomainId);
  const onSelectRef = useRef(onSelectDomain);
  const [hoveredDomain, setHoveredDomain] = useState(null);
  const [labels, setLabels] = useState([]);

  useEffect(() => {
    activeIdRef.current = activeDomainId;
  }, [activeDomainId]);

  useEffect(() => {
    onSelectRef.current = onSelectDomain;
  }, [onSelectDomain]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !isWebGLAvailable()) return undefined;

    const reduced = prefersReducedMotion();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 430;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(DESIGN_DNA.webgl.voidHex, 0.045);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);
    camera.position.set(0, 0.5, 9.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Subtle orbital ring
    const ringGeo = new THREE.RingGeometry(3.8, 3.83, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2.3;
    rootGroup.add(ringMesh);

    const nodeGeo = new THREE.IcosahedronGeometry(0.28, 0);
    const haloGeo = new THREE.RingGeometry(0.36, 0.42, 24);
    const nodeMap = new Map();
    const pickTargets = [];

    domains.forEach((domain) => {
      const coords = DOMAIN_COORDS[domain.id] || [0, 0, 0];
      const colorHex = parseHexColor(domain.color);

      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.85,
      });
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.set(coords[0], coords[1], coords[2]);
      mesh.userData = { domainId: domain.id, label: domain.label };

      const haloMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.25,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      mesh.add(halo);

      rootGroup.add(mesh);
      nodeMap.set(domain.id, { mesh, mat, haloMat, domain });
      pickTargets.push(mesh);
    });

    // Edge lines
    const edgeEntries = edges
      .map((edge) => {
        const from = DOMAIN_COORDS[edge.from];
        const to = DOMAIN_COORDS[edge.to];
        if (!from || !to) return null;

        const geo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(...from),
          new THREE.Vector3(...to),
        ]);
        const mat = new THREE.LineBasicMaterial({
          color: DESIGN_DNA.webgl.blueHex,
          transparent: true,
          opacity: 0.2,
        });
        const line = new THREE.Line(geo, mat);
        rootGroup.add(line);
        return { edge, geo, mat };
      })
      .filter(Boolean);

    // Raycaster & Orbit interaction
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const orbit = { drag: false, moved: false, lastX: 0, lastY: 0, rotY: 0, rotX: 0.08, targetY: 0, targetX: 0.08 };

    const updatePointer = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / (rect.height || 1)) * 2 + 1;
    };

    const onDown = (e) => {
      orbit.drag = true;
      orbit.moved = false;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
    };

    const onMove = (e) => {
      updatePointer(e);
      if (orbit.drag) {
        const dx = e.clientX - orbit.lastX;
        const dy = e.clientY - orbit.lastY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) orbit.moved = true;
        orbit.lastX = e.clientX;
        orbit.lastY = e.clientY;
        orbit.targetY += dx * 0.007;
        orbit.targetX = Math.max(-0.55, Math.min(0.55, orbit.targetX + dy * 0.005));
      }

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.domainId;
        renderer.domElement.style.cursor = "pointer";
        setHoveredDomain(hits[0].object.userData.label);
        if (!orbit.drag && hitId) {
          // Subtle hover indication handled in animation loop
        }
      } else {
        renderer.domElement.style.cursor = orbit.drag ? "grabbing" : "grab";
        setHoveredDomain(null);
      }
    };

    const onUp = (e) => {
      if (!orbit.moved && orbit.drag) {
        updatePointer(e);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(pickTargets, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.domainId;
          if (hitId && onSelectRef.current) {
            onSelectRef.current(hitId);
          }
        }
      }
      orbit.drag = false;
    };

    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 430;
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
    let frameCount = 0;
    const tempVec = new THREE.Vector3();

    const animate = () => {
      if (isVisible) {
        const activeId = activeIdRef.current;

        if (!reduced && !orbit.drag) {
          orbit.targetY += 0.0016;
        }
        orbit.rotY += (orbit.targetY - orbit.rotY) * 0.07;
        orbit.rotX += (orbit.targetX - orbit.rotX) * 0.07;

        rootGroup.rotation.y = orbit.rotY;
        rootGroup.rotation.x = orbit.rotX;

        // Highlight active domain + connected edges
        const connectedSet = new Set([activeId]);
        edgeEntries.forEach(({ edge, mat }) => {
          const isLinked = edge.from === activeId || edge.to === activeId;
          if (isLinked) {
            connectedSet.add(edge.from);
            connectedSet.add(edge.to);
          }
          mat.opacity += ((isLinked ? 0.85 : 0.14) - mat.opacity) * 0.12;
          mat.color.setHex(
            isLinked ? DESIGN_DNA.webgl.blueHex : 0x334155
          );
        });

        nodeMap.forEach(({ mesh, mat, haloMat }, id) => {
          const isSelected = id === activeId;
          const isRelated = connectedSet.has(id);
          const targetScale = isSelected ? 1.45 : isRelated ? 1.05 : 0.78;
          mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);
          mat.opacity += ((isSelected ? 1 : isRelated ? 0.85 : 0.35) - mat.opacity) * 0.12;
          haloMat.opacity += ((isSelected ? 0.85 : 0.15) - haloMat.opacity) * 0.12;
          mesh.children[0].lookAt(camera.position);
        });

        renderer.render(scene, camera);

        // Project 3D positions to 2D labels every 2 frames for smooth zero-jank overlays
        frameCount += 1;
        if (frameCount % 2 === 0 || reduced) {
          const w = container.clientWidth || 640;
          const h = container.clientHeight || 430;
          const projected = [];
          nodeMap.forEach(({ mesh, domain }, id) => {
            mesh.getWorldPosition(tempVec);
            tempVec.project(camera);
            const sx = (tempVec.x * 0.5 + 0.5) * w;
            const sy = (-tempVec.y * 0.5 + 0.5) * h;
            projected.push({
              id,
              label: domain.label,
              x: sx,
              y: sy,
              active: id === activeId,
              related: connectedSet.has(id),
              z: tempVec.z,
            });
          });
          setLabels(projected);
        }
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
      renderer.domElement.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("resize", onResize);

      ringGeo.dispose();
      ringMat.dispose();
      nodeGeo.dispose();
      haloGeo.dispose();
      nodeMap.forEach(({ mat, haloMat }) => {
        mat.dispose();
        haloMat.dispose();
      });
      edgeEntries.forEach(({ geo, mat }) => {
        geo.dispose();
        mat.dispose();
      });
      renderer.dispose();

      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [domains, edges]);

  return (
    <div className="webgl-stage-wrap" style={{ height: "440px" }}>
      <div
        ref={mountRef}
        style={{ width: "100%", height: "100%" }}
        aria-label="Interactive 3D technical ecosystem constellation"
      />
      {/* Projected 3D labels */}
      <div className="eco-3d-labels" aria-hidden="true">
        {labels.map((lbl) => (
          <span
            key={lbl.id}
            className={`eco-3d-tag ${lbl.active ? "eco-3d-tag--active" : ""}`}
            style={{
              transform: `translate3d(${lbl.x}px, ${lbl.y + 18}px, 0) translateX(-50%)`,
              opacity: lbl.active ? 1 : lbl.related ? 0.8 : 0.4,
            }}
          >
            {lbl.label}
          </span>
        ))}
      </div>
      <div className="webgl-hud-overlay" />
      <div className="webgl-badge-bar">
        <span>
          {hoveredDomain ? `Select: ${hoveredDomain}` : "3D Ecosystem Constellation"}
        </span>
        <span style={{ color: "#38BDF8" }}>Drag to rotate · Click node to inspect</span>
      </div>
    </div>
  );
};

export default EcosystemThreeGraph;
