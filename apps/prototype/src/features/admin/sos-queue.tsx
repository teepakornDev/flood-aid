"use client";

import type { SosAssistanceType, SosStatus } from "@floodaid/contracts";
import { useMemo, useState } from "react";
import { canView, useDemoState } from "../demo/demo-store";
import { assistanceLabels, OPEN_STATUSES, priorityLabels, statusLabels, type SosPriority } from "../demo/sos-data";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";
import { CaseRow, queueOrder } from "./case-parts";

type StatusFilter = "OPEN" | "ALL" | SosStatus;

export function SosQueue() {
  const { cases, teams, now, role } = useDemoState();
  const [status, setStatus] = useState<StatusFilter>("OPEN");
  const [type, setType] = useState<SosAssistanceType | "ALL">("ALL");
  const [priority, setPriority] = useState<SosPriority | "ALL">("ALL");

  const list = useMemo(() => cases
    .filter((item) => canView(role, item))
    .filter((item) => status === "ALL" || (status === "OPEN" ? OPEN_STATUSES.includes(item.status) : item.status === status))
    .filter((item) => type === "ALL" || item.assistanceType === type)
    .filter((item) => priority === "ALL" || item.priority === priority)
    .toSorted(queueOrder), [cases, role, status, type, priority]);

  return (
    <>
      <h1 className={ui.title}>คิวคำขอ SOS</h1>
      <p className={ui.muted}>
        {role === "COORDINATOR" ? "เรียงเคสที่รอประเมินนานที่สุดขึ้นก่อน แล้วตามลำดับความสำคัญ" : "แสดงเฉพาะเคสที่มอบหมายให้ทีมของคุณ"}
      </p>
      <section className={`${ui.panel} ${styles.filters}`} aria-label="ตัวกรองคิว">
        <label>
          สถานะ
          <select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)}>
            <option value="OPEN">ยังเปิดอยู่</option>
            <option value="ALL">ทั้งหมด</option>
            {(Object.keys(statusLabels) as SosStatus[]).map((key) => <option key={key} value={key}>{statusLabels[key]}</option>)}
          </select>
        </label>
        <label>
          ประเภท
          <select value={type} onChange={(event) => setType(event.target.value as SosAssistanceType | "ALL")}>
            <option value="ALL">ทุกประเภท</option>
            {(Object.keys(assistanceLabels) as SosAssistanceType[]).map((key) => <option key={key} value={key}>{assistanceLabels[key]}</option>)}
          </select>
        </label>
        <label>
          ความสำคัญ
          <select value={priority} onChange={(event) => setPriority(event.target.value as SosPriority | "ALL")}>
            <option value="ALL">ทุกระดับ</option>
            {(Object.keys(priorityLabels) as SosPriority[]).map((key) => <option key={key} value={key}>{priorityLabels[key]}</option>)}
          </select>
        </label>
        <span className={ui.muted} role="status">{list.length} เคส</span>
      </section>
      {list.length === 0 ? (
        <p className={ui.panel}><Icon name="check" size={16} /> ไม่มีเคสตามตัวกรองนี้</p>
      ) : (
        <ul className={styles.caseList}>
          {list.map((item) => <CaseRow key={item.id} sosCase={item} now={now} teams={teams} />)}
        </ul>
      )}
    </>
  );
}
