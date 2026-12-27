import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, ChevronDown } from "lucide-react";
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
  // card rather than leaving it at the bottom of the page.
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
      aria-labelledby="analytics-consent-title"
      aria-live="polite"
    >
      <div className="analytics-consent-head">
        <span className="analytics-consent-icon" aria-hidden="true">
          <BarChart3 size={18} />
        </span>
        <h2 id="analytics-consent-title" className="analytics-consent-title">
          Visit statistics
        </h2>
      </div>

      <p className="analytics-consent-text">
        May I count which pages you read? With your permission, this site uses
        Google Analytics and a first-party visit log. Google receives your IP
        address and visit data. My server records your IP address, page,
        referrer, browser and approximate location in a first-party visit log
        that only I can access. Nothing loads or is logged until you allow it,
        and you can change your mind under &ldquo;Cookie settings&rdquo; in the
        footer.
      </p>

      <p className="analytics-consent-details-row">
        <Link to="/privacy/" className="analytics-consent-details">
          Details
        </Link>
      </p>

      <details className="analytics-consent-services">
        <summary>
          <span>Services and cookies</span>
          <ChevronDown size={14} aria-hidden="true" />
        </summary>
        <ul>
          <li>
            <strong>Google Analytics 4:</strong> page address, referrer,
            browser/device information and IP-derived location. Sets{" "}
            <code>_ga</code> and <code>_ga_*</code> cookies only after you
            allow it.
          </li>
          <li>
            <strong>First-party visit log:</strong> IP address, approximate
            location from Netlify, page, referrer, browser/device, language and
            timezone, stored in a private log that only I can access.
          </li>
        </ul>
      </details>

      <div className="analytics-consent-actions">
        <button
          type="button"
          className="analytics-consent-btn"
          onClick={() => setAnalyticsConsent("denied")}
        >
          No, thanks
        </button>
        <button
          type="button"
          className="analytics-consent-btn analytics-consent-btn--primary"
          onClick={() => setAnalyticsConsent("granted")}
        >
          Allow
        </button>
      </div>
    </section>
  );
};

export default AnalyticsConsent;
