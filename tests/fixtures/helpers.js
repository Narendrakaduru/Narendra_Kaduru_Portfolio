import { expect } from "@playwright/test";

export function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Reads the primary navigation from the DOM instead of a hardcoded list. */
export async function getNavItems(page) {
  const links = page.locator(".eng-nav-link");
  const count = await links.count();
  const items = [];
  for (let i = 0; i < count; i += 1) {
    const link = links.nth(i);
    items.push({
      href: await link.getAttribute("href"),
      label: (await link.innerText()).trim(),
    });
  }
  return items;
}

/** Dismisses the analytics banner so it cannot cover footer controls. */
export async function dismissConsent(page) {
  const decline = page.getByRole("button", { name: "No, thanks", exact: true });
  if ((await decline.count()) > 0) await decline.first().click();
}

/**
 * Waits for the section to settle under the fixed navbar. The app animates
 * towards the target while lazy sections above it load, so poll instead of
 * asserting once.
 */
export async function expectSectionAtTop(page, section) {
  await expect
    .poll(
      async () =>
        Math.round(
          await section.evaluate((el) => el.getBoundingClientRect().top)
        ),
      { timeout: 20_000, message: "section should settle at the top of the viewport" }
    )
    .toBeLessThanOrEqual(8);
}

export async function expectNoHorizontalOverflow(page) {
  const overflow = await page.evaluate(() => ({
    document:
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
  }));
  expect(overflow.document, "document should not scroll horizontally").toBeLessThanOrEqual(1);
  expect(overflow.body, "body should not scroll horizontally").toBeLessThanOrEqual(1);
}
