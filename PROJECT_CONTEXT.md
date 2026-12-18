# PROJECT_CONTEXT.md

Read this file at session start. Append a new entry at session end.

## Current Status
- **Phase:** Sprint 1 - Prove the data path (Dec 14-24, 2026)
- **Active Branch:** `feat/renderer-workbook-1`
- **Next Task:** Human Gate 4 verification of the Office.js hello-world add-in in Excel on the web and desktop; then choose the next stretch task.

---

## Session Log

### 2026-12-18 — Sprint 1, Task 1: Repo & Governance Setup
- **Completed:**
  - Initialized isolated Git repository (`main`) and created branch `feat/repo-setup`.
  - Created `AGENTS.md` (master plan) and `.gemini/rules/transition-and-anti-hallucination.md`.
  - Created `PROJECT_CONTEXT.md`, `.gitignore`, `.env.example`.
  - Created `.github/workflows/ci.yml` and `.github/pull_request_template.md`.
- **Checks run:**
  - `git status` verified clean tracking on `feat/repo-setup`.
  - Note: `npm run lint`, `typecheck`, `test`, `test:contract`, and `test:golden` are not yet wired until Task 2 (Skeleton).
- **Unverified / Open risks:**
  - Gate 2: Touches `AGENTS.md` and `.github/workflows/ci.yml` (protected paths — flag `needs-human-review`).
  - `docs/AutoSheet_PRD_and_TRD.pdf` and `docs/TRD-Amendment-A.md` are referenced in `AGENTS.md` and should be placed in `docs/` if not yet committed.
- **Next task:**
  - Draft Gate 0 plan for **Task 2: Skeleton, canonical Observation/Series, Task Spec v0 schema and validator** (including any proposed dependencies with license and size).

### 2026-12-18 — Sprint 1, Task 2: Skeleton, Canonical Model, Task Spec v0
- **Completed:**
  - Scaffolded monorepo layout (`apps/api`, `apps/web`, `packages/connectors`, `packages/normalizer`, `packages/renderer`, `docs`, `scripts/record-fixture.ts`) and root npm scripts (`lint`, `typecheck`, `test`, `test:contract`, `record-fixture`, `test:golden`).
  - Implemented `@autosheet/model` (`packages/model/src/index.ts`): `Series`, `Observation`, `Vintage`, `Provenance`, `SeriesBreak`, `MissingReason`, `ObservationStatus`, `LicenseStatus`, `Frequency`, and `validateObservation`.
  - Implemented `@autosheet/spec` (`packages/spec/src/`): `TaskSpec` v0 types, strict JSON Schema (`additionalProperties: false`), and `validateTaskSpec` (allowlisted transforms, no unknown keys/data values, explicit `frankfurter` provider, declared `join` alignment).
- **Checks run:**
  - `npm run lint` — passed (0 errors)
  - `npm run typecheck` — passed (0 errors)
  - `npm test` — passed: 2 files, 9 tests (`packages/model/test/model.test.ts`: 4, `packages/spec/test/spec.test.ts`: 5)
  - `npm run test:contract` — exited 0 (no contract test files yet)
  - `npm run test:golden` — exited 0 (no golden test files yet)
- **Unverified / Open risks:**
  - Gate 2: Touches `packages/spec` (protected path — flag `needs-human-review`).
  - `record-fixture` is a placeholder until connectors are added in Task 3+.
- **Next task:**
  - Draft Gate 0 plan for **Task 3: World Bank connector with recorded fixture and contract test**.

### 2026-12-18 — Sprint 1, Task 3: World Bank Connector
- **Completed:**
  - Verified World Bank Indicators API v2 endpoints (`api.worldbank.org/v2`) and dataset terms (`CC BY 4.0` with third-party exceptions and mandatory mediation/arbitration).
  - Implemented `@autosheet/connector-worldbank` (`packages/connectors/worldbank/src/`): `manifest.ts`, `schema.ts` (fail-closed validation), `connector.ts` (SSRF allowlist, token bucket, retries with jitter, single-flight, TTL cache, `search`/`describe`/`fetch` returning canonical `Series`/`Observation[]`), and `README.md`.
  - Recorded real API fixtures via `npm run record-fixture -- worldbank`: `indicator-NY.GDP.MKTP.KD.ZG.json` and `data-gdp-growth-ken-nga-gha.json`.
  - Added unit tests (`worldbank.test.ts`) and contract tests (`worldbank.contract.test.ts`); updated `vitest.config.ts` to include `packages/connectors/*/test/**/*.test.ts`.
