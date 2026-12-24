import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Helpers that turn a blog markdown file into HTML that cross-posting
 * importers (Medium, Dev.to, ...) can read back without mangling it:
 *
 * - horizontal rules are dropped: importers keep their vertical space as
 *   empty paragraphs but not the rule itself;
 * - hard breaks (trailing double spaces) are dropped: importers turn them into
 *   stray line breaks inside paragraphs;
 * - raw newlines outside <pre> are collapsed to spaces: importers treat them as
 *   paragraph breaks;
 * - code blocks are written in Medium's own <pre> shape: bare <pre> with <br>
 *   line breaks (Medium flattens <pre><code> to a single line), figure spaces
 *   only for collapsible whitespace (indentation, runs of 2+ spaces, spaces
 *   beside other whitespace), a word joiner before each expanded tab, and
 *   &nbsp; for empty lines so the block is not split in two;
 * - tables are rewritten as lists: Medium has no table element and mangles
 *   rows it cannot map, duplicating the article's lead image for each row;
 * - root-relative links/images become absolute so they resolve from any host.
 */

const PRE_BLOCK = /(<pre[\s\S]*?<\/pre>)/gi;
const CODE_BLOCK =
  /<pre><code(?: class="language-[^"]*")?>([\s\S]*?)<\/code><\/pre>/g;
const TABLE_BLOCK = /<table[\s\S]*?<\/table>/gi;
const TABLE_ROW = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
const TABLE_CELL = /<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi;
const FIGURE_SPACE = "\u2007";
const WORD_JOINER = "\u2060";
const HTML_ENTITIES = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#x27;": "'",
  "&#39;": "'",
  "&nbsp;": "\u00a0",
};

function decodeHtmlEntities(value) {
  return value.replace(
    /&(?:amp|lt|gt|quot|#x27|#39|nbsp);/g,
    (entity) => HTML_ENTITIES[entity]
  );
}

function escapeCodeHtml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Medium's importer keeps code blocks whole only in this shape. Only spaces
 * Medium would collapse (indentation, runs, spaces beside other whitespace)
 * become figure spaces; ordinary single spaces stay ordinary spaces so code
 * reads and copies cleanly. Tabs become a word joiner plus four figure spaces,
 * and empty lines become &nbsp; so they do not split the block. No trailing <br>.
 */
export function toMediumPreBlock(code) {
  const lines = String(code ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n+$/, "")
    .split("\n");

  const body = lines
    .map((line) => {
      if (line === "") return "&nbsp;";
      return escapeCodeHtml(line)
        .replace(/\t/g, `${WORD_JOINER}${FIGURE_SPACE.repeat(4)}`)
        .replace(/ {2,}/g, (run) => FIGURE_SPACE.repeat(run.length))
        .replace(/^ /, FIGURE_SPACE)
        .replace(/ $/, FIGURE_SPACE)
        .replace(new RegExp(`(${FIGURE_SPACE}) `, "g"), `$1${FIGURE_SPACE}`)
        .replace(new RegExp(` (${FIGURE_SPACE})`, "g"), `${FIGURE_SPACE}$1`);
    })
    .join("<br>");

  return `<pre>${body}</pre>`;
}

/**
 * Medium has no table block. An imported <table> gets mangled (its rows can
 * even pull in the article's lead image), so turn each body row into a list
 * item: bold row label, then header-labelled cell values. Inline markup in
 * cells (<code>, <strong>, links) is kept.
 */
export function toMediumList(tableHtml) {
  const rows = [...String(tableHtml ?? "").matchAll(TABLE_ROW)].map((row) =>
    [...row[1].matchAll(TABLE_CELL)].map((cell) =>
      cell[1].replace(/\s+/g, " ").trim()
    )
  );

  if (rows.length === 0) return "";

  const [header, ...bodyRows] = rows;
  const rowsToRender = bodyRows.length > 0 ? bodyRows : [header];
  const multiColumn = Math.max(...rows.map((row) => row.length)) > 2;

  const items = rowsToRender
    .map((row) => {
      const label = row[0] || "";
      const details = [];

      for (let i = 1; i < row.length; i += 1) {
        const cell = row[i];
        if (!cell) continue;
        if (multiColumn) {
          const heading = header[i] || `Column ${i + 1}`;
          details.push(`<em>${heading}</em>: ${cell}`);
        } else {
          details.push(cell);
        }
      }

      const detailText = details.join("; ");
      if (label && detailText) {
        return `<li><strong>${label}</strong> — ${detailText}</li>`;
      }
      return `<li>${label || detailText}</li>`;
    })
    .filter((item) => item !== "<li></li>")
    .join("");

  return items ? `<ul>${items}</ul>` : "";
}

export function normalizeMarkdown(markdown) {
  const lines = String(markdown ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n");

  let fence = null;
  const output = [];

  for (const line of lines) {
    if (fence) {
      output.push(line);
      if (/^\s*(`{3,}|~{3,})\s*$/.test(line) && line.trim()[0] === fence) {
        fence = null;
      }
      continue;
    }

    const opening = line.match(/^\s*(`{3,}|~{3,})/);
    if (opening) {
      fence = opening[1][0];
      output.push(line);
      continue;
    }

    // Trailing spaces are CommonMark hard breaks; the visual line break is
    // already part of the paragraph flow on the site.
    const trimmed = line.replace(/[ \t]+$/, "");
    // More than one blank line adds nothing and confuses importers.
    if (trimmed === "" && output[output.length - 1] === "") continue;
    output.push(trimmed);
  }

  return output.join("\n").replace(/^\n+/, "").replace(/\n+$/, "");
}

export function absolutizeHtml(html, siteUrl) {
  if (!siteUrl) return html;

  return html.replace(
    /\b(src|href)="(\/(?!\/)[^"]*)"/g,
    (match, attribute, path) => `${attribute}="${siteUrl}${path}"`
  );
}

export function cleanImportHtml(html, { siteUrl } = {}) {
  const cleaned = String(html ?? "")
    .split(PRE_BLOCK)
    .map((segment, index) => {
      // Odd indexes are captured <pre> blocks: keep them byte for byte.
      if (index % 2 === 1) return segment;

      return segment
        .replace(/<hr\s*\/?>/gi, "")
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/\n+/g, " ")
        .replace(/<p>\s*<\/p>/gi, "");
    })
    .join("")
    .trim();

  // Medium leaves an empty code box when whitespace follows a closing </pre>.
  return absolutizeHtml(cleaned, siteUrl).replace(/<\/pre>\s+(?=<)/g, "</pre>");
}

export function renderImportableMarkdown(markdown, { siteUrl } = {}) {
  const normalized = normalizeMarkdown(markdown);
  if (!normalized) return "";

  const html = renderToStaticMarkup(
    createElement(
      ReactMarkdown,
      { remarkPlugins: [remarkGfm] },
      normalized
    )
  )
    .replace(CODE_BLOCK, (_, code) => toMediumPreBlock(decodeHtmlEntities(code)))
    .replace(TABLE_BLOCK, (table) => toMediumList(table));

  return cleanImportHtml(html, { siteUrl });
}
