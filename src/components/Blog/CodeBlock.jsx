import { useEffect, useRef, useState } from "react";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import bash from "react-syntax-highlighter/dist/esm/languages/prism/bash";
import yaml from "react-syntax-highlighter/dist/esm/languages/prism/yaml";
import javascript from "react-syntax-highlighter/dist/esm/languages/prism/javascript";
import sql from "react-syntax-highlighter/dist/esm/languages/prism/sql";
import ini from "react-syntax-highlighter/dist/esm/languages/prism/ini";
import ruby from "react-syntax-highlighter/dist/esm/languages/prism/ruby";
import markup from "react-syntax-highlighter/dist/esm/languages/prism/markup";
import atomDark from "react-syntax-highlighter/dist/esm/styles/prism/atom-dark";
import { copyToClipboard } from "../../utils/clipboard";

// Only register the languages used by the journal. PrismLight keeps the rest
// of the Prism language bundle out of the production build.
const REGISTERED_LANGUAGES = {
  bash,
  yaml,
  javascript,
  sql,
  ini,
  ruby,
  markup,
};

Object.entries(REGISTERED_LANGUAGES).forEach(([name, syntax]) => {
  SyntaxHighlighter.registerLanguage(name, syntax);
});

const LANGUAGE_ALIASES = {
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  console: "bash",
  yml: "yaml",
  js: "javascript",
  jsx: "javascript",
  ts: "javascript",
  typescript: "javascript",
  html: "markup",
  xml: "markup",
  svg: "markup",
  apex: "text",
  plaintext: "text",
  plain: "text",
  txt: "text",
};

function normalizeLanguage(language) {
  const requested = String(language || "text").toLowerCase();
  const resolved = LANGUAGE_ALIASES[requested] || requested;
  return REGISTERED_LANGUAGES[resolved] ? resolved : "text";
}

const CodeBlock = ({ language, value }) => {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef(null);
  const highlighterLanguage = normalizeLanguage(language);

  // Preserve intentional blank lines and leading indentation. Only trailing
  // newlines (added by the markdown fenced block) are removed.
  const cleanedValue = String(value ?? "")
    .replace(/\r\n/g, "\n")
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
    <div
      style={{
        position: "relative",
        marginBottom: "1.25rem",
        border: "1px solid rgba(148, 163, 184, 0.16)",
        background: "#060910",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0.4rem 0.75rem",
          borderBottom: "1px solid rgba(148, 163, 184, 0.12)",
          fontFamily: "var(--font-mono)",
          fontSize: "0.7rem",
          color: "#94A3B8",
        }}
      >
        <span>{highlighterLanguage === "markup" ? "html" : language || "text"}</span>
        <button
          type="button"
          onClick={handleCopy}
          style={{
            background: "transparent",
            color: copied ? "#22C55E" : "#38BDF8",
            border: "1px solid rgba(56, 189, 248, 0.3)",
            padding: "0.18rem 0.5rem",
            borderRadius: "2px",
            cursor: "pointer",
            fontSize: "0.68rem",
            fontFamily: "var(--font-mono)",
          }}
        >
          {copied ? "COPIED" : "COPY"}
        </button>
      </div>

      <SyntaxHighlighter
        language={highlighterLanguage}
        style={atomDark}
        customStyle={{
          margin: 0,
          background: "#060910",
          fontFamily: "var(--font-mono)",
          fontSize: "0.82rem",
        }}
      >
        {cleanedValue}
      </SyntaxHighlighter>

      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Code copied to clipboard" : ""}
      </span>
    </div>
  );
};

export default CodeBlock;
