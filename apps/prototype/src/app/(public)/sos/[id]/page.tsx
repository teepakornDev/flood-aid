import type { Metadata } from "next";
import { SosTracker } from "../../../../features/sos/sos-tracker";
import { Icon } from "../../../../features/ui/icon";
import ui from "../../../../features/ui/ui.module.css";

export const metadata: Metadata = { title: "ติดตามคำขอ SOS" };

export default async function TrackSosCasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className={ui.page}>
      <h1 className={ui.title}><span className={ui.titleIcon}><Icon name="list" size={24} /></span> ติดตามคำขอความช่วยเหลือ</h1>
      <p className={ui.lead}>เลขที่คำขอกรอกไว้ให้แล้ว ใส่รหัสติดตามส่วนตัวเพื่อดูสถานะ</p>
      <SosTracker initialId={id} />
    </main>
  );
}
