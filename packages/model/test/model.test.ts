import { describe, expect, it } from "vitest";
import { validateObservation, type Observation } from "../src/index.js";

describe("validateObservation", () => {
  const baseObs: Observation = {
    series_id: "worldbank:NY.GDP.MKTP.KD.ZG",
    geo: "KEN",
    period: "2023-01-01",
    value: "5.6",
    status: "final",
    vintage: { fetched_at: "2026-12-18T10:00:00Z" }
  };

  it("accepts a valid numeric observation", () => {
    expect(validateObservation(baseObs)).toEqual([]);
  });

  it("accepts a null value with an explicit missing_reason", () => {
    const missing: Observation = {
      ...baseObs,
      value: null,
      missing_reason: "not_reported"
    };
    expect(validateObservation(missing)).toEqual([]);
  });

  it("rejects a bare null without missing_reason", () => {
    const bareNull: Observation = { ...baseObs, value: null };
    expect(validateObservation(bareNull)).toContain(
      "Observation with null value must specify missing_reason."
    );
  });

  it("rejects invalid geo codes", () => {
    const badGeo: Observation = { ...baseObs, geo: "KE" };
    expect(validateObservation(badGeo).length).toBeGreaterThan(0);
  });
});
