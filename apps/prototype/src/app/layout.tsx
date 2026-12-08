import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DemoProvider } from "../features/demo/demo-store";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ต้นแบบ FloodAid", template: "%s | ต้นแบบ FloodAid" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <body className="bg-slate-50 text-slate-950 antialiased">
        <DemoProvider>{children}</DemoProvider>
      </body>
    </html>
  );
}
