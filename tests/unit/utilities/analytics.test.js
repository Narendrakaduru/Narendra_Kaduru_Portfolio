import { beforeEach, describe, expect, it, vi } from "vitest";

// The module keeps state between calls, so every test gets a fresh instance.
async function freshAnalytics() {
  vi.resetModules();
  return import("../../../src/lib/analytics.js");
}

function pageViewEvents() {
  return (window.dataLayer ?? []).filter(
    (entry) => entry[0] === "event" && entry[1] === "page_view"
  );
}

describe("analytics consent gating", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.head.innerHTML = "";
    delete window.gtag;
    delete window.dataLayer;
  });

  it("does not load Google Analytics or queue hits without consent", async () => {
    const { loadAnalytics, trackPageView, trackEvent } = await freshAnalytics();

    loadAnalytics();
    trackPageView({ pathname: "/" });
    trackEvent("download_resume");

    expect(document.querySelector('script[src*="googletagmanager"]')).toBeNull();
    expect(window.dataLayer).toBeUndefined();
  });

  it("loads gtag exactly once after consent", async () => {
    const { setAnalyticsConsent, loadAnalytics } = await freshAnalytics();

    setAnalyticsConsent("granted");
    loadAnalytics();

    const scripts = document.querySelectorAll('script[src*="googletagmanager"]');
    expect(scripts).toHaveLength(1);
    expect(scripts[0].src).toContain("G-ZJ4CDK2YX9");
    expect(window.dataLayer[0][0]).toBe("js");
    expect(window.dataLayer[1][0]).toBe("config");
    expect(window.dataLayer[1][2]).toEqual({ send_page_view: false });
  });

  it("sends one page_view per path and skips duplicates", async () => {
    const { setAnalyticsConsent, trackPageView } = await freshAnalytics();

    setAnalyticsConsent("granted");
    trackPageView({ pathname: "/blogs" });
    trackPageView({ pathname: "/blogs" });
    trackPageView({ pathname: "/blog/vagrant-cli", search: "?ref=nav" });

    expect(pageViewEvents().map((entry) => entry[2].page_path)).toEqual([
      "/blogs",
      "/blog/vagrant-cli?ref=nav",
    ]);
  });

  it("does nothing when consent is denied", async () => {
    const { setAnalyticsConsent, trackPageView, trackEvent } = await freshAnalytics();

    setAnalyticsConsent("denied");
    trackPageView({ pathname: "/" });
    trackEvent("download_resume");

    expect(window.dataLayer).toBeUndefined();
  });

  it("persists, reads back and resets the visitor choice", async () => {
    const { getAnalyticsConsent, setAnalyticsConsent, resetAnalyticsConsent } =
      await freshAnalytics();

    expect(getAnalyticsConsent()).toBeNull();
    setAnalyticsConsent("granted");
    expect(window.localStorage.getItem("nk-analytics-consent")).toBe("granted");
    expect(getAnalyticsConsent()).toBe("granted");

    resetAnalyticsConsent();
    expect(window.localStorage.getItem("nk-analytics-consent")).toBeNull();
    expect(getAnalyticsConsent()).toBeNull();
  });

  it("notifies listeners when the choice changes", async () => {
    const { ANALYTICS_CONSENT_EVENT, setAnalyticsConsent, resetAnalyticsConsent } =
      await freshAnalytics();
    const listener = vi.fn();
    window.addEventListener(ANALYTICS_CONSENT_EVENT, listener);

    setAnalyticsConsent("denied");
    resetAnalyticsConsent();

    expect(listener.mock.calls.map(([event]) => event.detail)).toEqual([
      "denied",
      null,
    ]);
    window.removeEventListener(ANALYTICS_CONSENT_EVENT, listener);
  });
});
