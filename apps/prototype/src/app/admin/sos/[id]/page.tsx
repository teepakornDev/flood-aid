import type { Metadata } from "next";
import { CaseDetail } from "../../../../features/admin/case-detail";

export const metadata: Metadata = { title: "รายละเอียดเคส" };

export default async function AdminSosCasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CaseDetail key={id} caseId={id} />;
}
