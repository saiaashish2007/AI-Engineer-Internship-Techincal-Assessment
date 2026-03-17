import { NextResponse } from "next/server";
import { geocodeLocation, reverseGeocode } from "@/lib/server/services/geocode";
import { getCurrentAndForecast } from "@/lib/server/services/weather";
import { getLocationExtras } from "@/lib/server/services/extras";
import { requireNonEmptyLocation } from "@/lib/server/utils/validate";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const { location, lat, lon } = await request.json();
    let geo;

    if (lat !== undefined && lon !== undefined) {
      geo = await reverseGeocode(lat, lon);
    } else {
      requireNonEmptyLocation(location);
      geo = await geocodeLocation(location);
    }

    const weather = await getCurrentAndForecast(geo.latitude, geo.longitude);
    const extras = await getLocationExtras(geo.normalizedName, geo.latitude, geo.longitude);

    return NextResponse.json({
      location: geo.normalizedName,
      latitude: geo.latitude,
      longitude: geo.longitude,
      current: weather.current,
      forecast: weather.forecast,
      suggestions: geo.suggestions || [],
      extras
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Unable to fetch weather." },
      { status: 400 }
    );
  }
}
