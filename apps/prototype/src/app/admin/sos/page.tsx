import type { Metadata } from "next";
import { SosQueue } from "../../../features/admin/sos-queue";

export const metadata: Metadata = { title: "คิว SOS" };

export default function AdminSosPage() {
  return <SosQueue />;
}
