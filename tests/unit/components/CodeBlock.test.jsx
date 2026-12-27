import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CodeBlock from "../../../src/components/Blog/CodeBlock.jsx";

describe("CodeBlock", () => {
  it("syntax-highlights TOML blocks", () => {
    const value = [
      "read_only = true",
      "",
      "[[denied_resources]]",
      'kind = "Secret"',
    ].join("\n");
    const { container } = render(<CodeBlock language="toml" value={value} />);

    expect(container.querySelector(".code-block-lang")).toHaveTextContent("toml");
    expect(container.querySelector(".code-block-pre")).toBeNull();
    expect(container.querySelectorAll("code span").length).toBeGreaterThan(0);
  });
});
