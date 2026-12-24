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
 *   for indentation and alignment, a word joiner before each expanded tab, and
 *   &nbsp; for empty lines so the block is not split in two;
 * - root-relative links/images become absolute so they resolve from any host.
 */

const PRE_BLOCK = /(<pre[\s\S]*?<\/pre>)/gi;
const CODE_BLOCK =
  /<pre><code(?: class="language-[^"]*")?>([\s\S]*?)<\/code><\/pre>/g;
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
 * Medium's importer keeps code blocks whole only in this shape. Collapsible
 * spaces become figure spaces so runs of indentation and aligned comments
 * survive, tabs become a word joiner plus four figure spaces, and empty lines
 * become &nbsp; so they do not split the block. No trailing <br>.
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
        .replace(/ /g, FIGURE_SPACE);
    })
    .join("<br>");

  return `<pre>${body}</pre>`;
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
  ).replace(CODE_BLOCK, (_, code) => toMediumPreBlock(decodeHtmlEntities(code)));

  return cleanImportHtml(html, { siteUrl });
}
