import { Suspense, useEffect, useRef, useState } from "react";

export function SectionPlaceholder({ minHeight = 260 }) {
  return (
    <div
      style={{
        minHeight,
        borderTop: "1px solid rgba(148, 163, 184, 0.12)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "var(--font-mono)",
        fontSize: "0.75rem",
        color: "var(--text-dim)",
      }}
      aria-hidden="true"
    >
      LOADING MODULE...
    </div>
  );
}

/**
 * Mounts a heavy below-the-fold section only when it approaches the viewport.
 * Each section gets its own Suspense boundary so one slow chunk cannot delay
 * every other section.
 */
const LazySection = ({
  children,
  forceLoad = false,
  minHeight = 260,
}) => {
  const targetRef = useRef(null);
  const [visible, setVisible] = useState(forceLoad);

  useEffect(() => {
    if (forceLoad) setVisible(true);
  }, [forceLoad]);

  useEffect(() => {
    if (visible) return undefined;

    const target = targetRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [visible]);

  if (visible) {
    return (
      <Suspense fallback={<SectionPlaceholder minHeight={minHeight} />}>
        {children}
      </Suspense>
    );
  }

  return (
    <div ref={targetRef}>
      <SectionPlaceholder minHeight={minHeight} />
    </div>
  );
};

export default LazySection;
