# Frankfurter v2 FX Spike Report

**Date:** 2026-12-18
**Endpoints Probed:** `https://api.frankfurter.dev/v2/providers`, `/v2/providers/{cbk,cbn,bog}/rates`

## 1. Provider Coverage, History Depth & Rate Types

| Provider | Central Bank | Country | Pivot | Rate Type (Reported by API) | App Label (R8) | History Start | Latest Observed | Missed Publishes | Terms URL |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `CBK` | Central Bank of Kenya | `KEN` | `KES` | `indicative rate` | `indicative` | `2003-09-12` | `2026-12-04` | `9` | `null` (`unstated`) |
| `CBN` | Central Bank of Nigeria | `NGA` | `NGN` | `official exchange rate` | `official exchange rate` | `2001-12-11` | `2026-12-17` | `0` | `https://www.cbn.gov.ng/Legal.html` |
| `BOG` | Bank of Ghana | `GHA` | `GHS` | `interbank middle rate` | `interbank middle rate` | `1996-01-02` | `2026-12-17` | `0` | `https://www.bog.gov.gh/legal/` |

## 2. Pair Coverage
* **CBK (22 currencies):** AED, AUD, BIF, CAD, CHF, CNY, DKK, EUR, GBP, HKD, INR, JPY, KES, NOK, RWF, SAR, SEK, SGD, TZS, UGX, USD, ZAR.
* **CBN (13 currencies):** AED, CHF, CNY, DKK, EUR, GBP, JPY, NGN, SAR, USD, XDR, XOF, ZAR.
* **BOG (21 currencies):** AUD, CAD, CHF, CNY, DKK, EUR, GBP, GHC, GHS, GMD, JPY, MRO, NGN, NOK, NZD, SEK, SLE, SLL, USD, XOF, ZAR.

## 3. Observed Quirks & Gaps
1. **CBK Lag / Missed Publishes:** Querying `/v2/providers/cbk/rates?base=USD&quotes=KES` without `from`/`to` returned `[]` on 2026-12-18 because CBK had 9 missed publishes (`end_date: 2026-12-04`). Querying with an explicit `from`/`to` range returns available historical dates up to `2026-12-04`.
2. **Response Shape:** `/v2/providers/{key}/rates` returns a flat JSON array of `{ date, base, quote, rate }` objects (not a `{ rates: {...} }` map).
3. **CBK Terms:** `terms_url` is `null` in Frankfurter's registry, so `CBK` is marked `license_status: "unstated"` (R13: excluded from shared libraries/redistribution).

## 4. Public API vs Self-Hosting Decision
* **MVP (Sprint 1–M1):** Use `https://api.frankfurter.dev/v2` with a short TTL cache (1 hour) and circuit-breaker fallback to stale cached observations (R5).
* **Mitigation:** Frankfurter's codebase and Docker images are MIT-licensed; self-hosting remains a clean drop-in if public API uptime or rate limits degrade.
