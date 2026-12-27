import { useEffect, useRef, useState } from "react";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import oneLight from "react-syntax-highlighter/dist/esm/styles/prism/one-light";
import bash from "react-syntax-highlighter/dist/esm/languages/prism/bash";
import yaml from "react-syntax-highlighter/dist/esm/languages/prism/yaml";
import javascript from "react-syntax-highlighter/dist/esm/languages/prism/javascript";
import sql from "react-syntax-highlighter/dist/esm/languages/prism/sql";
import ini from "react-syntax-highlighter/dist/esm/languages/prism/ini";
import ruby from "react-syntax-highlighter/dist/esm/languages/prism/ruby";
import markup from "react-syntax-highlighter/dist/esm/languages/prism/markup";
import apex from "react-syntax-highlighter/dist/esm/languages/prism/apex";
import python from "react-syntax-highlighter/dist/esm/languages/prism/python";
import json from "react-syntax-highlighter/dist/esm/languages/prism/json";
import hcl from "react-syntax-highlighter/dist/esm/languages/prism/hcl";
import groovy from "react-syntax-highlighter/dist/esm/languages/prism/groovy";
import toml from "react-syntax-highlighter/dist/esm/languages/prism/toml";
import { Check, Copy } from "lucide-react";
import { copyToClipboard } from "../../utils/clipboard";

// One-light base mapped onto the site palette for a cohesive, WCAG AA light
// code theme.
const CODE_COLOR_OVERRIDES = {
  "hsl(230, 8%, 24%)": "#22201c",
  "hsl(230, 4%, 64%)": "#6b645a",
  "hsl(35, 99%, 36%)": "#85510f",
  "hsl(301, 63%, 40%)": "#a14224",
  "hsl(5, 74%, 59%)": "#a52a1f",
  "hsl(119, 34%, 47%)": "#2f6b45",
  "hsl(221, 87%, 60%)": "#a14224",
  "hsl(198, 99%, 37%)": "#7f321b",
  "hsl(344, 84%, 43%)": "#a52a1f",
};

const lightCodeTheme = Object.fromEntries(
  Object.entries(oneLight).map(([selector, style]) => {
    if (
      style &&
      typeof style === "object" &&
      typeof style.color === "string" &&
      CODE_COLOR_OVERRIDES[style.color]
    ) {
      return [selector, { ...style, color: CODE_COLOR_OVERRIDES[style.color] }];
    }
    return [selector, style];
  })
);

const LANGUAGES = {
  bash,
  yaml,
  javascript,
  sql,
  ini,
  ruby,
  markup,
  apex,
  python,
  json,
  hcl,
  groovy,
  toml,
};

for (const [name, definition] of Object.entries(LANGUAGES)) {
  SyntaxHighlighter.registerLanguage(name, definition);
}

const ALIASES = {
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  yml: "yaml",
  js: "javascript",
  jsx: "javascript",
  ts: "javascript",
  tsx: "javascript",
  html: "markup",
  xml: "markup",
  terraform: "hcl",
};

function resolveLanguage(language) {
  const requested = String(language || "text").toLowerCase();
  const resolved = ALIASES[requested] || requested;
  return Object.hasOwn(LANGUAGES, resolved) ? resolved : "text";
}

const CodeBlock = ({ language, value }) => {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef(null);
  const displayLanguage = language || "text";
  const resolvedLanguage = resolveLanguage(language);

  // Only remove trailing blank lines. Interior blank lines and indentation
  // are significant in YAML, Ansible, and shell examples.
  const cleanedValue = String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n+$/, "");

  useEffect(
    () => () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    },
    []
  );

  const handleCopy = async () => {
    const success = await copyToClipboard(cleanedValue);
    if (!success) return;

    setCopied(true);
    if (resetTimer.current) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span className="code-block-meta">
          <span className="code-block-dots" aria-hidden="true">
            <span className="code-block-dot code-block-dot--red" />
            <span className="code-block-dot code-block-dot--amber" />
            <span className="code-block-dot code-block-dot--green" />
          </span>
          <span className="code-block-lang">{displayLanguage}</span>
        </span>
        <button
          type="button"
          className={`code-block-copy${copied ? " is-copied" : ""}`}
          onClick={handleCopy}
          aria-label={copied ? "Code copied" : "Copy code"}
        >
          {copied ? (
            <Check size={12} aria-hidden="true" />
          ) : (
            <Copy size={12} aria-hidden="true" />
          )}
          <span>{copied ? "COPIED" : "COPY"}</span>
        </button>
      </div>

      {resolvedLanguage === "text" ? (
        <pre className="code-block-pre" tabIndex={0}>
          <code>{cleanedValue}</code>
        </pre>
      ) : (
        <SyntaxHighlighter
          language={resolvedLanguage}
          style={lightCodeTheme}
          tabIndex={0}
          customStyle={{
            margin: 0,
            padding: "1.25rem 1.35rem",
            background: "transparent",
            fontFamily: "var(--font-mono)",
            fontSize: "0.84rem",
            lineHeight: 1.75,
            overflowX: "auto",
          }}
          codeTagProps={{
            style: {
              fontFamily: "var(--font-mono)",
              fontSize: "inherit",
              lineHeight: "inherit",
              background: "transparent",
              textShadow: "none",
            },
          }}
        >
          {cleanedValue}
        </SyntaxHighlighter>
      )}

      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Code copied to clipboard" : ""}
      </span>
    </div>
  );
};

export default CodeBlock;
