import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import blogs, { byNewest, getRelatedPosts } from "../src/components/Blog/posts.js";
import {
  BLOG_INDEX_PATH,
  SITE_NAME,
  SITE_URL,
  SOCIAL_PREVIEW_HEIGHT,
  SOCIAL_PREVIEW_IMAGE,
  SOCIAL_PREVIEW_WIDTH,
  absoluteUrl,
  postPath,
} from "../src/config/site.js";
import {
  PRIVACY_DESCRIPTION,
  PRIVACY_MARKDOWN,
  PRIVACY_PATH,
  PRIVACY_TITLE,
} from "../src/content/privacy.js";

const rootDir = process.cwd();
const distDir = path.join(rootDir, "dist");
const templatePath = path.join(distDir, "index.html");

if (!fs.existsSync(templatePath)) {
  console.error("dist/index.html not found. Run `vite build` before this script.");
  process.exit(1);
}

// Read the shell before writing the homepage version back over it: every
// generated page below is built from this untouched template.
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

// Static prerendered pages for crawlers: root-relative links resolved to the
// canonical origin. Images stay root-relative so preview builds and production
// load the same asset instead of fetching the live site cross-origin.
const absolutizeUrls = (html) =>
  html.replace(
    /\bhref="(\/(?!\/)[^"]*)"/g,
    (_, urlPath) => `href="${SITE_URL}${urlPath}"`
  );

const renderArticleMarkdown = (markdown) =>
  renderToStaticMarkup(
    createElement(ReactMarkdown, { remarkPlugins: [remarkGfm] }, markdown)
  );

function toIsoDate(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const hasTimeZone = /(?:Z|[+-]\d{2}:?\d{2}|GMT|UTC)$/i.test(raw);
  const date = new Date(hasTimeZone ? raw : `${raw} UTC`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

// The crawler reads the initial HTML, so each page carries its real content
// inside #root. React replaces it on mount and the visitor sees the app.
const PRERENDER_STYLES = `
    <style id="seo-prerender-style">
      .seo-prerender{max-width:860px;margin:0 auto;padding:3rem 1.5rem 5rem}
      .seo-prerender h1{font-family:var(--font-display);font-size:clamp(2.4rem,4.5vw,3.6rem);font-weight:500;line-height:1.05;letter-spacing:-.025em;margin:0 0 1rem}
      .seo-prerender h2{font-family:var(--font-display);font-size:1.65rem;font-weight:500;letter-spacing:-.015em;margin:2.2rem 0 .8rem}
      .seo-prerender p,.seo-prerender li{color:var(--text-muted);line-height:1.7}
      .seo-prerender a{color:var(--accent-rust)}
      .seo-prerender .seo-role{font-weight:600;color:var(--text-primary)}
      .seo-prerender pre{background:var(--bg-terminal);border:1px solid var(--line-hairline);border-radius:6px;padding:1rem;overflow-x:auto}
      .seo-prerender code{font-family:var(--font-mono);font-size:.86em}
      .seo-prerender img{max-width:100%;height:auto;border-radius:8px}
      .seo-prerender ul{padding-left:1.2rem}
      .seo-prerender .seo-list li{margin-bottom:1.6rem}
      .seo-prerender .seo-meta{font-family:var(--font-mono);font-size:.78rem;color:var(--text-muted)}
      .seo-prerender .seo-byline{color:var(--text-muted)}
    </style>`;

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
  jsonLd = null,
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

  if (jsonLd) {
    // A literal </script> inside a string would close the block early.
    const json = JSON.stringify(jsonLd).replace(/</g, "\\u003c");
    tags.push(`<script type="application/ld+json">${json}</script>`);
  }

  tags.push(
    `<meta name="theme-color" content="#fbf9f4" data-rh="true" />`,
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
  const withMeta = stripManagedTags(template).replace(
    "</head>",
    meta.body
      ? `    ${renderMeta(meta)}\n${PRERENDER_STYLES}\n  </head>`
      : `    ${renderMeta(meta)}\n  </head>`
  );

  if (!meta.body) return withMeta;

  return withMeta.replace(
    '<div id="root"></div>',
    `<div id="root">${meta.body}</div>`
  );
}

function writePage(relativeDir, meta) {
  const dir = path.join(distDir, relativeDir);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), buildPage(meta), "utf8");
}

