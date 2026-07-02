"use client";

import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// CARTO dark raster — free, no token. Same base as the draw map.
const STYLE = {
  version: 8,
  sources: {
    base: {
      type: "raster",
      tiles: ["https://basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© CARTO © OpenStreetMap",
    },
  },
  layers: [{ id: "base", type: "raster", source: "base" }],
};

export type Marker = { lng: number; lat: number; type: "konservasi" | "restorasi"; name: string };

function markerCollection(markers: Marker[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: markers.map((mk) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [mk.lng, mk.lat] },
      properties: { type: mk.type, name: mk.name },
    })),
  };
}

export function MarketMap({ markers }: { markers: Marker[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const m = new maplibregl.Map({
      container: ref.current,
      style: STYLE as maplibregl.StyleSpecification,
      center: [118, -2.2],
      zoom: 3.6,
      attributionControl: false,
    });
    m.on("load", () => {
      m.addSource("nodes", {
        type: "geojson",
        data: markerCollection([]),
      });
      const color = ["match", ["get", "type"], "restorasi", "#38bdf8", "#d4af37"] as const;
      // glow halo + core dot
      m.addLayer({
        id: "glow",
        type: "circle",
        source: "nodes",
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        paint: { "circle-radius": 12, "circle-color": color as any, "circle-blur": 1, "circle-opacity": 0.5 },
      });
      m.addLayer({
        id: "core",
        type: "circle",
        source: "nodes",
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        paint: { "circle-radius": 4, "circle-color": color as any, "circle-stroke-width": 1, "circle-stroke-color": "#0b1120" },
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
      const src = m.getSource("nodes") as maplibregl.GeoJSONSource | undefined;
      if (src) src.setData(markerCollection(markers));
    };
    if (m.isStyleLoaded()) update();
    else m.once("load", update);
  }, [markers]);

  return <div ref={ref} className="absolute inset-0 h-full w-full" />;
}
