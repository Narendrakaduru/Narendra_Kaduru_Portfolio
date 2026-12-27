import { createSign } from "node:crypto";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_SHEETS_API = "https://sheets.googleapis.com/v4/spreadsheets";
const GOOGLE_SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const DEFAULT_TAB = "Visits";
const MAX_BODY_BYTES = 4096;
const REQUEST_TIMEOUT_MS = 8000;

export const config = {
  path: "/api/visit",
  method: "POST",
  rateLimit: {
    action: "rate_limit",
    aggregateBy: "ip",
    windowSize: 60,
    windowLimit: 20,
  },
};

let cachedToken = null;
let warnedNotConfigured = false;

export function resetVisitCaches() {
  cachedToken = null;
  warnedNotConfigured = false;
}

export function cleanText(value, maxLength) {
  return String(value ?? "")
    .replace(/\p{Cc}+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function normalizeClientIp(raw) {
  const first = String(raw ?? "").split(",")[0].trim();
  if (!first) return "";
  const ip = first.startsWith("::ffff:") ? first.slice(7) : first;
  return ip.slice(0, 64);
}

export function parseUserAgent(raw) {
  const ua = String(raw ?? "");
  const isBot =
    /bot|crawler|spider|crawl|slurp|bingpreview|facebookexternalhit|embedly|pagespeed|lighthouse/i.test(
      ua
    );

  if (isBot) {
    return { browser: "Bot", os: "Other", device: "Bot", isBot: true };
  }

  let browser = "Other";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/Chrome\/|CriOS\//i.test(ua)) browser = "Chrome";
  else if (/Firefox\/|FxiOS\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua)) browser = "Safari";
  else if (/curl\//i.test(ua)) browser = "curl";
  else if (/PostmanRuntime/i.test(ua)) browser = "Postman";

  let os = "Other";
  if (/Windows NT/i.test(ua)) os = "Windows";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Mac OS X|Macintosh/i.test(ua)) os = "macOS";
  else if (/CrOS/i.test(ua)) os = "ChromeOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  let device = "Desktop";
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    device = "Tablet";
  } else if (/Mobi|iPhone|iPod|Android/i.test(ua)) {
    device = "Mobile";
  }

  return { browser, os, device, isBot: false };
}

function geoName(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value.name || value.code || "";
}

export function extractGeo(geo) {
  return {
    country: cleanText(geoName(geo?.country), 80),
    region: cleanText(geoName(geo?.subdivision || geo?.region), 100),
    city: cleanText(geoName(geo?.city), 100),
    timezone: cleanText(geoName(geo?.timezone), 60),
  };
}

