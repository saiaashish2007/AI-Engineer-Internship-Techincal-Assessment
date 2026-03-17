import express from "express";
import cors from "cors";
import morgan from "morgan";
import db from "./db.js";
import { geocodeLocation, reverseGeocode } from "./services/geocode.js";
import { getCurrentAndForecast, getHistoricalRangeTemps } from "./services/weather.js";
import { getLocationExtras } from "./services/extras.js";
import { requireNonEmptyLocation, validateDateRange } from "./utils/validate.js";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

function toRecord(row) {
  return {
    ...row,
    weather_payload: JSON.parse(row.weather_payload)
  };
}

function csvEscape(value) {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "weather-assessment-backend" });
});

app.post("/api/weather/search", async (req, res) => {
  try {
    const { location, lat, lon } = req.body ?? {};
    let geo;

    if (lat !== undefined && lon !== undefined) {
      geo = await reverseGeocode(lat, lon);
    } else {
      requireNonEmptyLocation(location);
      geo = await geocodeLocation(location);
    }

    const weather = await getCurrentAndForecast(geo.latitude, geo.longitude);
    const extras = await getLocationExtras(geo.normalizedName, geo.latitude, geo.longitude);

    res.json({
      location: geo.normalizedName,
      latitude: geo.latitude,
      longitude: geo.longitude,
      current: weather.current,
      forecast: weather.forecast,
      suggestions: geo.suggestions || [],
      extras
    });
  } catch (error) {
    res.status(400).json({ error: error.message || "Unable to fetch weather." });
  }
});

app.post("/api/requests", async (req, res) => {
  try {
    const { location, startDate, endDate } = req.body ?? {};
    requireNonEmptyLocation(location);
    validateDateRange(startDate, endDate);

    const geo = await geocodeLocation(location);
    const rangeTemps = await getHistoricalRangeTemps(geo.latitude, geo.longitude, startDate, endDate);

    const now = new Date().toISOString();
    const insert = db.prepare(`
      INSERT INTO weather_requests (
        location_input, normalized_location, latitude, longitude,
        start_date, end_date, weather_payload, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = insert.run(
      location.trim(),
      geo.normalizedName,
      geo.latitude,
      geo.longitude,
      startDate,
      endDate,
      JSON.stringify(rangeTemps),
      now,
      now
    );

    const row = db.prepare("SELECT * FROM weather_requests WHERE id = ?").get(info.lastInsertRowid);
    res.status(201).json(toRecord(row));
  } catch (error) {
    res.status(400).json({ error: error.message || "Unable to create record." });
  }
});

app.get("/api/requests", (_req, res) => {
  const rows = db.prepare("SELECT * FROM weather_requests ORDER BY created_at DESC").all();
  res.json(rows.map(toRecord));
});

app.get("/api/requests/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM weather_requests WHERE id = ?").get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: "Record not found." });
  }
  res.json(toRecord(row));
});

app.put("/api/requests/:id", async (req, res) => {
  try {
    const existing = db.prepare("SELECT * FROM weather_requests WHERE id = ?").get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "Record not found." });
    }

    const nextLocation = req.body.location ?? existing.location_input;
    const nextStartDate = req.body.startDate ?? existing.start_date;
    const nextEndDate = req.body.endDate ?? existing.end_date;

    requireNonEmptyLocation(nextLocation);
    validateDateRange(nextStartDate, nextEndDate);

    const geo = await geocodeLocation(nextLocation);
    const rangeTemps = await getHistoricalRangeTemps(
      geo.latitude,
      geo.longitude,
      nextStartDate,
      nextEndDate
    );

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE weather_requests
      SET location_input = ?, normalized_location = ?, latitude = ?, longitude = ?,
          start_date = ?, end_date = ?, weather_payload = ?, updated_at = ?
      WHERE id = ?
    `).run(
      String(nextLocation).trim(),
      geo.normalizedName,
      geo.latitude,
      geo.longitude,
      nextStartDate,
      nextEndDate,
      JSON.stringify(rangeTemps),
      now,
      req.params.id
    );

    const updated = db.prepare("SELECT * FROM weather_requests WHERE id = ?").get(req.params.id);
    res.json(toRecord(updated));
  } catch (error) {
    res.status(400).json({ error: error.message || "Unable to update record." });
  }
});

app.delete("/api/requests/:id", (req, res) => {
  const result = db.prepare("DELETE FROM weather_requests WHERE id = ?").run(req.params.id);
  if (!result.changes) {
    return res.status(404).json({ error: "Record not found." });
  }
  res.status(204).send();
});

app.get("/api/exports/:format", (_req, res) => {
  const { format } = _req.params;
  const rows = db.prepare("SELECT * FROM weather_requests ORDER BY created_at DESC").all().map(toRecord);

  if (format === "json") {
    res.setHeader("Content-Disposition", "attachment; filename=weather_records.json");
    return res.json(rows);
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
      lines.push(
        headers
          .map((h) => csvEscape(r[h]))
          .join(",")
      );
    });
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=weather_records.csv");
    return res.send(lines.join("\n"));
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
    res.setHeader("Content-Type", "text/markdown");
    res.setHeader("Content-Disposition", "attachment; filename=weather_records.md");
    return res.send(lines.join("\n"));
  }

  res.status(400).json({ error: "Unsupported format. Use json, csv, or md." });
});

app.use((err, _req, res, _next) => {
  res.status(500).json({ error: err.message || "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
