import fs from "node:fs";
import path from "node:path";
import blogs from "../src/components/Blog/posts.js";

const rootDir = process.cwd();
const missing = [];
const seenIds = new Set();
const seenSlugs = new Set();

for (const post of blogs) {
  if (!post.id || seenIds.has(post.id)) {
    missing.push(`Duplicate or missing id: ${post.id} (${post.slug || "no slug"})`);
  }
  seenIds.add(post.id);

  if (!post.slug || seenSlugs.has(post.slug)) {
    missing.push(`Duplicate or missing slug: ${post.slug || "(empty)"}`);
  }
  seenSlugs.add(post.slug);

  if (!post.title || !post.excerpt || !post.tag) {
    missing.push(`Missing title/excerpt/tag for ${post.slug || "(no slug)"}`);
  }

  if (!Number.isFinite(post.read_time) || post.read_time <= 0) {
    missing.push(`Invalid read_time for ${post.slug || "(no slug)"}`);
  }

  if (!post.publishedAt) {
    missing.push(`Invalid date for ${post.slug || "(no slug)"}: ${post.date}`);
  }

  const mdPath = path.join(rootDir, "public", "blogs", `${post.slug}.md`);
  if (!fs.existsSync(mdPath)) {
    missing.push(`Missing markdown: public/blogs/${post.slug}.md`);
  }

  if (!post.image) {
    missing.push(`Missing cover image path for ${post.slug || "(no slug)"}`);
  } else {
    const cleanRel = post.image.replace(/^\/+/, "");
    const imgPath = path.join(rootDir, "public", cleanRel);
    if (!fs.existsSync(imgPath)) {
      missing.push(`Missing image: public/${cleanRel}`);
    }
  }
}

if (missing.length > 0) {
  console.error("Blog asset verification failed:");
  for (const err of missing) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `Verified ${blogs.length} blog posts, unique ids/slugs, metadata, and matching markdown/image assets.`
);
