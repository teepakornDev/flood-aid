import type { FloodBounds, FloodSeverity, RoadStatus } from "@floodaid/contracts";
import type { GeoJSONSource } from "maplibre-gl";
import { minutesAgo } from "../demo/clock";

export type MapPoint = [longitude: number, latitude: number];

export const overview: FloodBounds = [100.23, 13.54, 101.16, 14.44];

export const areas = {
  bangkok: { label: "กรุงเทพมหานคร", bounds: [100.39, 13.59, 100.98, 13.98] },
  nonthaburi: { label: "นนทบุรี", bounds: [100.28, 13.78, 100.58, 14.06] },
  pathumThani: { label: "ปทุมธานี", bounds: [100.39, 13.90, 100.96, 14.24] },
  ayutthaya: { label: "พระนครศรีอยุธยา", bounds: [100.42, 14.16, 100.94, 14.47] },
  samutPrakan: { label: "สมุทรปราการ", bounds: [100.47, 13.48, 100.88, 13.76] },
} as const satisfies Record<string, { label: string; bounds: FloodBounds }>;

export type Area = keyof typeof areas;

export const levels = {
  LOW: { label: "เล็กน้อย", color: "#2474d2", fill: "#86c8f5", background: "#e9f4ff" },
  MODERATE: { label: "ปานกลาง", color: "#795400", fill: "#f9c95d", background: "#fff4d7" },
  HIGH: { label: "สูง", color: "#964009", fill: "#f59a51", background: "#fff0df" },
  CRITICAL: { label: "รุนแรง", color: "#b52e3c", fill: "#ec6974", background: "#ffe9eb" },
} satisfies Record<FloodSeverity, { label: string; color: string; fill: string; background: string }>;

export const severityOrder: FloodSeverity[] = ["LOW", "MODERATE", "HIGH", "CRITICAL"];

export const roadLabels: Record<RoadStatus, string> = {
  UNKNOWN: "ไม่ทราบสภาพถนน",
  PASSABLE: "ชุมชนรายงานว่ารถผ่านได้",
  IMPASSABLE: "ชุมชนรายงานว่าถนนผ่านไม่ได้",
};

/** Reports older than this are labelled stale on the public map. */
export const STALE_AFTER_MINUTES = 6 * 60;

export type SampleReport = {
  id: string;
  title: string;
  area: Area | null;
  point: MapPoint;
  severity: FloodSeverity;
  roadStatus: RoadStatus;
  depth?: number;
  observedAt: number;
  verified: boolean;
  submittedHere?: boolean;
};

type Seed = Omit<SampleReport, "observedAt"> & { minutes: number };

const seeds: Seed[] = [
  { id: "lam-luk-ka", title: "ถนนลำลูกกา คลอง 7", area: "pathumThani", point: [100.786, 13.941], severity: "CRITICAL", depth: 95, minutes: 12, verified: true, roadStatus: "IMPASSABLE" },
  { id: "thanyaburi", title: "รังสิต–นครนายก คลอง 6", area: "pathumThani", point: [100.722, 14.056], severity: "HIGH", depth: 62, minutes: 18, verified: true, roadStatus: "UNKNOWN" },
  { id: "nong-chok", title: "ถนนเลียบคลองสิบสอง", area: "bangkok", point: [100.886, 13.86], severity: "CRITICAL", depth: 85, minutes: 24, verified: false, roadStatus: "IMPASSABLE" },
  { id: "bang-pa-in", title: "ชุมชนริมแม่น้ำบางปะอิน", area: "ayutthaya", point: [100.574, 14.231], severity: "LOW", depth: 18, minutes: 28, verified: true, roadStatus: "PASSABLE" },
  { id: "min-buri", title: "ตลาดมีนบุรี", area: "bangkok", point: [100.734, 13.814], severity: "HIGH", depth: 52, minutes: 36, verified: true, roadStatus: "UNKNOWN" },
  { id: "lat-krabang", title: "ถนนลาดกระบัง", area: "bangkok", point: [100.802, 13.718], severity: "LOW", depth: 16, minutes: 41, verified: false, roadStatus: "PASSABLE" },
  { id: "pak-kret", title: "ท่าน้ำปากเกร็ด", area: "nonthaburi", point: [100.472, 13.914], severity: "LOW", depth: 15, minutes: 46, verified: true, roadStatus: "UNKNOWN" },
  { id: "wang-noi", title: "ตลาดวังน้อย", area: "ayutthaya", point: [100.716, 14.225], severity: "MODERATE", depth: 34, minutes: 52, verified: false, roadStatus: "UNKNOWN" },
  { id: "sai-mai", title: "ซอยสายไหม 56", area: "bangkok", point: [100.676, 13.921], severity: "MODERATE", depth: 42, minutes: 58, verified: false, roadStatus: "IMPASSABLE" },
  { id: "bang-phli", title: "คลองสำโรง บางพลี", area: "samutPrakan", point: [100.705, 13.606], severity: "LOW", depth: 12, minutes: 68, verified: false, roadStatus: "UNKNOWN" },
  { id: "bang-bua-thong", title: "ถนนบางกรวย–ไทรน้อย", area: "nonthaburi", point: [100.41, 13.93], severity: "MODERATE", depth: 30, minutes: 7 * 60 + 10, verified: true, roadStatus: "PASSABLE" },
];

