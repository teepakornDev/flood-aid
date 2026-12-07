"use client";

import type { FloodBounds } from "@floodaid/contracts";
import type { GeoJSONSource, Map as MapInstance, Marker, StyleSpecification } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { offlineStyle } from "./offline-style";
import { levels, overview, placeLabels, type SampleReport, sampleZones, waterways } from "./scenario";
import "maplibre-gl/dist/maplibre-gl.css";
import styles from "./prototype.module.css";

const zoneSource = "sample-flood-zones";

const style: StyleSpecification = {
  ...offlineStyle,
  sources: {
    ...offlineStyle.sources,
    waterways: { type: "geojson", data: waterways },
    [zoneSource]: { type: "geojson", data: sampleZones([]) },
  },
  layers: [
    ...offlineStyle.layers,
    {
      id: "sample-waterways",
      source: "waterways",
      type: "line",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": ["case", ["get", "river"], "#8cbed8", "#b3d4e0"],
        "line-width": ["case", ["get", "river"], 4, 1.2],
      },
    },
    {
      id: zoneSource,
      source: zoneSource,
      type: "fill",
      paint: { "fill-color": ["get", "color"], "fill-opacity": 0.62 },
    },
    {
      id: "sample-flood-zone-outlines",
      source: zoneSource,
      type: "line",
      paint: { "line-color": ["get", "color"], "line-width": 1.3 },
    },
  ],
};

function fitArea(map: MapInstance, bounds: FloodBounds) {
  map.fitBounds(bounds, {
    padding: map.getContainer().clientWidth < 600 ? 30 : 50,
    maxZoom: 11,
    duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 550,
  });
}

export function ScenarioMap({ view, reports, selectedId, showZones, onSelect }: {
  view: { bounds: FloodBounds };
  reports: SampleReport[];
  selectedId: string | null;
  showZones: boolean;
  onSelect: (id: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const markers = useRef(new Map<string, Marker>());
  const [ready, setReady] = useState<{ map: MapInstance; Marker: typeof Marker } | null>(null);
  const map = ready?.map;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = container.current;
    let disposed = false;
    let instance: MapInstance | undefined;
    const labels: Marker[] = [];
    void import("maplibre-gl").then(({ Map, Marker, NavigationControl, ScaleControl }) => {
      if (disposed || !element) return;
      instance = new Map({
        container: element,
        style,
        bounds: overview,
        fitBoundsOptions: { padding: 40 },
        minZoom: 7,
        maxZoom: 14,
        maxBounds: [99, 12.5, 102.3, 15.5],
        renderWorldCopies: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        scrollZoom: false,
        locale: {
          "Map.Title": "แผนที่พื้นที่น้ำท่วมจำลอง",
          "NavigationControl.ZoomIn": "ซูมเข้า",
          "NavigationControl.ZoomOut": "ซูมออก",
        },
      });
      const loadedMap = instance;
      instance.addControl(new NavigationControl({ showCompass: false }), "top-right");
      instance.addControl(new ScaleControl({ unit: "metric" }), "bottom-left");
      instance.on("error", () => { if (!disposed) setFailed(true); });
      instance.once("load", () => {
        if (disposed) return;
        for (const place of placeLabels) {
          const label = document.createElement("span");
          label.className = styles.placeLabel;
          label.textContent = place.name;
          label.setAttribute("aria-hidden", "true");
          labels.push(new Marker({ element: label }).setLngLat(place.point).addTo(loadedMap));
        }
        setReady({ map: loadedMap, Marker });
      });
    }).catch(() => {
      if (disposed) return;
      if (!instance) element?.replaceChildren();
      setFailed(true);
    });

    return () => {
      disposed = true;
      labels.forEach((label) => label.remove());
      instance?.remove();
    };
  }, []);

  useEffect(() => {
    if (map) fitArea(map, view.bounds);
  }, [map, view]);

  useEffect(() => {
    map?.getSource<GeoJSONSource>(zoneSource)?.setData(sampleZones(showZones ? reports : []));
  }, [map, reports, showZones]);

  useEffect(() => {
    if (!ready) return;
    const { map, Marker } = ready;
    const activeMarkers = markers.current;
    for (const report of reports) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = styles.marker;
      button.style.setProperty("--marker-color", levels[report.severity].color);
      button.setAttribute("aria-label", `${report.title} ระดับ${levels[report.severity].label}`);
      const icon = document.createElement("span");
      icon.className = styles.markerIcon;
      icon.setAttribute("aria-hidden", "true");
      button.append(icon);
      button.addEventListener("click", () => onSelect(report.id));
      const marker = new Marker({ element: button, anchor: "bottom" }).setLngLat(report.point).addTo(map);
      activeMarkers.set(report.id, marker);
    }

    return () => {
      activeMarkers.forEach((marker) => marker.remove());
      activeMarkers.clear();
    };
  }, [ready, onSelect, reports]);

  useEffect(() => {
    for (const [id, marker] of markers.current) {
      marker.getElement().setAttribute("aria-pressed", String(id === selectedId));
    }
  }, [ready, reports, selectedId]);

  return (
    <>
      <div ref={container} className={styles.map} aria-busy={!ready && !failed} />
      {failed && (
        <p className={styles.mapFallback} role="status">
          เปิดแผนที่ได้ไม่ครบ ดูจุดน้ำท่วมจากรายการใต้แผนที่ได้
        </p>
      )}
      {!ready && !failed && <p className={styles.mapFallback} role="status">กำลังโหลดแผนที่…</p>}
    </>
  );
}
