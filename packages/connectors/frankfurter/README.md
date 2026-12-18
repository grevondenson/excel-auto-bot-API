# Frankfurter v2 FX Connector (`frankfurter`)

## Official Documentation & Terms
- **Docs & Providers:** https://frankfurter.dev/providers
- **License:** https://frankfurter.dev/license (Frankfurter code/Docker: MIT; rates are subject to each central bank's terms).
- **Providers & License Status (R8, R13):**
  - `CBK` (Central Bank of Kenya): `rate_type: "indicative"`, `terms_url: null` -> `license_status: "unstated"`
  - `CBN` (Central Bank of Nigeria): `rate_type: "official exchange rate"`, `terms_url: https://www.cbn.gov.ng/Legal.html` -> `license_status: "stated"`
  - `BOG` (Bank of Ghana): `rate_type: "interbank middle rate"`, `terms_url: https://www.bog.gov.gh/legal/` -> `license_status: "stated"`

## Endpoints & Parameters
- **Base URL:** `https://api.frankfurter.dev/v2` (SSRF allowlisted host: `api.frankfurter.dev`)
- **Provider rates:** `GET /v2/providers/{cbk|cbn|bog}/rates?base={BASE}&quotes={QUOTE}&from={YYYY-MM-DD}&to={YYYY-MM-DD}`
- **Blended rate policy (R8):** Blended `/v2/rates` is **never** called. An explicit provider (`CBK`, `CBN`, `BOG`) is mandatory.

## Canary Series
- `frankfurter:BOG:USD/GHS`

## Recording Fixtures
```bash
npm run record-fixture -- frankfurter
```
