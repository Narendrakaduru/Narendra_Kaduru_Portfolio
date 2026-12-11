import { Suspense, lazy, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { HelmetProvider, Helmet } from "@dr.pogodin/react-helmet";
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

        <Helmet>
          <meta property="og:title" content="Narendra Kaduru - DevOps, Cloud & DevSecOps Engineer" />
          <meta
            property="og:description"
            content="Senior Software Engineer & DevOps Architect building reliable delivery pipelines, automated infrastructure, DevSecOps gates, and Kubernetes platforms."
          />
          <meta
            property="og:image"
            content="https://narendra-kaduru-portfolio.netlify.app/preview.png"
          />
          <meta
            property="og:url"
            content="https://narendra-kaduru-portfolio.netlify.app/"
          />
          <meta property="og:type" content="website" />

          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content="Narendra Kaduru - DevOps, Cloud & DevSecOps Engineer" />
          <meta
            name="twitter:description"
            content="Senior Software Engineer & DevOps Architect building reliable delivery pipelines, automated infrastructure, DevSecOps gates, and Kubernetes platforms."
          />
          <meta
            name="twitter:image"
            content="https://narendra-kaduru-portfolio.netlify.app/preview.png"
          />

          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Narendra Kaduru | DevOps, Cloud & DevSecOps Engineer</title>
        </Helmet>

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
