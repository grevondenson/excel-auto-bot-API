import { describe, expect, it } from "vitest";
import { validateTaskSpec, type TaskSpec } from "../src/index.js";

const validMacroSpec: TaskSpec = {
  task: "macro-snapshot",
  version: 1,
  params: {
    countries: ["KEN", "NGA", "GHA"],
    from: 2015,
    to: "latest"
  },
  series: [
    { id: "gdp_growth", source: "worldbank", code: "NY.GDP.MKTP.KD.ZG" },
    { id: "usd_kes", source: "frankfurter", provider: "CBK", code: "USD/KES" }
  ],
  transforms: [
    { id: "gdp_avg", op: "mean", input: "gdp_growth", by: "geo" }
  ],
  sheets: [
    { name: "Summary", layout: "summary", formulas: "live" },
    { name: "Data_Macro", tables: ["gdp_growth", "usd_kes"], shape: "long" }
  ],
  charts: [{ sheet: "Summary", type: "line", series: ["gdp_growth"] }],
  refresh: { schedule: "monthly" }
};

describe("validateTaskSpec", () => {
  it("accepts a valid macro + FX spec", () => {
    expect(validateTaskSpec(validMacroSpec)).toEqual({ valid: true, errors: [] });
  });

  it("rejects unknown keys and smuggled data values (R1)", () => {
    const smuggled = {
      ...validMacroSpec,
      values: [5.6, 3.2]
    };
    const res = validateTaskSpec(smuggled);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes("additional properties"))).toBe(true);
  });

  it("rejects non-allowlisted transform operations (R4)", () => {
    const badTransform = {
      ...validMacroSpec,
      transforms: [{ id: "interp", op: "interpolate", input: "gdp_growth" }]
    };
    const res = validateTaskSpec(badTransform);
    expect(res.valid).toBe(false);
  });

  it("rejects frankfurter series without an explicit provider (R8)", () => {
    const blendedFx: TaskSpec = {
      ...validMacroSpec,
      series: [{ id: "usd_kes", source: "frankfurter", code: "USD/KES" }]
    };
    const res = validateTaskSpec(blendedFx);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes("explicit provider"))).toBe(true);
  });

  it("rejects join transforms without declared alignment (R4)", () => {
    const unalignedJoin: TaskSpec = {
      ...validMacroSpec,
      transforms: [
        { id: "joined", op: "join", input: ["gdp_growth", "usd_kes"] }
      ]
    };
    const res = validateTaskSpec(unalignedJoin);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes("alignment"))).toBe(true);
  });
});
