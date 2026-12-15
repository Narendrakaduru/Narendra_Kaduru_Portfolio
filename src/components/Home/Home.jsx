import { lazy, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "../Navbar/Navbar";
import Hero from "../Hero/Hero";
import Philosophy from "../Philosophy/Philosophy";
import Footer from "../Footer/Footer";
import Seo from "../Seo";
import LazySection from "./LazySection";
import SkipLink from "../SkipLink";
import { OpticalCursorField } from "../Motion/OpticalPrimitives";
import { SITE_DESCRIPTION, SITE_TITLE } from "../../config/site";
import { prefersReducedMotion } from "../../design/designDNA";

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

function Home() {
  const mainRef = useRef(null);
  const { hash } = useLocation();

  // Section headers live inside lazy sections, so observe them as they mount
  // instead of running a one-shot GSAP query while Suspense is still loading.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const main = mainRef.current;
    if (!main || typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("eng-section-header--revealed");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    const register = () => {
      main
        .querySelectorAll(".eng-section-header:not([data-reveal-registered])")
        .forEach((header) => {
          header.setAttribute("data-reveal-registered", "true");
          header.classList.add("eng-section-header--reveal");
          observer.observe(header);
        });
    };

    register();
    const mutations = new MutationObserver(register);
    mutations.observe(main, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  const force = (id) => hash === `#${id}`;

  return (
    <>
      <Seo
        title={SITE_TITLE}
        description={SITE_DESCRIPTION}
        path="/"
      />
      <OpticalCursorField />
      <SkipLink />
      <Navbar />
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        style={{ position: "relative", zIndex: 1 }}
      >
        <Hero />
        <Philosophy />
        <LazySection forceLoad={force("engineering")} minHeight={560}>
          <CicdSimulator />
        </LazySection>
        <LazySection forceLoad={force("devsecops")} minHeight={500}>
          <DevSecOpsGate />
        </LazySection>
        <LazySection forceLoad={force("kubernetes")} minHeight={560}>
          <KubernetesCluster />
        </LazySection>
        <LazySection forceLoad={force("gitops")} minHeight={500}>
          <GitOpsWorkflow />
        </LazySection>
        <LazySection forceLoad={force("automation")} minHeight={500}>
          <InfraAutomation />
        </LazySection>
        <LazySection forceLoad={force("observability")} minHeight={560}>
          <ObservabilitySection />
        </LazySection>
        <LazySection forceLoad={force("experience")} minHeight={480}>
          <Experience />
        </LazySection>
        <LazySection
          forceLoad={force("technologies") || force("skills")}
          minHeight={620}
        >
          <TechEcosystem />
        </LazySection>
        <LazySection forceLoad={force("projects")} minHeight={520}>
          <Projects />
        </LazySection>
        <LazySection forceLoad={force("blog")} minHeight={520}>
          <BlogSection />
        </LazySection>
        <LazySection forceLoad={force("contact")} minHeight={520}>
          <Contact />
        </LazySection>
      </main>
      <Footer />
    </>
  );
}

export default Home;
