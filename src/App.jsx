import { Suspense, lazy, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { HelmetProvider } from "@dr.pogodin/react-helmet";
import { MotionConfig } from "motion/react";
import usePageTracking from "./hooks/usePageTracking";

const Home = lazy(() => import("./components/Home/Home"));
const BlogList = lazy(() => import("./components/Blog/BlogList"));
const BlogPost = lazy(() => import("./components/Blog/BlogPost"));

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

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

        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/blogs" element={<BlogList />} />
            <Route path="/blog/:id" element={<BlogPost />} />
          </Routes>
        </Suspense>
      </HelmetProvider>
    </MotionConfig>
  );
}

export default App;
