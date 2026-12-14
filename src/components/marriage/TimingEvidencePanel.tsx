"use client";

import React, { useState } from "react";
import { priorContacts, type PriorDays, type TimingEvidence } from "@/lib/astro-engine/marriage-evidence";
import styles from "./TimingEvidencePanel.module.css";

const shortNames: Record<string, string> = {
  P1: "Vimshottari", P2: "Chara Dasha", P3: "Vivah Saham", P4: "Double transit",
  P5: "Piya Milan", P6: "Jupiter & Karaka", P7: "Planet cluster", P8: "House visits",
};
const labels = { fulfilled: "Met", partial: "Partial", not_met: "Not met", unavailable: "Unavailable" };
const formatter = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
const display = (date: string) => formatter.format(new Date(date + "T00:00:00Z"));

function DateList({ label, dates }: { label: string; dates: string[] }) {
  if (!dates.length) return null;
  // Contacts arrive newest first. Keep gaps visible between consecutive runs.
  const ranges: { start: string; end: string }[] = [];
  for (const date of dates) {
    const last = ranges[ranges.length - 1];
    if (last && Date.parse(last.start) - Date.parse(date) === 86400000) last.start = date;
    else ranges.push({ start: date, end: date });
  }
  const text = ranges.map(({ start, end }) =>
    start === end ? display(start) : display(start) + " – " + display(end)
  ).join(", ");
  return <div><strong>{label}</strong> · {text}</div>;
}

export default function TimingEvidencePanel({ data, partner, live = false }: {
  data: TimingEvidence; partner?: string; live?: boolean;
}) {
  const [days, setDays] = useState<PriorDays>(7);
  const history = data.rules[0].history;
  const partial = data.rules.filter(r => r.status === "partial");
  const dayLabel = live ? "Current" : "Wedding day";
  const minutes = Math.round(Math.abs(data.offsetHours) * 60);
  const zone = (data.offsetHours < 0 ? "−" : "+") + String(Math.floor(minutes / 60)).padStart(2, "0") +
    ":" + String(minutes % 60).padStart(2, "0");
  return (
    <section className={styles.panel} aria-label={partner ? partner + " timing evidence" : "Timing evidence"}>
      <header className={styles.top}>
        <div>
          <h3>{partner ? partner + " · " : ""}{dayLabel} · {display(data.date)}</h3>
          <div>{data.time} UTC{zone} · {data.rules.filter(r => r.status === "fulfilled").length}/8 rules met</div>
        </div>
        <div className={styles.period} role="group" aria-label="Days before selected date">
          {([7, 15, 30] as const).map(n => (
            <button type="button" key={n} aria-pressed={days === n} onClick={() => setDays(n)}>{n} days</button>
          ))}
        </div>
      </header>
      <p aria-live="polite"><b>{live ? "Earlier dates" : "Before the wedding"}</b> · {display(history[days - 1].date)} – {display(history[0].date)} · Daily at noon</p>
      <div className={styles.grid} aria-hidden="true">
        <strong>Rule</strong><strong>{dayLabel}</strong><strong>Earlier hits</strong><strong>Latest hit</strong>
      </div>
      {data.rules.map(rule => {
        const code = rule.id.split("_")[0];
        const previous = priorContacts(rule, days);
        const available = days - previous.unavailable.length;
        const latest = previous.fulfilled[0];
        return (
          <details key={rule.id} className={styles.row}>
            <summary className={styles.grid}>
              <span><b>{code}</b> {shortNames[code]}</span>
              <span data-status={rule.status}><span className={styles.sr}>{dayLabel} </span>{labels[rule.status]}</span>
              <span>{available ? previous.fulfilled.length + "/" + available : "—"}<span className={styles.sr}> earlier hits in available days</span></span>
              <span><span className={styles.sr}>Latest earlier hit </span>{latest ? display(latest) : "—"}</span>
            </summary>
            <div className={styles.info}>
              <strong>{dayLabel} · {rule.name}</strong>
              {rule.evidence.map((line, i) => <div key={i}>{line}</div>)}
              <DateList label="Earlier hits" dates={previous.fulfilled} />
              <DateList label="Earlier partial support" dates={previous.partial} />
              <DateList label="Unavailable days" dates={previous.unavailable} />
            </div>
          </details>
        );
      })}
      <div className={styles.notes}>
        <strong>Supporting evidence</strong>
        {partial.length ? partial.map(rule => <div key={rule.id}>{rule.id.split("_")[0]} · {rule.evidence.join(" · ")}</div>)
          : <div>No partial contacts on this date.</div>}
        <p>Earlier hits and partial support add no points to the core score. Expand a rule for dates and details. Counts exclude unavailable days.</p>
      </div>
    </section>
  );
}
