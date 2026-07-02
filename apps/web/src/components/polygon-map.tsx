"use client";

import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// CARTO dark raster — free, no token, matches the dark theme.
const STYLE = {
  version: 8,
  sources: {
    base: {
      type: "raster",
      tiles: ["https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© CARTO © OpenStreetMap",
    },
  },
  layers: [{ id: "base", type: "raster", source: "base" }],
};

type Pt = [number, number];

function toFeatureCollection(points: Pt[]) {
  const features: GeoJSON.Feature[] = points.map((p) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: p },
    properties: {},
  }));
  if (points.length >= 3) {
    features.push({
      type: "Feature",
      geometry: { type: "Polygon", coordinates: [[...points, points[0]]] },
      properties: {},
    });
  }
  return { type: "FeatureCollection", features } as GeoJSON.FeatureCollection;
}

export function PolygonMap({
  points,
  onAddPoint,
}: {
  points: Pt[];
  onAddPoint: (p: Pt) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const cb = useRef(onAddPoint);

  useEffect(() => {
    cb.current = onAddPoint;
  }, [onAddPoint]);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const m = new maplibregl.Map({
      container: ref.current,
      style: STYLE as maplibregl.StyleSpecification,
      center: [117, -2],
      zoom: 3.5,
    });
    m.on("click", (e) => cb.current([e.lngLat.lng, e.lngLat.lat]));
    m.on("load", () => {
      m.addSource("draw", { type: "geojson", data: toFeatureCollection([]) });
      m.addLayer({
        id: "fill",
        type: "fill",
        source: "draw",
        filter: ["==", "$type", "Polygon"],
        paint: { "fill-color": "#38bdf8", "fill-opacity": 0.18 },
      });
      m.addLayer({
        id: "line",
        type: "line",
        source: "draw",
        filter: ["==", "$type", "Polygon"],
        paint: { "line-color": "#d4af37", "line-width": 2 },
      });
      m.addLayer({
        id: "pts",
        type: "circle",
        source: "draw",
        filter: ["==", "$type", "Point"],
        paint: { "circle-radius": 4, "circle-color": "#d4af37" },
      });
    });
    mapRef.current = m;
    return () => {
      m.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    const update = () => {
      const src = m.getSource("draw") as maplibregl.GeoJSONSource | undefined;
      if (src) src.setData(toFeatureCollection(points));
    };
    if (m.isStyleLoaded()) update();
    else m.once("load", update);
  }, [points]);

  return (
    <div
      ref={ref}
      className="h-[420px] w-full overflow-hidden rounded-xl border border-border"
    />
  );
}
