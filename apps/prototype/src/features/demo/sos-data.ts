import type { SosAssistanceType, SosStatus } from "@floodaid/contracts";
import type { MapPoint } from "../flood-map/scenario";
import { minutesAgo } from "./clock";

export type SosPriority = "UNASSESSED" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type TeamStatus = "AVAILABLE" | "BUSY" | "OFFLINE";
export type AssignmentStatus = "ASSIGNED" | "ACCEPTED" | "DECLINED" | "COMPLETED" | "CANCELLED";
export type Capability = "BOAT" | "HIGH_CLEARANCE_TRUCK" | "FIRST_AID" | "MEDICAL";
export type DemoRole = "COORDINATOR" | "RESCUER";

export type Team = {
  id: string;
  name: string;
  status: TeamStatus;
  base: MapPoint;
  capabilities: Capability[];
  memberCount: number;
};

export type Assignment = {
  id: string;
  teamId: string;
  status: AssignmentStatus;
  assignedAt: number;
  updatedAt: number;
};

export type HistoryEntry = {
  id: string;
  at: number;
  actor: string;
  kind: "STATUS" | "PRIORITY" | "ASSIGNMENT";
  summary: string;
  reason?: string;
};

export type SosCase = {
  id: string;
  createdAt: number;
  updatedAt: number;
  status: SosStatus;
  priority: SosPriority;
  assistanceType: SosAssistanceType;
  peopleCount: number;
  description?: string;
  contact?: string;
  location: { latitude: number; longitude: number; accuracyMeters?: number };
  place: string;
  /** SHA-256 digest of the tracking credential; the credential itself is never stored. */
  tokenDigest: string;
  version: number;
  history: HistoryEntry[];
  assignments: Assignment[];
};

export const statusLabels: Record<SosStatus, string> = {
  SUBMITTED: "รับเข้าระบบแล้ว",
  TRIAGED: "ประเมินแล้ว",
  ASSIGNED: "มอบหมายทีมแล้ว",
  EN_ROUTE: "ทีมกำลังเดินทาง",
  RESOLVED: "ปิดเคส ช่วยเหลือแล้ว",
  CANCELLED: "ยกเลิก",
  UNABLE_TO_REACH: "เข้าถึงไม่ได้",
};

export const statusTone: Record<SosStatus, "blue" | "amber" | "teal" | "slate" | "red"> = {
  SUBMITTED: "amber",
  TRIAGED: "blue",
  ASSIGNED: "blue",
  EN_ROUTE: "teal",
  RESOLVED: "slate",
  CANCELLED: "slate",
  UNABLE_TO_REACH: "red",
};

export const priorityLabels: Record<SosPriority, string> = {
  UNASSESSED: "ยังไม่ประเมิน",
  LOW: "ต่ำ",
  MEDIUM: "กลาง",
  HIGH: "สูง",
  CRITICAL: "วิกฤต",
};

export const priorityRank: Record<SosPriority, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, UNASSESSED: 4 };

export const assistanceLabels: Record<SosAssistanceType, string> = {
  EVACUATION: "อพยพออกจากพื้นที่",
  MEDICAL: "ผู้ป่วยหรือบาดเจ็บ",
  WATER: "น้ำดื่ม",
  FOOD: "อาหาร",
};

export const teamStatusLabels: Record<TeamStatus, string> = { AVAILABLE: "พร้อม", BUSY: "ติดภารกิจ", OFFLINE: "ออฟไลน์" };

export const assignmentLabels: Record<AssignmentStatus, string> = {
  ASSIGNED: "รอทีมตอบรับ",
  ACCEPTED: "ทีมตอบรับแล้ว",
  DECLINED: "ทีมปฏิเสธ",
  COMPLETED: "เสร็จสิ้น",
  CANCELLED: "ยกเลิก",
};

export const capabilityLabels: Record<Capability, string> = {
  BOAT: "เรือ",
  HIGH_CLEARANCE_TRUCK: "รถยกสูง",
  FIRST_AID: "ปฐมพยาบาล",
  MEDICAL: "ทีมแพทย์",
};

/** Allowed state machine from docs/modules/sos/README.md. */
export const transitions: Record<SosStatus, SosStatus[]> = {
  SUBMITTED: ["TRIAGED", "CANCELLED"],
  TRIAGED: ["ASSIGNED", "CANCELLED"],
  ASSIGNED: ["EN_ROUTE", "CANCELLED"],
  EN_ROUTE: ["RESOLVED", "UNABLE_TO_REACH"],
  RESOLVED: [],
  CANCELLED: [],
  UNABLE_TO_REACH: [],
};

