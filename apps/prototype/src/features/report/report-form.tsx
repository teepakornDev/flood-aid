"use client";

import type { CreateFloodReport, FloodSeverity, RoadStatus } from "@floodaid/contracts";
import Link from "next/link";
import { useState } from "react";
import { formatClock } from "../demo/clock";
import { useDemoStore, type NetworkMode } from "../demo/demo-store";
import { levels, roadLabels, severityOrder } from "../flood-map/scenario";
import { LocationPicker, type PickedLocation } from "../location/location-picker";
import { Icon } from "../ui/icon";
import { NetworkSimulator } from "../ui/network-simulator";
import ui from "../ui/ui.module.css";

const severityHints: Record<FloodSeverity, string> = {
  LOW: "น้ำขังต่ำกว่าข้อเท้า",
  MODERATE: "ประมาณระดับเข่า",
  HIGH: "ประมาณระดับเอว",
  CRITICAL: "สูงกว่าเอวหรือไหลแรง",
};

const observedOptions = [
  { minutes: 0, label: "ตอนนี้" },
  { minutes: 15, label: "ประมาณ 15 นาทีที่แล้ว" },
  { minutes: 30, label: "ประมาณ 30 นาทีที่แล้ว" },
  { minutes: 60, label: "ประมาณ 1 ชั่วโมงที่แล้ว" },
  { minutes: 120, label: "ประมาณ 2 ชั่วโมงที่แล้ว" },
];

type Phase = "edit" | "review" | "submitting" | "received" | "unconfirmed" | "failed";

