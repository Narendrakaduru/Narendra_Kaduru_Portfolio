/**
 * DesignDNA — Unified visual, spatial, and motion tokens
 * Shared across DOM, GSAP ScrollTrigger, Motion, and Three.js shaders/materials.
 */
export const DESIGN_DNA = {
  palette: {
    void: "#fbf9f4",
    surface: "#f3eee4",
    elevated: "#fffdf8",
    terminal: "#f6f1e8",
    blue: "#a14224",
    purple: "#85510f",
    green: "#2f6b45",
    amber: "#85510f",
    red: "#a52a1f",
    textPrimary: "#191714",
    textMuted: "#6b645a",
    textDim: "#6b645a",
  },
  webgl: {
    voidHex: 0xfbf9f4,
    surfaceHex: 0xfffdf8,
    blueHex: 0xa14224,
    purpleHex: 0x85510f,
    greenHex: 0x2f6b45,
    amberHex: 0x85510f,
    redHex: 0xa52a1f,
    gridHex: 0xc9bfae,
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
