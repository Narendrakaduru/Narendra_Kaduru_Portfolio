import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  ANALYTICS_CONSENT_EVENT,
  trackPageView,
} from "../lib/analytics";

/**
 * Sends a GA4 page_view only after the visitor has granted analytics consent.
 * The consent listener covers the case where someone accepts while already on
 * the page: no route change happens, but the current page still needs a view.
 */
export default function usePageTracking() {
  const location = useLocation();
  const { pathname, search } = location;

  useEffect(() => {
    const page = { pathname, search };
    trackPageView(page);

    const onConsentChange = (event) => {
      if (event.detail === "granted") trackPageView(page);
    };

    window.addEventListener(ANALYTICS_CONSENT_EVENT, onConsentChange);
    return () =>
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, onConsentChange);
  }, [pathname, search]);
}
