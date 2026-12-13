// Height of the fixed navigation bar. Section jumps must stop below it.
export const HEADER_OFFSET = 72;

// Breathing room between the navbar and the section content when jumping.
const CONTENT_GAP = 8;

let activeScrolls = 0;

/**
 * True while a programmatic section scroll (and its layout corrections) is
 * running. ScrollTrigger refresh must be deferred meanwhile, because a refresh
 * during a smooth scroll can reset the position.
 */
export const isSectionScrolling = () => activeScrolls > 0;

/**
 * Scroll a section into view, aligned just below the fixed navbar.
 *
 * Lazy-loaded sections above the target can mount after the first scroll and
 * push it out of place, so the position is re-checked for a short window and
 * corrected until the layout settles. Any user input cancels the corrections.
 *
 * @returns {() => void} cleanup for the correction loop
 */
export function scrollToElement(element, { behavior = "smooth" } = {}) {
  if (!element || typeof window === "undefined") return () => {};

  // Sections carry large top padding (6.5rem), so align the first content line
  // below the navbar instead of the section's empty padding box.
  const targetTop = () => {
    const elementTop = element.getBoundingClientRect().top + window.scrollY;
    if (elementTop <= HEADER_OFFSET) return 0;

    const styles = window.getComputedStyle(element);
    const inset =
      (parseFloat(styles.paddingTop) || 0) +
      (parseFloat(styles.borderTopWidth) || 0);

    return Math.max(
      0,
      elementTop + inset - HEADER_OFFSET - CONTENT_GAP
    );
  };

  window.scrollTo({ top: targetTop(), behavior });

  activeScrolls += 1;

  let timer = null;
  let cancelled = false;
  let finished = false;
  let stableSamples = 0;
  let lastScrollY = window.scrollY;
  const startedAt = Date.now();

  const cleanup = () => {
    if (finished) return;
    finished = true;
    cancelled = true;
    activeScrolls = Math.max(0, activeScrolls - 1);
    if (timer) window.clearTimeout(timer);
    timer = null;
    window.removeEventListener("wheel", cancel);
    window.removeEventListener("touchstart", cancel);
    window.removeEventListener("keydown", cancel);
  };

  const cancel = () => cleanup();

  window.addEventListener("wheel", cancel, { passive: true, once: true });
  window.addEventListener("touchstart", cancel, { passive: true, once: true });
  window.addEventListener("keydown", cancel, { once: true });

  const tick = () => {
    if (cancelled) return;

    if (Date.now() - startedAt > 3000) {
      cleanup();
      return;
    }

    const y = window.scrollY;
    const animationSettled = Math.abs(y - lastScrollY) < 2;
    lastScrollY = y;

    if (!animationSettled) {
      // Smooth scroll is still running; let it finish before correcting.
      stableSamples = 0;
    } else if (Math.abs(y - targetTop()) > 3) {
      // Something (layout shift, ScrollTrigger) moved us off target.
      stableSamples = 0;
      window.scrollTo({ top: targetTop(), behavior: "auto" });
    } else {
      stableSamples += 1;
      if (stableSamples >= 4) {
        cleanup();
        return;
      }
    }

    timer = window.setTimeout(tick, 150);
  };

  timer = window.setTimeout(tick, 150);

  return cleanup;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Ready-made `scroll` handler for react-router-hash-link's HashLink. */
export function hashScroll(element) {
  return scrollToElement(element, {
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
}
