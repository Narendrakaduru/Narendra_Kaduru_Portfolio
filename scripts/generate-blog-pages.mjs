import fs from "node:fs";
import path from "node:path";
import blogs from "../src/components/Blog/posts.js";
import {
  SITE_NAME,
  SITE_URL,
  SOCIAL_PREVIEW_HEIGHT,
  SOCIAL_PREVIEW_IMAGE,
  SOCIAL_PREVIEW_WIDTH,
  absoluteUrl,
} from "../src/config/site.js";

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

const escapeXml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

function toIsoDate(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const hasTimeZone = /(?:Z|[+-]\d{2}:?\d{2}|GMT|UTC)$/i.test(raw);
  const date = new Date(hasTimeZone ? raw : `${raw} UTC`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

function renderMeta({
  title,
  description,
  image,
  imageAlt,
  imageWidth,
  imageHeight,
  url,
  type,
  noindex = false,
  article = null,
  preloadImage = false,
}) {
  const tags = [
    `<title data-rh="true">${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" data-rh="true" />`,
    `<meta name="author" content="${escapeHtml(article?.author || SITE_NAME)}" data-rh="true" />`,
    `<meta name="robots" content="${noindex ? "noindex, nofollow" : "index, follow"}" data-rh="true" />`,
    `<link rel="canonical" href="${escapeHtml(url)}" data-rh="true" />`,
    `<meta property="og:type" content="${escapeHtml(type)}" data-rh="true" />`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" data-rh="true" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" data-rh="true" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" data-rh="true" />`,
    `<meta property="og:url" content="${escapeHtml(url)}" data-rh="true" />`,
  ];

  if (image) {
    // The article cover is the LCP element on post pages. React can only
    // request it after the bundle boots, so start the fetch from the HTML.
    // The href is the root-relative path so it resolves on any origin.
    if (preloadImage) {
      tags.unshift(
        `<link rel="preload" as="image" href="${escapeHtml(preloadImage)}" fetchpriority="high" />`
      );
    }
    tags.push(
      `<meta property="og:image" content="${escapeHtml(image)}" data-rh="true" />`,
      `<meta property="og:image:alt" content="${escapeHtml(imageAlt || title)}" data-rh="true" />`
    );
    if (imageWidth) {
      tags.push(
        `<meta property="og:image:width" content="${escapeHtml(imageWidth)}" data-rh="true" />`
      );
    }
    if (imageHeight) {
      tags.push(
        `<meta property="og:image:height" content="${escapeHtml(imageHeight)}" data-rh="true" />`
      );
    }
  }

  tags.push(
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}" data-rh="true" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" data-rh="true" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" data-rh="true" />`
  );

  if (image) {
    tags.push(
      `<meta name="twitter:image" content="${escapeHtml(image)}" data-rh="true" />`,
      `<meta name="twitter:image:alt" content="${escapeHtml(imageAlt || title)}" data-rh="true" />`
    );
  }

  if (article?.publishedTime) {
    tags.push(
      `<meta property="article:published_time" content="${escapeHtml(article.publishedTime)}" data-rh="true" />`,
      `<meta property="article:author" content="${escapeHtml(article.author || SITE_NAME)}" data-rh="true" />`
    );
    if (article.section) {
      tags.push(
        `<meta property="article:section" content="${escapeHtml(article.section)}" data-rh="true" />`
      );
    }
  }

  tags.push(
    `<meta name="theme-color" content="#080B12" data-rh="true" />`,
    `<link rel="sitemap" type="application/xml" href="${escapeHtml(`${SITE_URL}/sitemap.xml`)}" data-rh="true" />`
  );

  return tags.join("\n    ");
}

// Remove the shell's default title/meta/canonical so each page has exactly one set.
function stripManagedTags(html) {
  const stripped = html
    .replace(/<title[^>]*>[\s\S]*?<\/title>/i, "")
    .replace(
      /<meta\s+(?:name|property)="(?:description|author|robots|theme-color|og:[^"]*|twitter:[^"]*)"[^>]*>/gi,
      ""
    )
    .replace(/<link\s+rel="canonical"[^>]*>/gi, "")
    .replace(/<link\s+rel="sitemap"[^>]*>/gi, "");

  // Removed tags leave blank lines behind. Keep at most one so the generated
  // head stays readable without losing the indentation of the next tag.
  return stripped
    .split("\n")
    .reduce((lines, line) => {
      if (line.trim() === "" && lines[lines.length - 1]?.trim() === "") {
        return lines;
      }
      lines.push(line);
      return lines;
    }, [])
    .join("\n");
}

function buildPage(meta) {
  return stripManagedTags(template).replace(
    "</head>",
    `    ${renderMeta(meta)}\n  </head>`
  );
}

function writePage(relativeDir, meta) {
  const dir = path.join(distDir, relativeDir);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), buildPage(meta), "utf8");
}

