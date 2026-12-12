/**
 * DesignDNA — Unified visual, spatial, and motion tokens
 * Shared across DOM, GSAP ScrollTrigger, Motion, and Three.js shaders/materials.
 */
export const DESIGN_DNA = {
  palette: {
    void: "#080B12",
    surface: "#0D111B",
    elevated: "#111726",
    terminal: "#060910",
    blue: "#38BDF8",
    purple: "#8B5CF6",
    green: "#22C55E",
    amber: "#F59E0B",
    red: "#EF4444",
    textPrimary: "#F1F5F9",
    textMuted: "#94A3B8",
    textDim: "#64748B",
  },
  webgl: {
    voidHex: 0x080b12,
    surfaceHex: 0x0d111b,
    blueHex: 0x38bdf8,
    purpleHex: 0x8b5cf6,
    greenHex: 0x22c55e,
    amberHex: 0xf59e0b,
    redHex: 0xef4444,
    gridHex: 0x1e293b,
  },
  motion: {
    easeEditorial: [0.22, 1, 0.36, 1],
    easeSnap: [0.16, 1, 0.3, 1],
    durationReveal: 0.68,
    durationFast: 0.28,
    staggerBase: 0.07,
  },
};

export function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isWebGLAvailable() {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}
