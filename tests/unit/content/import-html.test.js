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

function decodeMediumPre(body) {
  const lines = body.split("<br>").map((line) => {
    if (line === "&nbsp;") return "";
    const text = decodeEntities(
      line
        .replace(/\u2060\u2007{4}/g, "\t")
        .replace(/\u2007/g, " ")
    );
    return text;
  });
  return lines.join("\n");
}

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
  const pattern = /<pre>([\s\S]*?)<\/pre>/g;
  for (const match of html.matchAll(pattern)) {
    blocks.push({
      body: match[1],
      code: decodeMediumPre(match[1]),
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
    expect(html.replace(/<pre[\s\S]*?<\/pre>/g, "")).not.toMatch(/<br\b/);
    expect(html).not.toContain("---");
    expect(html).toContain(
      "<p>Wrapped paragraph with a hard break and a trailing line.</p>"
    );

    // Medium flattens <pre><code> to one line; bare <pre> with <br> keeps the
    // blank line and both statements in one block.
    expect(html).toContain("<pre>echo one<br>&nbsp;<br>echo two</pre>");
    expect(html).not.toMatch(/<pre><code/);
    expect(html).not.toMatch(/<\/pre>\s+</);
  });

  it("preserves indentation, tabs and empty lines in Medium code blocks", () => {
    const html = renderImportableMarkdown(
      "```yaml\nroot:\n  child: value\n\n\ttabbed: yes\n```\n"
    );
    const [block] = htmlCodeBlocks(html);

    expect(block.body).toBe(
      `root:<br>\u2007\u2007child: value<br>&nbsp;<br>\u2060\u2007\u2007\u2007\u2007tabbed: yes`
    );
    expect(block.code).toBe("root:\n  child: value\n\n\ttabbed: yes");
  });

  it("keeps ordinary single spaces readable and encodes only collapsible runs", () => {
    const html = renderImportableMarkdown(
      "```python\nvalue = 'hello world'  # aligned   comment\n```\n"
    );
    const [block] = htmlCodeBlocks(html);

    expect(block.body).toBe(
      `value = 'hello world'\u2007\u2007# aligned\u2007\u2007\u2007comment`
    );
    expect(block.code).toBe("value = 'hello world'  # aligned   comment");
    expect(block.body).toContain("value = 'hello world'");
  });

  it("turns tables into Medium-friendly lists", () => {
    const html = renderImportableMarkdown(
      "| Aspect | Dumb pipeline | Agentic pipeline |\n| --- | --- | --- |\n| Failure | Stops, reports red | **Investigates**, forms a hypothesis |\n| Fix | Human writes it | Agent drafts a PR |\n"
    );

    expect(html).not.toMatch(/<table\b/);
    expect(html).toContain(
      "<ul><li><strong>Failure</strong> — <em>Dumb pipeline</em>: Stops, reports red; <em>Agentic pipeline</em>: <strong>Investigates</strong>, forms a hypothesis</li>"
    );
    expect(html).toContain(
      "<li><strong>Fix</strong> — <em>Dumb pipeline</em>: Human writes it; <em>Agentic pipeline</em>: Agent drafts a PR</li>"
    );
  });

  it("does not leave raw newlines outside code blocks", () => {
    const html = renderImportableMarkdown(
      "First line\nsecond line\n\n- item one\n- item two\n\n```yaml\nkey: value\n```\n"
    );
    const withoutCode = html.replace(/<pre[\s\S]*?<\/pre>/g, "");

    expect(withoutCode).not.toContain("\n");
    expect(html).not.toContain("\n");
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
        expect(html.replace(/<pre[\s\S]*?<\/pre>/g, "")).not.toMatch(/<br\b/);
        expect(html.replace(/<pre[\s\S]*?<\/pre>/g, "")).not.toContain("\n");

        const source = markdownFences(markdown);
        const rendered = htmlCodeBlocks(html);
        expect(rendered.length, "code block count").toBe(source.length);
        expect(html).not.toMatch(/<pre><code/);

        source.forEach((fence, index) => {
          if (fence.code.includes("\n")) {
            expect(
              rendered[index].body,
              `code block ${index + 1} should use <br> line breaks`
            ).toContain("<br>");
          }
          expect(rendered[index].body, `code block ${index + 1} trailing br`).not.toMatch(
            /<br>$/
          );
          expect(rendered[index].code, `code block ${index + 1}`).toBe(fence.code);
        });

        // No table survives: Medium mangles table rows on import.
        expect(html).not.toMatch(/<table\b/);

        // No relative asset or link survives the import conversion.
        expect(html).not.toMatch(/\b(?:src|href)="\/(?!\/)/);
      });
    }
  });
});
