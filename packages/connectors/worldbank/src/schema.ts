export interface WorldBankPaginationMeta {
  page: number;
  pages: number;
  per_page: number | string;
  total: number;
}

export interface WorldBankIndicatorRecord {
  id: string;
  name: string;
  unit?: string;
  source?: { id: string; value: string };
  sourceNote?: string;
  sourceOrganization?: string;
}

export interface WorldBankObservationRecord {
  indicator: { id: string; value: string };
  country: { id: string; value: string };
  countryiso3code: string;
  date: string;
  value: number | null;
  unit?: string;
  obs_status?: string;
  decimal?: number;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function assertWorldBankEnvelope(
  raw: unknown
): [WorldBankPaginationMeta, unknown[]] {
  if (!Array.isArray(raw)) {
    throw new Error("World Bank response must be a JSON array.");
  }

  // World Bank returns [{ message: [...] }] on API errors
  if (raw.length === 1 && isPlainObject(raw[0]) && "message" in raw[0]) {
    throw new Error(`World Bank API error: ${JSON.stringify(raw[0].message)}`);
  }

  if (raw.length !== 2 || !isPlainObject(raw[0]) || !Array.isArray(raw[1])) {
    throw new Error("World Bank response must be [metadata, records].");
  }

  const meta = raw[0];
  if (
    typeof meta.page !== "number" ||
    typeof meta.pages !== "number" ||
    typeof meta.total !== "number"
  ) {
    throw new Error("World Bank pagination metadata is malformed.");
  }

  return [meta as unknown as WorldBankPaginationMeta, raw[1]];
}

export function parseWorldBankIndicatorResponse(raw: unknown): {
  meta: WorldBankPaginationMeta;
  records: WorldBankIndicatorRecord[];
} {
  const [meta, rows] = assertWorldBankEnvelope(raw);
  const records: WorldBankIndicatorRecord[] = [];

  for (const row of rows) {
    if (!isPlainObject(row) || typeof row.id !== "string" || typeof row.name !== "string") {
      throw new Error("World Bank indicator record is malformed.");
    }
    records.push(row as unknown as WorldBankIndicatorRecord);
  }

  return { meta, records };
}

export function parseWorldBankDataResponse(raw: unknown): {
  meta: WorldBankPaginationMeta;
  records: WorldBankObservationRecord[];
} {
  const [meta, rows] = assertWorldBankEnvelope(raw);
  const records: WorldBankObservationRecord[] = [];

  for (const row of rows) {
    if (
      !isPlainObject(row) ||
      !isPlainObject(row.indicator) ||
      typeof row.indicator.id !== "string" ||
      typeof row.countryiso3code !== "string" ||
      typeof row.date !== "string" ||
      (row.value !== null && typeof row.value !== "number")
    ) {
      throw new Error("World Bank observation record is malformed.");
    }
    records.push(row as unknown as WorldBankObservationRecord);
  }

  return { meta, records };
}
