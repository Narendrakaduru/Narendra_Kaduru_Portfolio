import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HelmetProvider } from "@dr.pogodin/react-helmet";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import blogs from "../../../src/components/Blog/posts.js";
import BlogPost from "../../../src/components/Blog/BlogPost.jsx";

const post = blogs[0];

function renderPost(slug) {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`/blog/${slug}`]}>
        <Routes>
          <Route path="/blog/:id" element={<BlogPost />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>
  );
}

function response({ status = 200, contentType = "text/markdown", body = "" } = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => contentType },
    text: async () => body,
  };
}

const robots = () =>
  document.head
    .querySelector('meta[name="robots"]')
    ?.getAttribute("content");

describe("BlogPost fetch states", () => {
  beforeEach(() => {
    document.head
      .querySelectorAll('meta[name="robots"]')
      .forEach((tag) => tag.remove());
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => vi.unstubAllGlobals());

  it("shows the not-found page and noindex for an unknown slug", () => {
    renderPost("this-post-does-not-exist");

    expect(
      screen.getByRole("heading", { name: "Post not found" })
    ).toBeInTheDocument();
    expect(robots()).toContain("noindex");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps a transient failure indexable and recovers through Retry", async () => {
    const user = userEvent.setup();
    fetch.mockResolvedValueOnce(response({ status: 500 }));
    renderPost(post.slug);

    expect(
      await screen.findByRole("heading", { name: "Article could not be loaded" })
    ).toBeInTheDocument();
    // The article exists; only the markdown request failed.
    expect(robots()).toBe("index, follow");

    fetch.mockResolvedValueOnce(
      response({ body: "# A fresh article\n\nRecovered body." })
    );
    await user.click(screen.getByRole("button", { name: /retry/i }));

    expect(
      await screen.findByRole("heading", { name: "A fresh article" })
    ).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("marks a missing markdown file as noindex", async () => {
    fetch.mockResolvedValueOnce(response({ status: 404 }));
    renderPost(post.slug);

    expect(
      await screen.findByRole("heading", { name: "Article unavailable" })
    ).toBeInTheDocument();
    expect(robots()).toContain("noindex");
  });

  it("treats an HTML fallback response as a missing article", async () => {
    fetch.mockResolvedValueOnce(
      response({ contentType: "text/html", body: "<!doctype html><html></html>" })
    );
    renderPost(post.slug);

    expect(
      await screen.findByRole("heading", { name: "Article unavailable" })
    ).toBeInTheDocument();
    expect(robots()).toContain("noindex");
  });
});
