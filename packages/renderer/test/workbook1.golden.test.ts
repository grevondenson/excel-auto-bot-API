import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import type { Provenance } from "@autosheet/model";
import { validateTaskSpec, type TaskSpec } from "@autosheet/spec";
import { WorldBankConnector } from "../../connectors/worldbank/src/index.js";
import { FrankfurterConnector } from "../../connectors/frankfurter/src/index.js";
import { buildWorkbookLayout, renderXlsx } from "../src/index.js";

const execFileAsync = promisify(execFile);

const MACRO_SPEC: TaskSpec = {
  task: "macro-snapshot-ken-nga-gha",
  version: 1,
  params: {
    countries: ["KEN", "NGA", "GHA"],
    from: 2015,
    to: "latest"
  },
  series: [
    { id: "gdp_growth", source: "worldbank", code: "NY.GDP.MKTP.KD.ZG" },
    { id: "usd_kes", source: "frankfurter", provider: "CBK", code: "USD/KES" },
    { id: "usd_ngn", source: "frankfurter", provider: "CBN", code: "USD/NGN" },
    { id: "usd_ghs", source: "frankfurter", provider: "BOG", code: "USD/GHS" }
  ],
  transforms: [{ id: "gdp_avg", op: "mean", input: "gdp_growth", by: "geo" }],
  sheets: [
    { name: "Summary", layout: "summary", formulas: "live" },
    {
      name: "Data_Macro",
      tables: ["gdp_growth", "usd_kes", "usd_ngn", "usd_ghs"],
      shape: "long"
    }
  ],
  charts: [{ sheet: "Summary", type: "line", series: ["gdp_growth"] }],
  refresh: { schedule: "monthly" }
};

async function loadFixture(relPath: string): Promise<string> {
  return readFile(resolve(process.cwd(), relPath), "utf8");
}

