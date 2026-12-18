## Summary
- Goal:
- Branch:
- Rules touched (R1-R14):

## Review Gates
- [ ] **Gate 0:** Plan approved before coding.
- [ ] **Gate 1:** `lint`, `typecheck`, `test`, `test:contract` pass; diff < ~400 lines (excl. fixtures/lockfiles); no `.env`, no `console.log`, no skipped tests.
- [ ] **Gate 2:** Flagged `needs-human-review` if touching protected paths (`packages/spec`, `packages/normalizer`, transforms/renderer, manifest licenses/SSRF allowlist, auth/keys/RLS, migrations, CI, `AGENTS.md`).
- [ ] **Gate 3:** 10+ sample values verified against official source portal (if applicable).
- [ ] **Gate 4:** Opened in real Excel on web and desktop; flagged `unverified-in-excel` until verified (if applicable).
- [ ] **Handoff:** `PROJECT_CONTEXT.md` updated.

## Connector Checklist (if adding/updating a connector)

**Before writing code**
- [ ] Read the source's official documentation and linked it in the connector README.
- [ ] Recorded license/terms URL and attribution text; set `license_status` (`stated` | `unstated` | `restricted`) per R13.
- [ ] Recorded auth type, rate limit, update cadence, supported dimensions.
- [ ] Added upstream hosts to the SSRF allowlist.

**Manifest and interface**
- [ ] Manifest has id, name, base URL, auth type, rate limit, license URL, `license_status`, attribution text, update cadence, supported dimensions (and `providers` if multi-provider).
- [ ] Implements `search(query)`, `describe(seriesId)`, and `fetch(params)`.
- [ ] Returns canonical observations only (R3, R7); no raw upstream shapes leave the connector.
- [ ] Does not import or call any other connector.

**Normalization & Robustness**
- [ ] Country codes map to ISO 3166 alpha-3 (M49 for regions); unknown codes rejected.
- [ ] Periods are ISO 8601 start of period; frequency is D, W, M, Q, or A.
- [ ] Gaps become a missing-reason flag, never a silent null or zero.
- [ ] `status`, `vintage`, and `series_break` (where applicable) are set.
- [ ] Upstream responses validated with a schema and fail closed (R5).
- [ ] Pagination, timeouts, token-bucket rate limit, exponential backoff with jitter, descriptive `User-Agent`, and single-flight coalescing implemented.

**Tests & Docs**
- [ ] Fixtures recorded from real API with `record-fixture` (never hand-written).
- [ ] Contract test and unit tests (normalization, missing values, malformed fail-closed) pass.
- [ ] Canary series defined; connector README complete; Appendix A updated if new.
