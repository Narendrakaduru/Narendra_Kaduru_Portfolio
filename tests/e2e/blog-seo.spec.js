import { test, expect } from "@playwright/test";
import { blogRoutes } from "../fixtures/blog-routes.js";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "../../src/config/site.js";

const OG_REQUIRED = [
  "og:title",
  "og:description",
  "og:image",
  "og:url",
  "og:type",
  "og:site_name",
];

const TWITTER_REQUIRED = [
  "twitter:card",
  "twitter:title",
  "twitter:description",
  "twitter:image",
];

async function readMeta(page, attribute, key) {
  const locator = page.locator(`meta[${attribute}="${key}"]`);
  await expect(locator, `${key} should exist`).toHaveCount(1);
  return (await locator.getAttribute("content"))?.trim();
}

/**
 * Crawler compatibility is checked against a JavaScript-disabled browser, so
 * only the metadata present in the initial HTML response can pass.
 */
test.describe("initial HTML metadata (no JavaScript)", () => {
  test.use({ javaScriptEnabled: false });

  test("home page exposes portfolio-wide metadata", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    expect(await page.title()).toBe(SITE_TITLE);
    expect(await readMeta(page, "name", "description")).toBe(SITE_DESCRIPTION);
    expect(await page.locator("html").getAttribute("lang")).toBe("en");
    expect(await page.locator('meta[name="viewport"]').count()).toBe(1);
    expect(await readMeta(page, "name", "robots")).toBe("index, follow");
    expect(
      await page.locator('link[rel="canonical"]').getAttribute("href")
    ).toBe(`${SITE_URL}/`);

    for (const property of OG_REQUIRED) {
      expect(await readMeta(page, "property", property), property).toBeTruthy();
    }
    for (const name of TWITTER_REQUIRED) {
      expect(await readMeta(page, "name", name), name).toBeTruthy();
    }
    expect(await readMeta(page, "property", "og:image")).toBe(
      `${SITE_URL}/preview.png`
    );
  });

  test("journal index exposes its own metadata", async ({ page }) => {
    const response = await page.goto("/blogs/");
    expect(response?.status()).toBe(200);

    expect(await page.title()).toContain("Notes From the Engineering Floor");
    expect(
      await page.locator('link[rel="canonical"]').getAttribute("href")
    ).toBe(`${SITE_URL}/blogs/`);
    expect(await readMeta(page, "property", "og:type")).toBe("website");
    expect(await readMeta(page, "property", "og:image")).toMatch(
      /^https:\/\/narendra-kaduru\.netlify\.app\/.+\.png$/
    );
  });

  for (const post of blogRoutes) {
    test(`${post.slug} exposes article-specific metadata`, async ({ page }) => {
      const response = await page.goto(post.staticPath);
      expect(response?.status()).toBe(200);

      expect(await page.title()).toBe(`${post.title} | Narendra Kaduru`);
      expect(await page.locator("html").getAttribute("lang")).toBe("en");

      const description = await readMeta(page, "name", "description");
      expect(description).toBe(post.excerpt);
      expect(description.length).toBeGreaterThan(40);
      expect(description).not.toBe(SITE_DESCRIPTION);

      expect(await readMeta(page, "name", "robots")).toBe("index, follow");
      expect(
        await page.locator('link[rel="canonical"]').getAttribute("href")
      ).toBe(post.url);

      for (const property of OG_REQUIRED) {
        expect(await readMeta(page, "property", property), property).toBeTruthy();
      }
      for (const name of TWITTER_REQUIRED) {
        expect(await readMeta(page, "name", name), name).toBeTruthy();
      }

      expect(await readMeta(page, "property", "og:type")).toBe("article");
      expect(await readMeta(page, "property", "og:url")).toBe(post.url);
      expect(await readMeta(page, "property", "og:title")).toContain(post.title);
      expect(await readMeta(page, "property", "og:image")).toBe(post.image);
      expect(await readMeta(page, "name", "twitter:image")).toBe(post.image);
      expect(await readMeta(page, "name", "twitter:card")).toBe(
        "summary_large_image"
      );
    });
  }

  test("every route has a unique title", async ({ request }) => {
    const routes = ["/", "/blogs/", ...blogRoutes.map((post) => post.staticPath)];
    const seen = new Map();

    for (const route of routes) {
      const response = await request.get(route);
      expect(response.status(), route).toBe(200);
      const html = await response.text();
      const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1]
        ?.replace(/&amp;/g, "&")
        .trim();

      expect(title, `${route} needs a title`).toBeTruthy();
      expect(
        seen.has(title),
        `${route} duplicates the title of ${seen.get(title)}`
      ).toBe(false);
      seen.set(title, route);
    }
  });

  test("structured data is valid whenever it is present", async ({ page }) => {
    for (const route of ["/", "/blogs/", blogRoutes[0].staticPath]) {
      await page.goto(route);
      const blocks = await page
        .locator('script[type="application/ld+json"]')
        .allTextContents();

      for (const block of blocks) {
        const data = JSON.parse(block);
        expect(data["@context"], `${route} JSON-LD context`).toContain(
          "schema.org"
        );
        expect(data["@type"], `${route} JSON-LD type`).toBeTruthy();
      }
    }
  });

  test("blog pages expose BlogPosting JSON-LD", async ({ page }) => {
    const post = blogRoutes[0];
    await page.goto(post.staticPath);

    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const data = blocks
      .map((block) => JSON.parse(block))
      .find((entry) => entry["@type"] === "BlogPosting");

    expect(data, "article should embed BlogPosting structured data").toBeTruthy();
    expect(data.headline).toBe(post.title);
    expect(data.description).toBe(post.excerpt);
    expect(data.url).toBe(post.url);
    expect(data.image).toBe(post.image);
    expect(data.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}/);
    expect(data.dateModified).toMatch(/^\d{4}-\d{2}-\d{2}/);
    expect(data.author?.name).toBe("Narendra Kaduru");
  });
});

test.describe("client-rendered metadata", () => {
  test("article cover dimensions survive hydration", async ({ page }) => {
    const post = blogRoutes[0];
    await page.goto(post.path);
    await expect(page.locator(".post-container h1").first()).toBeVisible();

    const cover = page.locator(".blog-feature-image");
    await expect(cover).toBeVisible();
    const natural = await cover.evaluate((img) => ({
      width: img.naturalWidth,
      height: img.naturalHeight,
    }));
    expect(natural.width).toBeGreaterThan(0);

    // Helmet replaces the pre-rendered tags after mount: without the runtime
    // dimensions these meta tags would disappear even though the static HTML
    // had them.
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute(
      "content",
      String(natural.width)
    );
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute(
      "content",
      String(natural.height)
    );
  });
});
