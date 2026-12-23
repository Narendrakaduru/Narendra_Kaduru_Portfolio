import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  cleanImportHtml,
  normalizeMarkdown,
  renderImportableMarkdown,
} from "../../../scripts/lib/import-html.mjs";
import { SITE_URL } from "../../../src/config/site.js";

const blogDir = path.join(process.cwd(), "public", "blogs");
const markdownFiles = fs
  .readdirSync(blogDir)
  .filter((file) => file.endsWith(".md"));

const entityMap = {
  "&quot;": '"',
  "&#x27;": "'",
  "&#39;": "'",
  "&lt;": "<",
  "&gt;": ">",
  "&amp;": "&",
};

const decodeEntities = (value) =>
  value.replace(/&(?:amp|quot|lt|gt|#x27|#39);/g, (entity) => entityMap[entity]);

function markdownFences(markdown) {
  const fences = [];
  const normalized = String(markdown).replace(/\r\n?/g, "\n");
  const pattern = /^(```|~~~)([^\n]*)\n([\s\S]*?)^\1\s*$/gm;
  for (const match of normalized.matchAll(pattern)) {
    fences.push({
      language: match[2].trim().split(/\s+/)[0].toLowerCase(),
      code: match[3].replace(/\n+$/, ""),
    });
  }
  return fences;
}

function htmlCodeBlocks(html) {
  const blocks = [];
  const pattern = /<pre><code(?: class="language-([^"]+)")?>([\s\S]*?)<\/code><\/pre>/g;
  for (const match of html.matchAll(pattern)) {
    blocks.push({
      language: match[1] || "",
      code: decodeEntities(match[2]).replace(/\n+$/, ""),
    });
  }
  return blocks;
}

describe("import-html", () => {
  it("removes horizontal rules, hard breaks and source newlines in prose", () => {
    const html = renderImportableMarkdown(
      "# Title\n\n---\n\nWrapped paragraph\nwith a hard break  \nand a trailing line.\n\n## Next\n\n```bash\necho one\n\necho two\n```\n"
    );

    expect(html).not.toMatch(/<hr\b/);
    expect(html).not.toMatch(/<br\b/);
    expect(html).not.toContain("---");
    expect(html).toContain(
      "<p>Wrapped paragraph with a hard break and a trailing line.</p>"
    );

    // The code block keeps its blank line and both statements.
    expect(html).toContain(
      '<pre><code class="language-bash">echo one\n\necho two\n</code></pre>'
    );
  });

  it("does not leave raw newlines outside code blocks", () => {
    const html = renderImportableMarkdown(
      "First line\nsecond line\n\n- item one\n- item two\n\n```yaml\nkey: value\n```\n"
    );
    const withoutCode = html.replace(/<pre[\s\S]*?<\/pre>/g, "");

    expect(withoutCode).not.toContain("\n");
  });

  it("makes root-relative links and images absolute", () => {
    const html = renderImportableMarkdown(
      "[Read more](/blog/another-post/)\n\n![Cover](/blogs/images/cover.png)\n",
      { siteUrl: SITE_URL }
    );

    expect(html).toContain(`href="${SITE_URL}/blog/another-post/"`);
    expect(html).toContain(`src="${SITE_URL}/blogs/images/cover.png"`);
  });

  it("keeps already absolute and protocol-relative URLs untouched", () => {
    const html = cleanImportHtml(
      '<a href="https://example.com/x">x</a><img src="//cdn.example.com/y.png" />',
      { siteUrl: SITE_URL }
    );

    expect(html).toContain('href="https://example.com/x"');
    expect(html).toContain('src="//cdn.example.com/y.png"');
  });

  it("normalizes whitespace without touching code fences", () => {
    expect(
      normalizeMarkdown("Text  \n\n\n\n```text\na  \n```\n")
    ).toBe("Text\n\n```text\na  \n```");
  });

  describe("every published post", () => {
    for (const file of markdownFiles) {
      it(`${file} imports cleanly with every code block intact`, () => {
        const markdown = fs.readFileSync(path.join(blogDir, file), "utf8");
        const html = renderImportableMarkdown(markdown, { siteUrl: SITE_URL });

        expect(html).not.toMatch(/<hr\b/);
        expect(html).not.toMatch(/<br\b/);
        expect(html.replace(/<pre[\s\S]*?<\/pre>/g, "")).not.toContain("\n");

        const source = markdownFences(markdown);
        const rendered = htmlCodeBlocks(html);
        expect(rendered.length, "code block count").toBe(source.length);

        source.forEach((fence, index) => {
          if (fence.language) {
            expect(
              rendered[index].language,
              `language of code block ${index + 1}`
            ).toBe(fence.language);
          }
          expect(rendered[index].code, `code block ${index + 1}`).toBe(fence.code);
        });

        // No relative asset or link survives the import conversion.
        expect(html).not.toMatch(/\b(?:src|href)="\/(?!\/)/);
      });
    }
  });
});