export function ReportForm() {
  const store = useDemoStore();
  const [location, setLocation] = useState<PickedLocation | null>(null);
  const [severity, setSeverity] = useState<FloodSeverity | null>(null);
  const [roadStatus, setRoadStatus] = useState<RoadStatus>("UNKNOWN");
  const [observedMinutes, setObservedMinutes] = useState(0);
  const [description, setDescription] = useState("");
  const [draft, setDraft] = useState<CreateFloodReport | null>(null);
  const [phase, setPhase] = useState<Phase>("edit");
  const [network, setNetwork] = useState<NetworkMode>("normal");
  const [receipt, setReceipt] = useState<{ id: string; createdAt: number; replay: boolean } | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const missing = [!location && "ตำแหน่ง", !severity && "ระดับน้ำ"].filter(Boolean) as string[];

  function review() {
    if (missing.length > 0 || !location || !severity) {
      setShowErrors(true);
      return;
    }
    // Freeze the draft so a retry sends exactly the same body.
    setDraft({
      location,
      severity,
      roadStatus,
      observedAt: new Date(store.stamp() - observedMinutes * 60_000).toISOString(),
      description: description.trim() || undefined,
    });
    setPhase("review");
  }

  async function submit() {
    if (!draft) return;
    setPhase("submitting");
    const outcome = await store.submitFloodReport(draft, network);
    if (outcome.kind === "received") {
      setReceipt({ ...outcome.value, replay: outcome.replay });
      setPhase("received");
    } else {
      setPhase(outcome.kind === "unconfirmed" ? "unconfirmed" : "failed");
    }
  }

  function startOver() {
    setLocation(null);
    setSeverity(null);
    setRoadStatus("UNKNOWN");
    setObservedMinutes(0);
    setDescription("");
    setDraft(null);
    setReceipt(null);
    setShowErrors(false);
    setPhase("edit");
  }

  if (phase === "received" && receipt) {
    return (
      <section className={`${ui.panel} ${ui.stack}`} aria-labelledby="report-receipt" style={{ marginTop: 18 }}>
        <h2 id="report-receipt" className={ui.panelTitle}><Icon name="check" /> ระบบบันทึกรายงานแล้ว</h2>
        {receipt.replay && <p className={`${ui.notice} ${ui.noticeSuccess}`}><Icon name="info" size={17} /> พบรายงานเดิมจากการส่งครั้งก่อน ระบบไม่ได้สร้างซ้ำ</p>}
        <dl className={ui.kv}>
          <dt>เลขที่รายงาน</dt><dd className={ui.mono}>{receipt.id}</dd>
          <dt>บันทึกเมื่อ</dt><dd>{formatClock(receipt.createdAt)}</dd>
          <dt>สถานะ</dt><dd>รอเจ้าหน้าที่ตรวจสอบ</dd>
        </dl>
        <p className={ui.muted}>แผนที่สาธารณะแสดงตำแหน่งแบบปัดเศษประมาณ 100 ม. และไม่แสดงรายละเอียดที่คุณพิมพ์</p>
        <div className={ui.actionsBar}>
          <Link className={ui.btnPrimary} href="/"><Icon name="pin" size={18} /> ดูบนแผนที่</Link>
          <button type="button" className={ui.btn} onClick={startOver}><Icon name="plus" size={18} /> แจ้งจุดอื่น</button>
        </div>
      </section>
    );
  }

  if (phase !== "edit" && draft) {
    const busy = phase === "submitting";
    return (
      <section className={ui.stack} aria-labelledby="report-review">
        <div className={ui.panel}>
          <h2 id="report-review" className={ui.panelTitle}><Icon name="list" /> ตรวจทานก่อนส่ง</h2>
          <dl className={ui.kv}>
            <dt>ตำแหน่ง</dt><dd>{draft.location.latitude.toFixed(5)}, {draft.location.longitude.toFixed(5)}</dd>
            <dt>ระดับน้ำ</dt><dd>{levels[draft.severity].label} ({severityHints[draft.severity]})</dd>
            <dt>สภาพถนน</dt><dd>{roadLabels[draft.roadStatus]}</dd>
            <dt>เวลาที่พบ</dt><dd>{formatClock(Date.parse(draft.observedAt))}</dd>
            <dt>รายละเอียด</dt><dd>{draft.description ?? "—"}</dd>
          </dl>
        </div>
        <div role="status" aria-live="polite">
          {phase === "unconfirmed" && (
            <p className={`${ui.notice} ${ui.noticeWarn}`}>
              <Icon name="wifiOff" size={18} />
              <span><strong>ยังยืนยันไม่ได้ว่าบันทึกแล้ว</strong> การเชื่อมต่อขาดก่อนได้รับคำตอบ กดส่งซ้ำได้อย่างปลอดภัย ระบบจะไม่สร้างรายงานซ้ำ</span>
            </p>
          )}
          {phase === "failed" && (
            <p className={`${ui.notice} ${ui.noticeDanger}`}>
              <Icon name="warning" size={18} /> <span><strong>ยังไม่ได้บันทึก</strong> เซิร์ฟเวอร์ไม่พร้อม ข้อมูลยังอยู่ในหน้านี้ ลองส่งอีกครั้ง</span>
            </p>
          )}
        </div>
        <NetworkSimulator value={network} onChange={setNetwork} />
        <div className={ui.actionsBar}>
          <button type="button" className={ui.btn} disabled={busy} onClick={() => setPhase("edit")}><Icon name="back" size={18} /> แก้ไข</button>
          <button type="button" className={ui.btnPrimary} disabled={busy} onClick={submit}>
            {busy ? "กำลังส่ง…" : phase === "review" ? "ส่งรายงาน" : "ส่งซ้ำ"}
          </button>
        </div>
      </section>
    );
  }

  return (
    <form className={ui.stack} noValidate onSubmit={(event) => { event.preventDefault(); review(); }}>
      <section className={ui.panel} aria-labelledby="report-location">
        <h2 id="report-location" className={ui.panelTitle}><Icon name="pin" /> ตำแหน่งที่พบน้ำท่วม</h2>
        <LocationPicker value={location} onChange={setLocation} idPrefix="report" />
        {showErrors && !location && <p className={ui.error} role="alert">เลือกตำแหน่งก่อน</p>}
      </section>

      <section className={ui.panel}>
        <fieldset className={ui.fieldset}>
          <legend className={ui.panelTitle}><Icon name="water" /> ระดับน้ำที่เห็น</legend>
          <div className={ui.choices}>
            {severityOrder.map((key) => (
              <label key={key} className={ui.choice}>
                <input type="radio" name="severity" checked={severity === key} onChange={() => setSeverity(key)} />
                <span className={ui.choiceDot} style={{ background: levels[key].fill }} />
                <span>{levels[key].label}<br /><small className={ui.muted}>{severityHints[key]}</small></span>
              </label>
            ))}
          </div>
          <p className={ui.muted}>เป็นการประเมินด้วยสายตาของผู้แจ้ง ไม่ใช่ระดับเตือนภัยทางการ</p>
          {showErrors && !severity && <p className={ui.error} role="alert">เลือกระดับน้ำ</p>}
        </fieldset>
      </section>

      <section className={ui.panel}>
        <fieldset className={ui.fieldset}>
          <legend className={ui.panelTitle}><Icon name="road" /> สภาพถนน</legend>
          <div className={ui.choices}>
            {(["UNKNOWN", "PASSABLE", "IMPASSABLE"] as RoadStatus[]).map((key) => (
              <label key={key} className={ui.choice}>
                <input type="radio" name="road" checked={roadStatus === key} onChange={() => setRoadStatus(key)} />
                {{ UNKNOWN: "ไม่แน่ใจ", PASSABLE: "รถผ่านได้", IMPASSABLE: "ผ่านไม่ได้" }[key]}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className={`${ui.panel} ${ui.stack}`} style={{ marginTop: 0 }}>
        <label className={ui.field}>
          เวลาที่พบ
          <select className={ui.input} value={observedMinutes} onChange={(event) => setObservedMinutes(Number(event.target.value))}>
            {observedOptions.map((option) => <option key={option.minutes} value={option.minutes}>{option.label}</option>)}
          </select>
        </label>
        <label className={ui.field}>
          รายละเอียดเพิ่มเติม (ไม่บังคับ)
          <textarea className={ui.input} maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)}
            placeholder="เช่น น้ำท่วมครึ่งถนนฝั่งขาออก" />
          <small>{description.length}/500 · ส่งถึงเจ้าหน้าที่เท่านั้น ไม่แสดงบนแผนที่สาธารณะ อย่าใส่ชื่อหรือเบอร์โทร</small>
        </label>
      </section>

      {showErrors && missing.length > 0 && (
        <p className={`${ui.notice} ${ui.noticeDanger}`} role="alert"><Icon name="warning" size={17} /> ยังขาด: {missing.join(", ")}</p>
      )}
      <div className={ui.actionsBar}>
        <Link className={ui.btn} href="/"><Icon name="back" size={18} /> กลับแผนที่</Link>
        <button type="submit" className={ui.btnPrimary}>ตรวจทาน <Icon name="arrow" size={18} /></button>
      </div>
    </form>
  );
}
