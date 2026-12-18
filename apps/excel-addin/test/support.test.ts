import { describe, expect, it, vi } from "vitest";
import { supportsCustomFunctions } from "../support.js";

describe("supportsCustomFunctions", () => {
  it("checks the CustomFunctionsRuntime 1.1 requirement set", () => {
    const isSetSupported = vi.fn(() => true);

    expect(supportsCustomFunctions({ isSetSupported })).toBe(true);
    expect(isSetSupported).toHaveBeenCalledWith("CustomFunctionsRuntime", "1.1");
  });

  it("reports unsupported hosts without treating them as supported", () => {
    const requirements = { isSetSupported: () => false };

    expect(supportsCustomFunctions(requirements)).toBe(false);
  });
});
