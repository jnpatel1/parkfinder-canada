import { NextRequest, NextResponse } from "next/server";
import type { CategoryId, ParkFeature } from "@/lib/parks";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

// Ontario's rough extent; requests outside it are clamped so the public
// endpoint can't be used to relay arbitrary worldwide Overpass queries.
const ONTARIO = { south: 41.6, west: -95.2, north: 57.0, east: -74.3 };

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const AMENITY_TAGS: [string, string, string][] = [
  ["dog", "yes", "Dog friendly"],
  ["drinking_water", "yes", "Drinking water"],
  ["wheelchair", "yes", "Wheelchair accessible"],
  ["covered", "yes", "Sheltered"],
  ["lit", "yes", "Lit at night"],
  ["swimming", "yes", "Swimming"],
  ["fireplace", "yes", "Fire pits"],
];

function extractAmenities(tags: Record<string, string>): string[] {
  const out: string[] = [];
  for (const [key, value, label] of AMENITY_TAGS) {
    if (tags[key] === value) out.push(label);
  }
  if (tags.sport) out.push(`Sports: ${tags.sport.split(";").join(", ")}`);
  if (tags.playground) out.push("Play structures");
  if (tags.beach === "yes" || tags.natural === "beach") out.push("Beach");
  return out.slice(0, 5);
}

function classify(tags: Record<string, string>): CategoryId {
  if (tags.leisure === "playground") return "playground";
  if (tags.leisure === "picnic_table") return "picnic";
  const name = tags.name ?? "";
  const title = tags.protection_title ?? "";
  if (tags.boundary === "national_park") {
    return /provincial/i.test(name) || /provincial/i.test(title)
      ? "provincial"
      : "national";
  }
  if (tags.boundary === "protected_area") return "provincial";
  if (/provincial park/i.test(name)) return "provincial";
  return "greenspace";
}

function buildQuery(bbox: string, broadOnly: boolean): string {
  const big = `
    nwr["boundary"="national_park"](${bbox});
    nwr["boundary"="protected_area"]["protection_title"~"Provincial Park",i](${bbox});
  `;
  const local = `
    nwr["leisure"="park"](${bbox});
    nwr["leisure"="playground"](${bbox});
    node["leisure"="picnic_table"](${bbox});
  `;
  return `[out:json][timeout:25];(${big}${broadOnly ? "" : local});out tags center 800;`;
}

export async function GET(request: NextRequest) {
  const param = request.nextUrl.searchParams.get("bbox");
  const parts = (param ?? "").split(",").map(Number);
  if (parts.length !== 4 || parts.some(Number.isNaN)) {
    return NextResponse.json(
      { error: "Expected bbox=south,west,north,east" },
      { status: 400 }
    );
  }

  const south = Math.max(parts[0], ONTARIO.south);
  const west = Math.max(parts[1], ONTARIO.west);
  const north = Math.min(parts[2], ONTARIO.north);
  const east = Math.min(parts[3], ONTARIO.east);
  if (south >= north || west >= east) {
    return NextResponse.json({ type: "FeatureCollection", features: [] });
  }

  // Wide views only fetch park boundaries; playgrounds and picnic tables
  // come in once the viewport is small enough for them to be useful.
  const broadOnly = north - south > 1.5 || east - west > 2.5;
  const bbox = [south, west, north, east].map((n) => n.toFixed(3)).join(",");

  const query = buildQuery(bbox, broadOnly);
  let data: { elements?: OverpassElement[] } | null = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const upstream = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          // Overpass rejects anonymous default user agents with a 406
          "User-Agent":
            "ParkFinderCanada/1.0 (https://parkfinder-canada.vercel.app)",
        },
        body: `data=${encodeURIComponent(query)}`,
        next: { revalidate: 3600 },
      });
      if (!upstream.ok) continue;
      const json = (await upstream.json()) as {
        elements?: OverpassElement[];
        remark?: string;
      };
      // Overpass reports timeouts/rate limits as 200s with a remark and a
      // truncated or empty element list — treat those as failures.
      if (json.remark && /error|timed out|timeout/i.test(json.remark)) continue;
      data = json;
      break;
    } catch {
      continue;
    }
  }

  if (!data) {
    return NextResponse.json(
      { error: "Park data is taking a breather. Try again in a moment." },
      { status: 502 }
    );
  }
  const seen = new Set<string>();
  const features: ParkFeature[] = [];

  // Relations first: a big park is often both a boundary relation and many
  // member ways with the same name, and the relation carries the true center.
  const elements = (data.elements ?? []).toSorted(
    (a, b) => (a.type === "relation" ? -1 : 0) - (b.type === "relation" ? -1 : 0)
  );

  for (const el of elements) {
    const tags = el.tags ?? {};
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (lat === undefined || lon === undefined) continue;

    const category = classify(tags);
    const name =
      tags.name ??
      (category === "picnic" ? "Picnic table" : "Unnamed green space");
    // Named national/provincial parks dedup by name alone — they are often
    // split into many boundary segments that would otherwise all render.
    const isBigPark =
      (category === "national" || category === "provincial") && tags.name;
    const key = isBigPark
      ? `${category}:${name}`
      : `${name}:${lat.toFixed(3)}:${lon.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lon, lat] },
      properties: {
        id: `${el.type}/${el.id}`,
        name,
        category,
        amenities: extractAmenities(tags),
      },
    });
  }

  return NextResponse.json(
    { type: "FeatureCollection", features },
    {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    }
  );
}
