import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { blogRoutes } from "../fixtures/blog-routes.js";
import { dismissConsent } from "../fixtures/helpers.js";

const PAGES = [
  { name: "home", path: "/", ready: "#home" },
  { name: "journal index", path: "/blogs", ready: ".journal-page" },
  { name: "blog article", path: blogRoutes[0].path, ready: ".post-container" },
  { name: "privacy policy", path: "/privacy/", ready: ".privacy-content" },
  { name: "not found", path: "/this-route-does-not-exist", ready: ".not-found-page" },
];

const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

for (const target of PAGES) {
  test(`${target.name} has no serious accessibility violations`, async ({
    page,
  }, testInfo) => {
    await page.goto(target.path);
    await expect(page.locator(target.ready)).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    await testInfo.attach("axe-violations", {
      body: JSON.stringify(results.violations, null, 2),
      contentType: "application/json",
    });

    const blocking = results.violations.filter((violation) =>
      BLOCKING_IMPACTS.has(violation.impact)
    );
    expect(
      blocking.map(
        (violation) =>
          `${violation.id} (${violation.impact}): ${violation.help} - ${violation.nodes.length} node(s)`
      )
    ).toEqual([]);
  });
}

test("mobile menu has no serious accessibility violations", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await dismissConsent(page);
  await page.locator(".eng-menu-toggle").click();
  await expect(page.locator("#primary-nav-menu")).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  await testInfo.attach("axe-mobile-menu", {
    body: JSON.stringify(results.violations, null, 2),
    contentType: "application/json",
  });

  const blocking = results.violations.filter((violation) =>
    BLOCKING_IMPACTS.has(violation.impact)
  );
  expect(blocking.map((violation) => violation.id)).toEqual([]);
});

test("every blog article is free of serious accessibility violations", async ({
  page,
}, testInfo) => {
  test.setTimeout(240_000);
  const problems = [];

  for (const post of blogRoutes) {
    await page.goto(post.path);
    await expect(page.locator(".post-container")).toBeVisible();
    await expect(page.getByText("Loading article markdown...")).toHaveCount(0);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    for (const violation of results.violations) {
      if (!BLOCKING_IMPACTS.has(violation.impact)) continue;
      const targets = violation.nodes
        .map((node) => node.target.join(" "))
        .join(" | ");
      problems.push(
        `${post.slug}: ${violation.id} (${violation.impact}) - ${violation.nodes.length} node(s): ${targets}`
      );
    }
  }

  await testInfo.attach("axe-all-posts", {
    body: JSON.stringify(problems, null, 2),
    contentType: "application/json",
  });
  expect(problems, problems.join("\n")).toEqual([]);
});

test("keyboard focus is visible while tabbing", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#home")).toBeVisible();

  const seen = [];
  for (let i = 0; i < 6; i += 1) {
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const style = getComputedStyle(el);
      return {
        tag: el.tagName,
        label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40),
        outline: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      };
    });
    if (focused) seen.push(focused);
  }

  expect(seen.length).toBeGreaterThan(0);
  for (const focused of seen) {
    const hasOutline =
      focused.outline !== "none" && parseFloat(focused.outlineWidth) > 0;
    expect(
      hasOutline,
      `${focused.tag} "${focused.label}" should show a focus outline`
    ).toBe(true);
  }
});
