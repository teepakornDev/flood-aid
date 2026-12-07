"use client";

import type { FloodSeverity } from "@floodaid/contracts";
import Link from "next/link";
import { useMemo, useState } from "react";
import { elapsedMinutes, formatAge, formatClock } from "../demo/clock";
import { useDemoState } from "../demo/demo-store";
import { Icon } from "../ui/icon";
import { areas, levels, overview, roadLabels, severityOrder, STALE_AFTER_MINUTES, type Area, type SampleReport } from "./scenario";
import { ScenarioMap } from "./scenario-map";
import styles from "./prototype.module.css";

function areaLabel(area: Area | null) {
  return area ? areas[area].label : "นอกพื้นที่ตัวอย่าง";
}

function SeverityBadge({ severity }: { severity: FloodSeverity }) {
  const { color, background, label } = levels[severity];
  return <span className={styles.severityBadge} style={{ color, background }}>{label}</span>;
}

function AgeLabel({ report, now }: { report: SampleReport; now: number }) {
  const stale = elapsedMinutes(report.observedAt, now) >= STALE_AFTER_MINUTES;
  return (
    <span className={stale ? styles.stale : undefined}>
      {formatAge(report.observedAt, now)}{stale && " · ข้อมูลเก่า"}
    </span>
  );
}

function ReportDetail({ report, now, onClose }: { report: SampleReport; now: number; onClose: () => void }) {
  return (
    <section className={styles.reportDetail} aria-label="รายละเอียดรายงาน" aria-live="polite">
      <div className={styles.detailHeader}>
        <span className={styles.detailIcon}><Icon name="pin" size={21} /></span>
        <div>
          <p className={styles.detailTitle}>{report.title}</p>
          <p className={styles.detailArea}>{areaLabel(report.area)} · รายงานโดยชุมชน</p>
        </div>
        <button type="button" className={styles.close} onClick={onClose} aria-label="ปิดรายละเอียดรายงาน">
          <Icon name="close" size={16} />
        </button>
      </div>
      <div className={styles.detailMeta}>
        <SeverityBadge severity={report.severity} />
        {report.depth !== undefined && <span><Icon name="water" size={14} /> ประมาณ {report.depth} ซม.</span>}
      </div>
      <div className={styles.detailMeta}>
        <span><Icon name={report.verified ? "shield" : "clock"} size={14} /> {report.verified ? "ตรวจสอบแล้ว" : "รอตรวจสอบ"}</span>
        <span>พบเมื่อ {formatClock(report.observedAt)} · <AgeLabel report={report} now={now} /></span>
      </div>
      <p className={report.roadStatus === "IMPASSABLE" ? styles.roadClosed : styles.roadNote}>
        <Icon name="road" size={14} /> {roadLabels[report.roadStatus]}
      </p>
      {report.submittedHere && <p className={styles.yourReport}><Icon name="check" size={14} /> รายงานที่คุณส่งจากต้นแบบนี้</p>}
    </section>
  );
}

