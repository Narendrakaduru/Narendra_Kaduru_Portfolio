import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ANALYTICS_ID } from "../../../src/config/site.js";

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
  let fetchMock;

  beforeEach(() => {
    window.localStorage.clear();
    document.head.innerHTML = "";
    document.cookie = "_ga=; Max-Age=0; path=/";
    delete window.gtag;
    delete window.dataLayer;
    delete window[`ga-disable-${ANALYTICS_ID}`];
    fetchMock = vi.fn(() => Promise.resolve({ ok: true, status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not load analytics or send a visit without consent", async () => {
    const { loadAnalytics, trackPageView, trackEvent } = await freshAnalytics();

    loadAnalytics();
    trackPageView({ pathname: "/" });
    trackEvent("download_resume");

    expect(document.querySelector('script[src*="googletagmanager"]')).toBeNull();
    expect(window.dataLayer).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("loads gtag exactly once after consent with ad personalisation off", async () => {
    const { setAnalyticsConsent, loadAnalytics } = await freshAnalytics();
    expect(window[`ga-disable-${ANALYTICS_ID}`]).toBeUndefined();

    setAnalyticsConsent("granted");
    loadAnalytics();

    expect(window[`ga-disable-${ANALYTICS_ID}`]).toBe(false);
    const scripts = document.querySelectorAll('script[src*="googletagmanager"]');
    expect(scripts).toHaveLength(1);
    expect(scripts[0].src).toContain(ANALYTICS_ID);
    expect(window.dataLayer[0][0]).toBe("js");
    expect(window.dataLayer[1][0]).toBe("config");
    expect(window.dataLayer[1][2]).toEqual({
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends one page_view and one visit per path and skips duplicates", async () => {
    const { setAnalyticsConsent, trackPageView } = await freshAnalytics();

    setAnalyticsConsent("granted");
    trackPageView({ pathname: "/blogs" });
    trackPageView({ pathname: "/blogs" });
    trackPageView({ pathname: "/blog/vagrant-cli", search: "?ref=nav" });
    // A query-only change is another GA page view, but not another visit row.
    trackPageView({ pathname: "/blog/vagrant-cli", search: "?ref=footer" });

    expect(pageViewEvents().map((entry) => entry[2].page_path)).toEqual([
      "/blogs",
      "/blog/vagrant-cli?ref=nav",
      "/blog/vagrant-cli?ref=footer",
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/visit");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("omit");
    expect(init.keepalive).toBe(true);
    expect(init.headers).toEqual({ "Content-Type": "application/json" });

    const payloads = fetchMock.mock.calls.map(([, options]) =>
      JSON.parse(options.body)
    );
    expect(payloads[0]).toMatchObject({
      path: "/blogs",
      referrer: "",
      language: navigator.language,
    });
    expect(Object.keys(payloads[0]).sort()).toEqual([
      "language",
      "path",
      "referrer",
      "timezone",
    ]);
    expect(typeof payloads[0].timezone).toBe("string");
    // Query strings stay out of the first-party visit log.
    expect(payloads[1].path).toBe("/blog/vagrant-cli");
    expect(payloads[1]).not.toHaveProperty("ip");
  });

  it("does nothing when consent is denied and disables Google Analytics", async () => {
    const { setAnalyticsConsent, trackPageView, trackEvent } = await freshAnalytics();

    setAnalyticsConsent("denied");
    trackPageView({ pathname: "/" });
    trackEvent("download_resume");

    expect(window.dataLayer).toBeUndefined();
    expect(window[`ga-disable-${ANALYTICS_ID}`]).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("persists, reads back and resets the visitor choice", async () => {
    const { getAnalyticsConsent, setAnalyticsConsent, resetAnalyticsConsent } =
      await freshAnalytics();

    expect(getAnalyticsConsent()).toBeNull();
    setAnalyticsConsent("granted");
    expect(window.localStorage.getItem("nk-analytics-consent")).toBe("granted");
    expect(getAnalyticsConsent()).toBe("granted");
    expect(window[`ga-disable-${ANALYTICS_ID}`]).toBe(false);

    resetAnalyticsConsent();
    expect(window.localStorage.getItem("nk-analytics-consent")).toBeNull();
    expect(getAnalyticsConsent()).toBeNull();
    expect(window[`ga-disable-${ANALYTICS_ID}`]).toBe(true);
  });

  it("stops sending visits and removes GA cookies when consent is withdrawn", async () => {
    const { setAnalyticsConsent, trackPageView, resetAnalyticsConsent } =
      await freshAnalytics();

    setAnalyticsConsent("granted");
    trackPageView({ pathname: "/" });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    document.cookie = "_ga=GA1.1.12345; path=/";
    document.cookie = "_ga_ABC123=GS1.1.67890; path=/";
    resetAnalyticsConsent();

    expect(document.cookie).not.toContain("_ga=GA1.1.12345");
    expect(document.cookie).not.toContain("_ga_ABC123=GS1.1.67890");
    expect(window[`ga-disable-${ANALYTICS_ID}`]).toBe(true);

    trackPageView({ pathname: "/blogs" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    // Only the page view sent before consent was withdrawn is in the queue.
    expect(pageViewEvents().map((entry) => entry[2].page_path)).toEqual(["/"]);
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
