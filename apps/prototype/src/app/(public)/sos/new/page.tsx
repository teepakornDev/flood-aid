import type { Metadata } from "next";
import { SosForm } from "../../../../features/sos/sos-form";
import { Icon } from "../../../../features/ui/icon";
import ui from "../../../../features/ui/ui.module.css";

export const metadata: Metadata = { title: "ขอความช่วยเหลือ" };

export default function NewSosPage() {
  return (
    <main className={ui.page}>
      <h1 className={ui.title}><span className={`${ui.titleIcon} ${ui.titleIconRed}`}><Icon name="sos" size={24} /></span> ขอความช่วยเหลือ (จำลอง)</h1>
      <p className={ui.lead}>ไม่ต้องเข้าสู่ระบบ ใช้เวลาประมาณ 1 นาที คำขอและตำแหน่งเห็นเฉพาะเจ้าหน้าที่ ไม่แสดงบนแผนที่สาธารณะ</p>
      <SosForm />
    </main>
  );
}
