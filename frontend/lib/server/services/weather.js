const WEATHER_BASE = "https://api.open-meteo.com/v1/forecast";
const ARCHIVE_BASE = "https://archive-api.open-meteo.com/v1/archive";

function weatherDescription(code) {
  const map = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Rain showers",
    81: "Rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm"
  };
  return map[code] || "Unknown";
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Weather API request failed (${res.status}).`);
  }
  return res.json();
}

export async function getCurrentAndForecast(lat, lon) {
  const latitude = Number(lat);
  const longitude = Number(lon);
  const url =
    `${WEATHER_BASE}?latitude=${latitude}&longitude=${longitude}` +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    "&timezone=auto&forecast_days=5";

  const data = await fetchJson(url);

  return {
    current: {
      temperature: data.current?.temperature_2m,
      apparentTemperature: data.current?.apparent_temperature,
      humidity: data.current?.relative_humidity_2m,
      weatherCode: data.current?.weather_code,
      weatherLabel: weatherDescription(data.current?.weather_code),
      windSpeed: data.current?.wind_speed_10m,
      isDay: data.current?.is_day
    },
    forecast: (data.daily?.time || []).map((date, idx) => ({
      date,
      weatherCode: data.daily.weather_code[idx],
      weatherLabel: weatherDescription(data.daily.weather_code[idx]),
      maxTemp: data.daily.temperature_2m_max[idx],
      minTemp: data.daily.temperature_2m_min[idx],
      precipProbability: data.daily.precipitation_probability_max[idx]
    }))
  };
}

export async function getHistoricalRangeTemps(lat, lon, startDate, endDate) {
  const latitude = Number(lat);
  const longitude = Number(lon);
  const url =
    `${ARCHIVE_BASE}?latitude=${latitude}&longitude=${longitude}` +
    `&start_date=${startDate}&end_date=${endDate}` +
    "&daily=temperature_2m_max,temperature_2m_min,temperature_2m_mean,precipitation_sum&timezone=auto";

  const data = await fetchJson(url);
  const dates = data.daily?.time || [];
  return dates.map((date, idx) => ({
    date,
    minTemp: data.daily.temperature_2m_min[idx],
    maxTemp: data.daily.temperature_2m_max[idx],
    meanTemp: data.daily.temperature_2m_mean[idx],
    precipitation: data.daily.precipitation_sum[idx]
  }));
}
