import json
import sys
from pathlib import Path
import xlsxwriter


def render_workbook(layout: dict, output_path: str) -> None:
    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)

    workbook = xlsxwriter.Workbook(str(out_file))
    header_fmt = workbook.add_format({"bold": True, "bg_color": "#EEF2F7", "border": 1})
    num_fmt = workbook.add_format({"num_format": "0.00"})
    text_fmt = workbook.add_format({"text_wrap": True})

    # 1. Summary sheet (native Excel formulas + cached values + native line chart)
    ws_summary = workbook.add_worksheet("Summary")
    ws_summary.write(0, 0, "Country (ISO3)", header_fmt)
    series_ids = layout["series_ids"]
    for idx, sid in enumerate(series_ids, start=1):
        ws_summary.write(0, idx, f"Mean: {sid}", header_fmt)

    summary_lookup = {
        (c["geo"], c["series_id"]): c for c in layout["summary_cells"]
    }
    for r_idx, geo in enumerate(layout["countries"], start=1):
        ws_summary.write(r_idx, 0, geo)
        for c_idx, sid in enumerate(series_ids, start=1):
            cell = summary_lookup[(geo, sid)]
            ws_summary.write_formula(
                r_idx,
                c_idx,
                cell["formula"],
                num_fmt,
                cell["cached_value"] if cell["cached_value"] is not None else "N/A",
            )

    # 2. Data_Macro sheet (AS-prefixed Excel Table)
    ws_data = workbook.add_worksheet("Data_Macro")
    data_headers = [
        "series_id",
        "geo",
        "period",
        "value",
        "status",
        "missing_reason",
        "provider",
        "rate_type",
        "fetched_at",
    ]
    data_matrix = [
        [
            row["series_id"],
            row["geo"],
            row["period"],
            row["value"],
            row["status"],
            row["missing_reason"],
            row["provider"],
            row["rate_type"],
            row["fetched_at"],
        ]
        for row in layout["data_rows"]
    ]
    if data_matrix:
        ws_data.add_table(
            0,
            0,
            len(data_matrix),
            len(data_headers) - 1,
            {
                "name": "AS_Data_Macro",
                "data": data_matrix,
                "columns": [{"header": h} for h in data_headers],
                "style": "Table Style Medium 2",
            },
        )

    # Native line chart on Summary referencing Data_Macro contiguous slice for chart series/geo
    chart_info = layout["chart"]
    chart_row_indices = [
        idx + 2  # 1-based Excel row (row 1 is header)
        for idx, row in enumerate(layout["data_rows"])
        if row["series_id"] == chart_info["series_id"] and row["geo"] == chart_info["geo"]
    ]
    if chart_row_indices:
        first_r = min(chart_row_indices)
        last_r = max(chart_row_indices)
        chart = workbook.add_chart({"type": "line"})
        chart.add_series(
            {
                "name": chart_info["title"],
                "categories": f"=Data_Macro!$C${first_r}:$C${last_r}",
                "values": f"=Data_Macro!$D${first_r}:$D${last_r}",
            }
        )
        chart.set_title({"name": chart_info["title"]})
        chart.set_x_axis({"name": "Period"})
        chart.set_y_axis({"name": "Value"})
        ws_summary.insert_chart("A7", chart)

    # 3. Methods sheet
    ws_methods = workbook.add_worksheet("Methods")
    methods_matrix = [[r["item"], r["detail"]] for r in layout["methods_rows"]]
    ws_methods.add_table(
        0,
        0,
        max(1, len(methods_matrix)),
        1,
        {
            "name": "AS_Methods",
            "data": methods_matrix,
            "columns": [{"header": "Item"}, {"header": "Detail"}],
        },
    )

    # 4. Sources sheet
    ws_sources = workbook.add_worksheet("Sources")
    sources_headers = [
        "source",
        "endpoint",
        "provider",
        "rate_type",
        "fetched_at",
        "unit",
        "license",
        "attribution",
        "status",
    ]
    sources_matrix = [
        [r[h] for h in sources_headers] for r in layout["sources_rows"]
    ]
    ws_sources.add_table(
        0,
        0,
        max(1, len(sources_matrix)),
        len(sources_headers) - 1,
        {
            "name": "AS_Sources",
            "data": sources_matrix,
            "columns": [{"header": h} for h in sources_headers],
        },
    )

    # 5. Change Log sheet
    ws_changelog = workbook.add_worksheet("Change Log")
    changelog_headers = ["run_id", "spec_hash", "observation_count", "status"]
    changelog_matrix = [
        [r[h] for h in changelog_headers] for r in layout["change_log_rows"]
    ]
    ws_changelog.add_table(
        0,
        0,
        max(1, len(changelog_matrix)),
        len(changelog_headers) - 1,
        {
            "name": "AS_Change_Log",
            "data": changelog_matrix,
            "columns": [{"header": h} for h in changelog_headers],
        },
    )

    # 6. Hidden autosheet (spec + hash, R11)
    ws_hidden = workbook.add_worksheet("autosheet")
    ws_hidden.write(0, 0, "spec_hash", header_fmt)
    ws_hidden.write(0, 1, layout["spec_hash"], text_fmt)
    ws_hidden.write(1, 0, "run_id", header_fmt)
    ws_hidden.write(1, 1, layout["run_id"], text_fmt)
    ws_hidden.write(2, 0, "spec_json", header_fmt)
    ws_hidden.write(2, 1, layout["spec_json"], text_fmt)
    ws_hidden.hide()

    workbook.close()


def main() -> None:
    if len(sys.argv) != 2:
        sys.stderr.write("Usage: python render_xlsx.py <output_xlsx_path>\n")
        sys.exit(1)

    output_path = sys.argv[1]
    layout = json.load(sys.stdin)
    render_workbook(layout, output_path)


if __name__ == "__main__":
    main()
