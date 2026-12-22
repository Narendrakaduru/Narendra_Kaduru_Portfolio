import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ShareBar from "../../../src/components/Blog/ShareBar.jsx";

const ARTICLE_URL = "https://narendra-kaduru.netlify.app/blog/example-post";
const TITLE = "Example Post";
const DESCRIPTION = "A short description of the example post.";

function setClipboard(value) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value,
  });
}

function shareLink(name) {
  return screen.getByRole("link", { name });
}

describe("ShareBar", () => {
  afterEach(() => setClipboard(undefined));

  it("builds network share URLs for the article, not the homepage", () => {
    render(
      <ShareBar title={TITLE} description={DESCRIPTION} url={ARTICLE_URL} variant="strip" />
    );

    const encoded = encodeURIComponent(ARTICLE_URL);
    const hrefs = {
      facebook: shareLink("Share on Facebook").getAttribute("href"),
      linkedin: shareLink("Share on LinkedIn").getAttribute("href"),
      x: shareLink("Share on X (Twitter)").getAttribute("href"),
      whatsapp: shareLink("Share on WhatsApp").getAttribute("href"),
      telegram: shareLink("Share on Telegram").getAttribute("href"),
      reddit: shareLink("Share on Reddit").getAttribute("href"),
      email: shareLink("Share on Email").getAttribute("href"),
    };

    expect(hrefs.facebook).toContain(encoded);
    expect(hrefs.facebook).toContain(encodeURIComponent(TITLE));
    expect(hrefs.linkedin).toContain(encoded);
    expect(hrefs.x).toContain(encoded);
    expect(hrefs.reddit).toContain(encoded);
    expect(hrefs.email).toContain(encodeURIComponent(ARTICLE_URL));

    // WhatsApp and Telegram wrap the URL in a message payload.
    for (const href of [hrefs.whatsapp, hrefs.telegram]) {
      const decoded = decodeURIComponent(decodeURIComponent(href));
      expect(decoded).toContain(ARTICLE_URL);
    }

    for (const href of Object.values(hrefs)) {
      expect(href).not.toMatch(/sharer\.php\?u=https%3A%2F%2Fnarendra-kaduru\.netlify\.app%2F$/);
    }
  });

  it("uses absolute HTTPS URLs and opens external networks safely", () => {
    render(<ShareBar title={TITLE} url={ARTICLE_URL} variant="strip" />);

    for (const link of screen.getAllByRole("link")) {
      const href = link.getAttribute("href");
      if (href.startsWith("mailto:")) continue;
      expect(href).toMatch(/^https:\/\//);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
    }
  });

  it("copies the permalink and announces the result in both instances", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });

    render(
      <>
        <ShareBar title={TITLE} url={ARTICLE_URL} variant="strip" />
        <ShareBar title={TITLE} url={ARTICLE_URL} variant="card" />
      </>
    );

    const copyButtons = screen.getAllByRole("button", { name: /copy article link/i });
    expect(copyButtons.length).toBe(2);
    await user.click(copyButtons[0]);

    expect(writeText).toHaveBeenCalledWith(ARTICLE_URL);
    expect(await screen.findByText("Link copied to clipboard")).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /link copied/i }).length
    ).toBeGreaterThan(0);
  });

  it("shows the permalink in the card variant", () => {
    render(<ShareBar title={TITLE} url={ARTICLE_URL} variant="card" />);

    expect(screen.getByRole("textbox", { name: "Article permalink" })).toHaveValue(
      ARTICLE_URL
    );
  });

  it("labels the permalink for the journal context", () => {
    render(
      <ShareBar
        title={TITLE}
        url={ARTICLE_URL}
        variant="card"
        permalinkLabel="Engineering Journal permalink"
      />
    );

    expect(
      screen.getByRole("textbox", { name: "Engineering Journal permalink" })
    ).toHaveValue(ARTICLE_URL);
  });
});
