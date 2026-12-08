"use client";

import type { SosStatus } from "@floodaid/contracts";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatAge, formatClock } from "../demo/clock";
import { activeAssignment, canView, useDemoState, useDemoStore, type ActionResult } from "../demo/demo-store";
import {
  assignmentLabels, assistanceLabels, capabilityLabels, priorityLabels, RESCUER_TEAM_ID, statusLabels, teamStatusLabels, transitions,
  type Capability, type SosCase, type SosPriority,
} from "../demo/sos-data";
import { PointMap } from "../location/point-map";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";
import { distanceKm, isAged, PriorityBadge, StatusBadge } from "./case-parts";

const neededCapabilities: Record<SosCase["assistanceType"], Capability[]> = {
  EVACUATION: ["BOAT", "HIGH_CLEARANCE_TRUCK"],
  MEDICAL: ["MEDICAL", "FIRST_AID"],
  WATER: [],
  FOOD: [],
};

type Feedback = { tone: "success" | "danger"; text: string } | null;

export function CaseDetail({ caseId }: { caseId: string }) {
  const store = useDemoStore();
  const { cases, teams, role, now } = useDemoState();
  const live = cases.find((item) => item.id === caseId);
  // The screen works from the version it loaded, like a polled page; actions send that version.
  const [snapshot, setSnapshot] = useState<SosCase | undefined>(live);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [priority, setPriority] = useState<SosPriority | null>(null);
  const [triageReason, setTriageReason] = useState("");
  const [teamId, setTeamId] = useState<string | null>(null);
  const [assignReason, setAssignReason] = useState("");
  const [nextStatus, setNextStatus] = useState<SosStatus | "">("");
  const [statusReason, setStatusReason] = useState("");
  const [declineReason, setDeclineReason] = useState("");
  const extras = useMemo(() => teams.map((team) => ({ id: team.id, point: team.base, label: team.name })), [teams]);

  const shown = snapshot ?? live;
  if (!live || !shown || !canView(role, live)) {
    return (
      <div className={styles.denied}>
        <h1 className={ui.title}>ไม่พบเคส หรือไม่มีสิทธิ์เข้าถึง</h1>
        <p className={ui.muted}>ระบบตอบแบบเดียวกันทั้งสองกรณี เพื่อไม่บอกว่ามีเคสนี้อยู่หรือไม่ อาสาเห็นได้เฉพาะเคสที่มอบหมายให้ทีมตัวเอง</p>
        <Link className={ui.btn} href="/admin/sos"><Icon name="back" size={18} /> กลับคิว</Link>
      </div>
    );
  }

  const stale = live.version !== shown.version;
  const assignment = activeAssignment(shown);
  const assignedTeam = assignment && teams.find((team) => team.id === assignment.teamId);
  const isOpen = transitions[shown.status].length > 0;
  const mine = assignment?.teamId === RESCUER_TEAM_ID;
  const showContact = role === "COORDINATOR" || (mine && assignment?.status === "ACCEPTED");
  const point: [number, number] = [shown.location.longitude, shown.location.latitude];
  const manualStatuses = transitions[shown.status].filter((status) => status !== "TRIAGED" && status !== "ASSIGNED" &&
    (role === "COORDINATOR" || status !== "CANCELLED") &&
    (status !== "EN_ROUTE" || assignment?.status === "ACCEPTED"));

  function reload() {
    setSnapshot(store.getState().cases.find((item) => item.id === caseId));
  }

  function handle(result: ActionResult, success: string) {
    if (result.ok) {
      reload();
      setFeedback({ tone: "success", text: success });
      setPriority(null); setTriageReason(""); setTeamId(null); setAssignReason(""); setNextStatus(""); setStatusReason(""); setDeclineReason("");
    } else {
      if (result.code === "CONFLICT") reload();
      setFeedback({ tone: "danger", text: result.message });
    }
  }

  return (
    <>
      <Link className={ui.backLink} href="/admin/sos"><Icon name="back" size={16} /> คิว SOS</Link>
      <div className={ui.spread}>
        <h1 className={ui.title}>{assistanceLabels[shown.assistanceType]} · {shown.peopleCount} คน</h1>
        <div className={ui.row}><PriorityBadge priority={shown.priority} /><StatusBadge status={shown.status} /></div>
      </div>
      <p className={ui.muted}>
        เคส <span className={ui.mono}>{shown.id}</span> · ส่งเมื่อ {formatClock(shown.createdAt)} ({formatAge(shown.createdAt, now)})
        {isAged(shown, now) && <strong className={styles.aged}> · รอประเมินเกินเวลาที่กำหนด</strong>}
      </p>

      <div role="status" aria-live="polite">
        {stale && (
          <p className={`${ui.notice} ${ui.noticeWarn}`}>
            <Icon name="refresh" size={17} />
            <span>เคสนี้มีการอัปเดตหลังจากคุณเปิด <button type="button" className={ui.btnGhost} onClick={() => { reload(); setFeedback(null); }}>โหลดข้อมูลล่าสุด</button></span>
          </p>
        )}
        {feedback && (
          <p className={`${ui.notice} ${feedback.tone === "success" ? ui.noticeSuccess : ui.noticeDanger}`}>
            <Icon name={feedback.tone === "success" ? "check" : "warning"} size={17} /> {feedback.text}
          </p>
        )}
      </div>

      <div className={styles.twoPane}>
        <div className={ui.stack} style={{ marginTop: 0 }}>
          <section className={ui.panel} aria-labelledby="case-info">
            <h2 id="case-info" className={ui.panelTitle}><Icon name="lock" /> ข้อมูลส่วนตัวของผู้ขอ</h2>
            <dl className={ui.kv}>
              <dt>พื้นที่</dt><dd>{shown.place}</dd>
              <dt>พิกัด</dt><dd>{shown.location.latitude.toFixed(5)}, {shown.location.longitude.toFixed(5)}{shown.location.accuracyMeters !== undefined && ` (±${shown.location.accuracyMeters} ม.)`}</dd>
              <dt>รายละเอียด</dt><dd>{shown.description ?? "—"}</dd>
              <dt>ติดต่อกลับ</dt><dd>{showContact ? shown.contact ?? "—" : "แสดงหลังทีมตอบรับงาน"}</dd>
              <dt>ทีมหลัก</dt><dd>{assignedTeam ? `${assignedTeam.name} · ${assignmentLabels[assignment.status]}` : "ยังไม่มี"}</dd>
            </dl>
            <div style={{ marginTop: 12 }}>
              <PointMap point={point} extras={extras} tall label="ตำแหน่งผู้ขอความช่วยเหลือและฐานของทีม" />
            </div>
            <p className={ui.muted} style={{ marginTop: 8 }}>ป้ายสีเข้มคือฐานของทีม ไม่ใช่ตำแหน่งปัจจุบัน แผนที่ไม่ได้บอกเส้นทางที่ปลอดภัย</p>
          </section>

          <section className={ui.panel} aria-labelledby="case-history">
            <h2 id="case-history" className={ui.panelTitle}><Icon name="clock" /> ประวัติ (แก้ไขไม่ได้)</h2>
            <ol className={styles.history}>
              {shown.history.toReversed().map((item) => (
                <li key={item.id}>
                  <time>{formatClock(item.at)}</time>
                  <div>
                    <p>{item.summary}</p>
                    <small>{item.actor}{item.reason && ` · เหตุผล: ${item.reason}`}</small>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className={ui.stack} style={{ marginTop: 0 }}>
          {role === "COORDINATOR" && isOpen && (
            <form className={`${ui.panel} ${ui.stack}`} style={{ marginTop: 0 }} aria-labelledby="triage-title"
              onSubmit={(event) => { event.preventDefault(); if (priority) handle(store.triage(caseId, priority, triageReason, shown.version), "บันทึกการประเมินแล้ว"); }}>
              <h2 id="triage-title" className={ui.panelTitle} style={{ margin: 0 }}><Icon name="warning" /> ประเมินความสำคัญ</h2>
              <fieldset className={ui.fieldset}>
                <legend className={ui.muted}>ปัจจุบัน: {priorityLabels[shown.priority]}</legend>
                <div className={ui.choices} style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
                  {(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as SosPriority[]).map((key) => (
                    <label key={key} className={ui.choice}>
                      <input type="radio" name="priority" checked={priority === key} disabled={key === shown.priority} onChange={() => setPriority(key)} />
                      {priorityLabels[key]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className={ui.field}>
                เหตุผล (บันทึกในประวัติ)
                <input className={ui.input} value={triageReason} onChange={(event) => setTriageReason(event.target.value)} maxLength={200} />
              </label>
              <button type="submit" className={ui.btnPrimary} disabled={!priority || !triageReason.trim()}>บันทึกการประเมิน</button>
            </form>
          )}

          {role === "COORDINATOR" && (shown.status === "TRIAGED" || (shown.status === "ASSIGNED" && !assignment)) && (
            <form className={`${ui.panel} ${ui.stack}`} style={{ marginTop: 0 }} aria-labelledby="assign-title"
              onSubmit={(event) => { event.preventDefault(); if (teamId) handle(store.assign(caseId, teamId, assignReason, shown.version), "มอบหมายทีมแล้ว รอทีมตอบรับ"); }}>
              <h2 id="assign-title" className={ui.panelTitle} style={{ margin: 0 }}><Icon name="team" /> {shown.status === "ASSIGNED" ? "มอบหมายทีมใหม่" : "มอบหมายทีม"}</h2>
              <p className={ui.muted}>ระยะเป็นเส้นตรงจากฐานทีม ไม่ใช่ระยะเดินทางจริง และไม่ได้บอกว่าเส้นทางปลอดภัย</p>
              <ul className={styles.teamList}>
                {teams.map((team) => {
                  const missing = neededCapabilities[shown.assistanceType].length > 0 &&
                    !neededCapabilities[shown.assistanceType].some((cap) => team.capabilities.includes(cap));
                  return (
                    <li key={team.id}>
                      <label className={`${styles.team} ${styles.teamPick}`}>
                        <input type="radio" name="team" checked={teamId === team.id} disabled={team.status !== "AVAILABLE"} onChange={() => setTeamId(team.id)} />
                        <span style={{ display: "grid", gap: 3 }}>
                          <span className={styles.teamHead}>{team.name} <span className={ui.muted}>{teamStatusLabels[team.status]}</span></span>
                          <span className={ui.muted}>{team.capabilities.map((cap) => capabilityLabels[cap]).join(" · ")} · เส้นตรง ~{distanceKm(team.base, point).toFixed(1)} กม.</span>
                          {missing && <span className={styles.warnText}>ไม่มีอุปกรณ์ที่มักใช้กับงานประเภทนี้ ระบุเหตุผลถ้ายังเลือกทีมนี้</span>}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <label className={ui.field}>
                เหตุผลในการเลือกทีม
                <input className={ui.input} value={assignReason} onChange={(event) => setAssignReason(event.target.value)} maxLength={200} />
              </label>
              <button type="submit" className={ui.btnPrimary} disabled={!teamId || !assignReason.trim()}>มอบหมาย</button>
            </form>
          )}

          {role === "RESCUER" && mine && assignment?.status === "ASSIGNED" && (
            <section className={`${ui.panel} ${ui.stack}`} style={{ marginTop: 0 }} aria-labelledby="respond-title">
              <h2 id="respond-title" className={ui.panelTitle} style={{ margin: 0 }}><Icon name="team" /> ทีมของคุณได้รับมอบหมาย</h2>
              <button type="button" className={ui.btnPrimary} onClick={() => handle(store.respondToAssignment(caseId, true, "", shown.version), "ตอบรับงานแล้ว")}>
                <Icon name="check" size={18} /> ตอบรับงาน
              </button>
              <label className={ui.field}>
                เหตุผลถ้าปฏิเสธ
                <input className={ui.input} value={declineReason} onChange={(event) => setDeclineReason(event.target.value)} maxLength={200} placeholder="เช่น เรือเสีย ไม่มีกำลังพล" />
              </label>
              <button type="button" className={ui.btn} disabled={!declineReason.trim()}
                onClick={() => handle(store.respondToAssignment(caseId, false, declineReason, shown.version), "ปฏิเสธงานแล้ว ผู้ประสานงานจะมอบหมายทีมใหม่")}>
                ปฏิเสธงาน
              </button>
            </section>
          )}

          {manualStatuses.length > 0 && (role === "COORDINATOR" || (mine && assignment?.status === "ACCEPTED")) && (
            <form className={`${ui.panel} ${ui.stack}`} style={{ marginTop: 0 }} aria-labelledby="status-title"
              onSubmit={(event) => { event.preventDefault(); if (nextStatus) handle(store.changeStatus(caseId, nextStatus, statusReason, shown.version), `เปลี่ยนสถานะเป็น "${statusLabels[nextStatus]}" แล้ว`); }}>
              <h2 id="status-title" className={ui.panelTitle} style={{ margin: 0 }}><Icon name="arrow" /> อัปเดตสถานะ</h2>
              <fieldset className={ui.fieldset}>
                <legend className={ui.muted}>จาก &quot;{statusLabels[shown.status]}&quot; เปลี่ยนเป็น</legend>
                <div className={ui.choices}>
                  {manualStatuses.map((status) => (
                    <label key={status} className={ui.choice}>
                      <input type="radio" name="next-status" checked={nextStatus === status} onChange={() => setNextStatus(status)} />
                      {statusLabels[status]}
                    </label>
                  ))}
                </div>
              </fieldset>
              {nextStatus && nextStatus !== "EN_ROUTE" && (
                <label className={ui.field}>
                  เหตุผล (จำเป็น)
                  <input className={ui.input} value={statusReason} onChange={(event) => setStatusReason(event.target.value)} maxLength={200} />
                </label>
              )}
              {(nextStatus === "CANCELLED" || nextStatus === "UNABLE_TO_REACH") && (
                <p className={`${ui.notice} ${ui.noticeDanger}`}><Icon name="warning" size={17} /> ผู้ขอจะเห็นสถานะนี้ ระบุเหตุผลให้ชัดและติดตามทางช่องทางสำรองต่อ</p>
              )}
              <button type="submit" className={nextStatus === "CANCELLED" || nextStatus === "UNABLE_TO_REACH" ? ui.btnDanger : ui.btnPrimary}
                disabled={!nextStatus || (nextStatus !== "EN_ROUTE" && !statusReason.trim())}>
                ยืนยันการเปลี่ยนสถานะ
              </button>
            </form>
          )}

          {!isOpen && <p className={ui.panel}><Icon name="check" size={16} /> เคสปิดแล้ว ดูรายละเอียดได้จากประวัติ</p>}

          <details className={ui.panel}>
            <summary className={ui.simSummary}><Icon name="team" size={17} /> เครื่องมือจำลอง</summary>
            <p className={ui.muted} style={{ marginBlock: 8 }}>ทดลองกรณีผู้ประสานงานสองคนแก้ไขเคสเดียวกัน แล้วกดบันทึกด้านบน ระบบจะปฏิเสธและให้โหลดข้อมูลใหม่</p>
            <button type="button" className={ui.btn} onClick={() => store.simulateConcurrentEdit(caseId)}>จำลองผู้อื่นแก้ไขเคสนี้</button>
          </details>
        </div>
      </div>
    </>
  );
}