const posts = [...blogs].sort((a, b) => -byNewest(a, b));

// Read a PNG's intrinsic size so social crawlers get og:image dimensions.
function pngSize(publicPath) {
  if (!publicPath || !publicPath.endsWith(".png")) return null;
  const file = path.join(rootDir, "public", publicPath.replace(/^\//, ""));
  if (!fs.existsSync(file)) return null;
  const buffer = fs.readFileSync(file);
  if (buffer.length < 24 || buffer.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function markdownFile(slug) {
  const file = path.join(rootDir, "public", "blogs", `${slug}.md`);
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
}

function renderRelated(post) {
  const related = getRelatedPosts(post);
  if (related.length === 0) return "";
  return `
      <nav class="seo-related" aria-label="Related articles">
        <h2>Related articles</h2>
        <ul>
          ${related
            .map(
              (item) =>
                `<li><a href="${postPath(item.slug)}">${escapeHtml(item.title)}</a> (${escapeHtml(item.tag)})</li>`
            )
            .join("\n          ")}
        </ul>
      </nav>`;
}

function renderPostBody(post) {
  const markdown = markdownFile(post.slug);
  const article = renderArticleMarkdown(markdown);
  const image = post.image
    ? `<p><img src="${escapeHtml(post.image)}" alt="${escapeHtml(post.title)}" width="1200" height="630" /></p>`
    : "";

  const body = `
    <div class="seo-prerender">
      <p><a href="${BLOG_INDEX_PATH}">&larr; Back to Engineering Journal</a></p>
      <p class="seo-meta">${escapeHtml(post.tag)} &middot; <time datetime="${post.publishedAt || ""}">${escapeHtml(post.date)}</time> &middot; ${escapeHtml(post.read_time)} min read</p>
      <p class="seo-byline">By <a href="/">Narendra Kaduru</a>, DevOps and Cloud Engineer</p>
      ${image}
      <article>
        ${article || `<p>${escapeHtml(post.excerpt)}</p>`}
      </article>
      ${renderRelated(post)}
    </div>`;

  return absolutizeUrls(body);
}

function renderBlogIndexBody() {
  const newestFirst = [...blogs].sort(byNewest);

  return `
    <div class="seo-prerender">
      <h1>Notes From the Engineering Floor</h1>
      <p>Practical guides on Ansible automation, Vagrant infrastructure labs, Linux networking, YAML, Docker workflows, and performance optimization.</p>
      <ul class="seo-list">
        ${newestFirst
          .map(
            (post) => `<li>
          <a href="${postPath(post.slug)}">${escapeHtml(post.title)}</a>
          <p class="seo-meta">${escapeHtml(post.tag)} &middot; <time datetime="${post.publishedAt || ""}">${escapeHtml(post.date)}</time> &middot; ${escapeHtml(post.read_time)} min read</p>
          <p>${escapeHtml(post.excerpt)}</p>
        </li>`
          )
          .join("\n        ")}
      </ul>
    </div>`;
}

function renderPrivacyBody() {
  return absolutizeUrls(`
    <div class="seo-prerender">
      <article>
        ${renderArticleMarkdown(PRIVACY_MARKDOWN)}
      </article>
    </div>`);
}

function renderHomeBody() {
  const recent = [...blogs].sort(byNewest).slice(0, 3);

  return `
    <div class="seo-prerender">
      <h1>Narendra Kaduru <span class="seo-role">DevOps, Cloud &amp; DevSecOps Engineer.</span></h1>
      <p class="seo-role">I Engineer the Journey From Code to Production.</p>
      <p>Building reliable delivery pipelines, automating infrastructure, integrating security into CI/CD, and orchestrating scalable cloud-native deployments.</p>
      <h2>About</h2>
      <p>Narendra Kaduru is a senior DevOps and cloud engineer who builds delivery pipelines, automated infrastructure and DevSecOps controls. He is currently a Senior Software Engineer at VisionsDream Cloud and is available for senior DevOps and platform roles.</p>
      <h2>Engineering work</h2>
      <p>The portfolio runs interactive demos of the delivery stack:</p>
      <ul class="seo-list">
        <li><a href="/#engineering">CI/CD pipeline engineering</a> - source control, integration, build and test, code quality and security scanning, deployment and monitoring.</li>
        <li><a href="/#devsecops">DevSecOps gates</a> - SAST, software composition analysis, dependency scanning and policy validation before an artifact is promoted.</li>
        <li><a href="/#kubernetes">Containers and Kubernetes</a> - workloads scheduled across worker nodes with autoscaling, rolling updates and pod self-healing.</li>
        <li><a href="/#gitops">GitOps with Argo CD and Helm</a> - the Git repository as the source of truth, with drift detection and rollbacks.</li>
        <li><a href="/#automation">Infrastructure automation</a> - Ansible playbooks that provision and configure hosts idempotently.</li>
        <li><a href="/#observability">Monitoring and observability</a> - Prometheus metrics, Grafana dashboards and alert routing.</li>
      </ul>
      <h2>Experience</h2>
      <p>Senior Software Engineer at VisionsDream Cloud today, with earlier engineering roles in Hyderabad and Bangalore. <a href="/#experience">See the full timeline.</a></p>
      <h2>Skills</h2>
      <ul>
        <li>Delivery: Jenkins, GitHub Actions, Argo CD</li>
        <li>Security: SonarQube, Fortify, Black Duck</li>
        <li>Infrastructure: Kubernetes, Helm, Ansible</li>
      </ul>
      <h2>Selected projects</h2>
      <ul>
        <li>DevOps Compose Stack</li>
        <li>Ansible Playbooks Collection</li>
        <li>Vagrant Infra Provisioning</li>
      </ul>
      <h2>Writing</h2>
      <p>The <a href="${BLOG_INDEX_PATH}">Engineering Journal</a> has ${blogs.length} articles on Ansible, Vagrant, Linux networking, AWS and platform engineering. Recent posts:</p>
      <ul>
        ${recent
          .map(
            (post) =>
              `<li><a href="${postPath(post.slug)}">${escapeHtml(post.title)}</a> - ${escapeHtml(post.excerpt)}</li>`
          )
          .join("\n        ")}
      </ul>
      <h2>Contact</h2>
      <p>
        Email <a href="mailto:kadurunarendra@gmail.com">kadurunarendra@gmail.com</a> &middot;
        <a href="tel:+918686768685">+91 8686768685</a> &middot;
        Andhra Pradesh, India
      </p>
      <p>
        <a href="/resume/narendra-kaduru-devops-resume-updated.docx">Download resume</a> &middot;
        <a href="${BLOG_INDEX_PATH}">Engineering Journal (${blogs.length} articles)</a>
      </p>
    </div>`;
}

function jsonLdForPost(post) {
  const url = absoluteUrl(postPath(post.slug));
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: post.image ? absoluteUrl(post.image) : absoluteUrl(SOCIAL_PREVIEW_IMAGE),
    datePublished: post.publishedAt || undefined,
    dateModified: post.updatedAt || post.publishedAt || undefined,
    author: { "@type": "Person", name: SITE_NAME, url: `${SITE_URL}/` },
    publisher: { "@type": "Person", name: SITE_NAME },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
  };
}

const HOME_JSONLD = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Person",
    name: SITE_NAME,
    jobTitle: "DevOps, Cloud and DevSecOps Engineer",
    description:
      "Senior software engineer and DevOps architect building reliable delivery pipelines, automated infrastructure, DevSecOps gates, and Kubernetes platforms.",
    url: `${SITE_URL}/`,
    email: "mailto:kadurunarendra@gmail.com",
    address: { "@type": "PostalAddress", addressRegion: "Andhra Pradesh", addressCountry: "IN" },
    knowsAbout: [
      "DevOps",
      "DevSecOps",
      "Amazon Web Services",
      "Kubernetes",
      "Ansible",
      "Terraform",
      "CI/CD",
      "Platform Engineering",
    ],
  },
};

const BLOG_INDEX_JSONLD = {
  "@context": "https://schema.org",
  "@type": "Blog",
  name: "Notes From the Engineering Floor",
  description:
    "Practical guides on Ansible automation, Vagrant infrastructure labs, Linux networking, YAML, Docker workflows, and performance optimization.",
  url: absoluteUrl(BLOG_INDEX_PATH),
  author: { "@type": "Person", name: SITE_NAME, url: `${SITE_URL}/` },
};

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
    url: absoluteUrl(postPath(post.slug)),
    type: "article",
    article: {
      publishedTime: toIsoDate(post.date),
      author: SITE_NAME,
      section: post.tag,
    },
    jsonLd: jsonLdForPost(post),
    body: renderPostBody(post),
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
  url: absoluteUrl(BLOG_INDEX_PATH),
  type: "website",
  jsonLd: BLOG_INDEX_JSONLD,
  body: renderBlogIndexBody(),
});

