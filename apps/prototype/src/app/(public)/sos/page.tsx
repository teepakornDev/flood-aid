import type { Metadata } from "next";
import { SosTracker } from "../../../features/sos/sos-tracker";
import { Icon } from "../../../features/ui/icon";
import ui from "../../../features/ui/ui.module.css";

export const metadata: Metadata = { title: "ติดตามคำขอ SOS" };

export default function TrackSosPage() {
  return (
    <main className={ui.page}>
      <h1 className={ui.title}><span className={ui.titleIcon}><Icon name="list" size={24} /></span> ติดตามคำขอความช่วยเหลือ</h1>
      <p className={ui.lead}>กรอกเลขที่คำขอและรหัสติดตามส่วนตัวที่ได้รับตอนส่งคำขอ</p>
      <SosTracker />
    </main>
  );
}
