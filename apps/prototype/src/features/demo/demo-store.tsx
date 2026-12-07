"use client";

import type { CreateFloodReport, CreateSosRequest, SosPrivateStatus, SosStatus } from "@floodaid/contracts";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { areaForPoint, sampleReports, type SampleReport } from "../flood-map/scenario";
import { formatClock, SCENARIO_START } from "./clock";
import {
  COORDINATOR_NAME, OPEN_STATUSES, priorityLabels, RESCUER_NAME, RESCUER_TEAM_ID, seedCases, seedTeams,
  statusLabels, transitions, type DemoRole, type HistoryEntry, type SosCase, type SosPriority, type Team,
} from "./sos-data";

/** How the simulated network behaves for one submission. */
export type NetworkMode = "normal" | "lost-response" | "server-down";

export type SubmitOutcome<T> =
  | { kind: "received"; value: T; replay: boolean }
  | { kind: "unconfirmed" }
  | { kind: "failed" }
  | { kind: "conflict" };

export type ActionResult = { ok: true } | { ok: false; code: "CONFLICT" | "INVALID" | "FORBIDDEN"; message: string };

export type DemoState = {
  now: number;
  role: DemoRole;
  reports: SampleReport[];
  cases: SosCase[];
  teams: Team[];
  lastReportId: string | null;
};

const LATENCY_MS = 900;
const encoder = new TextEncoder();

function base64url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomCredential() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Mirrors the API: tracking credential = HMAC-SHA256(idempotency key, case ID), so an exact retry can recover it. */
async function deriveTrackingToken(idempotencyKey: string, caseId: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(idempotencyKey), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(`floodaid-sos-tracking-v1:${caseId}`));
  return base64url(new Uint8Array(signature));
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const id = () => crypto.randomUUID();

export function canView(role: DemoRole, sosCase: SosCase) {
  return role === "COORDINATOR" || sosCase.assignments.some((assignment) => assignment.teamId === RESCUER_TEAM_ID);
}

export function activeAssignment(sosCase: SosCase) {
  return sosCase.assignments.find((assignment) => assignment.status === "ASSIGNED" || assignment.status === "ACCEPTED");
}

export class DemoStore {
  private state: DemoState = {
    now: SCENARIO_START,
    role: "COORDINATOR",
    reports: sampleReports,
    cases: seedCases,
    teams: seedTeams,
    lastReportId: null,
  };
  private listeners = new Set<() => void>();
  private startedAt = Date.now();
  private sosKeys = new Map<string, { caseId: string; requestHash: string }>();
  private reportFingerprints = new Map<string, string>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  getState = () => this.state;

