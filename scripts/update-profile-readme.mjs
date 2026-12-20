import fs from "node:fs";
import blogs from "../src/components/Blog/posts.js";
import { BLOG_INDEX_PATH, absoluteUrl, postUrl } from "../src/config/site.js";

// Rewrites the "Latest Writing" section of the GitHub profile README
// (github.com/Narendrakaduru) so it always lists the newest posts.
//
// Usage: node scripts/update-profile-readme.mjs <path-to-profile-README.md> [--check]
//
// The section is rewritten from the heading down to the next horizontal rule,
// so the profile repo stays the source of truth for everything around it.

const LATEST_COUNT = 3;
const HEADING = "## ✍️ Latest Writing";

const target = process.argv[2];
const checkOnly = process.argv.includes("--check");

if (!target) {
  console.error(
    "Usage: node scripts/update-profile-readme.mjs <path-to-profile-README.md> [--check]"
  );
  process.exit(1);
}

// Newest first; ties keep the order they have in posts.js.
const latest = blogs
  .map((post, index) => ({ post, index }))
  .sort((a, b) => {
    const delta =
      new Date(b.post.publishedAt ?? 0) - new Date(a.post.publishedAt ?? 0);
    return delta || a.index - b.index;
  })
  .slice(0, LATEST_COUNT)
  .map(({ post }) => post);

const section = [
  HEADING,
  "",
  ...latest.map((post) => `- [${post.title}](${postUrl(post.slug)})`),
  `- More on my [blog](${absoluteUrl(BLOG_INDEX_PATH)})`,
  "",
].join("\n");

const original = fs.readFileSync(target, "utf8");
const lines = original.split(/\r?\n/);
const start = lines.findIndex((line) => line.trim() === HEADING);

if (start === -1) {
  console.error(`Could not find "${HEADING}" in ${target}`);
  process.exit(1);
}

let end = lines.findIndex((line, i) => i > start && line.trim() === "---");
if (end === -1) end = lines.length;

const next = [
  ...lines.slice(0, start),
  ...section.split("\n"),
  ...lines.slice(end),
].join("\n");

for (const post of latest) {
  console.log(`- ${post.date}: ${post.title} (${postUrl(post.slug)})`);
}

if (next === original) {
  console.log("Profile README is already up to date.");
  process.exit(0);
}

if (checkOnly) {
  console.error(`Profile README would change: ${target}`);
  process.exit(1);
}

fs.writeFileSync(target, next);
console.log(`Updated ${target}`);
