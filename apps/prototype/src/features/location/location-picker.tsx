"use client";

import { useState } from "react";
import type { MapPoint } from "../flood-map/scenario";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { PointMap } from "./point-map";
import styles from "./location.module.css";

export type PickedLocation = { latitude: number; longitude: number; accuracyMeters?: number };

// Synthetic "current position" used instead of the real device location.
const DEMO_GPS: PickedLocation = { latitude: 13.9298, longitude: 100.7612, accuracyMeters: 25 };

type GpsState = "idle" | "locating" | "denied" | "ok";

function parseCoordinate(text: string, min: number, max: number) {
  if (!/^-?\d{1,3}(\.\d+)?$/.test(text.trim())) return null;
  const value = Number(text);
  return value >= min && value <= max ? value : null;
}

export function LocationPicker({ value, onChange, idPrefix }: {
  value: PickedLocation | null;
  onChange: (location: PickedLocation | null) => void;
  idPrefix: string;
}) {
  const [lat, setLat] = useState(value ? String(value.latitude) : "");
  const [lon, setLon] = useState(value ? String(value.longitude) : "");
  const [gps, setGps] = useState<GpsState>("idle");
  const latValue = parseCoordinate(lat, -90, 90);
  const lonValue = parseCoordinate(lon, -180, 180);
  const point: MapPoint | null = value ? [value.longitude, value.latitude] : null;

  function choose(location: PickedLocation) {
    setLat(String(location.latitude));
    setLon(String(location.longitude));
    onChange(location);
  }

  function typed(nextLat: string, nextLon: string) {
    setLat(nextLat);
    setLon(nextLon);
    setGps("idle");
    const latitude = parseCoordinate(nextLat, -90, 90);
    const longitude = parseCoordinate(nextLon, -180, 180);
    onChange(latitude !== null && longitude !== null ? { latitude, longitude } : null);
  }

  function locate(simulateDenied: boolean) {
    setGps("locating");
    setTimeout(() => {
      if (simulateDenied) {
        setGps("denied");
        return;
      }
      setGps("ok");
      choose(DEMO_GPS);
    }, 700);
  }

  return (
    <div className={styles.picker}>
      <div className={ui.row}>
        <button type="button" className={ui.btn} onClick={() => locate(false)} disabled={gps === "locating"}>
          <Icon name="gps" size={18} /> {gps === "locating" ? "กำลังหาตำแหน่ง…" : "ใช้ตำแหน่งปัจจุบัน"}
        </button>
        <button type="button" className={ui.btnGhost} onClick={() => locate(true)} disabled={gps === "locating"}>
          จำลองกรณีไม่อนุญาต GPS
        </button>
      </div>
      <p className={ui.muted}>ต้นแบบนี้ไม่อ่านตำแหน่งจริงจากเครื่อง ปุ่มตำแหน่งปัจจุบันใช้พิกัดสมมติ</p>
      <div role="status" aria-live="polite">
        {gps === "denied" && (
          <p className={`${ui.notice} ${ui.noticeWarn}`}>
            <Icon name="info" size={17} /> ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง ปักหมุดบนแผนที่ หรือกรอกพิกัดด้วยตนเองแทนได้
          </p>
        )}
        {gps === "ok" && value?.accuracyMeters !== undefined && (
          <p className={`${ui.notice} ${ui.noticeSuccess}`}>
            <Icon name="check" size={17} /> ได้ตำแหน่งแล้ว ความคลาดเคลื่อนประมาณ {value.accuracyMeters} ม. ตรวจหมุดอีกครั้งได้
          </p>
        )}
      </div>
      <PointMap point={point} onPick={([longitude, latitude]) => { setGps("idle"); choose({ latitude, longitude }); }}
        label="แผนที่สำหรับปักหมุดตำแหน่ง" />
      <div className={ui.twoCols}>
        <label className={ui.field} htmlFor={`${idPrefix}-lat`}>
          ละติจูด
          <input id={`${idPrefix}-lat`} className={ui.input} inputMode="decimal" autoComplete="off" value={lat}
            placeholder="เช่น 13.9298" aria-invalid={lat !== "" && latValue === null}
            onChange={(event) => typed(event.target.value, lon)} />
          {lat !== "" && latValue === null && <span className={ui.error}>ใส่ตัวเลขระหว่าง -90 ถึง 90</span>}
        </label>
        <label className={ui.field} htmlFor={`${idPrefix}-lon`}>
          ลองจิจูด
          <input id={`${idPrefix}-lon`} className={ui.input} inputMode="decimal" autoComplete="off" value={lon}
            placeholder="เช่น 100.7612" aria-invalid={lon !== "" && lonValue === null}
            onChange={(event) => typed(lat, event.target.value)} />
          {lon !== "" && lonValue === null && <span className={ui.error}>ใส่ตัวเลขระหว่าง -180 ถึง 180</span>}
        </label>
      </div>
    </div>
  );
}
