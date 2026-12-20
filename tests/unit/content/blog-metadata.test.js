import { describe, expect, it } from "vitest";
import blogs from "../../../src/components/Blog/posts.js";

// These limits mirror what Google actually renders in search results. Both
// values end up in the static HTML at build time, so a violation here would
// otherwise only surface in Search Console weeks after a deploy.
const MAX_DESCRIPTION_LENGTH = 160;
const MAX_TITLE_LENGTH = 60;
const BRAND_SUFFIX = " | Narendra Kaduru";

describe("blog search metadata", () => {
  it("keeps every excerpt within the meta description limit", () => {
    const offenders = blogs
      .filter((post) => post.excerpt.length > MAX_DESCRIPTION_LENGTH)
      .map((post) => `${post.slug} (${post.excerpt.length} chars)`);

    expect(
      offenders,
      `Excerpts longer than ${MAX_DESCRIPTION_LENGTH} chars are truncated by Google - shorten them in src/components/Blog/posts.js: ${offenders.join(", ")}`
    ).toEqual([]);
  });

  it("keeps every title tag within the title limit", () => {
    const offenders = blogs
      .map((post) => ({ slug: post.slug, tag: `${post.title}${BRAND_SUFFIX}` }))
      .filter(({ tag }) => tag.length > MAX_TITLE_LENGTH)
      .map(({ slug, tag }) => `${slug} ("${tag}", ${tag.length} chars)`);

    expect(
      offenders,
      `Title tags longer than ${MAX_TITLE_LENGTH} chars are truncated by Google - shorten the titles in src/components/Blog/posts.js: ${offenders.join(", ")}`
    ).toEqual([]);
  });

  it("keeps every excerpt and title non-empty", () => {
    const offenders = blogs
      .filter((post) => !post.excerpt.trim() || !post.title.trim())
      .map((post) => post.slug);

    expect(offenders, `Posts missing a title or excerpt: ${offenders.join(", ")}`).toEqual([]);
  });
});
