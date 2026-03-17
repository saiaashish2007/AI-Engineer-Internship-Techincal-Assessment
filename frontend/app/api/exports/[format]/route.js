import { listRequests } from "@/lib/server/storage";

export const runtime = "nodejs";

function csvEscape(value) {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(_request, { params }) {
  const format = params.format;
  const rows = await listRequests();

  if (format === "json") {
    return Response.json(rows, {
      headers: { "Content-Disposition": "attachment; filename=weather_records.json" }
    });
  }

  if (format === "csv") {
    const headers = [
      "id",
      "location_input",
      "normalized_location",
      "latitude",
      "longitude",
      "start_date",
      "end_date",
      "created_at",
      "updated_at"
    ];
    const lines = [headers.join(",")];
    rows.forEach((r) => {
      lines.push(headers.map((h) => csvEscape(r[h])).join(","));
    });
    return new Response(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": "attachment; filename=weather_records.csv"
      }
    });
  }

  if (format === "md") {
    const lines = [
      "# Weather Records Export",
      "",
      "| ID | Input | Normalized Location | Date Range | Coordinates |",
      "| --- | --- | --- | --- | --- |"
    ];
    rows.forEach((r) => {
      lines.push(
        `| ${r.id} | ${r.location_input} | ${r.normalized_location} | ${r.start_date} to ${r.end_date} | ${r.latitude}, ${r.longitude} |`
      );
    });
    return new Response(lines.join("\n"), {
      headers: {
        "Content-Type": "text/markdown",
        "Content-Disposition": "attachment; filename=weather_records.md"
      }
    });
  }

  return Response.json({ error: "Unsupported format. Use json, csv, or md." }, { status: 400 });
}
