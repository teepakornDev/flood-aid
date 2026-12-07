import type { Metadata } from "next";
import { FloodMapPrototype } from "../features/flood-map/flood-map-prototype";

export const metadata: Metadata = {
  title: "ต้นแบบแผนที่น้ำท่วม | FloodAid",
  description: "ทดลองสำรวจแผนที่น้ำท่วม FloodAid ด้วยข้อมูลจำลอง",
  robots: { index: false, follow: false },
};

export default function FloodMapPrototypePage() {
  const webUrl = new URL(process.env.NEXT_PUBLIC_FLOODAID_WEB_URL || "http://localhost:3000");
  if (webUrl.protocol !== "http:" && webUrl.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_FLOODAID_WEB_URL must be an HTTP or HTTPS origin");
  }

  return <FloodMapPrototype webOrigin={webUrl.origin} />;
}
