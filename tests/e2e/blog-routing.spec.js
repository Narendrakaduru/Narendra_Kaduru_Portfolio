import { test, expect } from "@playwright/test";
import { blogRoutes } from "../fixtures/blog-routes.js";
import { escapeRegExp } from "../fixtures/helpers.js";

test.describe("blog routing and content", () => {
  for (const post of blogRoutes) {
    test(`renders /blog/${post.slug}`, async ({ page }) => {
      const response = await page.goto(post.path);
      expect(response?.status(), "blog route should respond with 200").toBe(200);
      await expect(page).toHaveTitle(
        new RegExp(escapeRegExp(post.title))
      );

      const article = page.locator(".post-container");
      await expect(article).toBeVisible();
      await expect(page.getByText("Loading article markdown...")).toHaveCount(0);

      // Heading and meaningful content from the markdown source.
      const heading = article.locator("h1").first();
      await expect(heading).toBeVisible();
      expect((await heading.innerText()).trim().length).toBeGreaterThan(0);
      expect(await article.locator("p").count()).toBeGreaterThan(2);
      expect((await article.innerText()).trim().length).toBeGreaterThan(300);

      // Heading outline: one h1 and no skipped heading levels.
      const levels = await article
        .locator("h1, h2, h3, h4, h5, h6")
        .evaluateAll((nodes) => nodes.map((node) => Number(node.tagName[1])));
      expect(levels.filter((level) => level === 1), "exactly one h1").toHaveLength(1);
      for (let i = 1; i < levels.length; i += 1) {
        expect(
          levels[i] - levels[i - 1],
          `heading jumps from h${levels[i - 1]} to h${levels[i]}`
        ).toBeLessThanOrEqual(1);
      }

      // Regression guard: fenced code must not produce invalid <pre><div>.
      await expect(article.locator("pre > div")).toHaveCount(0);

      // Every image, including the featured cover, actually loads. Markdown
      // images below the fold are lazy-loaded, so bring each one into view.
      await expect(page.locator(".blog-feature-image")).toBeVisible();
      const images = page.locator("img");
      const imageCount = await images.count();
      for (let i = 0; i < imageCount; i += 1) {
        const image = images.nth(i);
        await image.scrollIntoViewIfNeeded();
        await expect
          .poll(
            () =>
              image.evaluate((img) => img.complete && img.naturalWidth > 0),
            { message: `image ${i} should load` }
          )
          .toBe(true);
      }

      // Internal links resolve through the preview server.
      const internalLinks = await article
        .locator('a[href^="/"]')
        .evaluateAll((links) => [
          ...new Set(links.map((link) => link.getAttribute("href"))),
        ]);
      for (const href of internalLinks) {
        const target = href.split("#")[0] || href;
        const linkResponse = await page.request.get(target);
        expect(linkResponse.status(), `${href} should resolve`).toBeLessThan(400);
      }
    });
  }

  test("unknown article slug shows the not-found state with noindex", async ({
    page,
  }) => {
    await page.goto("/blog/this-post-does-not-exist");

    await expect(
      page.getByRole("heading", { name: "Post not found" })
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/
    );
  });

  test("unknown route renders the 404 page with noindex", async ({ page }) => {
    await page.goto("/this/route/does/not/exist");

    await expect(page.getByRole("heading", { name: /404/ })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/
    );
  });

  test("journal index lists every post and filters with search", async ({
    page,
  }) => {
    await page.goto("/blogs");

    const rows = page.locator(".journal-row");
    await expect(rows).toHaveCount(blogRoutes.length);

    await page.getByRole("textbox", { name: "Search blog articles" }).fill("ansible");
    await expect
      .poll(() => rows.count())
      .toBeLessThan(blogRoutes.length);
    await expect(
      page.getByRole("status").filter({ hasText: /showing/i })
    ).toContainText(/showing/i);

    await page.getByRole("textbox", { name: "Search blog articles" }).fill("zzz-no-match");
    await expect(page.locator(".journal-empty")).toBeVisible();
  });

  test("journal rows navigate to their articles", async ({ page }) => {
    await page.goto("/blogs");
    const first = page.locator(".journal-row").first();
    const href = await first.getAttribute("href");
    await first.click();

    await expect(page).toHaveURL(new RegExp(`${escapeRegExp(href)}$`));
    await expect(page.locator(".post-container")).toBeVisible();
  });

  test("home and journal have a single top-level heading", async ({ page }) => {
    for (const path of ["/", "/blogs"]) {
      await page.goto(path);
      await expect(page.locator("#main-content")).toBeVisible();
      expect(await page.locator("h1").count(), `${path} h1 count`).toBe(1);
    }
  });
});
