"use client";

import type { Map as MapInstance, Marker, StyleSpecification } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { offlineStyle } from "../flood-map/offline-style";
import { overview, waterways, type MapPoint } from "../flood-map/scenario";
import "maplibre-gl/dist/maplibre-gl.css";
import styles from "./location.module.css";

const style: StyleSpecification = {
  ...offlineStyle,
  sources: { ...offlineStyle.sources, waterways: { type: "geojson", data: waterways } },
  layers: [
    ...offlineStyle.layers,
    {
      id: "waterways", source: "waterways", type: "line",
      paint: { "line-color": ["case", ["get", "river"], "#8cbed8", "#b3d4e0"], "line-width": ["case", ["get", "river"], 4, 1.2] },
    },
  ],
};

export type ExtraPoint = { id: string; point: MapPoint; label: string };

/**
 * Small offline map. The bundled basemap keeps a resident's private viewport away from external tile providers.
 */
export function PointMap({ point, onPick, extras = [], label, tall = false }: {
  point: MapPoint | null;
  onPick?: (point: MapPoint) => void;
  extras?: ExtraPoint[];
  label: string;
  tall?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const pickRef = useRef(onPick);
  const marker = useRef<Marker | null>(null);
  const [ready, setReady] = useState<{ map: MapInstance; Marker: typeof Marker } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => { pickRef.current = onPick; }, [onPick]);

  useEffect(() => {
    const element = container.current;
    let disposed = false;
    let instance: MapInstance | undefined;
    void import("maplibre-gl").then(({ Map, Marker, NavigationControl }) => {
      if (disposed || !element) return;
      instance = new Map({
        container: element, style, bounds: overview, fitBoundsOptions: { padding: 20 },
        minZoom: 7, maxZoom: 15, maxBounds: [99, 12.5, 102.3, 15.5], renderWorldCopies: false,
        dragRotate: false, pitchWithRotate: false, touchPitch: false, scrollZoom: false, cooperativeGestures: false,
        locale: { "NavigationControl.ZoomIn": "ซูมเข้า", "NavigationControl.ZoomOut": "ซูมออก" },
      });
      const loaded = instance;
      instance.addControl(new NavigationControl({ showCompass: false }), "top-right");
      instance.on("error", () => { if (!disposed) setFailed(true); });
      instance.on("click", (event) => pickRef.current?.([Number(event.lngLat.lng.toFixed(5)), Number(event.lngLat.lat.toFixed(5))]));
      instance.once("load", () => { if (!disposed) setReady({ map: loaded, Marker }); });
    }).catch(() => { if (!disposed) setFailed(true); });
    return () => {
      disposed = true;
      instance?.remove();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const { map, Marker } = ready;
    marker.current?.remove();
    marker.current = null;
    if (!point) return;
    const element = document.createElement("span");
    element.className = styles.pin;
    element.setAttribute("aria-hidden", "true");
    marker.current = new Marker({ element, anchor: "bottom" }).setLngLat(point).addTo(map);
    map.easeTo({ center: point, zoom: Math.max(map.getZoom(), 11.5), duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 400 });
  }, [ready, point]);

  useEffect(() => {
    if (!ready) return;
    const { map, Marker } = ready;
    const markers = extras.map(({ point: extraPoint, label: extraLabel }) => {
      const element = document.createElement("span");
      element.className = styles.extra;
      element.textContent = extraLabel;
      element.setAttribute("aria-hidden", "true");
      return new Marker({ element, anchor: "left" }).setLngLat(extraPoint).addTo(map);
    });
    return () => markers.forEach((item) => item.remove());
  }, [ready, extras]);

  return (
    <div className={tall ? styles.mapTall : styles.map}>
      <div ref={container} className={styles.canvas} role="img" aria-label={label} />
      {onPick && ready && <p className={styles.hint}>แตะบนแผนที่เพื่อปักหมุด</p>}
      {failed && <p className={styles.fallback} role="status">เปิดแผนที่ไม่ได้ กรอกพิกัดด้านล่างแทนได้</p>}
      {!ready && !failed && <p className={styles.fallback} role="status">กำลังโหลดแผนที่…</p>}
    </div>
  );
}
