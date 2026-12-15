import { useEffect, useRef, useState } from "react";
import {
  ANALYTICS_CONSENT_EVENT,
  getAnalyticsConsent,
  loadAnalytics,
  setAnalyticsConsent,
} from "../lib/analytics";

const AnalyticsConsent = () => {
  const [consent, setConsent] = useState(() => getAnalyticsConsent());
  const bannerRef = useRef(null);
  const previousConsent = useRef(consent);

  useEffect(() => {
    if (consent === "granted") loadAnalytics();

    const onConsentChange = (event) => setConsent(event.detail ?? null);
    window.addEventListener(ANALYTICS_CONSENT_EVENT, onConsentChange);
    return () =>
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, onConsentChange);
  }, [consent]);

  // Reopening analytics settings from the footer should move focus into the
  // banner rather than leaving it at the bottom of the page.
  useEffect(() => {
    const wasChosen = previousConsent.current !== null;
    previousConsent.current = consent;

    if (consent !== null || !wasChosen) return undefined;

    const frame = window.requestAnimationFrame(() => {
      bannerRef.current?.querySelector("button")?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [consent]);

  if (consent !== null) return null;

  return (
    <section
      ref={bannerRef}
      className="analytics-consent"
      aria-label="Analytics consent"
      aria-live="polite"
    >
      <p className="analytics-consent-text">
        This site can use optional Google Analytics to understand which
        engineering write-ups are useful. Analytics stays off until you accept.
      </p>
      <div className="analytics-consent-actions">
        <button
          type="button"
          className="analytics-consent-btn analytics-consent-btn--primary"
          onClick={() => setAnalyticsConsent("granted")}
        >
          Accept
        </button>
        <button
          type="button"
          className="analytics-consent-btn"
          onClick={() => setAnalyticsConsent("denied")}
        >
          Decline
        </button>
      </div>
    </section>
  );
};

export default AnalyticsConsent;
