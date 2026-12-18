# Chart Spike: XlsxWriter vs ExcelJS

**Date:** 2026-12-18
**Status:** Decided — **XlsxWriter (Python)** selected for the server-side `.xlsx` renderer.
**References:** TRD §9, TRD Amendment A §3.6, `AGENTS.md` (R11, Gate 4).

## 1. Requirements Evaluated
1. **Native Excel charts** (line, bar, column) referencing data sheets / named ranges (FR-12).
2. **Excel Tables** (`AS*`-prefixed table names, FR-4, R11).
3. **Named ranges (`define_name`)** and **hidden `autosheet` worksheet** (`hidden` / `very_hidden`, R11).
4. **Formulas with cached values** (`write_formula(..., value)` so workbooks display numbers without the add-in, R11, ADR-004).
5. **Repair-free opening** on Excel for Windows, Mac, and Web.

## 2. Comparison Matrix (from Official Documentation)

| Capability | ExcelJS (Node.js) | XlsxWriter (Python) |
| :--- | :--- | :--- |
| **Native Charts** | **Not supported.** Cannot create charts; strips `/xl/charts/` XML on load/save. | **First-class.** `add_chart()` + `insert_chart()` supports line, bar, column, and named-range series. |
| **Excel Tables** | `worksheet.addTable()` supported, but invalid table names can produce files requiring Excel repair. | `worksheet.add_table()` with autofilter, styles, and column headers (requires default non-`constant_memory` mode). |
| **Named Ranges** | Supported, with known round-trip bugs on sheet-scoped names. | `workbook.define_name()` supports both workbook-level and sheet-scoped names. |
| **Hidden Sheets** | `worksheet.state = 'hidden' \| 'veryHidden'` supported. | `worksheet.hide()` / `worksheet.very_hidden()` supported. |
| **Formula Cached Values** | Supported (`{ formula, result }`). | `worksheet.write_formula(row, col, formula, format, value)` writes both formula and cached value. |
| **Stack Alignment** | Native TypeScript/Node.js. | Python service (explicit exception recorded in TRD Amendment A §3.6). |

## 3. Decision
**Pick XlsxWriter (Python)** for the stateless server-side renderer (`layout JSON in -> .xlsx out`).
* **Why:** ExcelJS cannot generate native Excel charts (a P1 requirement in FR-12 and needed for Workbook #1). XlsxWriter natively supports charts, Excel Tables, defined names, hidden sheets, and cached formula values.
* **Exception recorded:** Per TRD Amendment A §3.6 and `AGENTS.md`, the Python XlsxWriter renderer is an explicit exception to the TypeScript-end-to-end constraint.
* **Verification status (Gate 4):** Capability comparison is verified against official documentation. Opening a generated `.xlsx` in real Excel on desktop and web remains **`unverified-in-excel`** until Task 6 (Workbook #1) is built and opened by a human.
