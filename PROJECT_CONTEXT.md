# PROJECT_CONTEXT.md

Read this file at session start. Append a new entry at session end.

## Current Status
- **Phase:** Sprint 1 - Prove the data path (Dec 14-24, 2026)
- **Active Branch:** `feat/core-skeleton-and-spec`
- **Next Task:** Sprint 1, Task 3 — World Bank connector with recorded fixture and contract test (requires Gate 0 approval).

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
