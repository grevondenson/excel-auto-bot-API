/** Supported canonical observation frequencies. */
export type Frequency = "D" | "W" | "M" | "Q" | "A";

/** Publication status of an observation. */
export type ObservationStatus = "final" | "estimate" | "forecast" | "revised";

/** Explicit reason flag when an observation has no numeric value (R3, R4). */
export type MissingReason = "not_reported" | "not_applicable" | "suppressed";

/** Connector licensing classification (R13, ADR-006). */
export type LicenseStatus = "stated" | "unstated" | "restricted";

/** Rebasing or methodology break metadata (Amendment A §3.2). */
export interface SeriesBreak {
  effective_date: string;
  note: string;
}

/** Snapshot timing metadata for reproducibility (R3). */
export interface Vintage {
  fetched_at: string;
  upstream_release_date?: string;
}

/** Provenance attached to every observation and workbook range (R2). */
export interface Provenance {
  source: string;
  endpoint: string;
  provider?: string;
  rate_type?: string;
  fetched_at: string;
  unit: string;
  license: string;
  attribution: string;
}

/** Canonical series metadata (TRD §5.2, Amendment A §3.1-3.2). */
export interface Series {
  id: string;
  title: string;
  description: string;
  source: string;
  provider?: string;
  frequency: Frequency;
  unit: string;
  scale: string;
  currency?: string;
  seasonal_adjustment?: string;
  geography_type: string;
  license: string;
  license_status: LicenseStatus;
  attribution: string;
  update_cadence: string;
  coverage_start: string;
  coverage_end: string;
  series_breaks?: SeriesBreak[];
}

/**
 * Canonical observation (TRD §5.2, Amendment A §3.2).
 * Values are decimal strings preserving the source's scale and unit.
 * A null value must always be accompanied by a `missing_reason`.
 */
export interface Observation {
  series_id: string;
  geo: string;
  period: string;
  value: string | null;
  status: ObservationStatus;
  missing_reason?: MissingReason;
  vintage: Vintage;
  provider?: string;
  rate_type?: string;
  series_break?: SeriesBreak | null;
}

/**
 * Validates canonical observation invariants at runtime:
 * - No bare nulls: `value === null` requires `missing_reason`.
 * - Non-null `value` must be a valid decimal string and must not set `missing_reason`.
 * - `geo` must be ISO 3166 alpha-3 (3 uppercase letters) or M49 (3 digits).
 */
export function validateObservation(obs: Observation): string[] {
  const errors: string[] = [];

  if (!/^(?:[A-Z]{3}|\d{3})$/.test(obs.geo)) {
    errors.push(`Invalid geo code "${obs.geo}": expected ISO 3166 alpha-3 or M49.`);
  }

  if (obs.value === null) {
    if (!obs.missing_reason) {
      errors.push("Observation with null value must specify missing_reason.");
    }
  } else {
    if (!/^-?\d+(?:\.\d+)?$/.test(obs.value)) {
      errors.push(`Invalid decimal value "${obs.value}".`);
    }
    if (obs.missing_reason !== undefined) {
      errors.push("Observation with numeric value must not set missing_reason.");
    }
  }

  return errors;
}
