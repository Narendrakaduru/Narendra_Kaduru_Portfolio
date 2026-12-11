import { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import copy from "copy-to-clipboard";

const CodeBlock = ({ language, value }) => {
  const [copied, setCopied] = useState(false);

  const cleanedValue = value
    .replace(/\r\n/g, "\n")
    .trim()
    .replace(/\n\s*\n/g, "\n");

  const handleCopy = () => {
    copy(cleanedValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
        <span>{language || "text"}</span>
        {language !== "text" && (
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
        )}
      </div>
      <SyntaxHighlighter
        language={language}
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
    </div>
  );
};

export default CodeBlock;
