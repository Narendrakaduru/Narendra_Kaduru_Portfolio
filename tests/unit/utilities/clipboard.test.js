import { afterEach, describe, expect, it, vi } from "vitest";
import { copyToClipboard } from "../../../src/utils/clipboard.js";

function setClipboard(value) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value,
  });
}

describe("copyToClipboard", () => {
  afterEach(() => {
    setClipboard(undefined);
    delete document.execCommand;
  });

  it("uses the async Clipboard API when available", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });

    await expect(copyToClipboard("hello")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("hello");
  });

  it("falls back to execCommand when the Clipboard API rejects", async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error("denied")) });
    document.execCommand = vi.fn().mockReturnValue(true);

    await expect(copyToClipboard("fallback")).resolves.toBe(true);
    expect(document.execCommand).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBeNull();
  });

  it("reports failure when both copy paths fail", async () => {
    setClipboard(undefined);
    document.execCommand = vi.fn(() => {
      throw new Error("copy disabled");
    });

    await expect(copyToClipboard("nope")).resolves.toBe(false);
    expect(document.querySelector("textarea")).toBeNull();
  });
});
