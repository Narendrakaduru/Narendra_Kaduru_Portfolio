import blogs from "../../src/components/Blog/posts.js";
import { SITE_URL } from "../../src/config/site.js";

/**
 * Blog routes are derived from the application's own post registry, so a new
 * post is picked up by the E2E suites automatically.
 */
export const blogPosts = blogs;

export const blogRoutes = blogs.map((post) => ({
  slug: post.slug,
  path: `/blog/${post.slug}`,
  // The preview server (and any plain static server) only resolves the
  // pre-rendered file with a trailing slash; Netlify maps the clean URL via
  // its redirects in production.
  staticPath: `/blog/${post.slug}/`,
  // Netlify redirects the bare path, so the trailing-slash URL is canonical.
  url: `${SITE_URL}/blog/${post.slug}/`,
  title: post.title,
  excerpt: post.excerpt,
  image: post.image ? `${SITE_URL}${post.image}` : `${SITE_URL}/preview.png`,
  tag: post.tag,
}));

export const postBySlug = new Map(blogRoutes.map((post) => [post.slug, post]));
