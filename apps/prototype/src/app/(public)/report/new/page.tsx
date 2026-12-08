import type { Metadata } from "next";
import { ReportForm } from "../../../../features/report/report-form";
import { Icon } from "../../../../features/ui/icon";
import ui from "../../../../features/ui/ui.module.css";

export const metadata: Metadata = { title: "แจ้งน้ำท่วม" };

export default function NewReportPage() {
  return (
    <main className={ui.page}>
      <h1 className={ui.title}><span className={ui.titleIcon}><Icon name="plus" size={24} /></span> แจ้งจุดน้ำท่วม</h1>
      <p className={ui.lead}>ไม่ต้องเข้าสู่ระบบ รายงานจะขึ้นแผนที่เป็น &quot;รอตรวจสอบ&quot; จนกว่าเจ้าหน้าที่จะยืนยัน ถ้าต้องการความช่วยเหลือ ให้ใช้หน้าขอความช่วยเหลือแทน</p>
      <ReportForm />
    </main>
  );
}