export const OPEN_STATUSES: SosStatus[] = ["SUBMITTED", "TRIAGED", "ASSIGNED", "EN_ROUTE"];
/** Operational threshold for highlighting untriaged cases; agree the real value with the partner. */
export const UNTRIAGED_ALERT_MINUTES = 15;

export const COORDINATOR_NAME = "ผู้ประสานงาน (สมมติ)";
export const RESCUER_TEAM_ID = "team-minburi";
export const RESCUER_NAME = "อาสาทีมเรือมีนบุรี (สมมติ)";

export const DEMO_TRACKING = [
  { id: "4d7c1f0e-5b2a-4c61-9a3e-1f2b6c7d8e01", token: "demo-track-lamlukka-7Qm2xV9pR4" },
  { id: "8a1e2b3c-4d5f-4a6b-8c7d-9e0f1a2b3c02", token: "demo-track-minburi-Kc83nWz1Ta" },
] as const;

export const seedTeams: Team[] = [
  { id: "team-lamlukka", name: "ทีมกู้ภัยลำลูกกา 1", status: "AVAILABLE", base: [100.772, 13.952], capabilities: ["BOAT", "FIRST_AID"], memberCount: 5 },
  { id: "team-minburi", name: "ทีมเรือมีนบุรี", status: "BUSY", base: [100.741, 13.808], capabilities: ["BOAT"], memberCount: 4 },
  { id: "team-thanyaburi", name: "ทีมอาสาธัญบุรี", status: "AVAILABLE", base: [100.731, 14.031], capabilities: ["HIGH_CLEARANCE_TRUCK", "FIRST_AID"], memberCount: 6 },
  { id: "team-nongchok", name: "ทีมกู้ชีพหนองจอก", status: "OFFLINE", base: [100.862, 13.846], capabilities: ["MEDICAL", "HIGH_CLEARANCE_TRUCK"], memberCount: 3 },
];

let seq = 0;
const entry = (minutes: number, actor: string, kind: HistoryEntry["kind"], summary: string, reason?: string): HistoryEntry => ({
  id: `seed-h${++seq}`, at: minutesAgo(minutes), actor, kind, summary, reason,
});
const intake = (minutes: number) => entry(minutes, "ระบบ", "STATUS", "รับคำขอเข้าระบบ", "INTAKE_RECEIVED");

