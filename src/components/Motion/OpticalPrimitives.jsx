import { useEffect, useRef, useState } from "react";
import { motion as Motion } from "motion/react";
import { DESIGN_DNA, prefersReducedMotion } from "../../design/designDNA";

/**
 * Genjutsu Optical Cursor Aura — subtle GPU-composited radial field
 * Active only on fine-pointer desktop devices and disabled under reduced-motion.
 */
export function OpticalCursorField() {
  const auraRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    if (!window.matchMedia("(pointer: fine)").matches) return undefined;

    const el = auraRef.current;
    if (!el) return undefined;

    let rafId = null;
    let targetX = -999;
    let targetY = -999;

    const update = () => {
      el.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      rafId = null;
    };

    const onMove = (e) => {
      targetX = e.clientX - 240;
      targetY = e.clientY - 240;
      if (rafId === null) {
        rafId = requestAnimationFrame(update);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return <div ref={auraRef} className="optical-cursor-aura" aria-hidden="true" />;
}

/**
 * Masked editorial reveal container following DesignDNA easing.
 */
export function KineticReveal({ children, delay = 0, className = "" }) {
  return (
    <div style={{ overflow: "hidden" }} className={className}>
      <Motion.div
        initial={{ y: "100%", opacity: 0 }}
        whileInView={{ y: "0%", opacity: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{
          duration: DESIGN_DNA.motion.durationReveal,
          delay,
          ease: DESIGN_DNA.motion.easeEditorial,
        }}
      >
        {children}
      </Motion.div>
    </div>
  );
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-";

/**
 * Subtle cryptographic glyph-resolve effect for technical eyebrows and telemetry labels.
 */
export function DecryptText({ text, triggerKey }) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplay(text);
      return undefined;
    }

    let frame = 0;
    const totalFrames = Math.min(14, Math.max(8, text.length));
    const id = setInterval(() => {
      frame += 1;
      const lockedCount = Math.floor((frame / totalFrames) * text.length);
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " " || ch === "·" || ch === "." || idx < lockedCount) return ch;
          return GLYPHS[(idx + frame * 3) % GLYPHS.length];
        })
        .join("");
      setDisplay(next);
      if (frame >= totalFrames) {
        clearInterval(id);
        setDisplay(text);
      }
    }, 28);

    return () => clearInterval(id);
  }, [text, triggerKey]);

  return <>{display}</>;
}
