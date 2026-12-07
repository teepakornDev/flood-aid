"use client";

import { useState } from "react";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
  }
  return (
    <button type="button" className={ui.btnGhost} onClick={copy} aria-label={label}>
      <Icon name={state === "copied" ? "check" : "copy"} size={16} />
      <span aria-live="polite">{state === "copied" ? "คัดลอกแล้ว" : state === "failed" ? "คัดลอกไม่ได้ จดไว้แทน" : "คัดลอก"}</span>
    </button>
  );
}
