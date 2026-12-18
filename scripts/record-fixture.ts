import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const USER_AGENT = "AutoSheet-FixtureRecorder/0.1.0 (+https://autosheet.dev)";

interface FixtureTarget {
  url: string;
  outPath: string;
}

const TARGETS: Record<string, FixtureTarget[]> = {
  worldbank: [
    {
      url: "https://api.worldbank.org/v2/indicator/NY.GDP.MKTP.KD.ZG?format=json",
      outPath: "packages/connectors/worldbank/fixtures/indicator-NY.GDP.MKTP.KD.ZG.json"
    },
    {
      url: "https://api.worldbank.org/v2/country/KEN;NGA;GHA/indicator/NY.GDP.MKTP.KD.ZG?format=json&date=2015:2024&per_page=1000&page=1",
      outPath: "packages/connectors/worldbank/fixtures/data-gdp-growth-ken-nga-gha.json"
    },
    {
      url: "https://api.worldbank.org/v2/country/KEN;NGA;GHA/indicator/FP.CPI.TOTL.ZG?format=json&date=2015:2024&per_page=1000&page=1",
      outPath: "packages/connectors/worldbank/fixtures/data-inflation-ken-nga-gha.json"
    }
  ],
  frankfurter: [
    {
      url: "https://api.frankfurter.dev/v2/providers/cbk/rates?base=USD&quotes=KES&from=2026-12-01&to=2026-12-17",
      outPath: "packages/connectors/frankfurter/fixtures/cbk-usd-kes-2026-12.json"
    },
    {
      url: "https://api.frankfurter.dev/v2/providers/cbn/rates?base=USD&quotes=NGN&from=2026-12-01&to=2026-12-17",
      outPath: "packages/connectors/frankfurter/fixtures/cbn-usd-ngn-2026-12.json"
    },
    {
      url: "https://api.frankfurter.dev/v2/providers/bog/rates?base=USD&quotes=GHS&from=2026-12-01&to=2026-12-17",
      outPath: "packages/connectors/frankfurter/fixtures/bog-usd-ghs-2026-12.json"
    }
  ]
};

async function main(): Promise<void> {
  const connectorId = process.argv[2];
  if (!connectorId || !TARGETS[connectorId]) {
    process.stderr.write(
      `Usage: npm run record-fixture -- <${Object.keys(TARGETS).join("|")}>\n`
    );
    process.exit(1);
  }

  for (const target of TARGETS[connectorId]) {
    const res = await fetch(target.url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(45_000)
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${target.url}: HTTP ${res.status}`);
    }
    const json: unknown = await res.json();
    const absPath = resolve(process.cwd(), target.outPath);
    await mkdir(dirname(absPath), { recursive: true });
    await writeFile(absPath, `${JSON.stringify(json, null, 2)}\n`, "utf8");
    process.stdout.write(`Recorded ${target.outPath}\n`);
  }
}

await main();
