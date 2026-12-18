export interface FrankfurterRateRecord {
  date: string;
  base: string;
  quote: string;
  rate: number;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function parseFrankfurterRatesResponse(raw: unknown): FrankfurterRateRecord[] {
  if (!Array.isArray(raw)) {
    throw new Error("Frankfurter v2 rates response must be a JSON array.");
  }

  const records: FrankfurterRateRecord[] = [];
  for (const row of raw) {
    if (
      !isPlainObject(row) ||
      typeof row.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
      typeof row.base !== "string" ||
      !/^[A-Z]{3}$/.test(row.base) ||
      typeof row.quote !== "string" ||
      !/^[A-Z]{3}$/.test(row.quote) ||
      typeof row.rate !== "number" ||
      !Number.isFinite(row.rate)
    ) {
      throw new Error("Frankfurter v2 rate record is malformed.");
    }
    records.push(row as unknown as FrankfurterRateRecord);
  }

  return records;
}
