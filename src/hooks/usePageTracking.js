import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { GA_MEASUREMENT_ID } from "../config/site";

/**
 * Send an explicit GA4 page_view for every client-side route change. The
 * initial gtag config disables automatic page views so hash links and lazy
 * routes are counted exactly once.
 */
export default function usePageTracking() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (typeof window.gtag !== "function") return undefined;

    // Wait one frame so Helmet has committed the route's <title>.
    const frame = window.requestAnimationFrame(() => {
      window.gtag("event", "page_view", {
        page_path: pathname + search,
        page_title: document.title,
        page_location: window.location.href,
        send_to: GA_MEASUREMENT_ID,
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [pathname, search]);
}
