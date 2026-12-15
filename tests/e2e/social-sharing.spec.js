import { test, expect } from "@playwright/test";
import { blogRoutes } from "../fixtures/blog-routes.js";
import { SITE_URL } from "../../src/config/site.js";

function pngSize(buffer) {
  if (buffer.length < 24 || buffer.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

/**
 * Crawlers for WhatsApp, Facebook, LinkedIn and X do not execute JavaScript,
 * so this suite validates the share metadata in the raw HTML response.
 */
test.describe("share metadata in the initial HTML", () => {
  test.use({ javaScriptEnabled: false });

  for (const post of blogRoutes) {
    test(`${post.slug} is shareable`, async ({ page, request }) => {
      await page.goto(post.staticPath);

      const meta = async (selector) =>
        (await page.locator(selector).getAttribute("content"))?.trim();

      const ogTitle = await meta('meta[property="og:title"]');
      const ogDescription = await meta('meta[property="og:description"]');
      const ogImage = await meta('meta[property="og:image"]');
      const ogUrl = await meta('meta[property="og:url"]');
      const ogType = await meta('meta[property="og:type"]');
      const twitterCard = await meta('meta[name="twitter:card"]');
      const twitterImage = await meta('meta[name="twitter:image"]');

      expect(ogTitle).toContain(post.title);
      expect(ogDescription).toBe(post.excerpt);
      expect(ogType).toBe("article");
      expect(ogUrl).toBe(post.url);
      expect(ogImage).toBe(post.image);
      expect(twitterImage).toBe(post.image);
      expect(twitterCard).toBe("summary_large_image");

      // The canonical URL of the shared page must match what is shared.
      expect(
        await page.locator('link[rel="canonical"]').getAttribute("href")
      ).toBe(ogUrl);

      // Absolute HTTPS URLs are required by every social crawler.
      for (const url of [ogImage, twitterImage, ogUrl]) {
        expect(url).toMatch(/^https:\/\//);
      }
      expect(ogUrl.startsWith(SITE_URL)).toBe(true);

      // Declared dimensions must match the real cover file.
      const localImage = await request.get(post.image.replace(SITE_URL, ""));
      expect(localImage.status(), post.image).toBe(200);
      const size = pngSize(await localImage.body());
      if (size) {
        expect(await meta('meta[property="og:image:width"]')).toBe(
          String(size.width)
        );
        expect(await meta('meta[property="og:image:height"]')).toBe(
          String(size.height)
        );
      }
    });
  }
});

test.describe("share controls", () => {
  test("article share buttons target the article, not the homepage", async ({
    page,
  }) => {
    test.setTimeout(180_000);

    for (const post of blogRoutes) {
      await page.goto(post.path);
      const strip = page.locator(".post-share--strip");
      await expect(strip).toBeVisible();

      const links = await strip
        .locator("a.post-share-btn")
        .evaluateAll((anchors) =>
          anchors.map((anchor) => ({
            label: anchor.getAttribute("aria-label"),
            href: anchor.getAttribute("href"),
          }))
        );

      expect(links.length, `${post.slug} share buttons`).toBeGreaterThanOrEqual(5);
      const labels = links.map((link) => link.label).join(" ");
      for (const network of ["Facebook", "LinkedIn", "X (Twitter)", "WhatsApp"]) {
        expect(labels, `${post.slug} should offer ${network}`).toContain(network);
      }

      for (const { label, href } of links) {
        const decoded = decodeURIComponent(decodeURIComponent(href));
        expect(
          decoded,
          `${post.slug} ${label} must share the article URL`
        ).toContain(post.url);
      }
    }
  });

  test("journal share bar targets the journal index", async ({ page }) => {
    await page.goto("/blogs");
    const card = page.locator(".post-share--card");
    await expect(card).toBeVisible();

    const hrefs = await card
      .locator("a.post-share-btn")
      .evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")));

    for (const href of hrefs) {
      const decoded = decodeURIComponent(decodeURIComponent(href));
      expect(decoded).toContain(`${SITE_URL}/blogs`);
    }
  });
});
