import { createHash } from "node:crypto";
import type { Observation, Provenance, Series } from "@autosheet/model";
import type { TaskSpec } from "@autosheet/spec";

export interface FailedSource {
  source: string;
  series_id: string;
  reason: string;
}

export interface LayoutBuildInput {
  spec: TaskSpec;
  series: Series[];
  observations: Observation[];
  provenance: Provenance[];
  failedSources?: FailedSource[];
  runId: string;
}

export interface SummaryCell {
  geo: string;
  series_id: string;
  formula: string;
  cached_value: number | null;
}

export interface WorkbookLayout {
  run_id: string;
  spec_hash: string;
  spec_json: string;
  countries: string[];
  series_ids: string[];
  summary_cells: SummaryCell[];
  data_rows: Array<{
    series_id: string;
    geo: string;
    period: string;
    value: number | null;
    status: string;
    missing_reason: string;
    provider: string;
    rate_type: string;
    fetched_at: string;
  }>;
  methods_rows: Array<{
    item: string;
    detail: string;
  }>;
  sources_rows: Array<{
    source: string;
    endpoint: string;
    provider: string;
    rate_type: string;
    fetched_at: string;
    unit: string;
    license: string;
    attribution: string;
    status: string;
  }>;
  change_log_rows: Array<{
    run_id: string;
    spec_hash: string;
    observation_count: number;
    status: string;
  }>;
  chart: {
    title: string;
    series_id: string;
    geo: string;
    periods: string[];
    values: Array<number | null>;
  };
}

export function computeSpecHash(spec: TaskSpec): string {
  const canonical = JSON.stringify(spec);
  return createHash("sha256").update(canonical).digest("hex");
}

export function buildWorkbookLayout(input: LayoutBuildInput): WorkbookLayout {
  const specJson = JSON.stringify(input.spec);
  const specHash = computeSpecHash(input.spec);
  const countries = [...input.spec.params.countries];
  const seriesIds = input.series.map((s) => s.id);

  const sortedObs = [...input.observations].sort((a, b) => {
    if (a.series_id !== b.series_id) return a.series_id.localeCompare(b.series_id);
    if (a.geo !== b.geo) return a.geo.localeCompare(b.geo);
    return a.period.localeCompare(b.period);
  });

  const dataRows = sortedObs.map((obs) => ({
    series_id: obs.series_id,
    geo: obs.geo,
    period: obs.period,
    value: obs.value === null ? null : Number(obs.value),
    status: obs.status,
    missing_reason: obs.missing_reason ?? "",
    provider: obs.provider ?? "",
    rate_type: obs.rate_type ?? "",
    fetched_at: obs.vintage.fetched_at
  }));

  const lastRow = dataRows.length + 1;
  const summaryCells: SummaryCell[] = [];

  for (const geo of countries) {
    for (const sid of seriesIds) {
      const matching = dataRows.filter(
        (r) => r.geo === geo && r.series_id === sid && r.value !== null
      );
      const cached =
        matching.length > 0
          ? Number(
              (
                matching.reduce((acc, r) => acc + (r.value ?? 0), 0) /
                matching.length
              ).toFixed(4)
            )
          : null;

      // Native Excel formula referencing Data_Macro columns (R11)
      const formula = `=IFERROR(AVERAGEIFS(Data_Macro!$D$2:$D$${lastRow},Data_Macro!$A$2:$A$${lastRow},"${sid}",Data_Macro!$B$2:$B$${lastRow},"${geo}"),"N/A")`;
      summaryCells.push({
        geo,
        series_id: sid,
        formula,
        cached_value: cached
      });
    }
  }

  const methodsRows: Array<{ item: string; detail: string }> = [
    { item: "No silent interpolation (R4)", detail: "Missing values are preserved with explicit missing_reason flags." }
  ];
  for (const t of input.spec.transforms ?? []) {
    methodsRows.push({
      item: `Transform: ${t.id}`,
      detail: `op=${t.op}, input=${Array.isArray(t.input) ? t.input.join(",") : t.input}${t.by ? `, by=${t.by}` : ""}`
    });
  }
  for (const s of input.series) {
    if (s.provider === "CBK") {
      methodsRows.push({
        item: `FX Disclosure (${s.id})`,
        detail: "Central Bank of Kenya rate is labelled indicative only (R8 / ADR-002)."
      });
    }
  }

  const sourcesRows = input.provenance.map((p) => ({
    source: p.source,
    endpoint: p.endpoint,
    provider: p.provider ?? "",
    rate_type: p.rate_type ?? "",
    fetched_at: p.fetched_at,
    unit: p.unit,
    license: p.license,
    attribution: p.attribution,
    status: "ok"
  }));

  for (const fail of input.failedSources ?? []) {
    sourcesRows.push({
      source: fail.source,
      endpoint: fail.series_id,
      provider: "",
      rate_type: "",
      fetched_at: new Date().toISOString(),
      unit: "",
      license: "",
      attribution: fail.reason,
      status: "failed"
    });
  }

  const chartSeriesId = seriesIds[0] ?? "";
  const chartGeo = countries[0] ?? "";
  const chartRows = dataRows.filter(
    (r) => r.series_id === chartSeriesId && r.geo === chartGeo
  );

  return {
    run_id: input.runId,
    spec_hash: specHash,
    spec_json: specJson,
    countries,
    series_ids: seriesIds,
    summary_cells: summaryCells,
    data_rows: dataRows,
    methods_rows: methodsRows,
    sources_rows: sourcesRows,
    change_log_rows: [
      {
        run_id: input.runId,
        spec_hash: specHash,
        observation_count: dataRows.length,
        status: "initial_snapshot"
      }
    ],
    chart: {
      title: `${chartSeriesId} (${chartGeo})`,
      series_id: chartSeriesId,
      geo: chartGeo,
      periods: chartRows.map((r) => r.period),
      values: chartRows.map((r) => r.value)
    }
  };
}
