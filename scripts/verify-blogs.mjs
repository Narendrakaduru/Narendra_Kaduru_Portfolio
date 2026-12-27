import fs from "node:fs";
import path from "node:path";
import blogs from "../src/components/Blog/posts.js";

const rootDir = process.cwd();
const blogDir = path.join(rootDir, "public", "blogs");
const imageDir = path.join(blogDir, "images");
const problems = [];
const seenIds = new Set();
const seenSlugs = new Set();

// Convention: every post owns /blogs/images/YYYY/MM/DD/<slug>/ so a post's
// cover and inline images stay together instead of piling up in one folder.
function postImageDir(post) {
  if (!post.publishedAt) return null;
  const [year, month, day] = post.publishedAt.slice(0, 10).split("-");
  return `/blogs/images/${year}/${month}/${day}/${post.slug}`;
}

function walkImageFiles(dir, baseDir = dir) {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkImageFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      files.push(path.relative(baseDir, fullPath).split(path.sep).join("/"));
    }
  }
  return files;
}

for (const post of blogs) {
  if (!post.id || seenIds.has(post.id)) {
    problems.push(`Duplicate or missing id: ${post.id} (${post.slug || "no slug"})`);
  }
  seenIds.add(post.id);

  if (!post.slug || seenSlugs.has(post.slug)) {
    problems.push(`Duplicate or missing slug: ${post.slug || "(empty)"}`);
  }
  seenSlugs.add(post.slug);

  if (!post.title || !post.excerpt || !post.tag) {
    problems.push(`Missing title/excerpt/tag for ${post.slug || "(no slug)"}`);
  }

  if (!Number.isFinite(post.read_time) || post.read_time <= 0) {
    problems.push(`Invalid read_time for ${post.slug || "(no slug)"}`);
  }

  if (!post.publishedAt) {
    problems.push(`Invalid date for ${post.slug || "(no slug)"}: ${post.date}`);
  }

  const mdRel = `public/blogs/${post.slug}.md`;
  const mdPath = path.join(rootDir, mdRel);
  if (!fs.existsSync(mdPath)) {
    problems.push(`Missing markdown: ${mdRel}`);
  } else {
    const markdown = fs.readFileSync(mdPath, "utf8");
    // Count headings outside fenced code blocks: shell comments in examples
    // start with "# " too.
    let inFence = false;
    let h1Count = 0;
    for (const line of markdown.split(/\r?\n/)) {
      if (/^(```|~~~)/.test(line)) {
        inFence = !inFence;
      } else if (!inFence && /^# /.test(line)) {
        h1Count += 1;
      }
    }
    if (h1Count !== 1) {
      problems.push(`${mdRel} should have exactly one H1 heading (found ${h1Count})`);
    }
  }

  if (!post.image) {
    problems.push(`Missing cover image path for ${post.slug || "(no slug)"}`);
  } else {
    const imageDirUrl = postImageDir(post);
    if (imageDirUrl && post.image !== `${imageDirUrl}/cover.png`) {
      problems.push(
        `Cover for ${post.slug} should be ${imageDirUrl}/cover.png (got ${post.image})`
      );
    }
    const cleanRel = post.image.replace(/^\/+/, "");
    const imgPath = path.join(rootDir, "public", cleanRel);
    if (!fs.existsSync(imgPath)) {
      problems.push(`Missing image: public/${cleanRel}`);
    }
  }
}

// Orphan markdown: a file nobody can reach because no registry entry points at it.
const markdownFiles = fs
  .readdirSync(blogDir)
  .filter((file) => file.endsWith(".md"));
for (const file of markdownFiles) {
  const slug = file.replace(/\.md$/, "");
  if (!seenSlugs.has(slug)) {
    problems.push(`Orphan markdown: public/blogs/${file} is not in posts.js`);
  }
}

// Orphan images: anything under images/ that neither a cover nor a markdown
// body references. Embedded screenshots must live in the owning post's folder.
const postBySlug = new Map(blogs.map((post) => [post.slug, post]));
const referencedImages = new Set(
  blogs
    .filter((post) => post.image)
    .map((post) => post.image.replace(/^\/+/, ""))
);
for (const file of markdownFiles) {
  const slug = file.replace(/\.md$/, "");
  const markdown = fs.readFileSync(path.join(blogDir, file), "utf8");
  const post = postBySlug.get(slug);
  const expectedDir = post ? postImageDir(post) : null;
  for (const match of markdown.matchAll(/\/blogs\/images\/([^)\s"']+)/g)) {
    const rel = `blogs/images/${match[1]}`;
    referencedImages.add(rel);
    if (expectedDir && !match[0].startsWith(`${expectedDir}/`)) {
      problems.push(
        `Image in public/blogs/${file} should live under ${expectedDir}/ (got ${match[0]})`
      );
    }
    if (!fs.existsSync(path.join(rootDir, "public", rel))) {
      problems.push(`Missing markdown image: public/${rel}`);
    }
  }
}
for (const file of walkImageFiles(imageDir)) {
  if (!referencedImages.has(`blogs/images/${file}`)) {
    problems.push(
      `Orphan image: public/blogs/images/${file} is not used by a post or markdown body`
    );
  }
}

if (problems.length > 0) {
  console.error("Blog asset verification failed:");
  for (const problem of problems) {
    console.error(`  - ${problem}`);
  }
  process.exit(1);
}

console.log(
  `Verified ${blogs.length} blog posts: unique ids/slugs, metadata, markdown/cover assets, no orphans.`
);
