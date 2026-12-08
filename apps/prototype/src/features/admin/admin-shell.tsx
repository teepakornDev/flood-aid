"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { formatClock } from "../demo/clock";
import { useDemoState, useDemoStore } from "../demo/demo-store";
import { COORDINATOR_NAME, RESCUER_NAME, type DemoRole } from "../demo/sos-data";
import { Icon, type IconName } from "../ui/icon";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";

const links: { href: string; label: string; icon: IconName; exact?: boolean }[] = [
  { href: "/admin", label: "ภาพรวม", icon: "dashboard", exact: true },
  { href: "/admin/sos", label: "คิว SOS", icon: "sos" },
  { href: "/admin/teams", label: "ทีมกู้ภัย", icon: "team" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const store = useDemoStore();
  const { role, cases, now } = useDemoState();
  const untriaged = role === "COORDINATOR" ? cases.filter((item) => item.status === "SUBMITTED").length : 0;

  return (
    <div className={ui.shell}>
      <header className={ui.header}>
        <div className={ui.headerInner}>
          <Link className={ui.brand} href="/admin">
            <span className={`${ui.brandMark} ${ui.staffMark}`}><Icon name="shield" size={22} /></span>
            <span>FloodAid <small>STAFF · DEMO</small></span>
          </Link>
          <div className={ui.headerEnd}>
            <div className={styles.roleBar}>
              <label>
                <Icon name="user" size={16} /> มุมมอง
                <select value={role} onChange={(event) => store.setRole(event.target.value as DemoRole)} aria-label="สลับบทบาทจำลอง">
                  <option value="COORDINATOR">ผู้ประสานงาน</option>
                  <option value="RESCUER">อาสาทีมเรือมีนบุรี</option>
                </select>
              </label>
            </div>
            <Link className={ui.staffLink} href="/"><Icon name="pin" size={16} /> <span>หน้าสาธารณะ</span></Link>
          </div>
        </div>
      </header>
      <div className={styles.layout}>
        <nav className={styles.side} aria-label="เมนูเจ้าหน้าที่">
          {links.map(({ href, label, icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                <Icon name={icon} size={17} /> {label}
                {href === "/admin/sos" && untriaged > 0 && <span className={styles.count} aria-label={`${untriaged} เคสรอประเมิน`}>{untriaged}</span>}
              </Link>
            );
          })}
        </nav>
        <div className={styles.content}>
          <p className={`${ui.notice} ${ui.noticeWarn}`}>
            <Icon name="lock" size={17} />
            <span>
              <strong>โหมดสาธิต ไม่มีการเข้าสู่ระบบจริง</strong> ใช้ข้อมูลสมมติ บทบาทสลับได้เพื่อทดลอง ระบบจริงตรวจสิทธิ์ทุกครั้งที่เซิร์ฟเวอร์
              · ใช้งานในชื่อ {role === "COORDINATOR" ? COORDINATOR_NAME : RESCUER_NAME}
            </span>
          </p>
          <p className={styles.refresh}>
            <span><Icon name="refresh" size={14} /> ข้อมูล ณ <strong>{formatClock(now)}</strong> รีเฟรชทุก 20 วินาทีขณะเปิดหน้า</span>
            <span>การรีเฟรชหน้าจอไม่ใช่ระบบแจ้งเตือน ต้องมีเจ้าหน้าที่เฝ้าคิวตามตารางเวร</span>
          </p>
          {children}
        </div>
      </div>
    </div>
  );
}
