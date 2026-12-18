# PROJECT_CONTEXT.md

Read this file at session start. Append a new entry at session end.

## Current Status
- **Phase:** Sprint 1 - Prove the data path (Dec 14-24, 2026)
- **Active Branch:** `feat/repo-setup`
- **Next Task:** Sprint 1, Task 2 — Skeleton, canonical `Observation`/`Series`, Task Spec v0 schema and validator (requires Gate 0 approval).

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
