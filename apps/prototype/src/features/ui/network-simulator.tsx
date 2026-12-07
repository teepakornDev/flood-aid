"use client";

import type { NetworkMode } from "../demo/demo-store";
import { Icon } from "./icon";
import styles from "./ui.module.css";

const modes: { value: NetworkMode; label: string; hint: string }[] = [
  { value: "normal", label: "ปกติ", hint: "เซิร์ฟเวอร์บันทึกและตอบกลับ" },
  { value: "lost-response", label: "คำตอบหาย", hint: "บันทึกแล้ว แต่เครื่องไม่ได้รับคำตอบ" },
  { value: "server-down", label: "เซิร์ฟเวอร์ล่ม", hint: "ไม่มีการบันทึก" },
];

/** Prototype-only control for rehearsing ambiguous network failures. */
export function NetworkSimulator({ value, onChange }: { value: NetworkMode; onChange: (mode: NetworkMode) => void }) {
  return (
    <details className={styles.panel}>
      <summary className={styles.simSummary}><Icon name="wifiOff" size={17} /> เครื่องมือจำลองเครือข่าย (ส่งครั้งถัดไป)</summary>
      <fieldset className={styles.fieldset} style={{ marginTop: 12 }}>
        <legend className={styles.muted}>เลือกว่าการส่งครั้งถัดไปจะเกิดอะไรขึ้น</legend>
        <div className={styles.choices}>
          {modes.map((mode) => (
            <label key={mode.value} className={styles.choice}>
              <input type="radio" name="network-mode" checked={value === mode.value} onChange={() => onChange(mode.value)} />
              <span>{mode.label}<br /><small className={styles.muted}>{mode.hint}</small></span>
            </label>
          ))}
        </div>
      </fieldset>
    </details>
  );
}
