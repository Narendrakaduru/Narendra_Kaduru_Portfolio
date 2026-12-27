import { ANALYTICS_ID } from "../config/site";

const CONSENT_KEY = "nk-analytics-consent";
const SCRIPT_ID = "nk-google-analytics";
const VISIT_ENDPOINT = "/api/visit";
const GA_DISABLE_KEY = `ga-disable-${ANALYTICS_ID}`;

export const ANALYTICS_CONSENT_EVENT = "nk:analytics-consent";

let scriptRequested = false;
let lastTrackedPath = null;
let lastVisitPath = null;
// Fallback for private modes or blocked storage. The visitor's choice still
// applies for this session even when localStorage is unavailable.
let memoryConsent = null;

export function getAnalyticsConsent() {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    memoryConsent =
      value === "granted" || value === "denied" ? value : null;
  } catch {
    // Keep the in-memory value.
  }
  return memoryConsent;
}

function notifyConsent(value) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(ANALYTICS_CONSENT_EVENT, { detail: value })
  );
}

function setGoogleAnalyticsDisabled(disabled) {
  if (typeof window === "undefined") return;
  window[GA_DISABLE_KEY] = disabled;
}

function deleteGoogleAnalyticsCookies() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const names = document.cookie
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => name === "_ga" || name.startsWith("_ga_"));

  const host = window.location.hostname;
  const domains = ["", host, host ? `.${host}` : ""].filter(
    (domain, index, all) => domain && all.indexOf(domain) === index
  );

  for (const name of names) {
    for (const domain of ["", ...domains]) {
      document.cookie = `${name}=; Max-Age=0; path=/${
        domain ? `; domain=${domain}` : ""
      }`;
    }
  }
}

export function setAnalyticsConsent(value) {
  if (typeof window === "undefined") return;
  if (value !== "granted" && value !== "denied") return;

  memoryConsent = value;
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // Storage may be unavailable (private mode / blocked cookies).
  }

  // Configure GA before notifying listeners, so the page_view they enqueue is
  // processed after the measurement ID is known.
  if (value === "granted") {
    loadAnalytics();
  } else {
    setGoogleAnalyticsDisabled(true);
    deleteGoogleAnalyticsCookies();
  }
  notifyConsent(value);
}

export function resetAnalyticsConsent() {
  if (typeof window === "undefined") return;
  memoryConsent = null;
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    // Ignore storage failures.
  }
  setGoogleAnalyticsDisabled(true);
  deleteGoogleAnalyticsCookies();
  lastTrackedPath = null;
  lastVisitPath = null;
  notifyConsent(null);
}

function ensureGtagStub() {
  if (typeof window === "undefined") return null;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      // gtag.js expects the raw arguments object pushed to dataLayer.
      window.dataLayer.push(arguments);
    };
  }
  return window.gtag;
}

export function loadAnalytics() {
  if (typeof window === "undefined") return;
  if (getAnalyticsConsent() !== "granted") return;

  setGoogleAnalyticsDisabled(false);
  ensureGtagStub();

  if (scriptRequested || document.getElementById(SCRIPT_ID)) return;
  scriptRequested = true;

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_ID}`;
  document.head.appendChild(script);

  window.gtag("js", new Date());
  window.gtag("config", ANALYTICS_ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
}

export function trackEvent(name, params = {}) {
  if (typeof window === "undefined") return;
  if (getAnalyticsConsent() !== "granted") return;

  ensureGtagStub();
  window.gtag("event", name, params);
}

function browserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
}

// First-party visit log. The server adds the IP address, geo data and parsed
// user agent; the browser only sends page context after consent.
export function trackVisit({ pathname }) {
  if (typeof window === "undefined") return;
  if (getAnalyticsConsent() !== "granted") return;
  if (typeof fetch !== "function") return;

  const payload = {
    path: pathname,
    referrer: document.referrer || "",
    language: navigator.language || "",
    timezone: browserTimezone(),
  };

  try {
    const request = fetch(VISIT_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      credentials: "omit",
      keepalive: true,
    });
    if (request && typeof request.catch === "function") {
      request.catch(() => {
        // Analytics must never interrupt reading the page.
      });
    }
  } catch {
    // Ignore network errors.
  }
}

export function trackPageView({ pathname, search = "" }) {
  if (typeof window === "undefined") return;
  if (getAnalyticsConsent() !== "granted") return;

  const pagePath = `${pathname}${search}`;
  if (lastTrackedPath === pagePath) return;
  lastTrackedPath = pagePath;

  ensureGtagStub();
  window.gtag("event", "page_view", {
    page_title: document.title,
    page_path: pagePath,
    page_location: window.location.href,
  });

  // Query strings can change without a new page. Log the path at most once.
  if (lastVisitPath !== pathname) {
    lastVisitPath = pathname;
    trackVisit({ pathname });
  }
}
