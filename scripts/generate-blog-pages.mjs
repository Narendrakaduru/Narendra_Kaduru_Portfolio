import fs from "node:fs";
import path from "node:path";
import blogs from "../src/components/Blog/posts.js";
import { toISODate } from "../src/utils/date.js";
import {
  BLOG_INDEX_DESCRIPTION,
  BLOG_INDEX_TITLE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
  SOCIAL_IMAGE_HEIGHT,
  SOCIAL_IMAGE_PATH,
  SOCIAL_IMAGE_WIDTH,
} from "../src/config/site.js";

const rootDir = process.cwd();
const distDir = path.join(rootDir, "dist");
const templatePath = path.join(distDir, "index.html");

if (!fs.existsSync(templatePath)) {
  console.error("dist/index.html not found. Run `vite build` before this script.");
  process.exit(1);
}

const template = fs.readFileSync(templatePath, "utf8");

const SOCIAL_IMAGE_URL = `${SITE_URL}${SOCIAL_IMAGE_PATH}`;

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const escapeXml = (value) => escapeHtml(value).replace(/'/g, "&apos;");

function renderMeta({
  title,
  description,
  image = SOCIAL_IMAGE_URL,
  imageAlt = title,
  url,
  type,
  publishedTime,
  robots,
}) {
  // data-rh lets react-helmet adopt (and later update) these prerendered tags
  // instead of leaving duplicate static copies behind after hydration.
  const tags = [
    `<title data-rh="true">${escapeHtml(title)}</title>`,
    `<meta data-rh="true" name="description" content="${escapeHtml(
      description
    )}" />`,
    `<link data-rh="true" rel="canonical" href="${escapeHtml(url)}" />`,
  ];

  if (robots) {
    tags.push(
      `<meta data-rh="true" name="robots" content="${escapeHtml(robots)}" />`
    );
  }

  tags.push(
    `<meta data-rh="true" property="og:type" content="${escapeHtml(type)}" />`,
    `<meta data-rh="true" property="og:site_name" content="${escapeHtml(
      SITE_NAME
    )}" />`,
    `<meta data-rh="true" property="og:title" content="${escapeHtml(
      title
    )}" />`,
    `<meta data-rh="true" property="og:description" content="${escapeHtml(
      description
    )}" />`,
    `<meta data-rh="true" property="og:url" content="${escapeHtml(url)}" />`,
    `<meta data-rh="true" property="og:image" content="${escapeHtml(
      image
    )}" />`,
    `<meta data-rh="true" property="og:image:alt" content="${escapeHtml(
      imageAlt
    )}" />`,
    `<meta data-rh="true" property="og:image:width" content="${SOCIAL_IMAGE_WIDTH}" />`,
    `<meta data-rh="true" property="og:image:height" content="${SOCIAL_IMAGE_HEIGHT}" />`
  );

  if (publishedTime) {
    tags.push(
      `<meta data-rh="true" property="article:published_time" content="${escapeHtml(
        publishedTime
      )}" />`
    );
  }

  tags.push(
    `<meta data-rh="true" name="twitter:card" content="summary_large_image" />`,
    `<meta data-rh="true" name="twitter:title" content="${escapeHtml(
      title
    )}" />`,
    `<meta data-rh="true" name="twitter:description" content="${escapeHtml(
      description
    )}" />`,
    `<meta data-rh="true" name="twitter:image" content="${escapeHtml(
      image
    )}" />`,
    `<meta data-rh="true" name="twitter:image:alt" content="${escapeHtml(
      imageAlt
    )}" />`
  );

  return tags.join("\n    ");
}

// Remove the shell's default title/meta/canonical (all tagged data-rh by
// react-helmet) so each static page ends up with exactly one set.
function stripManagedTags(html) {
  return html
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "")
    .replace(
      /<meta\s+[^>]*(?:name|property)="(?:description|robots|og:[^"]*|twitter:[^"]*|article:[^"]*)"[^>]*>/gi,
      ""
    )
    .replace(/<link\s+[^>]*rel="canonical"[^>]*>/gi, "");
}

function buildPage(meta) {
  const html = stripManagedTags(template).replace(
    "</head>",
    `    ${renderMeta(meta)}\n  </head>`
  );
  return html;
}

function writePage(relativeDir, meta) {
  const dir = path.join(distDir, relativeDir);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), buildPage(meta), "utf8");
}

const postLastmod = (post) =>
  toISODate(post.date) || new Date().toISOString().slice(0, 10);

for (const post of blogs) {
  const url = `${SITE_URL}/blog/${post.slug}`;

  // Keep the Open Graph card on the PNG artwork for consistent scraper
  // support; the WebP cover is used for in-page rendering only.
  writePage(path.join("blog", post.slug), {
    title: `${post.title} | ${SITE_NAME}`,
    description: post.excerpt,
    image: SOCIAL_IMAGE_URL,
    imageAlt: post.title,
    url,
    type: "article",
    publishedTime: postLastmod(post),
  });
}

writePage("blogs", {
  title: BLOG_INDEX_TITLE,
  description: BLOG_INDEX_DESCRIPTION,
  image: SOCIAL_IMAGE_URL,
  imageAlt: BLOG_INDEX_TITLE,
  url: `${SITE_URL}/blogs`,
  type: "website",
});

// Static shell: the SPA fallback keeps the home-page metadata rather than the
// generic placeholder title from index.html.
writePage(".", {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  image: SOCIAL_IMAGE_URL,
  imageAlt: SITE_TITLE,
  url: `${SITE_URL}/`,
  type: "website",
});

// Netlify serves existing files before redirects, but an explicit rewrite keeps
// the static pages reachable even if the SPA catch-all is evaluated first.
const redirectsSource = path.join(rootDir, "public", "_redirects");
const baseRedirects = fs.existsSync(redirectsSource)
  ? fs.readFileSync(redirectsSource, "utf8").trim()
  : "/*    /index.html   200";

const generatedRules = [
  "# Generated blog social-preview pages",
  ...blogs.map(
    (post) => `/blog/${post.slug}    /blog/${post.slug}/index.html    200`
  ),
  "/blogs    /blogs/index.html    200",
  baseRedirects,
].join("\n");

fs.writeFileSync(path.join(distDir, "_redirects"), `${generatedRules}\n`, "utf8");

function writeSitemap() {
  const entries = [
    { loc: `${SITE_URL}/`, lastmod: new Date().toISOString().slice(0, 10) },
    { loc: `${SITE_URL}/blogs`, lastmod: new Date().toISOString().slice(0, 10) },
    ...blogs.map((post) => ({
      loc: `${SITE_URL}/blog/${post.slug}`,
      lastmod: postLastmod(post),
    })),
  ];

  const urls = entries
    .map(
      ({ loc, lastmod }) =>
        `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  fs.writeFileSync(path.join(distDir, "sitemap.xml"), xml, "utf8");
}

function writeRobots() {
  const robots = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /blogs/*.md",
    "",
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n");
  fs.writeFileSync(path.join(distDir, "robots.txt"), robots, "utf8");
}

writeSitemap();
writeRobots();

console.log(
  `Generated static social-preview pages for ${blogs.length} blog posts, the blog index, sitemap.xml, and robots.txt.`
);
