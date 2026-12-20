import { test, expect } from "@playwright/test";
import { blogRoutes } from "../fixtures/blog-routes.js";
import { SITE_URL } from "../../src/config/site.js";

test.describe("generated deployment artifacts", () => {
  test("sitemap.xml lists the home page, journal and every article", async ({
    request,
  }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.status()).toBe(200);
    const xml = await response.text();

    expect(xml).toContain(`<loc>${SITE_URL}/</loc>`);
    expect(xml).toContain(`<loc>${SITE_URL}/blogs/</loc>`);
    for (const post of blogRoutes) {
      expect(xml, `${post.slug} should be in the sitemap`).toContain(
        `<loc>${post.url}</loc>`
      );
    }
  });

  test("robots.txt allows the site and points at the sitemap", async ({
    request,
  }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);
    const body = await response.text();

    expect(body).toMatch(/User-agent: \*/i);
    expect(body).toMatch(/Allow: \//);
    expect(body).toMatch(/Sitemap: https:\/\/\S+\/sitemap\.xml/);
    // Article markdown must stay crawlable: Googlebot renders the SPA, which
    // fetches it. The raw files are noindexed through their response header.
    expect(body).not.toMatch(/Disallow: \/blogs\/\*\.md/);
  });

  test("the static 404 page is noindex", async ({ request }) => {
    const response = await request.get("/404.html");
    expect(response.status()).toBe(200);
    const html = await response.text();

    expect(html).toMatch(/<meta name="robots" content="noindex, nofollow"/);
    expect(html).toContain("Page not found");
  });

  test("redirects map clean URLs to static files without an SPA catch-all", async ({
    request,
  }) => {
    const response = await request.get("/_redirects");
    expect(response.status()).toBe(200);
    const body = await response.text();

    expect(body).not.toMatch(/\/\*\s+\/index\.html/);
    expect(body).toContain("/blogs");
    for (const post of blogRoutes) {
      expect(body, `${post.slug} should have a redirect`).toContain(post.path);
    }
  });
});