export const seedCases: SosCase[] = [
  {
    id: DEMO_TRACKING[0].id, createdAt: minutesAgo(22), updatedAt: minutesAgo(22), status: "SUBMITTED", priority: "UNASSESSED",
    assistanceType: "EVACUATION", peopleCount: 4, place: "ลำลูกกา คลอง 7",
    description: "น้ำสูงถึงชั้นล่าง มีผู้สูงอายุ 1 คน (ข้อมูลสมมติ)", contact: "080-000-0001 (สมมติ)",
    location: { latitude: 13.9437, longitude: 100.7891, accuracyMeters: 18 },
    tokenDigest: "0723a96bf4cfb241289f775000c0226e035bece72e93ba13c6767d1703901a51",
    version: 1, history: [intake(22)], assignments: [],
  },
  {
    id: DEMO_TRACKING[1].id, createdAt: minutesAgo(48), updatedAt: minutesAgo(30), status: "ASSIGNED", priority: "HIGH",
    assistanceType: "MEDICAL", peopleCount: 2, place: "ตลาดมีนบุรี",
    description: "ผู้ป่วยติดเตียง ต้องการเคลื่อนย้าย (ข้อมูลสมมติ)", contact: "080-000-0002 (สมมติ)",
    location: { latitude: 13.8162, longitude: 100.7368, accuracyMeters: 30 },
    tokenDigest: "1499be0367f3db30f0a15f9a4ae78092967f0ea803e9b167327a5eee685c7142",
    version: 4,
    history: [
      intake(48),
      entry(42, COORDINATOR_NAME, "PRIORITY", "ลำดับความสำคัญ: ยังไม่ประเมิน → สูง", "ผู้ป่วยติดเตียง"),
      entry(42, COORDINATOR_NAME, "STATUS", "สถานะ: รับเข้าระบบแล้ว → ประเมินแล้ว"),
      entry(35, COORDINATOR_NAME, "ASSIGNMENT", "มอบหมาย ทีมเรือมีนบุรี", "ทีมมีเรือ อยู่ใกล้ฐาน"),
      entry(30, RESCUER_NAME, "ASSIGNMENT", "ทีมเรือมีนบุรี ตอบรับงาน"),
    ],
    assignments: [{ id: "seed-a1", teamId: "team-minburi", status: "ACCEPTED", assignedAt: minutesAgo(35), updatedAt: minutesAgo(30) }],
  },
  {
    id: "c3b4d5e6-f7a8-4b9c-8d0e-1f2a3b4c5d03", createdAt: minutesAgo(35), updatedAt: minutesAgo(26), status: "TRIAGED", priority: "MEDIUM",
    assistanceType: "FOOD", peopleCount: 6, place: "ซอยสายไหม 56",
    description: "ติดอยู่ในบ้านสองวัน อาหารใกล้หมด (ข้อมูลสมมติ)",
    location: { latitude: 13.9228, longitude: 100.6772, accuracyMeters: 40 },
    tokenDigest: "seed-unknown-digest-3", version: 3,
    history: [
      intake(35),
      entry(26, COORDINATOR_NAME, "PRIORITY", "ลำดับความสำคัญ: ยังไม่ประเมิน → กลาง", "ไม่มีผู้บาดเจ็บ ยังปลอดภัยในบ้าน"),
      entry(26, COORDINATOR_NAME, "STATUS", "สถานะ: รับเข้าระบบแล้ว → ประเมินแล้ว"),
    ],
    assignments: [],
  },
  {
    id: "d4e5f6a7-b8c9-4d0e-9f1a-2b3c4d5e6f04", createdAt: minutesAgo(6), updatedAt: minutesAgo(6), status: "SUBMITTED", priority: "UNASSESSED",
    assistanceType: "WATER", peopleCount: 3, place: "ถนนเลียบคลองสิบสอง",
    location: { latitude: 13.8611, longitude: 100.8852 },
    tokenDigest: "seed-unknown-digest-4", version: 1, history: [intake(6)], assignments: [],
  },
  {
    id: "e5f6a7b8-c9d0-4e1f-8a2b-3c4d5e6f7a05", createdAt: minutesAgo(17), updatedAt: minutesAgo(17), status: "SUBMITTED", priority: "UNASSESSED",
    assistanceType: "MEDICAL", peopleCount: 1, place: "รังสิต–นครนายก คลอง 6",
    description: "เด็กมีไข้สูง (ข้อมูลสมมติ)", contact: "080-000-0005 (สมมติ)",
    location: { latitude: 14.0549, longitude: 100.7236, accuracyMeters: 22 },
    tokenDigest: "seed-unknown-digest-5", version: 1, history: [intake(17)], assignments: [],
  },
  {
    id: "f6a7b8c9-d0e1-4f2a-9b3c-4d5e6f7a8b06", createdAt: minutesAgo(190), updatedAt: minutesAgo(95), status: "RESOLVED", priority: "LOW",
    assistanceType: "EVACUATION", peopleCount: 5, place: "ตลาดวังน้อย",
    location: { latitude: 14.2262, longitude: 100.7149, accuracyMeters: 35 },
    tokenDigest: "seed-unknown-digest-6", version: 7,
    history: [
      intake(190),
      entry(180, COORDINATOR_NAME, "PRIORITY", "ลำดับความสำคัญ: ยังไม่ประเมิน → ต่ำ", "ผู้ใหญ่ทั้งหมด เดินได้"),
      entry(180, COORDINATOR_NAME, "STATUS", "สถานะ: รับเข้าระบบแล้ว → ประเมินแล้ว"),
      entry(170, COORDINATOR_NAME, "ASSIGNMENT", "มอบหมาย ทีมอาสาธัญบุรี", "มีรถยกสูง"),
      entry(165, "อาสาทีมธัญบุรี (สมมติ)", "ASSIGNMENT", "ทีมอาสาธัญบุรี ตอบรับงาน"),
      entry(150, "อาสาทีมธัญบุรี (สมมติ)", "STATUS", "สถานะ: มอบหมายทีมแล้ว → ทีมกำลังเดินทาง"),
      entry(95, "อาสาทีมธัญบุรี (สมมติ)", "STATUS", "สถานะ: ทีมกำลังเดินทาง → ปิดเคส ช่วยเหลือแล้ว", "พาออกมาที่จุดพักพิงแล้ว"),
    ],
    assignments: [{ id: "seed-a2", teamId: "team-thanyaburi", status: "COMPLETED", assignedAt: minutesAgo(170), updatedAt: minutesAgo(95) }],
  },
];
