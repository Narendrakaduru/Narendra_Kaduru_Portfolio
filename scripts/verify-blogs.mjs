import fs from "node:fs";
import path from "node:path";
import blogs from "../src/components/Blog/posts.js";

const rootDir = process.cwd();
const blogDir = path.join(rootDir, "public", "blogs");
const imageDir = path.join(blogDir, "images");
const problems = [];
const seenIds = new Set();
const seenSlugs = new Set();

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
    // Convention: the cover is named after the slug so assets and posts stay
    // easy to pair up.
    if (post.image !== `/blogs/images/${post.slug}.png`) {
      problems.push(
        `Cover for ${post.slug} should be /blogs/images/${post.slug}.png (got ${post.image})`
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

// Orphan images: anything in images/ that neither a cover nor a markdown body
// references. Embedded screenshots are referenced from the markdown itself.
const referencedImages = new Set(
  blogs.map((post) => path.basename(post.image || ""))
);
for (const file of markdownFiles) {
  const markdown = fs.readFileSync(path.join(blogDir, file), "utf8");
  for (const match of markdown.matchAll(/\/blogs\/images\/([^)\s"']+)/g)) {
    referencedImages.add(match[1]);
  }
}
for (const file of fs.readdirSync(imageDir)) {
  if (!referencedImages.has(file)) {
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