export function FloodMapPrototype({ webOrigin }: { webOrigin: string }) {
  const { reports: allReports, now, lastReportId } = useDemoState();
  const [area, setArea] = useState<Area | "all">("all");
  const [severity, setSeverity] = useState<FloodSeverity | null>(null);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [showZones, setShowZones] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState({ bounds: overview });
  const [selectedId, setSelectedId] = useState<string | null>(lastReportId ?? allReports[0]?.id ?? null);
  const reports = useMemo(() => allReports
    .filter((report) =>
      (area === "all" || report.area === area) &&
      (!severity || report.severity === severity) &&
      (!verifiedOnly || report.verified))
    .toSorted((a, b) => b.observedAt - a.observedAt), [allReports, area, severity, verifiedOnly]);
  const selectedReport = reports.find((report) => report.id === selectedId);
  const stats = [
    { title: "รายงานน้ำท่วม", count: reports.length, unit: "รายงาน", icon: "list", color: "#1763c6", background: "#eaf3ff" },
    { title: "ระดับสูงและรุนแรง", count: reports.filter((report) => report.severity === "HIGH" || report.severity === "CRITICAL").length, unit: "จุด", icon: "warning", color: "#9e4b0c", background: "#fff0dd" },
    { title: "ตรวจสอบแล้ว", count: reports.filter((report) => report.verified).length, unit: "รายงาน", icon: "shield", color: "#08756d", background: "#e4f6f0" },
    { title: "ถนนผ่านไม่ได้ (ชุมชนแจ้ง)", count: reports.filter((report) => report.roadStatus === "IMPASSABLE").length, unit: "จุด", icon: "road", color: "#b62e3e", background: "#ffeaec" },
  ] as const;

  function changeArea(nextArea: Area | "all") {
    setArea(nextArea);
    setView({ bounds: nextArea === "all" ? overview : areas[nextArea].bounds });
    setSelectedId(null);
  }

  function changeSeverity(nextSeverity: FloodSeverity | null) {
    setSeverity(nextSeverity);
    setSelectedId(null);
  }

  function resetFilters() {
    changeArea("all");
    setSeverity(null);
    setVerifiedOnly(false);
  }

  return (
    <div className={styles.vars}>
      <main className={styles.main}>
        <section className={styles.intro} aria-labelledby="prototype-title">
          <div>
            <div className={styles.pageHeading}>
              <span className={styles.headingIcon}><Icon name="pin" size={27} /></span>
              <h1 id="prototype-title">แผนที่น้ำท่วมสาธารณะ</h1>
            </div>
            <p>สำรวจจุดน้ำท่วม ระดับน้ำ และสภาพถนนจากรายงานชุมชน</p>
          </div>
          <div className={styles.actions}>
            <Link className={styles.reportAction} href="/report/new"><Icon name="plus" /> แจ้งน้ำท่วม</Link>
            <Link className={styles.sosAction} href="/sos/new"><Icon name="sos" /> ขอความช่วยเหลือ</Link>
          </div>
        </section>

        <p className={styles.notice}>
          <Icon name="info" size={17} />
          <span>
            ต้นแบบใช้ข้อมูลจำลอง รายงานมาจากชุมชน ไม่ใช่ประกาศทางการหรือการยืนยันว่าเส้นทางปลอดภัย แผนที่นี้ไม่แสดงตำแหน่งคำขอ SOS
            {" "}<a href={`${webOrigin}/map`}>เปิดแผนที่จากระบบหลัก</a>
          </span>
        </p>

        <section className={styles.stats} aria-labelledby="situation-title">
          <div className={styles.statsHeading}>
            <h2 id="situation-title"><Icon name="chart" /> สรุปสถานการณ์</h2>
            <p>สถานการณ์จำลอง ณ {formatClock(now)}</p>
          </div>
          <dl className={styles.statList}>
            {stats.map(({ title, count, unit, icon, color, background }) => (
              <div className={styles.stat} key={title}>
                <span className={styles.statIcon} style={{ color, background }}><Icon name={icon} size={20} /></span>
                <div>
                  <dt>{title}</dt>
                  <dd><strong>{count}</strong> {unit}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.workspace} aria-label="แผนที่และตัวกรอง">
          <aside className={styles.filters}>
            <div className={styles.filterHeader}>
              <h2><Icon name="filter" /> ตัวกรอง</h2>
              <button type="button" className={styles.filterToggle} aria-expanded={filtersOpen}
                aria-controls="prototype-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
                {filtersOpen ? "ซ่อนตัวกรอง" : "เปิดตัวกรอง"} <Icon name="chevron" size={15} />
              </button>
            </div>
            <div id="prototype-filters" className={filtersOpen ? styles.filterBodyOpen : styles.filterBody}>
              <label className={styles.areaLabel}>
                พื้นที่
                <select value={area} onChange={(event) => changeArea(event.target.value as Area | "all")}>
                  <option value="all">ทุกพื้นที่ตัวอย่าง</option>
                  {Object.entries(areas).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <fieldset className={styles.levels}>
                <legend>ระดับความรุนแรง</legend>
                <button type="button" aria-pressed={severity === null} onClick={() => changeSeverity(null)}>
                  <span className={styles.allLevels}><Icon name="layers" size={15} /></span> ทุกระดับ
                </button>
                {severityOrder.map((key) => (
                  <button type="button" key={key} aria-pressed={severity === key}
                    onClick={() => changeSeverity(severity === key ? null : key)}>
                    <span className={styles.levelDot} style={{ background: levels[key].fill }} /> {levels[key].label}
                  </button>
                ))}
              </fieldset>
              <label className={styles.checkbox}>
                <input type="checkbox" checked={verifiedOnly} onChange={(event) => {
                  setVerifiedOnly(event.target.checked);
                  setSelectedId(null);
                }} />
                เฉพาะรายงานที่ตรวจสอบแล้ว
              </label>
              <button type="button" className={styles.resetFilters} onClick={resetFilters}>
                <Icon name="reset" size={16} /> ล้างตัวกรอง
              </button>
            </div>
          </aside>

          <div className={styles.mapPanel} id="prototype-map">
            <ScenarioMap view={view} reports={reports} selectedId={selectedReport?.id ?? null} showZones={showZones} onSelect={setSelectedId} />
            <div className={styles.mapToolbar}>
              <span className={styles.mapLocation}><Icon name="pin" size={15} /> {area === "all" ? "ลุ่มแม่น้ำเจ้าพระยา" : areas[area].label}</span>
              <div className={styles.mapTools}>
                <details className={styles.layers}>
                  <summary><Icon name="layers" size={17} /> ชั้นข้อมูล <Icon name="chevron" size={12} /></summary>
                  <label className={styles.checkbox}>
                    <input type="checkbox" checked={showZones} onChange={(event) => setShowZones(event.target.checked)} />
                    พื้นที่น้ำท่วมจำลอง
                  </label>
                </details>
                <button type="button" className={styles.fitMap} onClick={() => setView({ bounds: view.bounds })}>
                  <Icon name="target" size={17} /> <span>จัดมุมมอง</span>
                </button>
              </div>
            </div>
            {selectedReport && <ReportDetail report={selectedReport} now={now} onClose={() => setSelectedId(null)} />}
            <div className={styles.legend}>
              <h3>ระดับน้ำท่วมจำลอง</h3>
              <ul>
                {severityOrder.map((key) => (
                  <li key={key}><span style={{ background: levels[key].fill }} /> {levels[key].label}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className={styles.reports} aria-labelledby="report-list-title">
          <div className={styles.reportsHeading}>
            <h2 id="report-list-title"><Icon name="list" /> รายงานล่าสุด</h2>
            <span role="status">{reports.length} รายงาน · เรียงตามเวลาที่พบ</span>
          </div>
          {reports.length === 0 ? (
            <div className={styles.empty}>ไม่พบรายงานตามตัวกรอง <button type="button" onClick={resetFilters}>ล้างตัวกรอง</button></div>
          ) : (
            <ul className={styles.reportList}>
              {reports.map((report) => (
                <li key={report.id}>
                  <button type="button" aria-pressed={selectedReport?.id === report.id} onClick={() => {
                    setSelectedId(report.id);
                    document.getElementById("prototype-map")?.scrollIntoView({ block: "nearest" });
                  }}>
                    <span className={styles.reportText}>
                      <strong>{report.title}</strong>
                      <span>
                        {areaLabel(report.area)} · <AgeLabel report={report} now={now} />
                        {report.verified ? " · ตรวจสอบแล้ว" : " · รอตรวจสอบ"}
                      </span>
                    </span>
                    <SeverityBadge severity={report.severity} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
