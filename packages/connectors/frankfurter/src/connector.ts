import type { Observation, Series } from "@autosheet/model";
import {
  FRANKFURTER_PROVIDERS,
  frankfurterManifest,
  type FrankfurterProviderConfig,
  type FrankfurterProviderKey
} from "./manifest.js";
import { parseFrankfurterRatesResponse, type FrankfurterRateRecord } from "./schema.js";

export interface FrankfurterFetchParams {
  provider: FrankfurterProviderKey;
  base: string;
  quote: string;
  from: string;
  to: string;
}

export interface FrankfurterConnectorOptions {
  fetchFn?: typeof fetch;
  nowFn?: () => Date;
  maxRetries?: number;
  baseRetryMs?: number;
}

const USER_AGENT = "AutoSheet/0.1.0 (+https://autosheet.dev)";
const REQUEST_TIMEOUT_MS = 10_000;

class TokenBucket {
  private tokens: number;
  private lastRefillMs: number;

  constructor(
    private readonly ratePerSecond: number,
    private readonly burst: number
  ) {
    this.tokens = burst;
    this.lastRefillMs = Date.now();
  }

  async acquire(): Promise<void> {
    const now = Date.now();
    const elapsedSec = (now - this.lastRefillMs) / 1000;
    this.tokens = Math.min(this.burst, this.tokens + elapsedSec * this.ratePerSecond);
    this.lastRefillMs = now;

    if (this.tokens >= 1) {
      this.tokens -= 1;
      return;
    }

    const waitMs = Math.ceil(((1 - this.tokens) / this.ratePerSecond) * 1000);
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    this.tokens = 0;
    this.lastRefillMs = Date.now();
  }
}

export function assertFrankfurterHost(urlString: string): void {
  const parsed = new URL(urlString);
  if (parsed.protocol !== "https:") {
    throw new Error(`Disallowed protocol "${parsed.protocol}" for ${urlString}`);
  }
  if (!frankfurterManifest.allowedHosts.includes(parsed.hostname)) {
    throw new Error(`SSRF block: host "${parsed.hostname}" is not allowlisted.`);
  }
}

export function getProviderConfig(provider: string): FrankfurterProviderConfig {
  const key = provider.toUpperCase() as FrankfurterProviderKey;
  const cfg = FRANKFURTER_PROVIDERS[key];
  if (!cfg) {
    throw new Error(
      `Unsupported or blended Frankfurter provider "${provider}". Explicit provider (CBK, CBN, BOG) is required (R8).`
    );
  }
  return cfg;
}

export function normalizeFrankfurterObservations(
  records: FrankfurterRateRecord[],
  providerCfg: FrankfurterProviderConfig,
  fetchedAt: string
): Observation[] {
  return records.map((rec) => ({
    series_id: `frankfurter:${providerCfg.key}:${rec.base}/${rec.quote}`,
    geo: providerCfg.countryIso3,
    period: rec.date,
    value: String(rec.rate),
    status: "final",
    provider: providerCfg.key,
    rate_type: providerCfg.rateType,
    vintage: { fetched_at: fetchedAt }
  }));
}

export function buildSeriesMetadata(
  providerCfg: FrankfurterProviderConfig,
  base: string,
  quote: string
): Series {
  return {
    id: `frankfurter:${providerCfg.key}:${base}/${quote}`,
    title: `${base}/${quote} (${providerCfg.name})`,
    description: `${providerCfg.rateType} for ${base}/${quote} published by ${providerCfg.name}.`,
    source: frankfurterManifest.id,
    provider: providerCfg.key,
    frequency: "D",
    unit: `${quote} per ${base}`,
    scale: "1",
    currency: quote,
    geography_type: "country",
    license: providerCfg.termsUrl ?? "Unstated (see central bank source)",
    license_status: providerCfg.license_status,
    attribution: `${providerCfg.name} via Frankfurter v2 (${providerCfg.rateType}).`,
    update_cadence: frankfurterManifest.updateCadence,
    coverage_start: providerCfg.startDate,
    coverage_end: "latest"
  };
}

export class FrankfurterConnector {
  readonly manifest = frankfurterManifest;
  private readonly fetchFn: typeof fetch;
  private readonly nowFn: () => Date;
  private readonly maxRetries: number;
  private readonly baseRetryMs: number;
  private readonly bucket: TokenBucket;
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private readonly cache = new Map<string, { expiresAt: number; data: unknown }>();

