import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "./src/config/site.js";

// Replace the canonical-URL tokens in index.html at dev and build time so the
// static shell and the React metadata never drift apart.
function htmlMetadataPlugin() {
  const tokens = {
    __SITE_URL__: SITE_URL,
    __SITE_NAME__: SITE_NAME,
    __SITE_TITLE__: SITE_TITLE,
    __SITE_DESCRIPTION__: SITE_DESCRIPTION,
  };

  return {
    name: "portfolio:html-metadata",
    transformIndexHtml(html) {
      return Object.entries(tokens).reduce(
        (output, [token, value]) => output.replaceAll(token, value),
        html
      );
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), htmlMetadataPlugin()],
  resolve: {
    dedupe: ["react", "react-dom"],
  },
  build: {
    // three.js is an intentionally lazy-loaded chunk; keep the warning
    // threshold aligned with that known size instead of flagging it.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/scheduler/")
          ) {
            return "react-vendor";
          }
          if (id.includes("node_modules/three")) {
            return "three";
          }
          if (
            id.includes("react-syntax-highlighter") ||
            id.includes("refractor") ||
            id.includes("prismjs")
          ) {
            return "syntax-highlighter";
          }
          if (id.includes("gsap")) {
            return "gsap";
          }
          if (
            id.includes("node_modules/motion") ||
            id.includes("node_modules/framer-motion")
          ) {
            return "motion";
          }
          return undefined;
        },
      },
    },
  },
});
