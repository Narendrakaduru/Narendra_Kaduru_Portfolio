import fs from "node:fs";
import blogs, { byNewest } from "../src/components/Blog/posts.js";
import { postUrl } from "../src/config/site.js";

// Rewrites the "Latest Writing" section of the GitHub profile README
// (github.com/Narendrakaduru) so it always holds exactly the newest posts.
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

// Newest first; ties keep the order they have in posts.js (stable sort).
const latest = [...blogs].sort(byNewest).slice(0, LATEST_COUNT);

const sectionLines = [
  HEADING,
  "",
  ...latest.map((post) => `- [${post.title}](${postUrl(post.slug)})`),
  "",
];

const original = fs.readFileSync(target, "utf8");
// Keep the file's existing line endings: a Windows checkout is usually CRLF,
// and rewriting every line as LF would turn a one-section update into a
// whole-file diff.
const eol = original.includes("\r\n") ? "\r\n" : "\n";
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
  ...sectionLines,
  ...lines.slice(end),
].join(eol);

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
