"use client";

import { useEffect, useMemo, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "/api";

const weatherIcon = (code) => {
  if (code === 0) return "☀️";
  if ([1, 2, 3].includes(code)) return "⛅";
  if ([45, 48].includes(code)) return "🌫️";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "🌧️";
  if ([71, 73, 75].includes(code)) return "❄️";
  if (code >= 95) return "⛈️";
  return "🌤️";
};

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || "Request failed.");
  }
  return res.status === 204 ? null : res.json();
}

export default function Home() {
  const [locationInput, setLocationInput] = useState("New York City");
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({
    location: "New York City",
    startDate: "",
    endDate: ""
  });
  const [formError, setFormError] = useState("");
  const [crudLoading, setCrudLoading] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 6);
    setForm((prev) => ({
      ...prev,
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10)
    }));
    loadRecords();
  }, []);

  async function loadRecords() {
    try {
      const data = await apiFetch("/requests");
      setRecords(data);
    } catch (e) {
      setFormError(e.message);
    }
  }

  async function handleSearchByText() {
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch("/weather/search", {
        method: "POST",
        body: JSON.stringify({ location: locationInput })
      });
      setWeather(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCurrentLocation() {
    setError("");
    if (!navigator.geolocation) {
      setError("Geolocation is not supported on this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setLoading(true);
        try {
          const data = await apiFetch("/weather/search", {
            method: "POST",
            body: JSON.stringify({
              lat: position.coords.latitude,
              lon: position.coords.longitude
            })
          });
          setWeather(data);
          setLocationInput(data.location);
        } catch (e) {
          setError(e.message);
        } finally {
          setLoading(false);
        }
      },
      () => setError("Could not read your current location. Please allow location access.")
    );
  }

  async function handleCreateRecord(e) {
    e.preventDefault();
    setFormError("");
    setCrudLoading(true);
    try {
      await apiFetch("/requests", {
        method: "POST",
        body: JSON.stringify(form)
      });
      await loadRecords();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setCrudLoading(false);
    }
  }

  async function handleDelete(id) {
    setCrudLoading(true);
    try {
      await apiFetch(`/requests/${id}`, { method: "DELETE" });
      await loadRecords();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setCrudLoading(false);
    }
  }

  async function saveUpdate(id) {
    setCrudLoading(true);
    setFormError("");
    try {
      await apiFetch(`/requests/${id}`, {
        method: "PUT",
        body: JSON.stringify(editDraft)
      });
      setEditingId(null);
      setEditDraft({});
      await loadRecords();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setCrudLoading(false);
    }
  }

  function startEdit(record) {
    setEditingId(record.id);
    setEditDraft({
      location: record.location_input,
      startDate: record.start_date,
      endDate: record.end_date
    });
  }

  function openExport(format) {
    window.open(`${API_BASE}/exports/${format}`, "_blank");
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <h1>Weather Dashboard</h1>
        <p className="hero-meta">
          <strong>Built by:</strong> Sai Bharadwaj
        </p>
      </header>

      <section className="panel">
        <h2>Weather Overview</h2>
        <div className="search-row">
          <input
            value={locationInput}
            onChange={(e) => setLocationInput(e.target.value)}
            placeholder="Enter city, landmark, zip/postal code, etc."
          />
          <button onClick={handleSearchByText} disabled={loading}>
            {loading ? "Loading..." : "Search"}
          </button>
          <button className="secondary" onClick={handleCurrentLocation} disabled={loading}>
            Use My Current Location
          </button>
        </div>
        {error && <div className="error">{error}</div>}

        {weather && (
          <div className="weather-grid">
            <article className="card">
              <h3>Current Weather</h3>
              <p className="location-name">{weather.location}</p>
              <p className="big-temp">
                {weatherIcon(weather.current.weatherCode)} {weather.current.temperature}°C
              </p>
              <ul>
                <li>
                  <strong>Condition:</strong> {weather.current.weatherLabel}
                </li>
                <li>
                  <strong>Feels like:</strong> {weather.current.apparentTemperature}°C
                </li>
                <li>
                  <strong>Humidity:</strong> {weather.current.humidity}%
                </li>
                <li>
                  <strong>Wind:</strong> {weather.current.windSpeed} km/h
                </li>
              </ul>
            </article>

            <article className="card">
              <h3>5-Day Forecast</h3>
              <div className="forecast-grid">
                {weather.forecast.map((d) => (
                  <div key={d.date} className="forecast-item">
                    <p>
                      <strong>{new Date(`${d.date}T00:00:00`).toLocaleDateString()}</strong>
                    </p>
                    <p>{weatherIcon(d.weatherCode)}</p>
                    <p>{d.weatherLabel}</p>
                    <p>
                      <strong>
                        {d.minTemp}°C - {d.maxTemp}°C
                      </strong>
                    </p>
                    <p>
                      <strong>Rain:</strong> {d.precipProbability ?? 0}%
                    </p>
                  </div>
                ))}
              </div>
            </article>

            <article className="card">
              <h3>Useful Links</h3>
              <ul>
                <li>
                  <a href={weather.extras.mapUrl} target="_blank" rel="noreferrer">
                    Open map for this location
                  </a>
                </li>
                <li>
                  <a href={weather.extras.youtubeSearchUrl} target="_blank" rel="noreferrer">
                    YouTube travel/weather videos
                  </a>
                </li>
              </ul>
              {weather.extras.wikiSummary && <p className="wiki">{weather.extras.wikiSummary}</p>}
            </article>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Saved Requests</h2>
        <form className="crud-form" onSubmit={handleCreateRecord}>
          <input
            value={form.location}
            onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
            placeholder="Location input"
            required
          />
          <input
            type="date"
            value={form.startDate}
            max={today}
            onChange={(e) => setForm((prev) => ({ ...prev, startDate: e.target.value }))}
            required
          />
          <input
            type="date"
            value={form.endDate}
            max={today}
            onChange={(e) => setForm((prev) => ({ ...prev, endDate: e.target.value }))}
            required
          />
          <button type="submit" disabled={crudLoading}>
            {crudLoading ? "Working..." : "Create Record"}
          </button>
        </form>
        {formError && <div className="error">{formError}</div>}

        <div className="export-row">
          <span>
            <strong>Export:</strong>
          </span>
          <button type="button" className="secondary" onClick={() => openExport("json")}>
            JSON
          </button>
          <button type="button" className="secondary" onClick={() => openExport("csv")}>
            CSV
          </button>
          <button type="button" className="secondary" onClick={() => openExport("md")}>
            Markdown
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Location</th>
                <th>Date Range</th>
                <th>Coordinates</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>
                    {editingId === r.id ? (
                      <input
                        value={editDraft.location}
                        onChange={(e) => setEditDraft((prev) => ({ ...prev, location: e.target.value }))}
                      />
                    ) : (
                      r.normalized_location
                    )}
                  </td>
                  <td>
                    {editingId === r.id ? (
                      <div className="inline-dates">
                        <input
                          type="date"
                          value={editDraft.startDate}
                          max={today}
                          onChange={(e) => setEditDraft((prev) => ({ ...prev, startDate: e.target.value }))}
                        />
                        <input
                          type="date"
                          value={editDraft.endDate}
                          max={today}
                          onChange={(e) => setEditDraft((prev) => ({ ...prev, endDate: e.target.value }))}
                        />
                      </div>
                    ) : (
                      `${r.start_date} to ${r.end_date}`
                    )}
                  </td>
                  <td>
                    {r.latitude.toFixed(3)}, {r.longitude.toFixed(3)}
                  </td>
                  <td className="actions">
                    {editingId === r.id ? (
                      <>
                        <button type="button" onClick={() => saveUpdate(r.id)}>
                          Save
                        </button>
                        <button type="button" className="secondary" onClick={() => setEditingId(null)}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="secondary" onClick={() => startEdit(r)}>
                          Update
                        </button>
                        <button type="button" className="danger" onClick={() => handleDelete(r.id)}>
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan="5">No records yet. Create your first one above.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
