import { test, expect } from "@playwright/test";
import { blogRoutes } from "../fixtures/blog-routes.js";
import {
  dismissConsent,
  expectNoHorizontalOverflow,
} from "../fixtures/helpers.js";

const VIEWPORTS = [
  { name: "mobile 375x812", width: 375, height: 812 },
  { name: "mobile 390x844", width: 390, height: 844 },
  { name: "tablet 768x1024", width: 768, height: 1024 },
  { name: "desktop 1366x768", width: 1366, height: 768 },
  { name: "large desktop 1920x1080", width: 1920, height: 1080 },
];

for (const viewport of VIEWPORTS) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("home page fits the viewport and stays usable", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("#home")).toBeVisible();
      await expectNoHorizontalOverflow(page);

      // Navbar is usable in either layout.
      if (viewport.width < 992) {
        const toggle = page.locator(".eng-menu-toggle");
        await expect(toggle).toBeVisible();
        await toggle.click();
        await expect(page.locator("#primary-nav-menu")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.locator("#primary-nav-menu")).toBeHidden();
      } else {
        await expect(page.locator(".eng-nav-link").first()).toBeVisible();
      }

      // Hero call to action is reachable and named.
      const cta = page.getByRole("link", { name: /explore my engineering work/i });
      await expect(cta).toBeVisible();

      // Footer renders below the fold.
      await page.locator("footer").scrollIntoViewIfNeeded();
      await expect(page.locator("footer")).toBeVisible();
      await expect(page.locator("footer")).not.toHaveCSS("display", "none");
      await expectNoHorizontalOverflow(page);
    });

    test("blog article fits the viewport", async ({ page }) => {
      const post = blogRoutes[0];
      await page.goto(post.path);
      await expect(page.locator(".post-container")).toBeVisible();
      await expectNoHorizontalOverflow(page);

      const articleBox = await page.locator(".post-container").boundingBox();
      expect(articleBox.width).toBeLessThanOrEqual(viewport.width);

      // The featured cover spans the article column, keeps a 16:9 frame derived
      // from its width alone (no max-height clamp) and crops rather than
      // distorting.
      const feature = page.locator(".blog-feature-image");
      await expect(feature).toBeVisible();
      const cover = await feature.evaluate((img) => {
        const rect = img.getBoundingClientRect();
        const style = getComputedStyle(img);
        return {
          ratio: rect.width / rect.height,
          width: rect.width,
          height: rect.height,
          maxHeight: style.maxHeight,
          objectFit: style.objectFit,
        };
      });
      expect(cover.objectFit).toBe("cover");
      expect(cover.maxHeight).toBe("none");
      expect(cover.width).toBeLessThanOrEqual(articleBox.width + 1);
      expect(cover.ratio).toBeCloseTo(16 / 9, 1);
      expect(cover.height).toBeCloseTo((cover.width * 9) / 16, 0);

      await dismissConsent(page);
      await page.locator("footer").scrollIntoViewIfNeeded();
      await expect(page.locator("footer")).toBeVisible();
    });
  });
}
