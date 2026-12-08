"use client";

import Link from "next/link";
import { canView, useDemoState } from "../demo/demo-store";
import { capabilityLabels, OPEN_STATUSES, RESCUER_TEAM_ID, teamStatusLabels, UNTRIAGED_ALERT_MINUTES } from "../demo/sos-data";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";
import { CaseRow, isAged, queueOrder } from "./case-parts";

export function Dashboard() {
  const { cases, teams, now, role } = useDemoState();
  const visible = cases.filter((item) => canView(role, item));
  const open = visible.filter((item) => OPEN_STATUSES.includes(item.status));
  const untriaged = open.filter((item) => item.status === "SUBMITTED");
  const aged = untriaged.filter((item) => isAged(item, now));
  const inProgress = open.filter((item) => item.status === "ASSIGNED" || item.status === "EN_ROUTE");
  const myTeam = teams.find((team) => team.id === RESCUER_TEAM_ID)!;

  return (
    <>
      <h1 className={ui.title}>{role === "COORDINATOR" ? "ภาพรวมการประสานงาน" : `งานของ${myTeam.name}`}</h1>
      <dl className={styles.statGrid}>
        <div className={styles.stat}><dt>เคสที่ยังเปิด</dt><dd>{open.length}</dd></div>
        <div className={styles.stat}><dt>รอประเมิน</dt><dd>{untriaged.length}</dd></div>
        <div className={`${styles.stat} ${aged.length ? styles.statAlert : ""}`}>
          <dt>รอเกิน {UNTRIAGED_ALERT_MINUTES} นาที</dt><dd>{aged.length}</dd>
        </div>
        <div className={styles.stat}><dt>มีทีมดูแลอยู่</dt><dd>{inProgress.length}</dd></div>
      </dl>

      <div className={styles.twoPane}>
        <section className={ui.panel} aria-labelledby="oldest-title">
          <div className={ui.spread}>
            <h2 id="oldest-title" className={ui.panelTitle} style={{ margin: 0 }}><Icon name="clock" /> {role === "COORDINATOR" ? "รอประเมินนานที่สุด" : "งานที่ได้รับมอบหมาย"}</h2>
            <Link className={ui.btnGhost} href="/admin/sos">ดูคิวทั้งหมด <Icon name="arrow" size={16} /></Link>
          </div>
          {(role === "COORDINATOR" ? untriaged : open).length === 0
            ? <p className={ui.muted} style={{ marginTop: 10 }}>ไม่มีเคสที่ต้องดำเนินการ</p>
            : (
              <ul className={styles.caseList} style={{ marginTop: 10 }}>
                {(role === "COORDINATOR" ? untriaged : open).toSorted(queueOrder).slice(0, 5)
                  .map((item) => <CaseRow key={item.id} sosCase={item} now={now} teams={teams} />)}
              </ul>
            )}
        </section>

        <section className={ui.panel} aria-labelledby="teams-title">
          <div className={ui.spread}>
            <h2 id="teams-title" className={ui.panelTitle} style={{ margin: 0 }}><Icon name="team" /> ความพร้อมของทีม</h2>
            <Link className={ui.btnGhost} href="/admin/teams">จัดการ <Icon name="arrow" size={16} /></Link>
          </div>
          <ul className={styles.teamList} style={{ marginTop: 10 }}>
            {teams.map((team) => (
              <li key={team.id} className={styles.team}>
                <div className={styles.teamHead}>
                  {team.name}
                  <span className={`${ui.badge} ${ui[team.status === "AVAILABLE" ? "tone-teal" : team.status === "BUSY" ? "tone-blue" : "tone-slate"]}`}>
                    {teamStatusLabels[team.status]}
                  </span>
                </div>
                <span className={ui.muted}>{team.capabilities.map((cap) => capabilityLabels[cap]).join(" · ")} · {team.memberCount} คน</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <p className={`${ui.notice}`}>
        <Icon name="info" size={17} />
        <span>ก่อนเปิดใช้จริงต้องมีหน่วยงานพันธมิตรที่มีเจ้าหน้าที่ประจำ ช่องทางยกระดับเหตุ และการแจ้งเตือนเมื่อเคสค้างเกินเวลาที่ตกลงกัน</span>
      </p>
    </>
  );
}
