"use client";
import { useEffect, useState } from "react";
import type { ChartData } from "@/lib/astro-engine/calculations";
import { resolveMarriageGender } from "@/lib/astro-engine/marriage-inputs";
import { scanMarriageWindowsAsync, type MarriageWindowScanResult } from "@/lib/astro-engine/marriage-window-scanner";
import { MarriageMonthPanel } from "./MarriageMonthPanel";
import { useActiveCopies } from "./chartCopies";

export default function MarriageDossierOutlook({ chart }: { chart: ChartData }) {
  const resolved = useActiveCopies(chart);
  const [scan, setScan] = useState<{ source: ChartData; monthly?: MarriageWindowScanResult["monthly"] }>();
  const source = resolved?.chart;
  const gender = resolveMarriageGender(source?.gender);
  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    const { signal } = controller;
    scanMarriageWindowsAsync(source, gender ?? null, new Date(), signal, 24).then(
      report => { if (!signal.aborted) setScan({ source, monthly: report.monthly }); },
      () => { if (!signal.aborted) setScan({ source }); }
    );
    return () => controller.abort();
  }, [source, gender]);
  return <section style={{ marginBottom: 16 }}>
    <h3>Marriage outlook · 24 months</h3>
    <p>{chart.name} · {chart.dob} · {chart.tob} · P6 {gender ?? "unavailable"}</p>
    {resolved?.note && <p>{resolved.note}</p>}
    {!source || scan?.source !== source ? <p role="status">Scanning 24 months…</p>
      : !scan.monthly ? <p role="alert">Monthly outlook unavailable for this chart.</p>
      : <MarriageMonthPanel outlook={scan.monthly} couple={false} missingP6={!gender} />}
  </section>;
}
