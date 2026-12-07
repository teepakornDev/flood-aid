"use client";

import type { SosPrivateStatus, SosStatus } from "@floodaid/contracts";
import { useState } from "react";
import { formatAge, formatClock } from "../demo/clock";
import { useDemoState, useDemoStore } from "../demo/demo-store";
import { DEMO_TRACKING, statusLabels } from "../demo/sos-data";
import { Icon } from "../ui/icon";
import { EmergencyNotice } from "../ui/public-header";
import ui from "../ui/ui.module.css";

const path: SosStatus[] = ["SUBMITTED", "TRIAGED", "ASSIGNED", "EN_ROUTE", "RESOLVED"];

const residentText: Record<SosStatus, string> = {
  SUBMITTED: "ระบบบันทึกคำขอแล้ว รอผู้ประสานงานประเมิน ยังไม่มีทีมได้รับมอบหมาย",
  TRIAGED: "ผู้ประสานงานประเมินแล้ว กำลังหาทีมที่เหมาะสม",
  ASSIGNED: "มอบหมายทีมแล้ว รอทีมออกเดินทาง",
  EN_ROUTE: "ทีมกำลังเดินทาง เวลาถึงขึ้นกับสภาพเส้นทางและน้ำ",
  RESOLVED: "เจ้าหน้าที่ปิดเคสว่าช่วยเหลือแล้ว",
  CANCELLED: "เคสถูกยกเลิก หากยังต้องการความช่วยเหลือ ส่งคำขอใหม่หรือโทร 1784",
  UNABLE_TO_REACH: "ทีมเข้าถึงตำแหน่งไม่ได้ โปรดโทร 1784 หรือ 1669 ทันที",
};

function StatusTrack({ status }: { status: SosStatus }) {
  const stopped = status === "CANCELLED" || status === "UNABLE_TO_REACH";
  const index = path.indexOf(status);
  const steps = stopped ? [...path.slice(0, status === "UNABLE_TO_REACH" ? 4 : 1), status] : path;
  return (
    <ol className={ui.track} aria-label="ความคืบหน้า">
      {steps.map((step, i) => {
        const state = stopped
          ? (i === steps.length - 1 ? "stopped" : "done")
          : (i < index ? "done" : i === index ? (status === "RESOLVED" ? "done" : "current") : "todo");
        return (
          <li key={step} data-state={state} aria-current={state === "current" ? "step" : undefined}>
            <span className={ui.trackDot}>{state === "done" && <Icon name="check" size={14} />}</span>
            <span>{statusLabels[step]}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function SosTracker({ initialId = "" }: { initialId?: string }) {
  const store = useDemoStore();
  const { now } = useDemoState();
  const [caseId, setCaseId] = useState(initialId);
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SosPrivateStatus | "not-found" | null>(null);
  const [checkedAt, setCheckedAt] = useState<number | null>(null);

  async function check() {
    if (!caseId.trim() || !token.trim()) {
      setResult("not-found");
      return;
    }
    setBusy(true);
    const status = await store.trackSos(caseId, token);
    setResult(status ?? "not-found");
    setCheckedAt(store.stamp());
    setBusy(false);
  }

  return (
    <div className={ui.stack}>
      <form className={`${ui.panel} ${ui.stack}`} style={{ marginTop: 0 }} onSubmit={(event) => { event.preventDefault(); void check(); }}>
        <label className={ui.field}>
          เลขที่คำขอ
          <input className={`${ui.input} ${ui.mono}`} value={caseId} onChange={(event) => setCaseId(event.target.value)} autoComplete="off" spellCheck={false} />
        </label>
        <label className={ui.field}>
          รหัสติดตามส่วนตัว
          <div className={ui.row} style={{ flexWrap: "nowrap" }}>
            <input className={`${ui.input} ${ui.mono}`} type={showToken ? "text" : "password"} value={token}
              onChange={(event) => setToken(event.target.value)} autoComplete="off" spellCheck={false} />
            <button type="button" className={ui.btn} onClick={() => setShowToken(!showToken)} aria-pressed={showToken}>
              {showToken ? "ซ่อน" : "แสดง"}
            </button>
          </div>
          <small>รหัสนี้ไม่ถูกใส่ในลิงก์หรือบันทึกไว้ในเครื่อง</small>
        </label>
        <div className={ui.actionsBar}>
          <button type="button" className={ui.btnGhost} onClick={() => { setCaseId(DEMO_TRACKING[1].id); setToken(DEMO_TRACKING[1].token); }}>
            ใช้คำขอตัวอย่าง
          </button>
          <button type="submit" className={ui.btnPrimary} disabled={busy}>
            <Icon name="refresh" size={18} /> {busy ? "กำลังตรวจสอบ…" : result && result !== "not-found" ? "ตรวจสอบอีกครั้ง" : "ดูสถานะ"}
          </button>
        </div>
      </form>

      <div role="status" aria-live="polite">
        {result === "not-found" && (
          <p className={`${ui.notice} ${ui.noticeDanger}`}>
            <Icon name="warning" size={17} /> ไม่พบคำขอ หรือรหัสติดตามไม่ถูกต้อง ตรวจสอบทั้งสองช่องอีกครั้ง
          </p>
        )}
        {result && result !== "not-found" && (
          <section className={`${ui.panel} ${ui.stack}`} style={{ marginTop: 0 }} aria-labelledby="sos-status">
            <div className={ui.spread}>
              <h2 id="sos-status" className={ui.panelTitle} style={{ margin: 0 }}><Icon name="list" /> {statusLabels[result.status]}</h2>
              {checkedAt && <span className={ui.muted}>ตรวจสอบเมื่อ {formatClock(checkedAt)}</span>}
            </div>
            <p>{residentText[result.status]}</p>
            <StatusTrack status={result.status} />
            <dl className={ui.kv}>
              <dt>ส่งคำขอเมื่อ</dt><dd>{formatClock(Date.parse(result.createdAt))} ({formatAge(Date.parse(result.createdAt), now)})</dd>
              <dt>อัปเดตล่าสุด</dt><dd>{formatClock(Date.parse(result.updatedAt))}</dd>
            </dl>
            <p className={ui.muted}>หน้านี้แสดงเฉพาะสถานะที่เซิร์ฟเวอร์ยืนยันแล้ว ไม่แสดงตำแหน่งทีม กด &quot;ตรวจสอบอีกครั้ง&quot; เพื่อดูข้อมูลล่าสุด</p>
          </section>
        )}
      </div>
      <EmergencyNotice />
    </div>
  );
}
