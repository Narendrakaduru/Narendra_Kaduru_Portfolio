import fs from "node:fs";
import path from "node:path";
import blogs from "../src/components/Blog/posts.js";

const SITE_URL = "https://narendra-kaduru.netlify.app";
const SITE_NAME = "Narendra Kaduru";

const rootDir = process.cwd();
const distDir = path.join(rootDir, "dist");
const templatePath = path.join(distDir, "index.html");

if (!fs.existsSync(templatePath)) {
  console.error("dist/index.html not found. Run `vite build` before this script.");
  process.exit(1);
}

const template = fs.readFileSync(templatePath, "utf8");

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function renderMeta({ title, description, image, url, type }) {
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    `<meta property="og:type" content="${escapeHtml(type)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(url)}" />`,
  ];

  if (image) {
    tags.push(`<meta property="og:image" content="${escapeHtml(image)}" />`);
    tags.push(`<meta property="og:image:alt" content="${escapeHtml(title)}" />`);
  }

  tags.push(
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );

  if (image) {
    tags.push(`<meta name="twitter:image" content="${escapeHtml(image)}" />`);
  }

  return tags.join("\n    ");
}

// Remove the shell's default title/meta/canonical so each page has exactly one set.
function stripManagedTags(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(
      /<meta\s+(?:name|property)="(?:description|og:[^"]*|twitter:[^"]*)"[^>]*>/gi,
      ""
    )
    .replace(/<link\s+rel="canonical"[^>]*>/gi, "");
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

for (const post of blogs) {
  const image = post.image ? `${SITE_URL}${post.image}` : undefined;

  writePage(path.join("blog", post.slug), {
    title: `${post.title} | ${SITE_NAME}`,
    description: post.excerpt,
    image,
    url: `${SITE_URL}/blog/${post.slug}`,
    type: "article",
  });
}

writePage("blogs", {
  title: `Notes From the Engineering Floor | ${SITE_NAME}`,
  description:
    "Practical guides on Ansible automation, Vagrant infrastructure labs, Linux networking, YAML, Docker workflows, and performance optimization.",
  image: `${SITE_URL}/preview_v1.0.6.png`,
  url: `${SITE_URL}/blogs`,
  type: "website",
});

// Netlify serves existing files before redirects, but an explicit rewrite keeps the
// static pages reachable even if the SPA catch-all is evaluated first.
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

console.log(
  `Generated static social-preview pages for ${blogs.length} blog posts and the blog index.`
);
