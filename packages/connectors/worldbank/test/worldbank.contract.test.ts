import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { validateObservation } from "@autosheet/model";
import { WorldBankConnector } from "../src/index.js";

const FIXTURES_DIR = resolve(process.cwd(), "packages/connectors/worldbank/fixtures");

async function loadFixture(filename: string): Promise<string> {
  return readFile(resolve(FIXTURES_DIR, filename), "utf8");
}

describe("WorldBankConnector contract tests (recorded fixtures)", () => {
  it("describes indicator NY.GDP.MKTP.KD.ZG from recorded fixture", async () => {
    const rawJson = await loadFixture("indicator-NY.GDP.MKTP.KD.ZG.json");
    const connector = new WorldBankConnector({
      fetchFn: async () =>
        new Response(rawJson, { status: 200, headers: { "Content-Type": "application/json" } })
    });

    const series = await connector.describe("NY.GDP.MKTP.KD.ZG");
    expect(series.id).toBe("worldbank:NY.GDP.MKTP.KD.ZG");
    expect(series.source).toBe("worldbank");
    expect(series.license_status).toBe("stated");
    expect(series.frequency).toBe("A");
  });

  it("fetches and normalizes KEN/NGA/GHA GDP growth observations from recorded fixture", async () => {
    const rawJson = await loadFixture("data-gdp-growth-ken-nga-gha.json");
    const connector = new WorldBankConnector({
      fetchFn: async () =>
        new Response(rawJson, { status: 200, headers: { "Content-Type": "application/json" } }),
      nowFn: () => new Date("2026-12-18T11:00:00Z")
    });

    const observations = await connector.fetch({
      code: "NY.GDP.MKTP.KD.ZG",
      countries: ["KEN", "NGA", "GHA"],
      from: 2015,
      to: 2024
    });

    expect(observations.length).toBeGreaterThan(0);
    const geos = new Set(observations.map((o) => o.geo));
    expect(geos).toEqual(new Set(["KEN", "NGA", "GHA"]));

    for (const obs of observations) {
      expect(validateObservation(obs)).toEqual([]);
      expect(obs.period).toMatch(/^\d{4}-01-01$/);
    }
  });
});