- **Checks run:**
  - `npm run lint` — passed (0 errors)
  - `npm run typecheck` — passed (0 errors)
  - `npm test` — passed: 3 files, 13 tests (`model.test.ts`: 4, `worldbank.test.ts`: 4, `spec.test.ts`: 5)
  - `npm run test:contract` — passed: 1 file, 2 tests (`worldbank.contract.test.ts`: 2)
  - `npm run test:golden` — exited 0 (no golden test files yet)
- **Unverified / Open risks:**
  - Gate 2: Touches connector manifest license fields and SSRF allowlist (`needs-human-review`).
  - `record-fixture -- worldbank` timed out at 45s on the third fixture (`FP.CPI.TOTL.ZG`); the two recorded fixtures cover `describe` and `fetch` contract tests.
- **Next task:**
  - Draft Gate 0 plan for **Task 4: Frankfurter v2 FX connector (`CBK`, `CBN`, `BOG`) with pair coverage and gap report**.

### 2026-12-18 — Sprint 1, Task 4: Frankfurter v2 FX Connector
- **Completed:**
  - Probed live Frankfurter v2 API (`api.frankfurter.dev/v2/providers` and `/v2/providers/{cbk,cbn,bog}/rates`).
  - Wrote pair coverage & gap report in `docs/frankfurter-fx-spike.md` (documenting CBK's 9 missed publishes / `end_date: 2026-12-04`, `terms_url: null` -> `unstated`, and `rate_type: "indicative"`).
  - Implemented `@autosheet/connector-frankfurter` (`packages/connectors/frankfurter/src/`): `manifest.ts`, `schema.ts`, `connector.ts`, `README.md`. Blended rates are rejected; explicit provider (`CBK`, `CBN`, `BOG`) is required (R8).
  - Recorded real API fixtures via `npm run record-fixture -- frankfurter` (`cbk-usd-kes-2026-12.json`, `cbn-usd-ngn-2026-12.json`, `bog-usd-ghs-2026-12.json`).
  - Added unit tests (`frankfurter.test.ts`: 5 tests) and contract tests (`frankfurter.contract.test.ts`: 3 tests).
- **Checks run:**
  - `npm run lint` — passed (0 errors)
  - `npm run typecheck` — passed (0 errors)
  - `npm test` — passed: 4 files, 18 tests
  - `npm run test:contract` — passed: 2 files, 5 tests
  - `npm run test:golden` — exited 0 (no golden test files yet)
- **Unverified / Open risks:**
  - Gate 2: Touches connector manifest license/provider fields and SSRF allowlist (`needs-human-review`).
  - CBK had 9 missed publishes (`end_date: 2026-12-04`) at time of probe; `to=latest` with no `from` returns `[]` on Frankfurter v2 when stale, so callers should pass an explicit `from` date.
- **Next task:**
  - Draft Gate 0 plan for **Task 5: Chart spike (XlsxWriter vs ExcelJS) and decision note in `docs/`**.

### 2026-12-18 — Sprint 1, Task 5: Chart Spike (XlsxWriter vs ExcelJS)
- **Completed:**
  - Evaluated ExcelJS vs XlsxWriter against official documentation for native charts, Excel Tables, defined names, hidden sheets, and cached formula values.
  - Recorded decision in `docs/chart-spike-xlsxwriter-vs-exceljs.md`: **XlsxWriter (Python)** selected because ExcelJS lacks native chart support.
- **Checks run:**
  - Documentation-only spike; no code changes to existing TypeScript packages.
- **Unverified / Open risks:**
  - Gate 4 (`unverified-in-excel`): Visual fidelity and repair-free opening in real Excel (desktop + web) will be verified when Task 6 generates Workbook #1.
- **Next task:**
  - Draft Gate 0 plan for **Task 6: Workbook #1 (Kenya, Nigeria, Ghana macro snapshot) built from code**.

### 2026-12-18 — Sprint 1, Task 6: Workbook #1 (Kenya, Nigeria, Ghana Macro Snapshot)
- **Completed:**
  - Installed `XlsxWriter` (3.3.6) in Python and `@types/node` (devDependency) after Gate 0 approval.
  - Implemented `@autosheet/renderer` (`packages/renderer/src/layout.ts`, `render.ts`, `index.ts`) and `packages/renderer/python/render_xlsx.py`.
  - Built Workbook #1 from validated `TaskSpec` + recorded World Bank (`NY.GDP.MKTP.KD.ZG`) & Frankfurter (`CBK:USD/KES`, `CBN:USD/NGN`, `BOG:USD/GHS`) fixtures in `packages/renderer/test/workbook1.golden.test.ts`.
  - Verified `.xlsx` OOXML structure: 6 sheets (`Summary`, `Data_Macro`, `Methods`, `Sources`, `Change Log`, hidden `autosheet`), `AS_Data_Macro` Excel Table, native `AVERAGEIFS` formulas with cached values, and native line chart (`xl/charts/chart1.xml`).
- **Checks run:**
  - `npm run lint` — passed (0 errors)
  - `npm run typecheck` — passed (0 errors)
  - `npm test` — passed: 4 files, 18 tests
  - `npm run test:contract` — passed: 2 files, 5 tests
  - `npm run test:golden` — passed: 1 file, 1 test
- **Unverified / Open risks:**
  - Gate 2 (`needs-human-review`): Touches `packages/renderer` (layout & formulas).
  - Gate 3: 12 sample values extracted from recorded fixtures for human comparison against source portals.
  - Gate 4 (`unverified-in-excel`): Generated `.xlsx` has not yet been opened in real Excel on desktop and web by a human.
- **Next task:**
  - Sprint 1 stretch tasks (Office.js custom-function hello world with support detection, or Ghana StatsBank PxWeb probe) upon Gate 0 approval.

### 2026-12-18 — Sprint 1 Stretch: Office.js Custom-Function Hello World
- **Completed:**
  - Added `apps/excel-addin/` with an add-in manifest, `=AUTOSHEET.HELLO()` custom function, support-status task pane, local HTTPS static server, and setup/compatibility README.
  - Support detection checks `CustomFunctionsRuntime` 1.1 using Microsoft's documented `Office.context.requirements.isSetSupported` API.
  - Added focused unit tests for supported and unsupported hosts; generated local 16/32/80 px manifest icons.
  - Added `office-addin-debugging@7.0.1` as an approved development dependency.
  - Added a dedicated desktop debug script and README instructions after the first sideload attempt omitted the local dev-server command.
- **Checks run:**
  - `npm run lint` — passed
  - `npm run typecheck` — passed
  - `npm test` — passed: 5 files, 20 tests
  - `npm run test:contract` — passed: 2 files, 5 tests
  - `npm run test:golden` — passed: 1 file, 1 test (one earlier run timed out during concurrent checks; isolated rerun passed)
  - `npx office-addin-manifest validate apps/excel-addin/manifest.xml` — passed
  - `node --check` on the add-in JavaScript files — passed
- **Unverified / Open risks:**
  - Gate 4 (`unverified-in-excel`): Human confirmed `=AUTOSHEET.HELLO()` returned the greeting in Excel desktop on Windows. The support-status pane and Excel on the web still need verification.
  - Local sideload/debug has not been verified on Excel for the web.
  - `npm audit` reports 5 transitive development-dependency vulnerabilities (3 high, 2 moderate) in the newly installed Office debugging tool dependency tree; review before using this toolchain in a release workflow.
- **Next task:**
  - Human Gate 4 verification, then choose the next Sprint 1 stretch task (Ghana StatsBank PxWeb probe is still pending).
