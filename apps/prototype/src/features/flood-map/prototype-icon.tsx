import type { ReactNode } from "react";

const paths = {
  brand: <><path d="M2 17c4-5 6 3 11-2s7 1 9-2M2 21c4-5 6 3 11-2s7 1 9-2" /><path d="M6 13C7 9 10 5 12 2c3 4 5 7 5 10" /></>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  home: <><path d="m3 10 9-7 9 7v10h-6v-6H9v6H3Z" /></>,
  plus: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8m-4-4h8" /></>,
  sos: <><path d="M12 3v2M3.5 7l1.5 1.5M20.5 7 19 8.5M4 21h16M6 18v-5a6 6 0 0 1 12 0v5Z" /><path d="M12 10v4" /></>,
  chart: <><path d="M4 4v16h16M8 15l4-4 3 2 5-6" /><path d="M16 7h4v4" /></>,
  list: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6m-6 4h6m-6 4h4" /></>,
  warning: <><path d="m12 3 10 17H2Z" /><path d="M12 9v4m0 3h.01" /></>,
  shield: <><path d="m12 3 8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6Z" /><path d="m9 12 2 2 4-4" /></>,
  road: <><path d="m7 3-4 18M17 3l4 18M12 4v3m0 4v2m0 4v3" /></>,
  filter: <><path d="M4 7h16M7 12h10m-7 5h4" /><circle cx="8" cy="7" r="1.5" fill="currentColor" /><circle cx="15" cy="12" r="1.5" fill="currentColor" /></>,
  reset: <><path d="M3 12a9 9 0 1 1 3 6.7M3 6v6h6" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5" /></>,
  target: <><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  close: <path d="m6 6 12 12m0-12L6 18" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  water: <path d="M12 2C9 6 5 10 5 15a7 7 0 1 0 14 0c0-5-4-9-7-13Z" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
} satisfies Record<string, ReactNode>;

export function PrototypeIcon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}
