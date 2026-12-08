import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminShell } from "../../features/admin/admin-shell";

export const metadata: Metadata = { title: { default: "เจ้าหน้าที่", template: "%s | เจ้าหน้าที่ | ต้นแบบ FloodAid" } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
