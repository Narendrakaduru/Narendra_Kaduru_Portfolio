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
 * - fenced code blocks are passed through untouched, newlines and all;
 * - root-relative links/images become absolute so they resolve from any host.
 */

const PRE_BLOCK = /(<pre[\s\S]*?<\/pre>)/gi;
const SITE_ORIGIN = /^https?:\/\//i;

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

  return absolutizeHtml(cleaned, siteUrl);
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
  );

  return cleanImportHtml(html, { siteUrl });
}
