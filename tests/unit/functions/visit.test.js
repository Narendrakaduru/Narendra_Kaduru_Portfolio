// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createVerify, generateKeyPairSync } from "node:crypto";
import handler, {
  buildVisitRow,
  config,
  createServiceAccountJwt,
  formatIstTimestamp,
  normalizeClientIp,
  parseUserAgent,
  resetVisitCaches,
} from "../../../netlify/functions/visit.mjs";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

const GOOGLE_ENV = {
  GOOGLE_SERVICE_ACCOUNT_EMAIL: "visit-logger@example.iam.gserviceaccount.com",
  GOOGLE_PRIVATE_KEY: privateKey.replace(/\n/g, "\\n"),
  GOOGLE_SHEETS_SPREADSHEET_ID: "test-sheet-id",
  GOOGLE_SHEETS_TAB: "Visits",
};

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const CONTEXT = {
  ip: "203.0.113.42",
  geo: {
    city: "Hyderabad",
    subdivision: { code: "TG", name: "Telangana" },
    country: { code: "IN", name: "India" },
    timezone: "Asia/Kolkata",
  },
};

function stubGoogleFetch({ tokenStatus = 200, sheetStatus = 200 } = {}) {
  const calls = [];
  const fetchMock = vi.fn(async (url, init = {}) => {
    const target = String(url);
    calls.push({ url: target, init });
    if (target === "https://oauth2.googleapis.com/token") {
      return {
        ok: tokenStatus >= 200 && tokenStatus < 300,
        status: tokenStatus,
        json: async () => ({
          access_token: "test-access-token",
          expires_in: 3600,
        }),
        text: async () => "token error body",
      };
    }
    if (target.startsWith("https://sheets.googleapis.com/")) {
      return {
        ok: sheetStatus >= 200 && sheetStatus < 300,
        status: sheetStatus,
        json: async () => ({ updates: { updatedRange: "Visits!A2:N2" } }),
        text: async () => "sheets error body",
      };
    }
    throw new Error(`Unexpected fetch: ${target}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return { fetchMock, calls };
}

function makeRequest({
  method = "POST",
  body = {
    path: "/blog/devops-mcp-servers-pick-by-job/",
    referrer: "https://news.example.org/article",
    language: "en-IN",
    timezone: "Asia/Kolkata",
    ip: "198.51.100.99",
  },
  headers = {},
} = {}) {
  const requestHeaders = {
    origin: "https://narendra-kaduru.netlify.app",
    "content-type": "application/json",
    "user-agent": DESKTOP_UA,
    ...headers,
  };
  return new Request("https://narendra-kaduru.netlify.app/api/visit", {
    method,
    headers: requestHeaders,
    body:
      method === "GET" || method === "HEAD"
        ? undefined
        : typeof body === "string"
          ? body
          : JSON.stringify(body),
  });
}

describe("visit analytics function", () => {
  beforeEach(() => {
    resetVisitCaches();
    for (const [key, value] of Object.entries(GOOGLE_ENV)) {
      process.env[key] = value;
    }
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    for (const key of [...Object.keys(GOOGLE_ENV)]) {
      delete process.env[key];
    }
    resetVisitCaches();
  });

  it("exposes POST /api/visit with rate limiting", () => {
    expect(config.path).toBe("/api/visit");
    expect(config.method).toBe("POST");
    expect(config.rateLimit).toMatchObject({
      action: "rate_limit",
      aggregateBy: "ip",
      windowSize: 60,
      windowLimit: 20,
    });
  });

  it("parses common user agents and flags bots", () => {
    expect(parseUserAgent(DESKTOP_UA)).toMatchObject({
      browser: "Chrome",
      os: "Windows",
      device: "Desktop",
      isBot: false,
    });
    expect(
      parseUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
      )
    ).toMatchObject({ browser: "Safari", os: "iOS", device: "Mobile" });
    expect(
      parseUserAgent(
        "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
      )
    ).toMatchObject({ browser: "Chrome", os: "Android", device: "Mobile" });
    expect(
      parseUserAgent(
        "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      )
    ).toMatchObject({ os: "Android", device: "Tablet" });
    expect(parseUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1)").isBot).toBe(
      true
    );
  });

  it("normalizes proxy IP headers", () => {
    expect(normalizeClientIp("::ffff:203.0.113.8")).toBe("203.0.113.8");
    expect(normalizeClientIp("203.0.113.9, 10.0.0.1")).toBe("203.0.113.9");
    expect(normalizeClientIp("")).toBe("");
  });

  it("creates a signed service-account JWT with the Sheets scope", () => {
    const jwt = createServiceAccountJwt(
      {
        email: GOOGLE_ENV.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        privateKey,
      },
      1_700_000_000
    );
    const [header, payload, signature] = jwt.split(".");
    const verifier = createVerify("RSA-SHA256");
    verifier.update(`${header}.${payload}`);
    verifier.end();

    expect(verifier.verify(publicKey, Buffer.from(signature, "base64url"))).toBe(
      true
    );
    expect(JSON.parse(Buffer.from(header, "base64url").toString("utf8"))).toEqual(
      { alg: "RS256", typ: "JWT" }
    );
    expect(
      JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
    ).toEqual({
      iss: GOOGLE_ENV.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      iat: 1_700_000_000,
      exp: 1_700_003_600,
    });
  });

  it("formats timestamps in IST across the UTC day boundary", () => {
    expect(formatIstTimestamp(new Date("2026-12-27T18:29:59Z"))).toBe(
      "2026-12-27 23:59:59 IST"
    );
    expect(formatIstTimestamp(new Date("2026-12-27T18:30:00Z"))).toBe(
      "2026-12-28 00:00:00 IST"
    );
    expect(formatIstTimestamp(new Date("2026-12-27T20:14:58Z"))).toBe(
      "2026-12-28 01:44:58 IST"
    );
  });

  it("builds a row from server-side IP and geo data", () => {
    const row = buildVisitRow({
      timestamp: "2026-12-27T10:00:00.000Z",
      path: "/privacy/",
      referrer: "https://example.com/",
      ip: "203.0.113.42",
      geo: CONTEXT.geo,
      userAgent: DESKTOP_UA,
      language: "en-IN",
      timezone: "Asia/Kolkata",
    });

    expect(row).toEqual([
      "2026-12-27T10:00:00.000Z",
      "/privacy/",
      "https://example.com/",
      "203.0.113.42",
      "India",
      "Telangana",
      "Hyderabad",
      "Chrome",
      "Windows",
      "Desktop",
      "en-IN",
      "Asia/Kolkata",
      "Asia/Kolkata",
      DESKTOP_UA,
    ]);
  });

  it("accepts a private key wrapped in quotes", async () => {
    process.env.GOOGLE_PRIVATE_KEY = `"${GOOGLE_ENV.GOOGLE_PRIVATE_KEY}"`;
    const { fetchMock } = stubGoogleFetch();

    expect((await handler(makeRequest(), CONTEXT)).status).toBe(204);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("appends a visit row to Google Sheets using server-side request data", async () => {
    const { fetchMock, calls } = stubGoogleFetch();

    const response = await handler(makeRequest(), CONTEXT);
    expect(response.status).toBe(204);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    expect(calls[0].url).toBe("https://oauth2.googleapis.com/token");
    expect(calls[0].init.method).toBe("POST");
    expect(String(calls[0].init.body)).toContain(
      "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer"
    );

    expect(calls[1].url).toContain(
      "https://sheets.googleapis.com/v4/spreadsheets/test-sheet-id/values/"
    );
    expect(decodeURIComponent(calls[1].url)).toContain("'Visits'!A1:append");
    expect(calls[1].url).toContain(
      "valueInputOption=RAW&insertDataOption=INSERT_ROWS"
    );
    expect(calls[1].init.headers.Authorization).toBe(
      "Bearer test-access-token"
    );

    const payload = JSON.parse(calls[1].init.body);
    expect(payload.values).toHaveLength(1);
    const row = payload.values[0];
    expect(row).toHaveLength(14);
    expect(row[0]).toMatch(
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} IST$/
    );
    expect(row[1]).toBe("/blog/devops-mcp-servers-pick-by-job/");
    expect(row[2]).toBe("https://news.example.org/article");
    // The client's body.ip is deliberately ignored.
    expect(row[3]).toBe("203.0.113.42");
    expect(row.slice(4, 10)).toEqual([
      "India",
      "Telangana",
      "Hyderabad",
      "Chrome",
      "Windows",
      "Desktop",
    ]);
    expect(row[10]).toBe("en-IN");
    expect(row[11]).toBe("Asia/Kolkata");
    expect(row[12]).toBe("Asia/Kolkata");
    expect(row[13]).toBe(DESKTOP_UA);
  });

  it("reuses the Google access token across visits", async () => {
    const { fetchMock, calls } = stubGoogleFetch();

    expect((await handler(makeRequest(), CONTEXT)).status).toBe(204);
    expect((await handler(makeRequest(), CONTEXT)).status).toBe(204);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(
      calls.filter((call) => call.url === "https://oauth2.googleapis.com/token")
    ).toHaveLength(1);
  });

  it("falls back to Netlify connection headers when context has no IP", async () => {
    const { calls } = stubGoogleFetch();
    const request = makeRequest({
      headers: {
        "x-nf-client-connection-ip": "198.51.100.7",
        "x-forwarded-for": "198.51.100.8, 10.0.0.1",
      },
    });

    expect((await handler(request, {})).status).toBe(204);
    const row = JSON.parse(calls[1].init.body).values[0];
    expect(row[3]).toBe("198.51.100.7");
  });

  it("returns 503 without writing when Google credentials are missing", async () => {
    delete process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { fetchMock } = stubGoogleFetch();

    const response = await handler(makeRequest(), CONTEXT);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      ok: false,
      error: "not_configured",
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("rejects non-POST, cross-origin and invalid payloads before Google", async () => {
    const { fetchMock } = stubGoogleFetch();

    const getResponse = await handler(makeRequest({ method: "GET" }), CONTEXT);
    expect(getResponse.status).toBe(405);
    expect(getResponse.headers.get("Allow")).toBe("POST");

    const crossOrigin = await handler(
      makeRequest({ headers: { origin: "https://evil.example" } }),
      CONTEXT
    );
    expect(crossOrigin.status).toBe(403);

    const invalidJson = await handler(
      makeRequest({ body: "{not json" }),
      CONTEXT
    );
    expect(invalidJson.status).toBe(400);

    const invalidPath = await handler(
      makeRequest({ body: { path: "https://evil.example" } }),
      CONTEXT
    );
    expect(invalidPath.status).toBe(400);

    const protocolRelativePath = await handler(
      makeRequest({ body: { path: "//evil.example" } }),
      CONTEXT
    );
    expect(protocolRelativePath.status).toBe(400);

    const oversized = await handler(
      makeRequest({
        body: { path: "/", padding: "x".repeat(5000) },
      }),
      CONTEXT
    );
    expect(oversized.status).toBe(413);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("skips bots and honeypot submissions without writing rows", async () => {
    const { fetchMock } = stubGoogleFetch();

    const bot = await handler(
      makeRequest({
        headers: { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" },
      }),
      CONTEXT
    );
    expect(bot.status).toBe(202);
    expect(await bot.json()).toEqual({ ok: true, skipped: true });

    const honeypot = await handler(
      makeRequest({ body: { path: "/", website: "spam.example" } }),
      CONTEXT
    );
    expect(honeypot.status).toBe(202);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 502 and logs a safe message when Google fails", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    stubGoogleFetch({ sheetStatus: 500 });

    const response = await handler(makeRequest(), CONTEXT);
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      ok: false,
      error: "storage_failed",
    });
    expect(error).toHaveBeenCalledWith(
      "Failed to store visit:",
      expect.stringContaining("Google Sheets append failed (500)")
    );
    expect(error.mock.calls.flat().join(" ")).not.toContain("PRIVATE KEY");
  });
});
