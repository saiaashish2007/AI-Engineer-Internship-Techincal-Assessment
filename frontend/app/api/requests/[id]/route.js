import { NextResponse } from "next/server";
import { geocodeLocation } from "@/lib/server/services/geocode";
import { getHistoricalRangeTemps } from "@/lib/server/services/weather";
import { requireNonEmptyLocation, validateDateRange } from "@/lib/server/utils/validate";
import { deleteRequest, getRequestById, updateRequest } from "@/lib/server/storage";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const id = Number(params.id);
  const row = await getRequestById(id);
  if (!row) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }
  return NextResponse.json(row);
}

export async function PUT(request, { params }) {
  try {
    const id = Number(params.id);
    const existing = await getRequestById(id);
    if (!existing) {
      return NextResponse.json({ error: "Record not found." }, { status: 404 });
    }

    const body = await request.json();
    const nextLocation = body.location ?? existing.location_input;
    const nextStartDate = body.startDate ?? existing.start_date;
    const nextEndDate = body.endDate ?? existing.end_date;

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
    const updated = await updateRequest(id, {
      location_input: String(nextLocation).trim(),
      normalized_location: geo.normalizedName,
      latitude: geo.latitude,
      longitude: geo.longitude,
      start_date: nextStartDate,
      end_date: nextEndDate,
      weather_payload: rangeTemps,
      updated_at: now
    });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Unable to update record." },
      { status: 400 }
    );
  }
}

export async function DELETE(_request, { params }) {
  const ok = await deleteRequest(Number(params.id));
  if (!ok) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }
  return new Response(null, { status: 204 });
}
