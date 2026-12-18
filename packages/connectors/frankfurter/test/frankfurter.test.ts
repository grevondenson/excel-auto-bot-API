import { describe, expect, it, vi } from "vitest";
import { validateObservation } from "@autosheet/model";
import {
  FrankfurterConnector,
  assertFrankfurterHost,
  getProviderConfig,
  parseFrankfurterRatesResponse
} from "../src/index.js";

describe("FrankfurterConnector unit tests", () => {
  it("blocks non-allowlisted hosts (SSRF protection, R6)", () => {
    expect(() => assertFrankfurterHost("https://evil.example.com/v2/providers")).toThrow(
      /SSRF block/
    );
    expect(() => assertFrankfurterHost("http://api.frankfurter.dev/v2/providers")).toThrow(
      /Disallowed protocol/
    );
  });

  it("rejects blended or unknown providers (R8)", () => {
    expect(() => getProviderConfig("blended")).toThrow(/Explicit provider/);
    expect(() => getProviderConfig("ECB")).toThrow(/Explicit provider/);
  });

  it("labels CBK rate_type as indicative only (R8)", () => {
    const cfg = getProviderConfig("CBK");
    expect(cfg.rateType).toBe("indicative");
    expect(cfg.license_status).toBe("unstated");
  });

  it("fails closed on malformed upstream payloads (R5)", () => {
    expect(() => parseFrankfurterRatesResponse({ notAnArray: true })).toThrow(
      /must be a JSON array/
    );
    expect(() =>
      parseFrankfurterRatesResponse([{ date: "2026-12-01", base: "USD", quote: "KES", rate: "130" }])
    ).toThrow(/malformed/);
  });

  it("coalesces concurrent identical requests and normalizes observations", async () => {
    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify([{ date: "2026-12-01", base: "USD", quote: "KES", rate: 130.09 }]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const connector = new FrankfurterConnector({
      fetchFn: mockFetch,
      nowFn: () => new Date("2026-12-18T11:00:00Z")
    });

    const [a, b] = await Promise.all([
      connector.fetch({ provider: "CBK", base: "USD", quote: "KES", from: "2026-12-01", to: "2026-12-17" }),
      connector.fetch({ provider: "CBK", base: "USD", quote: "KES", from: "2026-12-01", to: "2026-12-17" })
    ]);

    expect(a).toEqual(b);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(a[0]).toMatchObject({
      series_id: "frankfurter:CBK:USD/KES",
      geo: "KEN",
      period: "2026-12-01",
      value: "130.09",
      provider: "CBK",
      rate_type: "indicative"
    });
    expect(validateObservation(a[0]!)).toEqual([]);
  });
});
