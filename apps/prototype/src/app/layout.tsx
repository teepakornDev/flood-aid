import type { ReactNode } from "react";
import "./globals.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <body className="bg-slate-50 text-slate-950 antialiased">{children}</body>
    </html>
  );
}
