import fs from "node:fs";
import path from "node:path";
import blogs from "../src/components/Blog/posts.js";

const rootDir = process.cwd();
const missing = [];

for (const post of blogs) {
  const mdPath = path.join(rootDir, "public", "blogs", `${post.slug}.md`);
  if (!fs.existsSync(mdPath)) {
    missing.push(`Missing markdown: public/blogs/${post.slug}.md`);
  }

  if (post.image) {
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

console.log(`Verified ${blogs.length} blog posts and all matching markdown/image assets.`);
