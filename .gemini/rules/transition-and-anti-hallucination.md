# Transition & Anti-Hallucination Rules

These rules complement `AGENTS.md` and apply to every agent session on AutoSheet.

## 1. Smooth Transition (Handoff)

1. **Mandatory `PROJECT_CONTEXT.md` Handoff:**
   - Read `PROJECT_CONTEXT.md` at the start of every session before proposing or writing code.
   - Append a structured entry at the end of every task/session containing:
     - `Completed`: exact files created/modified and behavior implemented.
     - `Checks run`: exact commands executed and their observed pass/fail/skip counts.
     - `Unverified / Open risks`: anything not tested against a live API or real Excel, plus any Gate 2/3/4 flags.
     - `Next task`: the exact next Sprint item and its Gate 0 prerequisites.
2. **Sequential Gate Discipline:**
   - Never begin Task N+1 until Task N has cleared Gate 1 (or explicitly documented why CI scripts are pending in Task 2), recorded any Gate 2/3/4 flags, and updated `PROJECT_CONTEXT.md`.
3. **One Task, One Branch:**
   - Work on `feat/<area>-<task>` or `fix/<area>-<task>`. Never commit directly to `main`.
   - Keep non-fixture, non-lockfile diffs under ~400 lines.
4. **No Chat-Only Decisions:**
   - All spike findings, API quirks, licensing notes, and architectural decisions must be written into `docs/` or `PROJECT_CONTEXT.md`.

## 2. Anti-Hallucination

1. **Evidence-Only Citations:**
   - Never cite a file path, symbol name, API endpoint, indicator code, currency pair, Office.js method, or command result from memory.
   - Only cite what was directly observed in a file read/written, an official documentation page fetched, or a tool output in the current session.
2. **No Invented Fixtures or Numbers:**
   - Never hand-write or edit recorded API fixtures. Real-shape fixtures must come from `npm run record-fixture`.
   - Unit-test inputs for malformed responses or missing-value edge cases must be explicitly labeled synthetic.
3. **Fail Closed on Unknowns:**
   - If an upstream schema, license, rate type, or platform requirement is not documented in `docs/` or a recorded fixture, stop and ask or fetch official docs. Never guess.
4. **Truthful Verification Reporting:**
   - Report exact commands run and exact observed counts. Never extrapolate or claim a check passed if it was skipped, mocked, or not run.
   - Explicitly mark any renderer or Office.js output not opened in real Excel as `unverified-in-excel`.
