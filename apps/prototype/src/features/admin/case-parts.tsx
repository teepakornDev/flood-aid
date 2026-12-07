"use client";

import type { SosStatus } from "@floodaid/contracts";
import Link from "next/link";
import { elapsedMinutes, formatAge } from "../demo/clock";
import { activeAssignment } from "../demo/demo-store";
import {
  assignmentLabels, assistanceLabels, priorityLabels, priorityRank, statusLabels, statusTone, UNTRIAGED_ALERT_MINUTES,
  type SosCase, type SosPriority, type Team,
} from "../demo/sos-data";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";

const priorityTone: Record<SosPriority, string> = {
  UNASSESSED: "tone-amber", LOW: "tone-slate", MEDIUM: "tone-blue", HIGH: "tone-red", CRITICAL: "tone-red",
};

export function StatusBadge({ status }: { status: SosStatus }) {
  return <span className={`${ui.badge} ${ui[`tone-${statusTone[status]}`]}`}>{statusLabels[status]}</span>;
}

export function PriorityBadge({ priority }: { priority: SosPriority }) {
  return (
    <span className={`${ui.badge} ${ui[priorityTone[priority]]}`}>
      {priority === "CRITICAL" && "⚠ "}{priority === "UNASSESSED" ? priorityLabels[priority] : `ความสำคัญ${priorityLabels[priority]}`}
    </span>
  );
}

export function isAged(sosCase: SosCase, now: number) {
  return sosCase.status === "SUBMITTED" && elapsedMinutes(sosCase.createdAt, now) >= UNTRIAGED_ALERT_MINUTES;
}

/** Untriaged cases first (oldest first), then by priority, then oldest. */
export function queueOrder(a: SosCase, b: SosCase) {
  const untriaged = Number(b.status === "SUBMITTED") - Number(a.status === "SUBMITTED");
  if (untriaged) return untriaged;
  return priorityRank[a.priority] - priorityRank[b.priority] || a.createdAt - b.createdAt;
}

export function CaseRow({ sosCase, now, teams }: { sosCase: SosCase; now: number; teams: Team[] }) {
  const aged = isAged(sosCase, now);
  const assignment = activeAssignment(sosCase);
  const team = assignment && teams.find((item) => item.id === assignment.teamId);
  return (
    <li>
      <Link href={`/admin/sos/${sosCase.id}`} className={`${styles.caseRow} ${aged ? styles.caseRowAged : ""}`}>
        <span className={styles.badges}>
          <PriorityBadge priority={sosCase.priority} />
          <StatusBadge status={sosCase.status} />
        </span>
        <span className={styles.caseMain}>
          <strong>{assistanceLabels[sosCase.assistanceType]} · {sosCase.peopleCount} คน</strong>
          <span>{sosCase.place}{team ? ` · ${team.name} (${assignmentLabels[assignment.status]})` : ""}</span>
        </span>
        <span className={styles.caseMeta}>
          <span className={aged ? styles.aged : undefined}>{aged ? "รอประเมิน " : ""}{formatAge(sosCase.createdAt, now)}</span>
          <span className={ui.mono} style={{ fontSize: 11 }}>#{sosCase.id.slice(0, 8)}</span>
        </span>
      </Link>
    </li>
  );
}

export function distanceKm([lon1, lat1]: [number, number], [lon2, lat2]: [number, number]) {
  const rad = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}
