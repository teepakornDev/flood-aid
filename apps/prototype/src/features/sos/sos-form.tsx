"use client";

import type { CreateSosRequest, SosAssistanceType } from "@floodaid/contracts";
import Link from "next/link";
import { useState } from "react";
import { formatClock } from "../demo/clock";
import { randomCredential, useDemoStore, type NetworkMode } from "../demo/demo-store";
import { assistanceLabels } from "../demo/sos-data";
import { LocationPicker, type PickedLocation } from "../location/location-picker";
import { Icon, type IconName } from "../ui/icon";
import { NetworkSimulator } from "../ui/network-simulator";
import { EmergencyNotice } from "../ui/public-header";
import ui from "../ui/ui.module.css";
import { CopyButton } from "./copy-button";

const typeIcons: Record<SosAssistanceType, IconName> = { EVACUATION: "home", MEDICAL: "plus", WATER: "water", FOOD: "list" };
const stepNames = ["ความช่วยเหลือ", "ตำแหน่ง", "รายละเอียด", "ตรวจทานและส่ง"];

type Phase = "submitting" | "received" | "unconfirmed" | "failed" | "conflict" | null;

export function SosForm() {
  const store = useDemoStore();
  const [step, setStep] = useState(0);
  const [type, setType] = useState<SosAssistanceType | null>(null);
  const [location, setLocation] = useState<PickedLocation | null>(null);
  const [people, setPeople] = useState(1);
  const [description, setDescription] = useState("");
  const [contact, setContact] = useState("");
  const [network, setNetwork] = useState<NetworkMode>("normal");
  const [phase, setPhase] = useState<Phase>(null);
  // Generated on the first send and reused for every retry of this draft. Kept in memory only.
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ id: string; createdAt: number; trackingToken: string; replay: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const request: CreateSosRequest | null = type && location ? {
    location, assistanceType: type, peopleCount: people,
    description: description.trim() || undefined, contact: contact.trim() || undefined,
  } : null;

  function next() {
    if (step === 0 && !type) return setError("เลือกประเภทความช่วยเหลือ");
    if (step === 1 && !location) return setError("ระบุตำแหน่งด้วย GPS ปักหมุด หรือกรอกพิกัด");
    if (step === 2 && (people < 1 || people > 1000)) return setError("จำนวนคนต้องอยู่ระหว่าง 1 ถึง 1,000");
    setError(null);
    setStep(step + 1);
  }

  async function send(key = idempotencyKey ?? randomCredential()) {
    if (!request) return;
    setIdempotencyKey(key);
    setPhase("submitting");
    const outcome = await store.submitSos(request, key, network);
    if (outcome.kind === "received") {
      setReceipt({ ...outcome.value, replay: outcome.replay });
      setPhase("received");
    } else {
      setPhase(outcome.kind);
    }
  }

  if (phase === "received" && receipt) {
    return (
      <section className={ui.stack} aria-labelledby="sos-receipt">
        <div className={`${ui.panel} ${ui.stack}`} style={{ marginTop: 0 }}>
          <h2 id="sos-receipt" className={ui.panelTitle}><Icon name="check" /> ระบบบันทึกคำขอแล้ว</h2>
          {receipt.replay && <p className={`${ui.notice} ${ui.noticeSuccess}`}><Icon name="info" size={17} /> พบคำขอเดิมจากการส่งครั้งก่อน ระบบไม่ได้สร้างคำขอซ้ำ</p>}
          <p className={`${ui.notice} ${ui.noticeWarn}`}>
            <Icon name="info" size={17} />
            <span><strong>&quot;บันทึกแล้ว&quot; ไม่ได้แปลว่ามีทีมออกช่วยแล้ว</strong> ติดตามสถานะได้ด้วยรหัสด้านล่าง หากอันตรายเพิ่มขึ้นให้โทร 1784 หรือ 1669</span>
          </p>
          <div className={ui.secret}>
            <div className={ui.secretRow}><strong>เลขที่คำขอ</strong><CopyButton value={receipt.id} label="คัดลอกเลขที่คำขอ" /></div>
            <span className={ui.mono}>{receipt.id}</span>
          </div>
          <div className={ui.secret}>
            <div className={ui.secretRow}><strong><Icon name="lock" size={15} /> รหัสติดตามส่วนตัว</strong><CopyButton value={receipt.trackingToken} label="คัดลอกรหัสติดตาม" /></div>
            <span className={ui.mono}>{receipt.trackingToken}</span>
            <small className={ui.muted}>ใช้ดูสถานะคำขอนี้เท่านั้น อย่าส่งต่อหรือโพสต์ ถ้าปิดหน้านี้แล้วจะเรียกดูรหัสอีกไม่ได้</small>
          </div>
          <p className={ui.muted}>บันทึกเมื่อ {formatClock(receipt.createdAt)}</p>
          <div className={ui.actionsBar}>
            <Link className={ui.btnPrimary} href={`/sos/${receipt.id}`}>ไปหน้าติดตามสถานะ <Icon name="arrow" size={18} /></Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className={ui.stack}>
      <ol className={ui.steps} style={{ "--count": stepNames.length } as React.CSSProperties} aria-label="ขั้นตอน">
        {stepNames.map((name, index) => (
          <li key={name} data-state={index < step ? "done" : index === step ? "current" : "todo"} aria-current={index === step ? "step" : undefined}>
            {index + 1}. {name}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <fieldset className={`${ui.panel} ${ui.fieldset}`}>
          <legend className={ui.panelTitle}>ต้องการความช่วยเหลือแบบไหน</legend>
          <div className={ui.choices}>
            {(Object.keys(assistanceLabels) as SosAssistanceType[]).map((key) => (
              <label key={key} className={ui.choice}>
                <input type="radio" name="assistance" checked={type === key} onChange={() => { setType(key); setError(null); }} />
                <Icon name={typeIcons[key]} size={20} /> {assistanceLabels[key]}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {step === 1 && (
        <section className={ui.panel} aria-labelledby="sos-location">
          <h2 id="sos-location" className={ui.panelTitle}><Icon name="pin" /> ตำแหน่งที่ต้องการความช่วยเหลือ</h2>
          <LocationPicker value={location} onChange={(value) => { setLocation(value); setError(null); }} idPrefix="sos" />
          <p className={ui.muted} style={{ marginTop: 8 }}><Icon name="lock" size={13} /> ตำแหน่งนี้เห็นเฉพาะเจ้าหน้าที่ที่มีสิทธิ์ ไม่แสดงบนแผนที่สาธารณะ</p>
        </section>
      )}

      {step === 2 && (
        <section className={`${ui.panel} ${ui.stack}`} style={{ marginTop: 0 }} aria-labelledby="sos-details">
          <h2 id="sos-details" className={ui.panelTitle}><Icon name="user" /> รายละเอียด</h2>
          <div className={ui.field}>
            <span id="people-label">จำนวนคนที่ต้องการความช่วยเหลือ</span>
            <div className={ui.stepper}>
              <button type="button" className={ui.btn} aria-label="ลดจำนวน" onClick={() => setPeople(Math.max(1, people - 1))}>−</button>
              <input className={ui.input} aria-labelledby="people-label" inputMode="numeric" value={people}
                onChange={(event) => setPeople(Number(event.target.value.replace(/\D/g, "")) || 0)} />
              <button type="button" className={ui.btn} aria-label="เพิ่มจำนวน" onClick={() => setPeople(Math.min(1000, people + 1))}>+</button>
            </div>
          </div>
          <label className={ui.field}>
            สิ่งที่ทีมควรรู้ (ไม่บังคับ)
            <textarea className={ui.input} maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)}
              placeholder="เช่น มีผู้สูงอายุ เดินไม่ได้ น้ำถึงชั้นสอง" />
            <small>{description.length}/500 · ใช้ข้อมูลสมมติในการทดสอบ</small>
          </label>
          <label className={ui.field}>
            ช่องทางติดต่อกลับ (ไม่บังคับ)
            <input className={ui.input} maxLength={120} value={contact} onChange={(event) => setContact(event.target.value)}
              placeholder="เบอร์โทรสมมติ" autoComplete="off" />
            <small>ข้อมูลนี้จะถูกเข้ารหัส และเห็นเฉพาะเจ้าหน้าที่ที่ได้รับมอบหมาย</small>
          </label>
        </section>
      )}

      {step === 3 && request && (
        <section className={ui.stack} style={{ marginTop: 0 }} aria-labelledby="sos-review">
          <div className={ui.panel}>
            <h2 id="sos-review" className={ui.panelTitle}><Icon name="list" /> ตรวจทานก่อนส่ง</h2>
            <dl className={ui.kv}>
              <dt>ความช่วยเหลือ</dt><dd>{assistanceLabels[request.assistanceType]}</dd>
              <dt>ตำแหน่ง</dt><dd>{request.location.latitude.toFixed(5)}, {request.location.longitude.toFixed(5)}</dd>
              <dt>จำนวนคน</dt><dd>{request.peopleCount} คน</dd>
              <dt>รายละเอียด</dt><dd>{request.description ?? "—"}</dd>
              <dt>ติดต่อกลับ</dt><dd>{request.contact ?? "—"}</dd>
            </dl>
          </div>
          <div role="status" aria-live="polite">
            {phase === "unconfirmed" && (
              <div className={`${ui.notice} ${ui.noticeWarn}`}>
                <Icon name="wifiOff" size={18} />
                <span>
                  <strong>ยังไม่ยืนยัน: อย่าถือว่าส่งสำเร็จ</strong> การเชื่อมต่อขาดก่อนได้รับคำตอบ คำขออาจถูกบันทึกหรือไม่ก็ได้
                  กด &quot;ส่งซ้ำ&quot; ด้วยข้อมูลเดิม ระบบจะคืนคำขอเดิมโดยไม่สร้างซ้ำ อย่าปิดหน้านี้ ถ้ายังส่งไม่ได้ให้โทร 1784 หรือ 1669
                </span>
              </div>
            )}
            {phase === "failed" && (
              <p className={`${ui.notice} ${ui.noticeDanger}`}>
                <Icon name="warning" size={18} /> <span><strong>ยังไม่ได้ส่ง</strong> เซิร์ฟเวอร์ไม่พร้อม ลองส่งอีกครั้ง หรือติดต่อ 1784 / 1669</span>
              </p>
            )}
            {phase === "conflict" && (
              <div className={`${ui.notice} ${ui.noticeDanger}`}>
                <Icon name="warning" size={18} />
                <span>
                  <strong>ข้อมูลไม่ตรงกับการส่งครั้งก่อน</strong> คุณแก้ไขหลังจากส่งไปแล้ว ระบบจึงไม่รับเป็นการส่งซ้ำ (409)
                  ย้อนกลับไปใช้ข้อมูลเดิม หรือส่งเป็นคำขอใหม่ ซึ่งอาจซ้ำกับคำขอแรกถ้าคำขอแรกถูกบันทึกแล้ว
                  <br /><button type="button" className={ui.btnGhost} onClick={() => send(randomCredential())}>ส่งเป็นคำขอใหม่</button>
                </span>
              </div>
            )}
          </div>
          <NetworkSimulator value={network} onChange={setNetwork} />
        </section>
      )}

      {error && <p className={`${ui.notice} ${ui.noticeDanger}`} role="alert"><Icon name="warning" size={17} /> {error}</p>}

      <div className={ui.actionsBar}>
        {step > 0
          ? <button type="button" className={ui.btn} disabled={phase === "submitting"} onClick={() => { setError(null); setStep(step - 1); }}><Icon name="back" size={18} /> ย้อนกลับ</button>
          : <Link className={ui.btn} href="/"><Icon name="back" size={18} /> กลับ</Link>}
        {step < 3
          ? <button type="button" className={ui.btnPrimary} onClick={next}>ถัดไป <Icon name="arrow" size={18} /></button>
          : <button type="button" className={ui.btnDanger} disabled={phase === "submitting"} onClick={() => send()}>
              <Icon name="sos" size={18} /> {phase === "submitting" ? "กำลังส่ง…" : phase ? "ส่งซ้ำ" : "ส่งคำขอความช่วยเหลือ"}
            </button>}
      </div>
      <EmergencyNotice />
    </div>
  );
}
