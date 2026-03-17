const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "weather-assessment-app/1.0 (learning project)",
      Accept: "application/json"
    }
  });
  if (!res.ok) {
    throw new Error(`Geocoding request failed (${res.status}).`);
  }
  return res.json();
}

export async function geocodeLocation(query) {
  const q = encodeURIComponent(query.trim());
  const url = `${NOMINATIM_BASE}/search?format=jsonv2&q=${q}&addressdetails=1&limit=5`;
  const results = await fetchJson(url);
  if (!Array.isArray(results) || results.length === 0) {
    throw new Error("Location not found. Try a more specific query.");
  }

  const best = results[0];
  return {
    input: query,
    normalizedName: best.display_name,
    latitude: Number(best.lat),
    longitude: Number(best.lon),
    suggestions: results.map((r) => ({
      name: r.display_name,
      lat: Number(r.lat),
      lon: Number(r.lon)
    }))
  };
}

export async function reverseGeocode(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  const url = `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lon}`;
  const result = await fetchJson(url);
  if (!result || !result.display_name) {
    throw new Error("Unable to resolve your coordinates to a location.");
  }

  return {
    input: `${lat},${lon}`,
    normalizedName: result.display_name,
    latitude: lat,
    longitude: lon
  };
}
