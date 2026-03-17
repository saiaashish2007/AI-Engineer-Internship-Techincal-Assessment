import { NextResponse } from "next/server";
import { geocodeLocation } from "@/lib/server/services/geocode";
import { getHistoricalRangeTemps } from "@/lib/server/services/weather";
import { requireNonEmptyLocation, validateDateRange } from "@/lib/server/utils/validate";
import { createRequest, listRequests } from "@/lib/server/storage";

export const runtime = "nodejs";

export async function GET() {
  const rows = await listRequests();
  return NextResponse.json(rows);
}

export async function POST(request) {
  try {
    const { location, startDate, endDate } = await request.json();
    requireNonEmptyLocation(location);
    validateDateRange(startDate, endDate);

    const geo = await geocodeLocation(location);
    const rangeTemps = await getHistoricalRangeTemps(geo.latitude, geo.longitude, startDate, endDate);
    const now = new Date().toISOString();

    const row = await createRequest({
      location_input: location.trim(),
      normalized_location: geo.normalizedName,
      latitude: geo.latitude,
      longitude: geo.longitude,
      start_date: startDate,
      end_date: endDate,
      weather_payload: rangeTemps,
      created_at: now,
      updated_at: now
    });
    return NextResponse.json(row, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Unable to create record." },
      { status: 400 }
    );
  }
}
