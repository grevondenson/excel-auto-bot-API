import type { Observation, Series } from "@autosheet/model";
import { worldBankManifest } from "./manifest.js";
import {
  parseWorldBankDataResponse,
  parseWorldBankIndicatorResponse,
  type WorldBankIndicatorRecord,
  type WorldBankObservationRecord
} from "./schema.js";

export interface FetchParams {
  code: string;
  countries: string[];
  from: number | string;
  to: number | string;
}

export interface ConnectorOptions {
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

export function assertAllowedHost(urlString: string): void {
  const parsed = new URL(urlString);
  if (parsed.protocol !== "https:") {
    throw new Error(`Disallowed protocol "${parsed.protocol}" for ${urlString}`);
  }
  if (!worldBankManifest.allowedHosts.includes(parsed.hostname)) {
    throw new Error(`SSRF block: host "${parsed.hostname}" is not allowlisted.`);
  }
}

export function normalizeWorldBankSeries(record: WorldBankIndicatorRecord): Series {
  return {
    id: `worldbank:${record.id}`,
    title: record.name,
    description: record.sourceNote ?? record.name,
    source: worldBankManifest.id,
    frequency: "A",
    unit: record.unit ?? "unitless",
    scale: "1",
    geography_type: "country",
    license: "CC BY 4.0",
    license_status: worldBankManifest.license_status,
    attribution: worldBankManifest.attributionText,
    update_cadence: worldBankManifest.updateCadence,
    coverage_start: "1960-01-01",
    coverage_end: "latest"
  };
}

export function normalizeWorldBankObservations(
  records: WorldBankObservationRecord[],
  fetchedAt: string
): Observation[] {
  const observations: Observation[] = [];

  for (const row of records) {
    const geo = row.countryiso3code.trim();
    if (!/^[A-Z]{3}$/.test(geo)) {
      throw new Error(`Unknown or non-ISO3 country code "${row.countryiso3code}".`);
    }

    if (!/^\d{4}$/.test(row.date)) {
      throw new Error(`Unsupported World Bank period "${row.date}": expected YYYY.`);
    }

    const period = `${row.date}-01-01`;
    const seriesId = `worldbank:${row.indicator.id}`;

    if (row.value === null) {
      observations.push({
        series_id: seriesId,
        geo,
        period,
        value: null,
        status: "final",
        missing_reason: "not_reported",
        vintage: { fetched_at: fetchedAt }
      });
    } else {
      observations.push({
        series_id: seriesId,
        geo,
        period,
        value: String(row.value),
        status: "final",
        vintage: { fetched_at: fetchedAt }
      });
    }
  }

  return observations;
}

export class WorldBankConnector {
  readonly manifest = worldBankManifest;
  private readonly fetchFn: typeof fetch;
  private readonly nowFn: () => Date;
  private readonly maxRetries: number;
  private readonly baseRetryMs: number;
  private readonly bucket: TokenBucket;
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private readonly cache = new Map<string, { expiresAt: number; data: unknown }>();

  constructor(options: ConnectorOptions = {}) {
    this.fetchFn = options.fetchFn ?? fetch;
    this.nowFn = options.nowFn ?? (() => new Date());
    this.maxRetries = options.maxRetries ?? 3;
    this.baseRetryMs = options.baseRetryMs ?? 200;
    this.bucket = new TokenBucket(
      worldBankManifest.rateLimit.requestsPerSecond,
      worldBankManifest.rateLimit.burst
    );
  }

  private async requestJson(url: string): Promise<unknown> {
    assertAllowedHost(url);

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
            throw new Error(`HTTP ${response.status} from World Bank API`);
          }
          if (!response.ok) {
            throw new Error(`World Bank API returned HTTP ${response.status}`);
          }

          const json: unknown = await response.json();
          this.cache.set(url, {
            expiresAt: this.nowFn().getTime() + worldBankManifest.cacheTtlMs,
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
      throw new Error("Exhausted World Bank API retries.");
    })();

    this.inFlight.set(url, promise);
    try {
      return await promise;
    } finally {
      this.inFlight.delete(url);
    }
  }

  async search(query: string): Promise<Series[]> {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return [];
    }

    const url = `${this.manifest.baseUrl}/indicator?format=json&per_page=100&page=1`;
    const raw = await this.requestJson(url);
    const { records } = parseWorldBankIndicatorResponse(raw);

    return records
      .filter(
        (r) =>
          r.id.toLowerCase().includes(trimmed) ||
          r.name.toLowerCase().includes(trimmed)
      )
      .map(normalizeWorldBankSeries);
  }

  async describe(seriesId: string): Promise<Series> {
    const code = seriesId.startsWith("worldbank:")
      ? seriesId.slice("worldbank:".length)
      : seriesId;

    const url = `${this.manifest.baseUrl}/indicator/${encodeURIComponent(code)}?format=json`;
    const raw = await this.requestJson(url);
    const { records } = parseWorldBankIndicatorResponse(raw);

    const first = records[0];
    if (!first) {
      throw new Error(`World Bank indicator "${code}" not found.`);
    }
    return normalizeWorldBankSeries(first);
  }

  async fetch(params: FetchParams): Promise<Observation[]> {
    for (const geo of params.countries) {
      if (!/^[A-Z]{3}$/.test(geo)) {
        throw new Error(`Invalid country code "${geo}": expected ISO 3166 alpha-3.`);
      }
    }

    const countryList = params.countries.join(";");
    const fromYear = String(params.from).slice(0, 4);
    const toYear =
      params.to === "latest" ? String(this.nowFn().getUTCFullYear()) : String(params.to).slice(0, 4);
    const fetchedAt = this.nowFn().toISOString();

    const allRecords: WorldBankObservationRecord[] = [];
    let page = 1;
    let totalPages = 1;

    while (page <= totalPages) {
      const url = `${this.manifest.baseUrl}/country/${encodeURIComponent(
        countryList
      )}/indicator/${encodeURIComponent(
        params.code
      )}?format=json&date=${fromYear}:${toYear}&per_page=1000&page=${page}`;

      const raw = await this.requestJson(url);
      const { meta, records } = parseWorldBankDataResponse(raw);
      allRecords.push(...records);
      totalPages = meta.pages;
      page += 1;
    }

    return normalizeWorldBankObservations(allRecords, fetchedAt);
  }
}
