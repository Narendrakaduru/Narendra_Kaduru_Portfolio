import { test, expect } from "@playwright/test";
import {
  expectSectionAtTop,
  getNavItems,
} from "../fixtures/helpers.js";

test.describe("primary navigation", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#main-content")).toBeVisible();
  });

  test("every navbar item is a valid route or hash target", async ({ page }) => {
    const items = await getNavItems(page);

    expect(items.length).toBeGreaterThanOrEqual(5);
    for (const item of items) {
      expect(item.label.length, "nav item needs an accessible label").toBeGreaterThan(0);
      expect(item.href).toMatch(/^(\/blogs\/?|\/#[\w-]+)$/);
    }

    const hashTargets = items
      .filter((item) => item.href.startsWith("/#"))
      .map((item) => item.href.slice(2));
    expect(new Set(hashTargets).size, "hash targets must be unique").toBe(
      hashTargets.length
    );
  });

  test("hash links scroll to their section and keep the active state", async ({
    page,
  }) => {
    const items = (await getNavItems(page)).filter((item) =>
      item.href.startsWith("/#")
    );
    expect(items.length).toBeGreaterThan(0);

    for (const item of items) {
      const link = page.locator(`.eng-nav-link[href="${item.href}"]`);
      await link.click();

      const id = item.href.slice(2);
      const section = page.locator(`#${id}`);
      await expect(section, `${item.label} section should mount`).toHaveCount(1);
      await expectSectionAtTop(page, section);

      const heading = section.locator("h1, h2").first();
      await expect(heading).toBeVisible();
      const headingTop = await heading.evaluate(
        (el) => el.getBoundingClientRect().top
      );
      const navbarBottom = await page
        .locator(".eng-navbar")
        .evaluate((el) => el.getBoundingClientRect().bottom);
      expect(
        headingTop,
        `${item.label} heading must not hide behind the navbar`
      ).toBeGreaterThanOrEqual(navbarBottom - 1);

      await expect(link).toHaveAttribute("aria-current", "location");
    }
  });

  test("navigates correctly from a mid-page scroll position", async ({
    page,
  }) => {
    await page.locator('.eng-nav-link[href="/#contact"]').click();
    const contact = page.locator("#contact");
    await expect(contact).toHaveCount(1);
    await expectSectionAtTop(page, contact);

    await page.locator('.eng-nav-link[href="/#projects"]').click();
    const projects = page.locator("#projects");
    await expect(projects).toHaveCount(1);
    await expectSectionAtTop(page, projects);
  });

  test("navbar stays fixed and compact while scrolling", async ({ page }) => {
    await page.locator('.eng-nav-link[href="/#engineering"]').click();
    await expect
      .poll(() => page.evaluate(() => Math.round(window.scrollY)))
      .toBeGreaterThan(500);

    const navbar = page.locator(".eng-navbar");
    const box = await navbar.boundingBox();
    expect(box.y).toBe(0);
    expect(await navbar.evaluate((el) => getComputedStyle(el).position)).toBe(
      "fixed"
    );
    await expect(navbar).toHaveClass(/eng-navbar--scrolled/);
  });

  test("blog link navigates to the journal index", async ({ page }) => {
    await page.locator('.eng-nav-link[href="/blogs/"]').click();

    await expect(page).toHaveURL(/\/blogs\/?$/);
    await expect(page.locator(".journal-page")).toBeVisible();
    await expect(page.locator(".eng-nav-link[href='/blogs/']")).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  test("moves focus to the main landmark after client-side navigation", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator('.eng-nav-link[href="/blogs/"]').click();

    await expect(page.locator(".journal-page")).toBeVisible();
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("skip link moves focus past the navigation", async ({ page }) => {
    // Start with the consent banner already dismissed so the skip link is the
    // first focusable element.
    await page.addInitScript(() =>
      window.localStorage.setItem("nk-analytics-consent", "denied")
    );
    await page.goto("/");

    const skip = page.locator("a.sr-only-focusable").first();
    await expect(skip).toBeAttached();
    await page.keyboard.press("Tab");
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.locator("#main-content")).toBeFocused();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("keeps content visible and snaps hash targets without drifting", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("#home")).toBeVisible();

    expect(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).scrollBehavior
      )
    ).toBe("auto");

    await page.locator('.eng-nav-link[href="/#projects"]').click();
    const projects = page.locator("#projects");
    await expect(projects).toHaveCount(1);
    await expect
      .poll(
        async () =>
          Math.round(
            await projects.evaluate((el) => el.getBoundingClientRect().top)
          ),
        { timeout: 15_000 }
      )
      .toBeLessThanOrEqual(8);
  });
});

test.describe("mobile navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#main-content")).toBeVisible();
  });

  test("opens, navigates to a section and closes", async ({ page }) => {
    const toggle = page.locator(".eng-menu-toggle");
    const menu = page.locator("#primary-nav-menu");

    await expect(toggle).toBeVisible();
    await expect(menu).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link").first()).toBeFocused();

    await menu.getByRole("link", { name: "Projects" }).click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    const projects = page.locator("#projects");
    await expect(projects).toHaveCount(1);
    await expectSectionAtTop(page, projects);
  });

  test("closes with Escape and restores focus to the toggle", async ({
    page,
  }) => {
    const toggle = page.locator(".eng-menu-toggle");
    await toggle.click();
    await expect(page.locator("#primary-nav-menu")).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();
  });

  test("hidden menu links are not tabbable while closed", async ({ page }) => {
    await page.locator(".eng-menu-toggle").focus();
    await page.keyboard.press("Tab");

    const focusedInMenu = await page.evaluate(
      () => Boolean(document.activeElement?.closest("#primary-nav-menu"))
    );
    expect(focusedInMenu).toBe(false);
  });
});
