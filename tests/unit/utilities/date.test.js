import { describe, expect, it } from "vitest";
import { toDateTime } from "../../../src/utils/date.js";

describe("toDateTime", () => {
  it("parses editorial dates as UTC so they do not shift across time zones", () => {
    expect(toDateTime("August 18, 2025")).toBe("2025-08-18T00:00:00.000Z");
    expect(toDateTime("  August 19, 2025  ")).toBe("2025-08-19T00:00:00.000Z");
  });

  it("respects an explicit time zone or offset", () => {
    expect(toDateTime("2025-08-18T10:30:00Z")).toBe("2025-08-18T10:30:00.000Z");
    expect(toDateTime("2025-08-18T10:30:00+05:30")).toBe("2025-08-18T05:00:00.000Z");
  });

  it("returns undefined for empty or unparseable values", () => {
    expect(toDateTime("")).toBeUndefined();
    expect(toDateTime(null)).toBeUndefined();
    expect(toDateTime(undefined)).toBeUndefined();
    expect(toDateTime("not a real date")).toBeUndefined();
  });
});