  constructor(options: FrankfurterConnectorOptions = {}) {
    this.fetchFn = options.fetchFn ?? fetch;
    this.nowFn = options.nowFn ?? (() => new Date());
    this.maxRetries = options.maxRetries ?? 3;
    this.baseRetryMs = options.baseRetryMs ?? 200;
    this.bucket = new TokenBucket(
      frankfurterManifest.rateLimit.requestsPerSecond,
      frankfurterManifest.rateLimit.burst
    );
  }

  private async requestJson(url: string): Promise<unknown> {
    assertFrankfurterHost(url);

    const cached = this.cache.get(url);
    const nowMs = this.nowFn().getTime();
    if (cached && cached.expiresAt > nowMs) {
      return cached.data;
    }

    const existing = this.inFlight.get(url);
    if (existing) {
      return existing;
    }

    const promise = (async () => {
      for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
        await this.bucket.acquire();
        try {
          const response = await this.fetchFn(url, {
            headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
          });

          if (response.status === 429 || response.status >= 500) {
            throw new Error(`HTTP ${response.status} from Frankfurter API`);
          }
          if (!response.ok) {
            throw new Error(`Frankfurter API returned HTTP ${response.status}`);
          }

          const json: unknown = await response.json();
          this.cache.set(url, {
            expiresAt: this.nowFn().getTime() + frankfurterManifest.cacheTtlMs,
            data: json
          });
          return json;
        } catch (error) {
          if (attempt === this.maxRetries) {
            throw error;
          }
          const jitter = Math.floor(Math.random() * 50);
          const backoffMs = this.baseRetryMs * 2 ** attempt + jitter;
          await new Promise((resolve) => setTimeout(resolve, backoffMs));
        }
      }
      throw new Error("Exhausted Frankfurter API retries.");
    })();

    this.inFlight.set(url, promise);
    try {
      return await promise;
    } finally {
      this.inFlight.delete(url);
    }
  }

  search(query: string): Promise<Series[]> {
    const q = query.trim().toUpperCase();
    if (!q) {
      return Promise.resolve([]);
    }

    const results: Series[] = [];
    for (const cfg of Object.values(FRANKFURTER_PROVIDERS)) {
      if (
        cfg.key.includes(q) ||
        cfg.name.toUpperCase().includes(q) ||
        cfg.pivotCurrency.includes(q) ||
        cfg.countryIso3.includes(q)
      ) {
        results.push(buildSeriesMetadata(cfg, "USD", cfg.pivotCurrency));
      }
    }
    return Promise.resolve(results);
  }

  describe(seriesId: string): Promise<Series> {
    // Expected format: frankfurter:<PROVIDER>:<BASE>/<QUOTE>
    const match = /^frankfurter:([A-Z]+):([A-Z]{3})\/([A-Z]{3})$/.exec(seriesId);
    if (!match || !match[1] || !match[2] || !match[3]) {
      throw new Error(
        `Invalid Frankfurter seriesId "${seriesId}". Expected "frankfurter:<PROVIDER>:<BASE>/<QUOTE>".`
      );
    }

    const cfg = getProviderConfig(match[1]);
    return Promise.resolve(buildSeriesMetadata(cfg, match[2], match[3]));
  }

  async fetch(params: FrankfurterFetchParams): Promise<Observation[]> {
    const cfg = getProviderConfig(params.provider);
    const base = params.base.toUpperCase();
    const quote = params.quote.toUpperCase();

    if (!cfg.currencies.includes(base) || !cfg.currencies.includes(quote)) {
      throw new Error(
        `Pair ${base}/${quote} is not supported by provider ${cfg.key}.`
      );
    }

    const toDate =
      params.to === "latest"
        ? this.nowFn().toISOString().slice(0, 10)
        : params.to.slice(0, 10);
    const fromDate = params.from.slice(0, 10);

    const url = `${this.manifest.baseUrl}/providers/${cfg.apiKey}/rates?base=${encodeURIComponent(
      base
    )}&quotes=${encodeURIComponent(quote)}&from=${encodeURIComponent(
      fromDate
    )}&to=${encodeURIComponent(toDate)}`;

    const raw = await this.requestJson(url);
    const records = parseFrankfurterRatesResponse(raw);
    return normalizeFrankfurterObservations(records, cfg, this.nowFn().toISOString());
  }
}