describe("Workbook #1 (Kenya, Nigeria, Ghana macro snapshot) golden checks", () => {
  it("builds a valid .xlsx with Summary formulas, AS_Data_Macro table, native chart, and hidden autosheet", async () => {
    expect(validateTaskSpec(MACRO_SPEC)).toEqual({ valid: true, errors: [] });

    const wbMeta = await loadFixture("packages/connectors/worldbank/fixtures/indicator-NY.GDP.MKTP.KD.ZG.json");
    const wbData = await loadFixture("packages/connectors/worldbank/fixtures/data-gdp-growth-ken-nga-gha.json");
    const wb = new WorldBankConnector({
      fetchFn: async (input) => {
        const url = String(input);
        const body = url.includes("/country/") ? wbData : wbMeta;
        return new Response(body, { status: 200, headers: { "Content-Type": "application/json" } });
      },
      nowFn: () => new Date("2026-12-18T12:00:00Z")
    });

    const cbkJson = await loadFixture("packages/connectors/frankfurter/fixtures/cbk-usd-kes-2026-12.json");
    const cbnJson = await loadFixture("packages/connectors/frankfurter/fixtures/cbn-usd-ngn-2026-12.json");
    const bogJson = await loadFixture("packages/connectors/frankfurter/fixtures/bog-usd-ghs-2026-12.json");
    const fx = new FrankfurterConnector({
      fetchFn: async (input) => {
        const url = String(input);
        const body = url.includes("/cbk/")
          ? cbkJson
          : url.includes("/cbn/")
            ? cbnJson
            : bogJson;
        return new Response(body, { status: 200, headers: { "Content-Type": "application/json" } });
      },
      nowFn: () => new Date("2026-12-18T12:00:00Z")
    });

    const [wbSeries, cbkSeries, cbnSeries, bogSeries] = await Promise.all([
      wb.describe("NY.GDP.MKTP.KD.ZG"),
      fx.describe("frankfurter:CBK:USD/KES"),
      fx.describe("frankfurter:CBN:USD/NGN"),
      fx.describe("frankfurter:BOG:USD/GHS")
    ]);

    const [wbObs, cbkObs, cbnObs, bogObs] = await Promise.all([
      wb.fetch({ code: "NY.GDP.MKTP.KD.ZG", countries: ["KEN", "NGA", "GHA"], from: 2015, to: 2024 }),
      fx.fetch({ provider: "CBK", base: "USD", quote: "KES", from: "2026-12-01", to: "2026-12-17" }),
      fx.fetch({ provider: "CBN", base: "USD", quote: "NGN", from: "2026-12-01", to: "2026-12-17" }),
      fx.fetch({ provider: "BOG", base: "USD", quote: "GHS", from: "2026-12-01", to: "2026-12-17" })
    ]);

    const provenance: Provenance[] = [
      {
        source: "worldbank",
        endpoint: "https://api.worldbank.org/v2/country/KEN;NGA;GHA/indicator/NY.GDP.MKTP.KD.ZG",
        fetched_at: "2026-12-18T12:00:00Z",
        unit: wbSeries.unit,
        license: wbSeries.license,
        attribution: wbSeries.attribution
      },
      {
        source: "frankfurter",
        endpoint: "https://api.frankfurter.dev/v2/providers/cbk/rates",
        provider: "CBK",
        rate_type: "indicative",
        fetched_at: "2026-12-18T12:00:00Z",
        unit: cbkSeries.unit,
        license: cbkSeries.license,
        attribution: cbkSeries.attribution
      },
      {
        source: "frankfurter",
        endpoint: "https://api.frankfurter.dev/v2/providers/cbn/rates",
        provider: "CBN",
        rate_type: "official exchange rate",
        fetched_at: "2026-12-18T12:00:00Z",
        unit: cbnSeries.unit,
        license: cbnSeries.license,
        attribution: cbnSeries.attribution
      },
      {
        source: "frankfurter",
        endpoint: "https://api.frankfurter.dev/v2/providers/bog/rates",
        provider: "BOG",
        rate_type: "interbank middle rate",
        fetched_at: "2026-12-18T12:00:00Z",
        unit: bogSeries.unit,
        license: bogSeries.license,
        attribution: bogSeries.attribution
      }
    ];

    const layout = buildWorkbookLayout({
      spec: MACRO_SPEC,
      series: [wbSeries, cbkSeries, cbnSeries, bogSeries],
      observations: [...wbObs, ...cbkObs, ...cbnObs, ...bogObs],
      provenance,
      runId: "run-workbook-1-golden"
    });

    const tmp = await mkdtemp(join(tmpdir(), "autosheet-wb1-"));
    const xlsxPath = join(tmp, "workbook1.xlsx");

    try {
      await renderXlsx(layout, xlsxPath);

      const pyInspect = `
import json, zipfile, xml.etree.ElementTree as ET
with zipfile.ZipFile(r"${xlsxPath}") as z:
    names = z.namelist()
    wb_xml = ET.fromstring(z.read("xl/workbook.xml"))
    ns = {"main": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    sheets = [
        {"name": s.attrib["name"], "state": s.attrib.get("state", "visible")}
        for s in wb_xml.findall(".//main:sheet", ns)
    ]
    sheet1_xml = z.read("xl/worksheets/sheet1.xml").decode("utf-8")
    table1_xml = z.read("xl/tables/table1.xml").decode("utf-8")
    has_chart = "xl/charts/chart1.xml" in names
    print(json.dumps({
        "sheets": sheets,
        "has_chart": has_chart,
        "has_averageifs": "AVERAGEIFS" in sheet1_xml,
        "has_as_table": "AS_Data_Macro" in table1_xml
    }))
`;
      const { stdout } = await execFileAsync("python", ["-c", pyInspect]);
      const inspected = JSON.parse(stdout) as {
        sheets: Array<{ name: string; state: string }>;
        has_chart: boolean;
        has_averageifs: boolean;
        has_as_table: boolean;
      };

      expect(inspected.sheets.map((s) => s.name)).toEqual([
        "Summary",
        "Data_Macro",
        "Methods",
        "Sources",
        "Change Log",
        "autosheet"
      ]);
      expect(inspected.sheets.find((s) => s.name === "autosheet")?.state).toBe("hidden");
      expect(inspected.has_chart).toBe(true);
      expect(inspected.has_averageifs).toBe(true);
      expect(inspected.has_as_table).toBe(true);
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  }, 15000);
});
