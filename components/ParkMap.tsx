"use client";

import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useRef, useState } from "react";
import FilterPanel from "./FilterPanel";
import SearchBar from "./SearchBar";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  type CategoryId,
  type ParkCollection,
  type ParkFeature,
  type ParkProperties,
} from "@/lib/parks";

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const ALL_CATEGORIES = CATEGORIES.map((c) => c.id);

const categoryColor = [
  "match",
  ["get", "category"],
  ...CATEGORIES.flatMap((c) => [c.id, c.color]),
  "#557C3E",
] as unknown as maplibregl.ExpressionSpecification;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function popupHtml(props: ParkProperties, lng: number, lat: number): string {
  const cat = CATEGORIES.find((c) => c.id === props.category);
  const amenities = props.amenities
    .map((a) => `<li>${escapeHtml(a)}</li>`)
    .join("");
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  return `
    <span class="popup-kicker" style="background:${cat?.color ?? "#557C3E"}">${cat?.emoji ?? ""} ${CATEGORY_LABELS[props.category]}</span>
    <p class="popup-name">${escapeHtml(props.name)}</p>
    ${amenities ? `<ul class="popup-amenities">${amenities}</ul>` : ""}
    <a class="popup-directions" href="${directions}" target="_blank" rel="noopener noreferrer">Get directions ↗</a>
  `;
}

