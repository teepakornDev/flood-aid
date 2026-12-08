"use client";

import { useState } from "react";
import { useDemoState, useDemoStore } from "../demo/demo-store";
import { capabilityLabels, RESCUER_TEAM_ID, teamStatusLabels } from "../demo/sos-data";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";

export function Teams() {
  const store = useDemoStore();
  const { teams, role } = useDemoState();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <>
      <h1 className={ui.title}>ทีมกู้ภัย</h1>
      <p className={ui.muted}>ทีมที่ติดภารกิจจะกลับมาพร้อมเมื่อเคสปิด ความสามารถเป็นข้อมูลที่ทีมแจ้ง ไม่ได้ตรวจสอบความพร้อมของอุปกรณ์</p>
      {message && <p className={`${ui.notice} ${ui.noticeDanger}`} role="alert"><Icon name="warning" size={17} /> {message}</p>}
      <ul className={styles.teamList}>
        {teams.map((team) => {
          const editable = team.status !== "BUSY" && (role === "COORDINATOR" || team.id === RESCUER_TEAM_ID);
          return (
            <li key={team.id} className={styles.team}>
              <div className={styles.teamHead}>
                <span>{team.name}{team.id === RESCUER_TEAM_ID && role === "RESCUER" && " (ทีมของคุณ)"}</span>
                <span className={`${ui.badge} ${ui[team.status === "AVAILABLE" ? "tone-teal" : team.status === "BUSY" ? "tone-blue" : "tone-slate"]}`}>
                  {teamStatusLabels[team.status]}
                </span>
              </div>
              <span className={ui.muted}>{team.capabilities.map((cap) => capabilityLabels[cap]).join(" · ")} · สมาชิก {team.memberCount} คน</span>
              {editable && (
                <div className={ui.row}>
                  <button type="button" className={ui.btn} onClick={() => {
                    const result = store.updateTeamStatus(team.id, team.status === "AVAILABLE" ? "OFFLINE" : "AVAILABLE");
                    setMessage(result.ok ? null : result.message);
                  }}>
                    {team.status === "AVAILABLE" ? "ตั้งเป็นออฟไลน์" : "ตั้งเป็นพร้อมรับงาน"}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