export function formatIstTimestamp(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value])
  );
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second} IST`;
}

export function buildVisitRow({
  timestamp = formatIstTimestamp(),
  path,
  referrer = "",
  ip = "",
  geo = {},
  userAgent = "",
  language = "",
  timezone = "",
}) {
  const agent = parseUserAgent(userAgent);
  const location = extractGeo(geo);

  return [
    cleanText(timestamp, 40),
    cleanText(path, 300),
    cleanText(referrer, 500),
    cleanText(ip, 64) || "unknown",
    location.country,
    location.region,
    location.city,
    agent.browser,
    agent.os,
    agent.device,
    cleanText(language, 40),
    cleanText(timezone, 60),
    location.timezone,
    cleanText(userAgent, 400),
  ];
}

function isAllowedOrigin(req) {
  const origin = req.headers.get("origin");
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return false;
  if (!origin) return true;

  let originUrl;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }

  const allowedHosts = new Set();
  for (const value of [
    req.headers.get("host"),
    req.headers.get("x-forwarded-host"),
    req.headers.get("x-nf-host"),
  ]) {
    if (value) allowedHosts.add(value);
  }
  try {
    allowedHosts.add(new URL(req.url).host);
  } catch {
    // Ignore a malformed request URL.
  }
  for (const value of [process.env.URL, process.env.DEPLOY_PRIME_URL]) {
    if (!value) continue;
    try {
      allowedHosts.add(new URL(value).host);
    } catch {
      // Ignore malformed environment URLs.
    }
  }

  const isLocal =
    originUrl.protocol === "http:" &&
    (originUrl.hostname === "localhost" || originUrl.hostname === "127.0.0.1");
  if (originUrl.protocol !== "https:" && !isLocal) return false;
  return allowedHosts.has(originUrl.host);
}

function readGoogleConfig(env = process.env) {
  const email = cleanText(env.GOOGLE_SERVICE_ACCOUNT_EMAIL, 320);
  const rawKey = String(env.GOOGLE_PRIVATE_KEY ?? "")
    .trim()
    .replace(/^["']|["']$/g, "");
  const spreadsheetId = cleanText(env.GOOGLE_SHEETS_SPREADSHEET_ID, 200);
  const tab = cleanText(env.GOOGLE_SHEETS_TAB, 100) || DEFAULT_TAB;

  if (!email || !rawKey || !spreadsheetId) return null;

  const privateKey = rawKey.replace(/\\n/g, "\n");
  if (!privateKey.includes("PRIVATE KEY")) return null;

  return { email, privateKey, spreadsheetId, tab };
}

function base64UrlJson(value) {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

export function createServiceAccountJwt(
  { email, privateKey },
  nowSeconds = Math.floor(Date.now() / 1000)
) {
  const header = base64UrlJson({ alg: "RS256", typ: "JWT" });
  const payload = base64UrlJson({
    iss: email,
    scope: GOOGLE_SCOPE,
    aud: GOOGLE_TOKEN_URL,
    iat: nowSeconds,
    exp: nowSeconds + 3600,
  });
  const unsigned = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = signer.sign(privateKey).toString("base64url");
  return `${unsigned}.${signature}`;
}

function timeoutSignal() {
  return typeof AbortSignal?.timeout === "function"
    ? AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    : undefined;
}

async function responseText(response) {
  try {
    return (await response.text()).slice(0, 200);
  } catch {
    return "";
  }
}

export async function getGoogleAccessToken(googleConfig, fetchImpl = fetch) {
  const now = Date.now();
  if (
    cachedToken &&
    cachedToken.email === googleConfig.email &&
    cachedToken.expiresAt > now + 60_000
  ) {
    return cachedToken.token;
  }

  const assertion = createServiceAccountJwt(googleConfig);
  const response = await fetchImpl(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: timeoutSignal(),
  });

  if (!response.ok) {
    throw new Error(
      `Google token exchange failed (${response.status}): ${await responseText(response)}`
    );
  }

  const payload = await response.json();
  if (!payload?.access_token) {
    throw new Error("Google token response did not include an access token");
  }

  const expiresInSeconds = Number(payload.expires_in) || 3600;
  cachedToken = {
    email: googleConfig.email,
    token: payload.access_token,
    expiresAt: now + expiresInSeconds * 1000,
  };
  return cachedToken.token;
}

export async function appendVisitRow(row, googleConfig, fetchImpl = fetch) {
  const token = await getGoogleAccessToken(googleConfig, fetchImpl);
  const tabName = googleConfig.tab.replace(/'/g, "''");
  const range = `'${tabName}'!A1`;
  const url = `${GOOGLE_SHEETS_API}/${encodeURIComponent(
    googleConfig.spreadsheetId
  )}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;

  const response = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ values: [row] }),
    signal: timeoutSignal(),
  });

  if (!response.ok) {
    throw new Error(
      `Google Sheets append failed (${response.status}): ${await responseText(response)}`
    );
  }

  return response.json().catch(() => null);
}

function jsonResponse(payload, status, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
      ...headers,
    },
  });
}

export default async function handler(req, context = {}) {
  if (req.method !== "POST") {
    return jsonResponse(
      { ok: false, error: "method_not_allowed" },
      405,
      { Allow: "POST" }
    );
  }

  if (!isAllowedOrigin(req)) {
    return jsonResponse({ ok: false, error: "forbidden_origin" }, 403);
  }

  const declaredLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: "payload_too_large" }, 413);
  }

  let raw;
  try {
    raw = await req.text();
  } catch {
    return jsonResponse({ ok: false, error: "invalid_body" }, 400);
  }
  if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: "payload_too_large" }, 413);
  }

  let body;
  try {
    body = JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    return jsonResponse({ ok: false, error: "invalid_json" }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse({ ok: false, error: "invalid_body" }, 400);
  }

  const pagePath = cleanText(body.path, 300);
  if (!pagePath.startsWith("/") || pagePath.startsWith("//")) {
    return jsonResponse({ ok: false, error: "invalid_path" }, 400);
  }

  if (body.website) {
    return jsonResponse({ ok: true, skipped: true }, 202);
  }

  const userAgent = cleanText(req.headers.get("user-agent"), 400);
  const agent = parseUserAgent(userAgent);
  if (agent.isBot) {
    return jsonResponse({ ok: true, skipped: true }, 202);
  }

  const googleConfig = readGoogleConfig();
  if (!googleConfig) {
    if (!warnedNotConfigured) {
      warnedNotConfigured = true;
      console.warn(
        "Visit log is not configured; set GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY and GOOGLE_SHEETS_SPREADSHEET_ID."
      );
    }
    return jsonResponse({ ok: false, error: "not_configured" }, 503);
  }

  const referrerRaw = cleanText(body.referrer, 500);
  const referrer = /^https?:\/\//i.test(referrerRaw) ? referrerRaw : "";
  const ip = normalizeClientIp(
    context?.ip ||
      req.headers.get("x-nf-client-connection-ip") ||
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip")
  );

  const row = buildVisitRow({
    timestamp: formatIstTimestamp(),
    path: pagePath,
    referrer,
    ip,
    geo: context?.geo || {},
    userAgent,
    language: cleanText(body.language, 40),
    timezone: cleanText(body.timezone, 60),
  });

  try {
    await appendVisitRow(row, googleConfig);
    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(
      "Failed to store visit:",
      error instanceof Error ? error.message : String(error)
    );
    return jsonResponse({ ok: false, error: "storage_failed" }, 502);
  }
}
