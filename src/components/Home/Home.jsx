import { Suspense, lazy } from "react";
import Navbar from "../Navbar/Navbar";
import Hero from "../Hero/Hero";
import Philosophy from "../Philosophy/Philosophy";
import Footer from "../Footer/Footer";

const CicdSimulator = lazy(() => import("../Engineering/CicdSimulator"));
const DevSecOpsGate = lazy(() => import("../Engineering/DevSecOpsGate"));
const KubernetesCluster = lazy(() => import("../Engineering/KubernetesCluster"));
const GitOpsWorkflow = lazy(() => import("../Engineering/GitOpsWorkflow"));
const InfraAutomation = lazy(() => import("../Engineering/InfraAutomation"));
const ObservabilitySection = lazy(() => import("../Engineering/ObservabilitySection"));
const Experience = lazy(() => import("../Experience/Experience"));
const TechEcosystem = lazy(() => import("../Ecosystem/TechEcosystem"));
const Projects = lazy(() => import("../Projects/Projects"));
const BlogSection = lazy(() => import("../Blog/BlogSection"));
const Contact = lazy(() => import("../Contact/Contact"));

function SectionPlaceholder() {
  return (
    <div
      style={{
        minHeight: "220px",
        borderTop: "1px solid rgba(148, 163, 184, 0.12)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "var(--font-mono)",
        fontSize: "0.75rem",
        color: "#64748B",
      }}
    >
      LOADING MODULE...
    </div>
  );
}

function Home() {
  return (
    <>
      <a href="#main-content" className="sr-only-focusable">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content">
        <Hero />
        <Philosophy />
        <Suspense fallback={<SectionPlaceholder />}>
          <CicdSimulator />
          <DevSecOpsGate />
          <KubernetesCluster />
          <GitOpsWorkflow />
          <InfraAutomation />
          <ObservabilitySection />
          <Experience />
          <TechEcosystem />
          <Projects />
          <BlogSection />
          <Contact />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

export default Home;
