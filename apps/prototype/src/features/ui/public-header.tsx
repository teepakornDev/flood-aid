"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icon";
import styles from "./ui.module.css";

const links: { href: string; label: string; icon: IconName; match: (path: string) => boolean }[] = [
  { href: "/", label: "แผนที่น้ำท่วม", icon: "pin", match: (path) => path === "/" },
  { href: "/report/new", label: "แจ้งน้ำท่วม", icon: "plus", match: (path) => path.startsWith("/report") },
  { href: "/sos/new", label: "ขอความช่วยเหลือ", icon: "sos", match: (path) => path === "/sos/new" },
  { href: "/sos", label: "ติดตาม SOS", icon: "list", match: (path) => path.startsWith("/sos") && path !== "/sos/new" },
];

export function PublicHeader() {
  const pathname = usePathname();
  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link className={styles.brand} href="/">
          <span className={styles.brandMark}><Icon name="brand" size={24} /></span>
          <span>FloodAid <small>THAILAND</small></span>
        </Link>
        <nav className={styles.nav} aria-label="เมนูหลัก">
          {links.map(({ href, label, icon, match }) => (
            <Link key={href} href={href} aria-current={match(pathname) ? "page" : undefined}>
              <Icon name={icon} size={16} /> {label}
            </Link>
          ))}
        </nav>
        <div className={styles.headerEnd}>
          <Link className={styles.staffLink} href="/admin">
            <Icon name="lock" size={16} /> <span>สำหรับเจ้าหน้าที่</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <PublicHeader />
      {children}
    </div>
  );
}

export function EmergencyNotice() {
  return (
    <aside className={`${styles.notice} ${styles.noticeWarn}`} aria-label="ข้อมูลสำหรับเหตุฉุกเฉินจริง">
      <Icon name="warning" size={18} />
      <div>
        <strong>ต้นแบบนี้ไม่มีเจ้าหน้าที่รับเรื่อง</strong> ใช้ข้อมูลสมมติเท่านั้น หากเป็นเหตุจริงในประเทศไทย ติดต่อ
        <div className={styles.emergencyLinks}>
          <a href="tel:1784"><Icon name="phone" size={15} /> แจ้งสาธารณภัย 1784</a>
          <a href="tel:1669"><Icon name="phone" size={15} /> ฉุกเฉินทางการแพทย์ 1669</a>
        </div>
      </div>
    </aside>
  );
}
