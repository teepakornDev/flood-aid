import type { ReactNode } from "react";
import { PublicShell } from "../../features/ui/public-header";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