const posts = [...blogs].sort((a, b) => new Date(a.date) - new Date(b.date));

// Read a PNG's intrinsic size so social crawlers get og:image dimensions.
function pngSize(publicPath) {
  if (!publicPath || !publicPath.endsWith(".png")) return null;
  const file = path.join(rootDir, "public", publicPath.replace(/^\//, ""));
  if (!fs.existsSync(file)) return null;
  const buffer = fs.readFileSync(file);
  if (buffer.length < 24 || buffer.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

for (const post of posts) {
  const size = pngSize(post.image);
  writePage(path.join("blog", post.slug), {
    title: `${post.title} | ${SITE_NAME}`,
    description: post.excerpt,
    image: absoluteUrl(post.image || SOCIAL_PREVIEW_IMAGE),
    imageAlt: post.title,
    imageWidth: size?.width,
    imageHeight: size?.height,
    preloadImage: post.image,
    url: absoluteUrl(`/blog/${post.slug}`),
    type: "article",
    article: {
      publishedTime: toIsoDate(post.date),
      author: SITE_NAME,
      section: post.tag,
    },
  });
}

writePage("blogs", {
  title: `Notes From the Engineering Floor | ${SITE_NAME}`,
  description:
    "Practical guides on Ansible automation, Vagrant infrastructure labs, Linux networking, YAML, Docker workflows, and performance optimization.",
  image: absoluteUrl(SOCIAL_PREVIEW_IMAGE),
  imageAlt: "Notes From the Engineering Floor",
  imageWidth: SOCIAL_PREVIEW_WIDTH,
  imageHeight: SOCIAL_PREVIEW_HEIGHT,
  url: absoluteUrl("/blogs"),
  type: "website",
});

// Netlify serves dist/404.html with a real 404 status for unknown paths.
fs.writeFileSync(
  path.join(distDir, "404.html"),
  buildPage({
    title: `Page not found | ${SITE_NAME}`,
    description: "The requested route does not exist.",
    url: absoluteUrl("/404"),
    type: "website",
    noindex: true,
  }),
  "utf8"
);

const sitemapEntries = [
  `<url><loc>${escapeXml(absoluteUrl("/"))}</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>`,
  `<url><loc>${escapeXml(absoluteUrl("/blogs"))}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
  ...posts.map((post) => {
    const lastmod = toIsoDate(post.date);
    return `<url><loc>${escapeXml(
      absoluteUrl(`/blog/${post.slug}`)
    )}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}<changefreq>monthly</changefreq><priority>0.7</priority></url>`;
  }),
];

fs.writeFileSync(
  path.join(distDir, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  ${sitemapEntries.join(
    "\n  "
  )}\n</urlset>\n`,
  "utf8"
);

fs.writeFileSync(
  path.join(distDir, "robots.txt"),
  [
    "User-agent: *",
    "Allow: /",
    "Disallow: /404",
    "Disallow: /404.html",
    "Disallow: /blogs/*.md",
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n"),
  "utf8"
);

// Static routes are generated above. There is intentionally no SPA catch-all,
// so unknown URLs get a real 404 instead of a 200 soft-404 shell.
const redirectRules = [
  "# Generated by scripts/generate-blog-pages.mjs",
  "/blogs    /blogs/index.html    200",
  "/blogs/    /blogs/index.html    200",
  ...posts.flatMap((post) => [
    `/blog/${post.slug}    /blog/${post.slug}/index.html    200`,
    `/blog/${post.slug}/    /blog/${post.slug}/index.html    200`,
  ]),
];

fs.writeFileSync(
  path.join(distDir, "_redirects"),
  `${redirectRules.join("\n")}\n`,
  "utf8"
);

console.log(
  `Generated ${posts.length} static blog pages, blog index, 404, robots.txt, sitemap.xml, and redirects.`
);