export const sampleReports: SampleReport[] = seeds.map(({ minutes, ...report }) => ({ ...report, observedAt: minutesAgo(minutes) }));

export function areaForPoint([lon, lat]: MapPoint): Area | null {
  for (const [key, { bounds: [west, south, east, north] }] of Object.entries(areas) as [Area, (typeof areas)[Area]][]) {
    if (lon >= west && lon <= east && lat >= south && lat <= north) return key;
  }
  return null;
}

type MapGeoJSON = Exclude<Parameters<GeoJSONSource["setData"]>[0], string>;

export function sampleZones(reports: SampleReport[]): MapGeoJSON {
  return {
    type: "FeatureCollection",
    features: reports.map(({ point: [lon, lat], severity }) => {
      const size = severity === "CRITICAL" ? 2.1 : severity === "HIGH" ? 1.55 : 1;
      const offsets = [
        [-0.034, 0.01], [-0.031, 0.024], [-0.018, 0.025], [-0.014, 0.034],
        [0.003, 0.032], [0.014, 0.039], [0.024, 0.022], [0.044, 0.018],
        [0.039, 0.006], [0.049, -0.008], [0.03, -0.014], [0.018, -0.028],
        [-0.007, -0.023], [-0.014, -0.028], [-0.028, -0.016], [-0.038, -0.009], [-0.034, 0.01],
      ];

      return {
        type: "Feature",
        properties: { color: levels[severity].fill },
        geometry: {
          type: "Polygon",
          coordinates: [offsets.map(([x, y]) => [lon + x * size, lat + y * size])],
        },
      };
    }),
  };
}

// Approximate waterways provide geographic context for the local demonstration.
export const waterways: MapGeoJSON = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { river: true },
      geometry: {
        type: "LineString",
        coordinates: [
          [100.46, 14.55], [100.48, 14.47], [100.46, 14.43], [100.48, 14.39], [100.54, 14.36],
          [100.58, 14.35], [100.57, 14.31], [100.59, 14.28], [100.57, 14.25], [100.56, 14.20],
          [100.53, 14.15], [100.52, 14.11], [100.53, 14.07], [100.55, 14.03], [100.53, 14.01],
          [100.51, 14.015], [100.53, 13.98], [100.51, 13.95], [100.48, 13.93], [100.48, 13.91],
          [100.51, 13.90], [100.49, 13.88], [100.49, 13.85], [100.50, 13.83], [100.51, 13.80],
          [100.49, 13.78], [100.49, 13.75], [100.51, 13.72], [100.51, 13.69], [100.54, 13.68],
          [100.56, 13.70], [100.57, 13.68], [100.55, 13.66], [100.54, 13.64], [100.56, 13.61],
          [100.59, 13.61], [100.59, 13.58], [100.57, 13.55], [100.59, 13.52],
        ],
      },
    },
    ...[
      [[100.51, 13.98], [100.61, 13.99], [100.76, 14.05], [100.96, 14.08], [101.09, 14.16]],
      [[100.52, 13.97], [100.63, 13.94], [100.77, 13.95], [100.89, 13.96], [101.07, 13.97]],
      [[100.50, 13.84], [100.65, 13.80], [100.79, 13.82], [100.92, 13.86], [101.14, 13.88]],
      [[100.58, 13.62], [100.69, 13.61], [100.86, 13.59], [101.06, 13.55]],
      [[100.65, 14.27], [100.66, 14.14], [100.65, 14.01], [100.63, 13.86]],
      [[100.74, 14.29], [100.74, 14.17], [100.76, 14.06], [100.76, 13.94], [100.76, 13.75]],
      [[100.86, 14.26], [100.86, 14.14], [100.85, 13.99], [100.85, 13.82], [100.86, 13.69]],
      [[100.93, 14.19], [100.92, 14.05], [100.92, 13.94], [100.93, 13.79], [100.97, 13.64]],
    ].map((coordinates) => ({
      type: "Feature" as const,
      properties: { river: false },
      geometry: { type: "LineString" as const, coordinates },
    })),
  ],
};

export const placeLabels: { name: string; point: MapPoint }[] = [
  { name: "พระนครศรีอยุธยา", point: [100.55, 14.34] },
  { name: "วังน้อย", point: [100.78, 14.24] },
  { name: "ปทุมธานี", point: [100.48, 14.05] },
  { name: "ธัญบุรี", point: [100.82, 14.095] },
  { name: "นนทบุรี", point: [100.39, 13.86] },
  { name: "ลำลูกกา", point: [100.78, 13.995] },
  { name: "กรุงเทพมหานคร", point: [100.56, 13.745] },
  { name: "หนองจอก", point: [100.96, 13.825] },
  { name: "ลาดกระบัง", point: [100.88, 13.742] },
  { name: "สมุทรปราการ", point: [100.62, 13.56] },
  { name: "ฉะเชิงเทรา", point: [101.07, 13.70] },
];
