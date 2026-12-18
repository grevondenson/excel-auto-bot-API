import { describe, expect, it, vi } from "vitest";
import { validateObservation } from "@autosheet/model";
import {
  WorldBankConnector,
  assertAllowedHost,
  normalizeWorldBankObservations,
  parseWorldBankDataResponse,
  type WorldBankObservationRecord
} from "../src/index.js";

describe("WorldBankConnector unit tests", () => {
  it("blocks non-allowlisted hosts (SSRF protection, R6)", () => {
    expect(() => assertAllowedHost("https://evil.example.com/v2/indicator")).toThrow(
      /SSRF block/
    );
    expect(() => assertAllowedHost("http://api.worldbank.org/v2/indicator")).toThrow(
      /Disallowed protocol/
    );
  });

  it("normalizes missing values to explicit missing_reason instead of bare null (R3, R4)", () => {
    const syntheticRows: WorldBankObservationRecord[] = [
      {
        indicator: { id: "NY.GDP.MKTP.KD.ZG", value: "GDP growth" },
        country: { id: "KE", value: "Kenya" },
        countryiso3code: "KEN",
        date: "2023",
        value: 5.6
      },
      {
        indicator: { id: "NY.GDP.MKTP.KD.ZG", value: "GDP growth" },
        country: { id: "KE", value: "Kenya" },
        countryiso3code: "KEN",
        date: "2024",
        value: null
      }
    ];

    const obs = normalizeWorldBankObservations(syntheticRows, "2026-12-18T11:00:00Z");
    expect(obs).toHaveLength(2);
    expect(obs[0]).toMatchObject({
      series_id: "worldbank:NY.GDP.MKTP.KD.ZG",
      geo: "KEN",
      period: "2023-01-01",
      value: "5.6",
      status: "final"
    });
    expect(obs[1]).toMatchObject({
      series_id: "worldbank:NY.GDP.MKTP.KD.ZG",
      geo: "KEN",
      period: "2024-01-01",
      value: null,
      missing_reason: "not_reported"
    });
    for (const o of obs) {
      expect(validateObservation(o)).toEqual([]);
    }
  });

  it("fails closed on malformed upstream payloads (R5)", () => {
    expect(() => parseWorldBankDataResponse({ unexpected: true })).toThrow(
      /must be a JSON array/
    );
    expect(() =>
      parseWorldBankDataResponse([[{ message: [{ id: "120", value: "Invalid value" }] }][0]])
    ).toThrow(/World Bank API error/);
    expect(() =>
      parseWorldBankDataResponse([
        { page: 1, pages: 1, per_page: 50, total: 1 },
        [{ countryiso3code: "KEN", date: "2023", value: "not-a-number" }]
      ])
    ).toThrow(/malformed/);
  });

  it("coalesces concurrent identical requests (single-flight)", async () => {
    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify([
          { page: 1, pages: 1, per_page: 50, total: 1 },
          [
            {
              indicator: { id: "NY.GDP.MKTP.KD.ZG", value: "GDP growth" },
              country: { id: "KE", value: "Kenya" },
              countryiso3code: "KEN",
              date: "2023",
              value: 5.6
            }
          ]
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const connector = new WorldBankConnector({
      fetchFn: mockFetch,
      nowFn: () => new Date("2026-12-18T11:00:00Z")
    });

    const [a, b] = await Promise.all([
      connector.fetch({ code: "NY.GDP.MKTP.KD.ZG", countries: ["KEN"], from: 2023, to: 2023 }),
      connector.fetch({ code: "NY.GDP.MKTP.KD.ZG", countries: ["KEN"], from: 2023, to: 2023 })
    ]);

    expect(a).toEqual(b);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
