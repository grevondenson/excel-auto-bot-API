import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { validateObservation } from "@autosheet/model";
import { FrankfurterConnector, type FrankfurterProviderKey } from "../src/index.js";

const FIXTURES_DIR = resolve(process.cwd(), "packages/connectors/frankfurter/fixtures");

async function loadFixture(filename: string): Promise<string> {
  return readFile(resolve(FIXTURES_DIR, filename), "utf8");
}

describe("FrankfurterConnector contract tests (recorded fixtures)", () => {
  const cases: Array<{
    provider: FrankfurterProviderKey;
    quote: string;
    geo: string;
    expectedRateType: string;
    fixture: string;
  }> = [
    {
      provider: "CBK",
      quote: "KES",
      geo: "KEN",
      expectedRateType: "indicative",
      fixture: "cbk-usd-kes-2026-12.json"
    },
    {
      provider: "CBN",
      quote: "NGN",
      geo: "NGA",
      expectedRateType: "official exchange rate",
      fixture: "cbn-usd-ngn-2026-12.json"
    },
    {
      provider: "BOG",
      quote: "GHS",
      geo: "GHA",
      expectedRateType: "interbank middle rate",
      fixture: "bog-usd-ghs-2026-12.json"
    }
  ];

  for (const c of cases) {
    it(`fetches and normalizes ${c.provider} USD/${c.quote} with provider and rate_type`, async () => {
      const rawJson = await loadFixture(c.fixture);
      const connector = new FrankfurterConnector({
        fetchFn: async () =>
          new Response(rawJson, { status: 200, headers: { "Content-Type": "application/json" } }),
        nowFn: () => new Date("2026-12-18T11:00:00Z")
      });

      const obs = await connector.fetch({
        provider: c.provider,
        base: "USD",
        quote: c.quote,
        from: "2026-12-01",
        to: "2026-12-17"
      });

      expect(obs.length).toBeGreaterThan(0);
      for (const row of obs) {
        expect(row.provider).toBe(c.provider);
        expect(row.rate_type).toBe(c.expectedRateType);
        expect(row.geo).toBe(c.geo);
        expect(validateObservation(row)).toEqual([]);
      }
    });
  }
});
