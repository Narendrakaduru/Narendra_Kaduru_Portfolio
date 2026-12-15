import { Suspense, lazy, useEffect, useRef } from "react";
import {
  Routes,
  Route,
  useLocation,
  useNavigationType,
} from "react-router-dom";
import { HelmetProvider } from "@dr.pogodin/react-helmet";
import { MotionConfig } from "motion/react";
import usePageTracking from "./hooks/usePageTracking";
import AnalyticsConsent from "./components/AnalyticsConsent";
import { prefersReducedMotion } from "./design/designDNA";

const Home = lazy(() => import("./components/Home/Home"));
const BlogList = lazy(() => import("./components/Blog/BlogList"));
const BlogPost = lazy(() => import("./components/Blog/BlogPost"));
const NotFound = lazy(() => import("./components/NotFound/NotFound"));

function hashId(hash) {
  const raw = hash.replace(/^#/, "");
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

const SCROLL_KEYS = [
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Home",
  "End",
  " ",
];

function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const scrollPositions = useRef(new Map());

  // Record positions while the visitor scrolls. Reading scrollY only when the
  // route changes would capture 0: the lazy page swap collapses the document
  // and the browser clamps the old scroll position first.
  useEffect(() => {
    const key = location.key;
    const save = () => scrollPositions.current.set(key, window.scrollY);
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [location.key]);

  useEffect(() => {
    if (location.hash) {
      const id = hashId(location.hash);
      if (!id) return undefined;

      let cancelled = false;
      let frame = null;
      let stableFrames = 0;
      const startedAt = performance.now();
      let lastFrame = startedAt;
      // Reduced motion still needs the position tracked while lazy sections
      // load - it just snaps instead of easing.
      const reducedMotion = prefersReducedMotion();

      const finish = () => {
        cancelled = true;
        if (frame) window.cancelAnimationFrame(frame);
        frame = null;
      };

      // Chase the target instead of animating to a fixed position: lazy
      // sections above the anchor mount while we scroll and push it further
      // down. Exponential easing keeps that correction smooth, and it settles
      // once the target has held still for a few frames.
      const step = (now) => {
        if (cancelled) return;

        const target = document.getElementById(id);
        if (target) {
          const maxScroll = Math.max(
            0,
            document.documentElement.scrollHeight - window.innerHeight
          );
          const targetY = Math.min(
            maxScroll,
            Math.max(0, target.getBoundingClientRect().top + window.scrollY)
          );
          const current = window.scrollY;
          const distance = targetY - current;

          if (Math.abs(distance) < 1) {
            stableFrames += 1;
            if (stableFrames > 8) {
              finish();
              return;
            }
          } else {
            stableFrames = 0;
            const elapsed = Math.min(64, Math.max(1, now - lastFrame));
            const easing = reducedMotion ? 1 : 1 - Math.exp(-elapsed / 130);
            window.scrollTo({
              top: current + distance * easing,
              left: 0,
              behavior: "instant",
            });
          }
        }

        lastFrame = now;
        if (now - startedAt > 15000) {
          finish();
          return;
        }
        frame = window.requestAnimationFrame(step);
      };

      if (navigationType === "POP") {
        frame = window.requestAnimationFrame(() => {
          document
            .getElementById(id)
            ?.scrollIntoView({ behavior: "instant", block: "start" });
        });
      } else {
        frame = window.requestAnimationFrame(step);
      }

      // A wheel, touch or keyboard scroll means the visitor has taken over.
      const stop = () => finish();
      const onKeyDown = (event) => {
        if (SCROLL_KEYS.includes(event.key)) stop();
      };

      window.addEventListener("wheel", stop, { passive: true });
      window.addEventListener("touchstart", stop, { passive: true });
      window.addEventListener("keydown", onKeyDown);
      return () => {
        finish();
        window.removeEventListener("wheel", stop);
        window.removeEventListener("touchstart", stop);
        window.removeEventListener("keydown", onKeyDown);
      };
    }

    if (navigationType === "POP") {
      const saved = scrollPositions.current.get(location.key);
      if (typeof saved === "number") {
        const frame = window.requestAnimationFrame(() =>
          window.scrollTo({ top: saved, left: 0, behavior: "instant" })
        );
        return () => window.cancelAnimationFrame(frame);
      }
      return undefined;
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    return undefined;
  }, [location.pathname, location.hash, location.key, navigationType]);

  return null;
}

function PageTracker() {
  usePageTracking();
  return null;
}

function RouteFocus() {
  const location = useLocation();
  const previousPath = useRef(location.pathname);

  useEffect(() => {
    if (location.pathname === previousPath.current) return undefined;
    previousPath.current = location.pathname;

    let attempts = 0;
    let timer = null;

    const focusMain = () => {
      const main = document.getElementById("main-content");
      if (main) {
        main.focus({ preventScroll: true });
        return;
      }
      attempts += 1;
      if (attempts < 20) timer = window.setTimeout(focusMain, 100);
    };

    timer = window.setTimeout(focusMain, 0);
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [location.pathname]);

  return null;
}

function RouteFallback() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#080B12",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "var(--font-mono)",
        color: "#38BDF8",
        fontSize: "0.85rem",
        letterSpacing: "0.1em",
      }}
    >
      INITIALIZING RUNTIME...
    </div>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HelmetProvider>
        <AnalyticsConsent />
        <PageTracker />
        <ScrollManager />
        <RouteFocus />

        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/blogs" element={<BlogList />} />
            <Route path="/blog/:id" element={<BlogPost />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </HelmetProvider>
    </MotionConfig>
  );
}

export default App;
