import { test, expect } from "@playwright/test";

// Compare the parsed hostname instead of substring matching the URL.
const isGoogleTagManagerRequest = (url) => {
  try {
    return new URL(url).hostname === "www.googletagmanager.com";
  } catch {
    return false;
  }
};

const TABLISTS = [
  {
    name: "philosophy principles",
    path: "/#philosophy",
    list: ".philosophy-rail-tabs",
    panel: "#philosophy-panel",
  },
  {
    name: "technology domains",
    path: "/#technologies",
    list: ".eco-domain-bar",
    panel: "#eco-domain-panel",
  },
  {
    name: "observability layers",
    path: "/#observability",
    list: ".obs-layer-tabs",
    panel: "#obs-layer-panel",
  },
];

for (const tablist of TABLISTS) {
  test(`${tablist.name} tabs support arrow, Home and End keys`, async ({ page }) => {
    await page.goto(tablist.path);
    const list = page.locator(tablist.list);
    await list.scrollIntoViewIfNeeded();

    const tabs = list.getByRole("tab");
    const count = await tabs.count();
    expect(count).toBeGreaterThan(1);

    // Click first so auto-cycling (philosophy) stops and state is known.
    await tabs.first().click();
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(tabs.first()).toHaveAttribute("aria-selected", "false");
    const secondId = await tabs.nth(1).getAttribute("id");
    await expect(page.locator(tablist.panel)).toHaveAttribute(
      "aria-labelledby",
      secondId
    );

    await page.keyboard.press("End");
    await expect(tabs.nth(count - 1)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(tabs.first()).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(tabs.nth(count - 1)).toBeFocused();

    // Roving tabindex: only the active tab is in the tab order.
    const tabIndexes = await tabs.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("tabindex"))
    );
    expect(tabIndexes.filter((value) => value === "0")).toHaveLength(1);
  });
}

test.describe("analytics consent", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/googletagmanager.com/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: "",
      })
    );
    await page.route("**/api/visit", (route) =>
      route.fulfill({ status: 204, body: "" })
    );
  });

  test("loads analytics and logs a visit only after allowing, and remembers it", async ({
    page,
  }) => {
    const gaRequests = [];
    const visitRequests = [];
    page.on("request", (request) => {
      if (isGoogleTagManagerRequest(request.url())) {
        gaRequests.push(request.url());
      }
      if (new URL(request.url()).pathname === "/api/visit") {
        visitRequests.push({
          method: request.method(),
          body: request.postDataJSON(),
        });
      }
    });

    await page.goto("/");
    const banner = page.locator(".analytics-consent");
    await expect(banner).toBeVisible();
    await expect(banner).toContainText("Visit statistics");
    expect(gaRequests).toHaveLength(0);
    expect(visitRequests).toHaveLength(0);

    await banner.getByRole("button", { name: "Allow", exact: true }).click();
    await expect(banner).toHaveCount(0);
    await expect.poll(() => gaRequests.length).toBeGreaterThan(0);
    await expect.poll(() => visitRequests.length).toBe(1);
    expect(visitRequests[0]).toMatchObject({ method: "POST" });
    expect(visitRequests[0].body).toMatchObject({ path: "/" });
    expect(visitRequests[0].body).not.toHaveProperty("ip");
    expect(
      await page.evaluate(() => localStorage.getItem("nk-analytics-consent"))
    ).toBe("granted");

    const beforeReload = gaRequests.length;
    const visitsBeforeReload = visitRequests.length;
    await page.reload();
    await expect(page.locator(".analytics-consent")).toHaveCount(0);
    await expect.poll(() => gaRequests.length).toBeGreaterThan(beforeReload);
    await expect
      .poll(() => visitRequests.length)
      .toBeGreaterThan(visitsBeforeReload);
  });

  test("declining keeps analytics and visits off, and the footer can reopen the choice", async ({
    page,
  }) => {
    const gaRequests = [];
    const visitRequests = [];
    page.on("request", (request) => {
      if (isGoogleTagManagerRequest(request.url())) {
        gaRequests.push(request.url());
      }
      if (new URL(request.url()).pathname === "/api/visit") {
        visitRequests.push(request.url());
      }
    });

    await page.goto("/");
    await page
      .locator(".analytics-consent")
      .getByRole("button", { name: "No, thanks", exact: true })
      .click();
    expect(
      await page.evaluate(() => localStorage.getItem("nk-analytics-consent"))
    ).toBe("denied");

    await page.locator(".eng-footer").scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Cookie settings" }).click();

    const banner = page.locator(".analytics-consent");
    await expect(banner).toBeVisible();
    await expect(banner.getByRole("button").first()).toBeFocused();
    expect(gaRequests).toHaveLength(0);
    expect(visitRequests).toHaveLength(0);
  });

  test("links the consent card and footer to the privacy policy", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator(".analytics-consent").getByRole("link", { name: "Details" }).click();
    await expect(page).toHaveURL(/\/privacy\/$/);
    await expect(page.locator(".privacy-content h1")).toHaveText("Privacy Policy");
    await expect(
      page.getByRole("link", { name: "Privacy", exact: true })
    ).toBeVisible();
  });
});
