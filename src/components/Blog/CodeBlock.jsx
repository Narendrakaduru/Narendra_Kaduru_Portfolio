import { useEffect, useRef, useState } from "react";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import atomDark from "react-syntax-highlighter/dist/esm/styles/prism/atom-dark";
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
import { copyToClipboard } from "../../utils/clipboard";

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
        <span className="code-block-lang">{displayLanguage}</span>
        <button
          type="button"
          className={`code-block-copy${copied ? " is-copied" : ""}`}
          onClick={handleCopy}
          aria-label={copied ? "Code copied" : "Copy code"}
        >
          {copied ? "COPIED" : "COPY"}
        </button>
      </div>

      {resolvedLanguage === "text" ? (
        <pre className="code-block-pre" tabIndex={0}>
          <code>{cleanedValue}</code>
        </pre>
      ) : (
        <SyntaxHighlighter
          language={resolvedLanguage}
          style={atomDark}
          tabIndex={0}
          customStyle={{
            margin: 0,
            padding: "1rem",
            background: "transparent",
            fontFamily: "var(--font-mono)",
            fontSize: "0.82rem",
            overflowX: "auto",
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
