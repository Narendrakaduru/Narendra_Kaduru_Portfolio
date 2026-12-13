import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Helmet } from "@dr.pogodin/react-helmet";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Navbar from "../Navbar/Navbar";
import Hero from "../Hero/Hero";
import Philosophy from "../Philosophy/Philosophy";
import Footer from "../Footer/Footer";
import { OpticalCursorField } from "../Motion/OpticalPrimitives";
import { prefersReducedMotion } from "../../design/designDNA";
import { isSectionScrolling } from "../../utils/scroll";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
  SOCIAL_IMAGE_HEIGHT,
  SOCIAL_IMAGE_URL,
  SOCIAL_IMAGE_WIDTH,
} from "../../config/site";

gsap.registerPlugin(ScrollTrigger);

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

const SECTIONS = [
  { id: "cicd", anchor: "engineering", Component: CicdSimulator },
  { id: "devsecops", anchor: "devsecops", Component: DevSecOpsGate },
  { id: "kubernetes", anchor: "kubernetes", Component: KubernetesCluster },
  { id: "gitops", anchor: "gitops", Component: GitOpsWorkflow },
  { id: "infra", anchor: "automation", Component: InfraAutomation },
  { id: "observability", anchor: "observability", Component: ObservabilitySection },
  { id: "experience", anchor: "experience", Component: Experience },
  { id: "technologies", anchor: "technologies", Component: TechEcosystem },
  { id: "projects", anchor: "projects", Component: Projects },
  { id: "blog", anchor: "blog", Component: BlogSection },
  { id: "contact", anchor: "contact", Component: Contact },
];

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
        color: "var(--text-dim)",
      }}
    >
      LOADING MODULE...
    </div>
  );
}

/**
 * Mount a heavy section only when it approaches the viewport. This avoids
 * starting every simulator and WebGL canvas during the initial page load.
 */
function DeferredSection({ children, anchor, forceRender = false }) {
  const containerRef = useRef(null);
  const [shouldRender, setShouldRender] = useState(false);
  const { hash } = useLocation();
  const hashMatches = Boolean(anchor) && hash === `#${anchor}`;
  const mount = shouldRender || forceRender || hashMatches;

  useEffect(() => {
    if (mount) {
      setShouldRender(true);
      return undefined;
    }

    const node = containerRef.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setShouldRender(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [mount]);

  return (
    <div ref={containerRef}>
      {mount ? (
        <Suspense fallback={<SectionPlaceholder />}>{children}</Suspense>
      ) : (
        <SectionPlaceholder />
      )}
    </div>
  );
}

function Home() {
  const mainRef = useRef(null);
  const { hash } = useLocation();
  // When deep-linking to a section, mount everything above it so the scroll
  // offset is measured against real content instead of placeholders.
  const targetIndex = SECTIONS.findIndex(
    (section) => section.anchor && hash === `#${section.anchor}`
  );

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const root = mainRef.current;
    if (!root) return undefined;

    const ctx = gsap.context(() => {}, mainRef);
    const seen = new WeakSet();
    let frame = null;

    const setupReveals = () => {
      ctx.add(() => {
        gsap.utils.toArray(".eng-section-header").forEach((header) => {
          if (seen.has(header)) return;
          seen.add(header);

          gsap.from(header, {
            y: 22,
            opacity: 0,
            duration: 0.7,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: header,
              start: "top 88%",
              once: true,
            },
          });
        });
      });
      // Lazy sections change page height as they mount; recompute positions.
      // Skip while a hash-link scroll is animating to avoid resetting it.
      if (!isSectionScrolling()) ScrollTrigger.refresh();
    };

    setupReveals();

    let observer = null;
    let refreshTimer = null;

    // Refresh after the DOM settles, but never while a hash-link scroll is
    // animating: a mid-scroll refresh can snap the page back to the top.
    const scheduleReveals = () => {
      if (refreshTimer) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        refreshTimer = null;
        if (isSectionScrolling()) {
          scheduleReveals();
          return;
        }
        setupReveals();
      }, 300);
    };

    if (typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(() => {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = null;
          scheduleReveals();
        });
      });
      observer.observe(root, { childList: true, subtree: true });
    }

    return () => {
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      if (refreshTimer) window.clearTimeout(refreshTimer);
      ctx.revert();
    };
  }, []);

  return (
    <>
      <Helmet>
        <title>{SITE_TITLE}</title>
        <meta name="description" content={SITE_DESCRIPTION} />
        <link rel="canonical" href={`${SITE_URL}/`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta
          property="og:title"
          content="Narendra Kaduru - DevOps, Cloud & DevSecOps Engineer"
        />
        <meta property="og:description" content={SITE_DESCRIPTION} />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta property="og:image" content={SOCIAL_IMAGE_URL} />
        <meta
          property="og:image:alt"
          content="Narendra Kaduru - DevOps, Cloud & DevSecOps Engineer"
        />
        <meta property="og:image:width" content={SOCIAL_IMAGE_WIDTH} />
        <meta property="og:image:height" content={SOCIAL_IMAGE_HEIGHT} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content="Narendra Kaduru - DevOps, Cloud & DevSecOps Engineer"
        />
        <meta name="twitter:description" content={SITE_DESCRIPTION} />
        <meta name="twitter:image" content={SOCIAL_IMAGE_URL} />
        <meta
          name="twitter:image:alt"
          content="Narendra Kaduru - DevOps, Cloud & DevSecOps Engineer"
        />
      </Helmet>
      <OpticalCursorField />
      <a href="#main-content" className="sr-only-focusable">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" ref={mainRef} style={{ position: "relative", zIndex: 1 }}>
        <Hero />
        <Philosophy />
        {SECTIONS.map((section, index) => {
          const Section = section.Component;
          return (
            <DeferredSection
              key={section.id}
              anchor={section.anchor}
              forceRender={targetIndex !== -1 && index <= targetIndex}
            >
              <Section />
            </DeferredSection>
          );
        })}
      </main>
      <Footer />
    </>
  );
}

export default Home;
