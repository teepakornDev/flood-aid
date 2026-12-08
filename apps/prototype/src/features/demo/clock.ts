// The prototype runs on a fixed scenario clock so server and client renders agree.
export const SCENARIO_START = Date.parse("2026-11-18T07:20:00Z");

const MINUTE = 60_000;

export function minutesAgo(minutes: number) {
  return SCENARIO_START - minutes * MINUTE;
}

export function elapsedMinutes(from: number, to: number) {
  return Math.max(0, Math.floor((to - from) / MINUTE));
}

export function formatAge(at: number, now: number) {
  const minutes = elapsedMinutes(at, now);
  if (minutes < 1) return "เมื่อสักครู่";
  if (minutes < 60) return `${minutes} นาทีที่แล้ว`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ชั่วโมงที่แล้ว`;
  return `${Math.floor(hours / 24)} วันที่แล้ว`;
}

/** Bangkok wall-clock time (UTC+7) without relying on locale data. */
export function formatClock(at: number) {
  const local = new Date(at + 7 * 60 * MINUTE);
  const hours = String(local.getUTCHours()).padStart(2, "0");
  const minutes = String(local.getUTCMinutes()).padStart(2, "0");
  return `${hours}.${minutes} น.`;
}
