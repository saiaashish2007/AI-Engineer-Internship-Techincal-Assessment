export async function getLocationExtras(locationName, lat, lon) {
  const encoded = encodeURIComponent(locationName);
  const mapUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=12/${lat}/${lon}`;
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encoded}+travel+guide+weather`;

  let wikiSummary = null;
  try {
    const wikiTitle = locationName.split(",")[0]?.trim();
    if (wikiTitle) {
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`
      );
      if (res.ok) {
        const body = await res.json();
        wikiSummary = body.extract || null;
      }
    }
  } catch {
    wikiSummary = null;
  }

  return { mapUrl, youtubeSearchUrl, wikiSummary };
}