export default function ParkMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const featuresRef = useRef<ParkFeature[]>([]);
  const lastFetchRef = useRef<{
    bbox: [number, number, number, number];
    broad: boolean;
  } | null>(null);
  const activeRef = useRef<CategoryId[]>(ALL_CATEGORIES);

  const [active, setActive] = useState<CategoryId[]>(ALL_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("Scouting parks…");

  const applyData = useCallback(() => {
    const source = mapRef.current?.getSource("parks") as
      | maplibregl.GeoJSONSource
      | undefined;
    if (!source) return;
    const allowed = new Set(activeRef.current);
    source.setData({
      type: "FeatureCollection",
      features: featuresRef.current.filter((f) =>
        allowed.has(f.properties.category)
      ),
    });
  }, []);

  const showPopup = useCallback(
    (lng: number, lat: number, props: ParkProperties) => {
      const map = mapRef.current;
      if (!map) return;
      popupRef.current?.remove();
      popupRef.current = new maplibregl.Popup({ offset: 14 })
        .setLngLat([lng, lat])
        .setHTML(popupHtml(props, lng, lat))
        .addTo(map);
    },
    []
  );

  const fetchParks = useCallback(async () => {
    const map = mapRef.current;
    if (!map) return;
    const b = map.getBounds();
    // Fetch a padded area so small pans reuse the previous result instead of
    // hammering Overpass (which rate-limits and starts timing out).
    const padLat = (b.getNorth() - b.getSouth()) * 0.25;
    const padLng = (b.getEast() - b.getWest()) * 0.25;
    const padded: [number, number, number, number] = [
      b.getSouth() - padLat,
      b.getWest() - padLng,
      b.getNorth() + padLat,
      b.getEast() + padLng,
    ];
    // Mirrors the server's wide-view cutoff: crossing it changes which
    // feature types are queried, so a cached result is no longer valid.
    const broad = padded[2] - padded[0] > 1.5 || padded[3] - padded[1] > 2.5;
    const last = lastFetchRef.current;
    if (
      last &&
      last.broad === broad &&
      b.getSouth() >= last.bbox[0] &&
      b.getWest() >= last.bbox[1] &&
      b.getNorth() <= last.bbox[2] &&
      b.getEast() <= last.bbox[3]
    ) {
      return;
    }
    const bbox = padded.map((n) => n.toFixed(2)).join(",");
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setStatus("Scouting parks…");
    try {
      const res = await fetch(`/api/parks?bbox=${bbox}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const data: ParkCollection = await res.json();
      lastFetchRef.current = { bbox: padded, broad };
      featuresRef.current = data.features;
      applyData();
      setStatus(
        data.features.length > 0
          ? `${data.features.length} spots in view${map.getZoom() < 9 ? " — zoom in for playgrounds & picnic tables" : ""}`
          : "Nothing here yet — pan or zoom to explore."
      );
      setLoading(false);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setStatus("Park data is resting — move the map to retry.");
      setLoading(false);
    }
  }, [applyData]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: [-85.3, 51.2],
      zoom: 5,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "bottom-right"
    );

    map.on("load", () => {
      map.addSource("parks", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 45,
      });

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: "parks",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#16301F",
          "circle-radius": ["step", ["get", "point_count"], 16, 25, 22, 100, 28],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#F7F1E3",
        },
      });

      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: "parks",
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-font": ["Noto Sans Bold"],
          "text-size": 13,
        },
        paint: { "text-color": "#F7F1E3" },
      });

      map.addLayer({
        id: "park-points",
        type: "circle",
        source: "parks",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": categoryColor,
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            5,
            5,
            12,
            8,
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#F7F1E3",
        },
      });

      map.addLayer({
        id: "park-labels",
        type: "symbol",
        source: "parks",
        filter: ["!", ["has", "point_count"]],
        minzoom: 11,
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": 12,
          "text-offset": [0, 1.1],
          "text-anchor": "top",
          "text-optional": true,
        },
        paint: {
          "text-color": "#16301F",
          "text-halo-color": "#F7F1E3",
          "text-halo-width": 1.2,
        },
      });

      map.on("click", "clusters", async (e) => {
        const feature = e.features?.[0];
        if (!feature) return;
        const source = map.getSource("parks") as maplibregl.GeoJSONSource;
        const zoom = await source.getClusterExpansionZoom(
          feature.properties.cluster_id as number
        );
        map.easeTo({
          center: (feature.geometry as GeoJSON.Point).coordinates as [
            number,
            number,
          ],
          zoom,
        });
      });

      map.on("click", "park-points", (e) => {
        const feature = e.features?.[0];
        if (!feature) return;
        const raw = feature.properties as Record<string, unknown>;
        let amenities: string[] = [];
        try {
          amenities =
            typeof raw.amenities === "string"
              ? (JSON.parse(raw.amenities) as string[])
              : [];
        } catch {
          amenities = [];
        }
        const [lng, lat] = (feature.geometry as GeoJSON.Point).coordinates;
        showPopup(lng, lat, {
          id: String(raw.id),
          name: String(raw.name),
          category: raw.category as CategoryId,
          amenities,
        });
      });

      for (const layer of ["clusters", "park-points"]) {
        map.on("mouseenter", layer, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", layer, () => {
          map.getCanvas().style.cursor = "";
        });
      }

      void fetchParks();
    });

    let timer: number | undefined;
    map.on("moveend", () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void fetchParks(), 600);
    });

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [fetchParks, showPopup]);

  const toggleCategory = useCallback(
    (id: CategoryId) => {
      const prev = activeRef.current;
      const next = prev.includes(id)
        ? prev.filter((c) => c !== id)
        : [...prev, id];
      activeRef.current = next;
      setActive(next);
      applyData();
    },
    [applyData]
  );

  const handleSearchSelect = useCallback(
    (lng: number, lat: number) => {
      popupRef.current?.remove();
      mapRef.current?.flyTo({ center: [lng, lat], zoom: 11, speed: 1.6 });
    },
    []
  );

  const inspireMe = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const allowed = new Set(activeRef.current);
    const pool = featuresRef.current.filter((f) =>
      allowed.has(f.properties.category)
    );
    if (pool.length === 0) {
      setStatus("No parks in view yet — pan around, then try again.");
      return;
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const [lng, lat] = pick.geometry.coordinates;
    const isBigPark =
      pick.properties.category === "national" ||
      pick.properties.category === "provincial";
    map.once("moveend", () => showPopup(lng, lat, pick.properties));
    map.flyTo({
      center: [lng, lat],
      zoom: Math.max(map.getZoom(), isBigPark ? 10 : 13.5),
      speed: 1.4,
    });
  }, [showPopup]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-cream">
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full"
        role="application"
        aria-label="Interactive map of parks across Ontario"
      />

      {/* Top bar: brand + search */}
      <div className="pointer-events-none absolute left-0 right-0 top-0 z-10 flex flex-wrap items-start gap-3 p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <header className="grain rise pointer-events-auto relative rounded-2xl border-2 border-forest bg-cream px-5 py-3 shadow-badge">
          <h1 className="font-display text-3xl font-semibold leading-none tracking-tight">
            <span aria-hidden="true">🌲</span> ParkFinder
          </h1>
          <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-forest-soft">
            Find your next green escape
          </p>
        </header>
        <div className="rise pointer-events-auto min-w-[220px] flex-1 sm:max-w-sm">
          <SearchBar onSelect={handleSearchSelect} />
        </div>
      </div>

      {/* Status pill */}
      <div
        className="pointer-events-none absolute bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+5rem))] left-1/2 z-10 w-max max-w-[90vw] -translate-x-1/2"
        aria-live="polite"
      >
        <p className="rounded-full border-2 border-forest/20 bg-forest/85 px-4 py-1.5 text-center text-xs font-semibold text-cream backdrop-blur">
          {loading ? "Scouting parks…" : status}
        </p>
      </div>

      {/* Bottom-left: filters */}
      <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-10">
        <FilterPanel active={active} onToggle={toggleCategory} />
      </div>

      {/* Bottom-center: Inspire Me */}
      <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-10 -translate-x-1/2">
        <button
          type="button"
          onClick={inspireMe}
          className="rise rounded-full border-2 border-forest bg-amber-warm px-6 py-3 font-display text-lg font-semibold text-forest shadow-badge transition-transform hover:-translate-y-1 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
        >
          <span aria-hidden="true">🧭</span> Inspire me
        </button>
      </div>
    </div>
  );
}
