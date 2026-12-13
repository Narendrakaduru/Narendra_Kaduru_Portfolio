import { Suspense, lazy, useEffect } from "react";
import {
  Routes,
  Route,
  useLocation,
  useNavigationType,
} from "react-router-dom";
import { HelmetProvider } from "@dr.pogodin/react-helmet";
import { MotionConfig } from "motion/react";
import usePageTracking from "./hooks/usePageTracking";
import { scrollToElement } from "./utils/scroll";
import ErrorBoundary from "./components/ErrorBoundary";
import NotFound from "./components/NotFound/NotFound";

const Home = lazy(() => import("./components/Home/Home"));
const BlogList = lazy(() => import("./components/Blog/BlogList"));
const BlogPost = lazy(() => import("./components/Blog/BlogPost"));

function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    // Direct loads, refreshes, and back/forward entries: the browser's native
    // hash scroll runs before lazy sections exist, so redo it once the target
    // mounts. HashLink clicks (PUSH/REPLACE) handle their own offset-aware
    // scrolling, so they are intentionally skipped here.
    if (hash && navigationType === "POP") {
      const id = decodeURIComponent(hash.slice(1));
      if (!id) return undefined;

      let timer = null;
      let attempts = 0;
      let stopCorrection = null;

      const scrollToHash = () => {
        const target = document.getElementById(id);
        if (target) {
          stopCorrection = scrollToElement(target, { behavior: "instant" });
          return;
        }
        attempts += 1;
        if (attempts < 100) {
          timer = window.setTimeout(scrollToHash, 50);
        }
      };

      scrollToHash();
      return () => {
        if (timer) window.clearTimeout(timer);
        if (stopCorrection) stopCorrection();
      };
    }

    if (!hash && navigationType !== "POP") {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }

    return undefined;
  }, [pathname, hash, key, navigationType]);

  return null;
}

function PageTracker() {
  usePageTracking();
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
        <PageTracker />
        <ScrollManager />

        <ErrorBoundary>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/blogs" element={<BlogList />} />
              <Route path="/blog/:id" element={<BlogPost />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </HelmetProvider>
    </MotionConfig>
  );
}

export default App;