writePage("privacy", {
  title: PRIVACY_TITLE,
  description: PRIVACY_DESCRIPTION,
  image: absoluteUrl(SOCIAL_PREVIEW_IMAGE),
  imageAlt: "Privacy Policy",
  imageWidth: SOCIAL_PREVIEW_WIDTH,
  imageHeight: SOCIAL_PREVIEW_HEIGHT,
  url: absoluteUrl(PRIVACY_PATH),
  type: "website",
  body: renderPrivacyBody(),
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

// Homepage last: the template above was read before this overwrite.
fs.writeFileSync(
  path.join(distDir, "index.html"),
  buildPage({
    title: `${SITE_NAME} | DevOps, Cloud & DevSecOps Engineer`,
    description:
      "Senior Software Engineer & DevOps Architect building reliable delivery pipelines, automated infrastructure, DevSecOps gates, and Kubernetes platforms.",
    image: absoluteUrl(SOCIAL_PREVIEW_IMAGE),
    imageAlt: `${SITE_NAME} - DevOps, Cloud & DevSecOps Engineer`,
    imageWidth: SOCIAL_PREVIEW_WIDTH,
    imageHeight: SOCIAL_PREVIEW_HEIGHT,
    url: `${SITE_URL}/`,
    type: "website",
    jsonLd: HOME_JSONLD,
    body: renderHomeBody(),
  }),
  "utf8"
);

const sitemapEntries = [
  `<url><loc>${escapeXml(absoluteUrl("/"))}</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>`,
  `<url><loc>${escapeXml(absoluteUrl(BLOG_INDEX_PATH))}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
  `<url><loc>${escapeXml(absoluteUrl(PRIVACY_PATH))}</loc><changefreq>yearly</changefreq><priority>0.3</priority></url>`,
  ...posts.map((post) => {
    const lastmod = toIsoDate(post.updated) || toIsoDate(post.date);
    return `<url><loc>${escapeXml(
      absoluteUrl(postPath(post.slug))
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
    // /blogs/*.md stays crawlable on purpose: the SPA fetches these files to
    // render an article, and Googlebot cannot render what robots.txt blocks.
    // The raw files are kept out of the index by their X-Robots-Tag header
    // (see netlify.toml) instead of by a disallow.
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n"),
  "utf8"
);

// Every page's address ends in a slash (Netlify redirects the bare path), so the
// bare forms redirect once and the slash forms serve the generated HTML.
const redirectRules = [
  "# Generated by scripts/generate-blog-pages.mjs",
  "/blogs    /blogs/    301",
  "/blogs/    /blogs/index.html    200",
  `${PRIVACY_PATH.slice(0, -1)}    ${PRIVACY_PATH}    301`,
  `${PRIVACY_PATH}    ${PRIVACY_PATH}index.html    200`,
  ...posts.flatMap((post) => [
    `${postPath(post.slug).slice(0, -1)}    ${postPath(post.slug)}    301`,
    `${postPath(post.slug)}    ${postPath(post.slug)}index.html    200`,
  ]),
];

fs.writeFileSync(
  path.join(distDir, "_redirects"),
  `${redirectRules.join("\n")}\n`,
  "utf8"
);

console.log(
  `Generated ${posts.length} static blog pages, blog index, privacy policy, homepage content, 404, robots.txt, sitemap.xml, and redirects.`
);
