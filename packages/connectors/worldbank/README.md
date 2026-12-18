# World Bank Indicators Connector (`worldbank`)

## Official Documentation & Terms
- **API Docs:** https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-structure
- **Terms of Use:** https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets
- **License:** CC BY 4.0 (`license_status: "stated"`). Note: World Bank terms include mandatory mediation/arbitration provisions, and specific third-party datasets hosted by the World Bank may carry separate restrictions.
- **Attribution:** `Source: World Bank Open Data (CC BY 4.0).`

## Endpoints & Parameters
- **Base URL:** `https://api.worldbank.org/v2` (SSRF allowlisted host: `api.worldbank.org`)
- **Indicator metadata:** `GET /v2/indicator/{code}?format=json`
- **Country indicator data:** `GET /v2/country/{iso3;...}/indicator/{code}?format=json&date={from}:{to}&per_page=1000&page={page}`
- **Auth:** None
- **Rate limit:** Token bucket (5 req/s, burst 10) with exponential backoff + jitter and single-flight coalescing.

## Quirks & Known Gaps
- The API defaults to XML unless `format=json` is passed.
- Responses are a 2-element JSON array `[paginationMeta, records]`, except error responses which return `[{ message: [...] }]`.
- Most World Bank macro series are annual (`frequency: "A"`, normalized to `YYYY-01-01`) and have reporting lags (e.g., `2024` may return `null`, normalized to `missing_reason: "not_reported"`).

## Canary Series
- `worldbank:NY.GDP.MKTP.KD.ZG` for `["KEN", "NGA", "GHA"]`, `2020–2023`.

## Recording Fixtures
```bash
npm run record-fixture -- worldbank
```
