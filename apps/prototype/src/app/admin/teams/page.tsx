import type { Metadata } from "next";
import { Teams } from "../../../features/admin/teams";

export const metadata: Metadata = { title: "ทีมกู้ภัย" };

export default function AdminTeamsPage() {
  return <Teams />;
}