  private set(patch: Partial<DemoState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener());
  }

  /** Scenario time: the fixed start plus real time elapsed since the page loaded. */
  stamp() {
    return SCENARIO_START + (Date.now() - this.startedAt);
  }

  tick() {
    this.set({ now: this.stamp() });
  }

  setRole(role: DemoRole) {
    this.set({ role });
  }

  async submitFloodReport(input: CreateFloodReport, network: NetworkMode): Promise<SubmitOutcome<{ id: string; createdAt: number }>> {
    await wait(LATENCY_MS);
    if (network === "server-down") return { kind: "failed" };
    const { latitude, longitude } = input.location;
    const fingerprint = JSON.stringify([
      latitude.toFixed(6), longitude.toFixed(6), input.observedAt, input.severity, input.roadStatus, input.description?.trim() ?? "",
    ]);
    const existing = this.reportFingerprints.get(fingerprint);
    let reportId = existing;
    if (!reportId) {
      reportId = id();
      const point: [number, number] = [Number(longitude.toFixed(3)), Number(latitude.toFixed(3))];
      const report: SampleReport = {
        id: reportId,
        title: `รายงานจากชุมชน ${formatClock(Date.parse(input.observedAt))}`,
        area: areaForPoint(point),
        point,
        severity: input.severity,
        roadStatus: input.roadStatus,
        observedAt: Date.parse(input.observedAt),
        verified: false,
        submittedHere: true,
      };
      this.reportFingerprints.set(fingerprint, reportId);
      this.set({ reports: [report, ...this.state.reports], lastReportId: reportId });
    }
    if (network === "lost-response") return { kind: "unconfirmed" };
    return { kind: "received", value: { id: reportId, createdAt: this.stamp() }, replay: Boolean(existing) };
  }

  async submitSos(request: CreateSosRequest, idempotencyKey: string, network: NetworkMode):
    Promise<SubmitOutcome<{ id: string; createdAt: number; trackingToken: string }>> {
    await wait(LATENCY_MS);
    if (network === "server-down") return { kind: "failed" };
    const keyDigest = await sha256(`sos:${idempotencyKey}`);
    const requestHash = await sha256(JSON.stringify({
      ...request,
      description: request.description?.trim() || undefined,
      contact: request.contact?.trim() || undefined,
    }));
    const reservation = this.sosKeys.get(keyDigest);
    if (reservation && reservation.requestHash !== requestHash) return { kind: "conflict" };

    let caseId = reservation?.caseId;
    if (!caseId) {
      caseId = id();
      const createdAt = this.stamp();
      const trackingToken = await deriveTrackingToken(idempotencyKey, caseId);
      const sosCase: SosCase = {
        id: caseId, createdAt, updatedAt: createdAt, status: "SUBMITTED", priority: "UNASSESSED",
        assistanceType: request.assistanceType, peopleCount: request.peopleCount,
        description: request.description?.trim() || undefined, contact: request.contact?.trim() || undefined,
        location: request.location, place: "ตำแหน่งที่ผู้แจ้งระบุ",
        tokenDigest: await sha256(trackingToken), version: 1,
        history: [{ id: id(), at: createdAt, actor: "ระบบ", kind: "STATUS", summary: "รับคำขอเข้าระบบ", reason: "INTAKE_RECEIVED" }],
        assignments: [],
      };
      // Case, initial history and key reservation commit together.
      this.sosKeys.set(keyDigest, { caseId, requestHash });
      this.set({ cases: [sosCase, ...this.state.cases] });
    }
    if (network === "lost-response") return { kind: "unconfirmed" };
    const sosCase = this.state.cases.find((item) => item.id === caseId)!;
    return {
      kind: "received",
      replay: Boolean(reservation),
      value: { id: caseId, createdAt: sosCase.createdAt, trackingToken: await deriveTrackingToken(idempotencyKey, caseId) },
    };
  }

  /** Resident view: only the minimal projection, and the same "not found" for a wrong ID or credential. */
  async trackSos(caseId: string, token: string): Promise<SosPrivateStatus | null> {
    await wait(LATENCY_MS / 2);
    const sosCase = this.state.cases.find((item) => item.id === caseId.trim());
    if (!sosCase || sosCase.tokenDigest !== await sha256(token.trim())) return null;
    return {
      id: sosCase.id,
      status: sosCase.status,
      createdAt: new Date(sosCase.createdAt).toISOString(),
      updatedAt: new Date(sosCase.updatedAt).toISOString(),
    };
  }

  private mutate(caseId: string, expectedVersion: number, change: (sosCase: SosCase, at: number) => ActionResult | SosCase): ActionResult {
    const sosCase = this.state.cases.find((item) => item.id === caseId);
    if (!sosCase || !canView(this.state.role, sosCase)) return { ok: false, code: "FORBIDDEN", message: "ไม่พบเคสหรือไม่มีสิทธิ์" };
    if (sosCase.version !== expectedVersion) {
      return { ok: false, code: "CONFLICT", message: "เคสนี้ถูกแก้ไขโดยผู้อื่นแล้ว ระบบโหลดข้อมูลล่าสุดให้ ตรวจสอบก่อนทำรายการอีกครั้ง" };
    }
    const at = this.stamp();
    const result = change(sosCase, at);
    if ("ok" in result) return result;
    this.set({ cases: this.state.cases.map((item) => item.id === caseId ? { ...result, version: sosCase.version + 1, updatedAt: at } : item) });
    return { ok: true };
  }

  private actor() {
    return this.state.role === "COORDINATOR" ? COORDINATOR_NAME : RESCUER_NAME;
  }

  private statusEntry(at: number, from: SosStatus, to: SosStatus, reason?: string): HistoryEntry {
    return { id: id(), at, actor: this.actor(), kind: "STATUS", summary: `สถานะ: ${statusLabels[from]} → ${statusLabels[to]}`, reason };
  }

  triage(caseId: string, priority: SosPriority, reason: string, expectedVersion: number) {
    return this.mutate(caseId, expectedVersion, (sosCase, at) => {
      if (this.state.role !== "COORDINATOR") return { ok: false, code: "FORBIDDEN", message: "เฉพาะผู้ประสานงานหรือผู้ดูแล" };
      if (priority === "UNASSESSED" || priority === sosCase.priority) return { ok: false, code: "INVALID", message: "เลือกลำดับความสำคัญใหม่" };
      if (!reason.trim()) return { ok: false, code: "INVALID", message: "ต้องระบุเหตุผล" };
      if (!OPEN_STATUSES.includes(sosCase.status)) return { ok: false, code: "INVALID", message: "เคสปิดแล้ว" };
      const history: HistoryEntry[] = [{
        id: id(), at, actor: this.actor(), kind: "PRIORITY",
        summary: `ลำดับความสำคัญ: ${priorityLabels[sosCase.priority]} → ${priorityLabels[priority]}`, reason: reason.trim(),
      }];
      const status = sosCase.status === "SUBMITTED" ? "TRIAGED" : sosCase.status;
      if (status !== sosCase.status) history.push(this.statusEntry(at, sosCase.status, status));
      return { ...sosCase, priority, status, history: [...sosCase.history, ...history] };
    });
  }

  changeStatus(caseId: string, to: SosStatus, reason: string, expectedVersion: number) {
    let freedTeam: string | undefined;
    const result = this.mutate(caseId, expectedVersion, (sosCase, at) => {
      if (!transitions[sosCase.status].includes(to) || to === "TRIAGED" || to === "ASSIGNED") {
        return { ok: false, code: "INVALID", message: `เปลี่ยนจาก "${statusLabels[sosCase.status]}" เป็น "${statusLabels[to]}" ไม่ได้` };
      }
      const assignment = activeAssignment(sosCase);
      if (this.state.role === "RESCUER" && (to === "CANCELLED" || assignment?.teamId !== RESCUER_TEAM_ID || assignment.status !== "ACCEPTED")) {
        return { ok: false, code: "FORBIDDEN", message: "ทีมต้องตอบรับงานนี้ก่อน และยกเลิกเคสได้เฉพาะผู้ประสานงาน" };
      }
      if (to === "EN_ROUTE" && assignment?.status !== "ACCEPTED") return { ok: false, code: "INVALID", message: "ทีมยังไม่ตอบรับงาน" };
      if (to !== "EN_ROUTE" && !reason.trim()) return { ok: false, code: "INVALID", message: "ต้องระบุเหตุผล" };
      const closing = to === "RESOLVED" || to === "CANCELLED" || to === "UNABLE_TO_REACH";
      if (closing && assignment) freedTeam = assignment.teamId;
      return {
        ...sosCase,
        status: to,
        assignments: closing ? sosCase.assignments.map((item) => item === assignment
          ? { ...item, status: to === "RESOLVED" ? "COMPLETED" : "CANCELLED", updatedAt: at } : item) : sosCase.assignments,
        history: [...sosCase.history, this.statusEntry(at, sosCase.status, to, reason.trim() || undefined)],
      };
    });
    if (result.ok && freedTeam) this.setTeamStatus(freedTeam, "AVAILABLE");
    return result;
  }

  assign(caseId: string, teamId: string, reason: string, expectedVersion: number) {
    const team = this.state.teams.find((item) => item.id === teamId);
    const result = this.mutate(caseId, expectedVersion, (sosCase, at) => {
      if (this.state.role !== "COORDINATOR") return { ok: false, code: "FORBIDDEN", message: "เฉพาะผู้ประสานงานหรือผู้ดูแล" };
      if (!team || team.status !== "AVAILABLE") return { ok: false, code: "INVALID", message: "ทีมนี้ไม่พร้อมรับงาน" };
      if (activeAssignment(sosCase)) return { ok: false, code: "INVALID", message: "เคสนี้มีทีมหลักที่ยังทำงานอยู่ ยกเลิกหรือรอทีมปฏิเสธก่อน" };
      // Reassignment after a decline keeps the case ASSIGNED; first assignment moves TRIAGED → ASSIGNED.
      if (sosCase.status !== "TRIAGED" && sosCase.status !== "ASSIGNED") {
        return { ok: false, code: "INVALID", message: "ต้องประเมินเคสก่อนมอบหมายทีม" };
      }
      if (!reason.trim()) return { ok: false, code: "INVALID", message: "ต้องระบุเหตุผลในการเลือกทีม" };
      const history: HistoryEntry[] = [{ id: id(), at, actor: this.actor(), kind: "ASSIGNMENT", summary: `มอบหมาย ${team.name}`, reason: reason.trim() }];
      if (sosCase.status === "TRIAGED") history.push(this.statusEntry(at, "TRIAGED", "ASSIGNED"));
      return {
        ...sosCase,
        status: "ASSIGNED",
        assignments: [...sosCase.assignments, { id: id(), teamId, status: "ASSIGNED", assignedAt: at, updatedAt: at }],
        history: [...sosCase.history, ...history],
      };
    });
    if (result.ok) this.setTeamStatus(teamId, "BUSY");
    return result;
  }

  respondToAssignment(caseId: string, accept: boolean, reason: string, expectedVersion: number) {
    const result = this.mutate(caseId, expectedVersion, (sosCase, at) => {
      const assignment = activeAssignment(sosCase);
      if (this.state.role !== "RESCUER" || assignment?.teamId !== RESCUER_TEAM_ID || assignment.status !== "ASSIGNED") {
        return { ok: false, code: "FORBIDDEN", message: "ไม่มีงานที่รอทีมของคุณตอบรับ" };
      }
      if (!accept && !reason.trim()) return { ok: false, code: "INVALID", message: "ต้องระบุเหตุผลที่ปฏิเสธ" };
      const team = this.state.teams.find((item) => item.id === assignment.teamId)!;
      return {
        ...sosCase,
        assignments: sosCase.assignments.map((item) => item === assignment ? { ...item, status: accept ? "ACCEPTED" : "DECLINED", updatedAt: at } : item),
        history: [...sosCase.history, {
          id: id(), at, actor: this.actor(), kind: "ASSIGNMENT",
          summary: `${team.name} ${accept ? "ตอบรับงาน" : "ปฏิเสธงาน รอผู้ประสานงานมอบหมายใหม่"}`, reason: reason.trim() || undefined,
        }],
      };
    });
    if (result.ok && !accept) this.setTeamStatus(RESCUER_TEAM_ID, "AVAILABLE");
    return result;
  }

  updateTeamStatus(teamId: string, status: "AVAILABLE" | "OFFLINE"): ActionResult {
    const team = this.state.teams.find((item) => item.id === teamId);
    if (!team) return { ok: false, code: "FORBIDDEN", message: "ไม่พบทีม" };
    if (this.state.role === "RESCUER" && teamId !== RESCUER_TEAM_ID) return { ok: false, code: "FORBIDDEN", message: "แก้ได้เฉพาะทีมของตัวเอง" };
    if (team.status === "BUSY") return { ok: false, code: "INVALID", message: "ทีมมีงานที่ยังไม่ปิด" };
    this.setTeamStatus(teamId, status);
    return { ok: true };
  }

  /** Demonstrates optimistic concurrency: another coordinator edits the case after this screen loaded it. */
  simulateConcurrentEdit(caseId: string) {
    const at = this.stamp();
    this.set({
      cases: this.state.cases.map((item) => item.id === caseId ? {
        ...item, version: item.version + 1, updatedAt: at,
        history: [...item.history, { id: id(), at, actor: "ผู้ประสานงานอีกคน (สมมติ)", kind: "PRIORITY", summary: "เพิ่มบันทึกการประเมิน", reason: "โทรยืนยันตำแหน่งกับเพื่อนบ้าน" }],
      } : item),
    });
  }

  private setTeamStatus(teamId: string, status: Team["status"]) {
    this.set({ teams: this.state.teams.map((team) => team.id === teamId ? { ...team, status } : team) });
  }
}

const StoreContext = createContext<DemoStore | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => new DemoStore());
  useEffect(() => {
    store.tick();
    const timer = setInterval(() => { if (document.visibilityState === "visible") store.tick(); }, 20_000);
    return () => clearInterval(timer);
  }, [store]);
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useDemoStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("DemoProvider is missing");
  return store;
}

export function useDemoState() {
  const store = useDemoStore();
  return useSyncExternalStore(store.subscribe, store.getState, store.getState);
}

