import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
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

  test("home critical path avoids third-party fonts and heavy 3D/animation chunks", async ({
    request,
  }) => {
    const response = await request.get("/");
    expect(response.status()).toBe(200);
    const html = await response.text();

    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).toContain('href="/fonts/inter.woff2"');
    expect(html).not.toMatch(
      /rel="modulepreload"[^>]*href="\/assets\/(three|motion)-/
    );

    const entry = html.match(
      /<script type="module" crossorigin src="(\/assets\/[^"]+\.js)"/
    )?.[1];
    expect(entry, "home should ship a module entry").toBeTruthy();
    const js = await (await request.get(entry)).text();
    expect(js).not.toMatch(/from"\.\/(three|motion)-/);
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

  test("the home page ships enough static content to avoid thin-content flags", async ({
    request,
  }) => {
    const response = await request.get("/");
    expect(response.status()).toBe(200);
    const html = await response.text();

    const rootStart = html.indexOf('<div id="root">');
    const rootEnd = html.indexOf("</div>", rootStart);
    const words = html
      .slice(rootStart, rootEnd)
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .filter(Boolean).length;

    expect(
      words,
      `The home page only has ${words} words of static HTML (min 200). Search engines read this before JavaScript runs, so expand renderHomeBody in scripts/generate-blog-pages.mjs.`
    ).toBeGreaterThanOrEqual(200);

    for (const anchor of [
      "/#engineering",
      "/#devsecops",
      "/#kubernetes",
      "/#gitops",
      "/#automation",
      "/#observability",
    ]) {
      expect(html, `The home page should link to ${anchor} for crawl discovery`).toContain(
        `href="${anchor}"`
      );
    }
  });

  test("every article's static HTML has a search-friendly title and description", async ({
    request,
  }) => {
    const ENTITIES = { "&amp;": "&", "&quot;": '"', "&#39;": "'", "&lt;": "<", "&gt;": ">" };
    // One pass only: chained replaces would decode &amp;lt; twice.
    const decode = (value) =>
      value.replace(/&(?:amp|quot|#39|lt|gt);/g, (entity) => ENTITIES[entity]);

    for (const post of blogRoutes) {
      const response = await request.get(post.staticPath);
      expect(response.status(), `${post.slug} should serve a static page`).toBe(200);
      const html = await response.text();

      const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] ?? "");
      const description = decode(
        html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? ""
      );

      expect(title.length, `${post.slug}: title is empty`).toBeGreaterThan(0);
      expect(
        title.length,
        `${post.slug}: title "${title}" is ${title.length} chars (max 60) - Google truncates it, shorten it in posts.js`
      ).toBeLessThanOrEqual(60);

      expect(description.length, `${post.slug}: description is empty`).toBeGreaterThan(0);
      expect(
        description.length,
        `${post.slug}: description is ${description.length} chars (max 160) - Google truncates it, shorten the excerpt in posts.js`
      ).toBeLessThanOrEqual(160);
    }
  });

  test("article HTML is clean for cross-posting importers", async ({
    request,
  }) => {
    for (const post of blogRoutes) {
      const response = await request.get(post.staticPath);
      expect(response.status(), `${post.slug} should serve a static page`).toBe(200);
      const html = await response.text();

      const start = html.indexOf('<div class="seo-prerender">');
      expect(start, `${post.slug} should prerender an article body`).toBeGreaterThan(-1);
      const end = html.indexOf("</div>", start);
      const body = html.slice(start, end === -1 ? undefined : end);

      // Medium/Dev.to importers turn <hr> and prose <br> into empty
      // paragraphs, which is what used to bloat imported drafts. Breaks inside
      // code blocks are intentional: Medium only keeps code line breaks with
      // bare <pre> + <br>.
      const withoutCode = body.replace(/<pre[\s\S]*?<\/pre>/g, "");
      expect(body, `${post.slug} should not contain rules`).not.toMatch(/<hr\b/);
      expect(withoutCode, `${post.slug} should not contain prose hard breaks`).not.toMatch(/<br\b/);
      expect(withoutCode, `${post.slug} should be one line`).not.toContain("\n");

      // Medium uses og:image as the story header; inlining the cover again
      // makes the header image appear twice in the imported draft.
      expect(
        body,
        `${post.slug} should not inline the cover image`
      ).not.toContain(`<img src="${post.image}"`);

      // Medium has no table element and mangles imported rows.
      expect(body, `${post.slug} should not keep raw tables`).not.toMatch(
        /<table\b/
      );

      // Code blocks use Medium's <pre> shape (bare pre, <br> line breaks).
      expect(body, `${post.slug} should not flatten code blocks`).not.toMatch(
        /<pre><code/
      );
      const markdown = fs.readFileSync(
        path.join(process.cwd(), "public", "blogs", `${post.slug}.md`),
        "utf8"
      );
      if (/^(```|~~~)/m.test(markdown.replace(/\r\n?/g, "\n"))) {
        expect(body, `${post.slug} should keep its code blocks`).toMatch(
          /<pre>[\s\S]*?<\/pre>/
        );
      }

      // Root-relative assets would break on the importing host.
      expect(body).not.toMatch(/\b(?:src|href)="\/(?!\/)/);
    }
  });
});
