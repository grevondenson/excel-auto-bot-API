export const ALLOWLISTED_TRANSFORMS = [
  "mean",
  "sum",
  "last",
  "pct_change",
  "index_to_base",
  "convert_currency",
  "join"
] as const;

export type AllowlistedTransform = (typeof ALLOWLISTED_TRANSFORMS)[number];

export interface TaskSpecParams {
  countries: string[];
  from: string | number;
  to: string | number;
}

export interface TaskSpecSeries {
  id: string;
  source: string;
  provider?: string;
  code: string;
}

export interface TaskSpecTransform {
  id: string;
  op: AllowlistedTransform;
  input: string | string[];
  by?: "geo" | "period";
  alignment?: "mean" | "sum" | "last";
  on_series_break?: "refuse" | "split" | "allow";
  base_period?: string;
  target_currency?: string;
  fx_series?: string;
}

export interface TaskSpecSheet {
  name: string;
  layout?: "summary" | "data";
  formulas?: "live" | "cached";
  tables?: string[];
  shape?: "long" | "wide";
}

export interface TaskSpecChart {
  sheet: string;
  type: "line" | "bar" | "column";
  series: string[];
}

export interface TaskSpecRefresh {
  schedule?: "daily" | "weekly" | "monthly";
}

/**
 * Declarative Task Spec v0 (TRD §6, Amendment A §3.4).
 * Contains no data values; unknown keys are rejected (R1).
 */
export interface TaskSpec {
  task: string;
  version: 1;
  params: TaskSpecParams;
  series: TaskSpecSeries[];
  transforms?: TaskSpecTransform[];
  sheets: TaskSpecSheet[];
  charts?: TaskSpecChart[];
  refresh?: TaskSpecRefresh;
}
