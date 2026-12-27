import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { HelmetProvider } from "@dr.pogodin/react-helmet";
import Seo from "../../../src/components/Seo.jsx";
import { SITE_URL } from "../../../src/config/site.js";

function renderSeo(props) {
  return render(
    <HelmetProvider>
      <Seo {...props} />
    </HelmetProvider>
  );
}

const meta = (selector) =>
  document.head.querySelector(selector)?.getAttribute("content");

describe("Seo", () => {
  it("renders canonical, robots, Open Graph and Twitter metadata", () => {
    renderSeo({
      title: "Test Article | Narendra Kaduru",
      description: "A useful description of the test article.",
      path: "/blog/test-article",
      image: "/blogs/images/2026/12/27/test-article/cover.png",
      imageAlt: "Test article cover",
    });

    expect(document.title).toBe("Test Article | Narendra Kaduru");
    expect(meta('meta[name="description"]')).toBe(
      "A useful description of the test article."
    );
    expect(meta('meta[name="robots"]')).toBe("index, follow");
    expect(
      document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")
    ).toBe(`${SITE_URL}/blog/test-article`);

    expect(meta('meta[property="og:title"]')).toBe("Test Article | Narendra Kaduru");
    expect(meta('meta[property="og:url"]')).toBe(`${SITE_URL}/blog/test-article`);
    expect(meta('meta[property="og:image"]')).toBe(
      `${SITE_URL}/blogs/images/2026/12/27/test-article/cover.png`
    );
    expect(meta('meta[property="og:type"]')).toBe("website");
    expect(meta('meta[property="og:image:alt"]')).toBe("Test article cover");

    expect(meta('meta[name="twitter:card"]')).toBe("summary_large_image");
    expect(meta('meta[name="twitter:title"]')).toBe("Test Article | Narendra Kaduru");
    expect(meta('meta[name="twitter:image"]')).toBe(
      `${SITE_URL}/blogs/images/2026/12/27/test-article/cover.png`
    );
  });

  it("adds default social card dimensions for the site preview image", () => {
    renderSeo({ title: "Home", description: "Home description", path: "/" });

    expect(meta('meta[property="og:image"]')).toBe(`${SITE_URL}/preview.png`);
    expect(meta('meta[property="og:image:width"]')).toBe("1200");
    expect(meta('meta[property="og:image:height"]')).toBe("630");
  });

  it("marks error pages noindex", () => {
    renderSeo({
      title: "Page not found | Narendra Kaduru",
      description: "The requested route does not exist.",
      path: "/404",
      noindex: true,
    });

    expect(meta('meta[name="robots"]')).toBe("noindex, nofollow");
  });

  it("emits article metadata for blog posts", () => {
    renderSeo({
      title: "Post",
      description: "Post description",
      path: "/blog/post",
      type: "article",
      article: {
        publishedTime: "2025-08-19T00:00:00.000Z",
        author: "Narendra Kaduru",
        section: "Vagrant",
      },
    });

    expect(meta('meta[property="og:type"]')).toBe("article");
    expect(meta('meta[property="article:published_time"]')).toBe(
      "2025-08-19T00:00:00.000Z"
    );
    expect(meta('meta[property="article:author"]')).toBe("Narendra Kaduru");
    expect(meta('meta[property="article:section"]')).toBe("Vagrant");
  });
});
