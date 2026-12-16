"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { rememberP6, resolveCopies, useActiveCopies } from "./chartCopies";
import TimingEvidencePanel from "./TimingEvidencePanel";
import { buildTimingEvidence } from "@/lib/astro-engine/marriage-evidence";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  ianaToUtcOffset,
  listSavedCharts,
  loadSavedChart,
  type SavedChartSummary,
  useUserChart,
} from "@/lib/user-chart";
import { calculateChart, type ChartData } from "@/lib/astro-engine/calculations";
import { getMilanMoon, calculateMilanPair } from "@/lib/astro-engine/kundali-milan";
import CityAutocomplete, { type CitySearchResult } from "@/components/location/CityAutocomplete";
import { calculateDivisional } from "@/lib/astro-engine/divisional";
import type { ShodashvargaMarriageWisdom } from "@/lib/astro-engine/marriage-intelligence-v2";
import { navamshaIndex, resolveMarriageGender } from "@/lib/astro-engine/marriage-inputs";
import { buildMangalDoshaInsight, type MangalDoshaInsight } from "@/lib/astro-engine/mangal-dosha-adapter";
import { rankMarriageMonths } from "@/lib/astro-engine/marriage-months";
import { MarriageMonthPanel } from "./MarriageMonthPanel";
import { scanMarriageWindowsAsync, createMarriageTimingBuilder, type MarriageWindowScanResult } from "@/lib/astro-engine/marriage-window-scanner";

// ── Constants ─────────────────────────────────────────────────
const SIGNS = [
  "Aries","Taurus","Gemini","Cancer","Leo","Virgo",
  "Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces",
];
const SIGN_LORDS: Record<string, string> = {
  Aries:"Mars", Taurus:"Venus", Gemini:"Mercury", Cancer:"Moon",
  Leo:"Sun", Virgo:"Mercury", Libra:"Venus", Scorpio:"Mars",
  Sagittarius:"Jupiter", Capricorn:"Saturn", Aquarius:"Saturn", Pisces:"Jupiter",
};

function scoreColor(s: number) {
  if (s >= 75) return "#22c55e";   // 6+/8
  if (s >= 63) return "#c8a030";   // 5/8
  if (s >= 50) return "#f97316";   // 4/8
  if (s >= 38) return "#60a5fa";   // 3/8
  return "#6B635B";
}

function strengthDisplay(label: string) {
  if (label === "very_strong_activation" || label === "very_strong") return "Very Strong (6+/8)";
  if (label === "strong_window"           || label === "strong")      return "Strong (5/8)";
  if (label === "moderate_window"         || label === "moderate")    return "Moderate (4/8)";
  if (label === "possible_window"         || label === "possible")    return "Possible (3/8)";
  return "Weak (<3/8)";
}

type PartnerReadiness = {
  score: number;
  adjustment: number;
  status: string;
  signals: string[];
  cautions: string[];
};

function partnerReadinessFromChart(chart: ChartData | null): PartnerReadiness | null {
  if (!chart || !Number.isFinite(chart.lagnaLon) || !SIGNS.includes(chart.lagnaRashi)) return null;

  const seventhSign = SIGNS[(SIGNS.indexOf(chart.lagnaRashi) + 6) % 12];
  const seventhLord = SIGN_LORDS[seventhSign];
  const md = chart.dashas.find((entry) => entry.active)?.planet;
  const ad = chart.antardasha.find((entry) => entry.active)?.planet;
  const d9LagnaNum = navamshaIndex(chart.lagnaLon);
  const relationshipPlanets = ["Venus", "Jupiter", "Moon", seventhLord];
  const supportiveHouses = new Set([1, 4, 5, 7, 9, 10, 11]);
  const sensitiveHouses = new Set([6, 8, 12]);

  let score = 50;
  const signals: string[] = [];
  const cautions: string[] = [];

  const seventhLordData = chart.planets[seventhLord];
  if (seventhLordData && supportiveHouses.has(seventhLordData.house)) {
    score += 8;
    signals.push(`Partner D1 7th lord ${seventhLord} is in supportive H${seventhLordData.house}.`);
  } else if (seventhLordData && sensitiveHouses.has(seventhLordData.house)) {
    score -= 6;
    cautions.push(`Partner D1 7th lord ${seventhLord} is in sensitive H${seventhLordData.house}.`);
  }

  for (const planet of ["Venus", "Jupiter", "Moon"]) {
    const data = chart.planets[planet];
    if (!data) continue;
    if (supportiveHouses.has(data.house)) {
      score += planet === "Venus" ? 7 : 5;
      signals.push(`Partner ${planet} supports relationship themes from H${data.house}.`);
    } else if (sensitiveHouses.has(data.house)) {
      score -= planet === "Venus" ? 5 : 3;
      cautions.push(`Partner ${planet} needs care from H${data.house}.`);
    }
  }

  for (const planet of relationshipPlanets) {
    const data = chart.planets[planet];
    if (!data) continue;
    if (!Number.isFinite(data.lon)) continue;
    const d9SignNum = navamshaIndex(data.lon);
    const d9House = ((d9SignNum - d9LagnaNum + 12) % 12) + 1;
    if ([1, 5, 7, 9, 10, 11].includes(d9House)) {
      score += 3;
      signals.push(`Partner D9 ${planet} supports commitment from H${d9House}.`);
    } else if ([6, 8, 12].includes(d9House)) {
      score -= 2;
      cautions.push(`Partner D9 ${planet} asks patience from H${d9House}.`);
    }
  }

  if (md && relationshipPlanets.includes(md)) {
    score += 6;
    signals.push(`Partner active Mahadasha ${md} is relationship-relevant.`);
  }
  if (ad && relationshipPlanets.includes(ad)) {
    score += 4;
    signals.push(`Partner active Antardasha ${ad} supports relationship review.`);
  }

  const finalScore = Math.max(20, Math.min(95, Math.round(score)));
  const adjustment = finalScore >= 78 ? 8 : finalScore >= 68 ? 5 : finalScore >= 58 ? 2 : finalScore >= 45 ? 0 : -5;
  const status = finalScore >= 78 ? "Very Supportive" : finalScore >= 68 ? "Supportive" : finalScore >= 58 ? "Workable" : finalScore >= 45 ? "Mixed" : "Sensitive";

  return {
    score: finalScore,
    adjustment,
    status,
    signals: signals.slice(0, 5),
    cautions: cautions.slice(0, 4),
  };
}

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function mangalTimingAdjustment(insight: MangalDoshaInsight | null) {
  if (!insight) {
    return {
      adjustment: 0,
      score: 50,
      label: "Mars readiness not calculated",
      color: "#6B635B",
      notes: ["Generate a valid birth chart to add Mangal Dosha timing context."],
    };
  }

  const { result } = insight;
  const notes: string[] = [];
  let adjustment = 0;

  if (result.scores.natalSeverity >= 75) {
    adjustment -= 10;
    notes.push("Severe multi-factor Mars pressure asks for slower commitment decisions.");
  } else if (result.scores.natalSeverity >= 60) {
    adjustment -= 7;
    notes.push("Strong Manglik pattern reduces impulsive marriage-window confidence.");
  } else if (result.scores.natalSeverity >= 45) {
    adjustment -= 4;
    notes.push("Moderate Mars relationship pressure asks for compatibility confirmation.");
  } else if (result.scores.natalSeverity <= 20) {
    adjustment += 2;
    notes.push("Low Manglik severity does not materially obstruct timing confidence.");
  }

  if (result.scores.protection >= 35) {
    adjustment += 4;
    notes.push("Protection factors are present, so Mars pressure should be interpreted with balance.");
  }

  if ((result.scores.activation ?? 0) >= 60) {
    adjustment -= 4;
    notes.push(`Current activation is ${result.activationLabel}; avoid rushing relationship decisions.`);
  }

  if (result.scores.constructivePotential >= 70) {
    adjustment += 2;
    notes.push("Constructive Mars can support decisive action when communication is mature.");
  }

  return {
    adjustment,
    score: clampScore(50 + adjustment * 3),
    label: adjustment >= 4
      ? "Supportive Mars readiness"
      : adjustment >= 0
        ? "Manageable Mars readiness"
        : adjustment >= -6
          ? "Caution Mars readiness"
          : "High Mars caution",
    color: adjustment >= 4 ? "#22c55e" : adjustment >= 0 ? "#c8a030" : adjustment >= -6 ? "#f97316" : "#ef4444",
    notes: notes.slice(0, 4),
  };
}

function ScoreRing({ score, size = 88 }: { score: number; size?: number }) {
  const r = size * 0.41, circ = 2 * Math.PI * r;
  const color = scoreColor(score);
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#FFFFFF" strokeWidth={6} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={6}
          strokeDasharray={circ} strokeDashoffset={circ * (1 - score / 100)}
          strokeLinecap="round" style={{ transition: "stroke-dashoffset 1s ease" }} />
      </svg>
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column",
        alignItems:"center", justifyContent:"center" }}>
        <div style={{ fontFamily:"Cormorant Garamond,serif", fontSize:size*0.27,
          fontWeight:700, color, lineHeight:1 }}>{score}</div>
        <div style={{ fontSize:size*0.11, color:"#6B635B" }}>/ 100</div>
      </div>
    </div>
  );
}

// ── Types ─────────────────────────────────────────────────────
type TabKey = "overview" | "windows" | "narrative" | "report";

interface AnalysisResult {
  backendJson: any;
  userFacingNarrative: string;
  formats: { dashboardCard: any; pdfSection: any };
  overallIntegration?: any;
  shodashvargaWisdom?: ShodashvargaMarriageWisdom[];
}

// ── Main Component ─────────────────────────────────────────────
export function MarriageTimingAnalyzer() {
  const { chart: active, hasUserChart } = useUserChart();
  const [savedCharts, setSavedCharts] = useState<SavedChartSummary[]>([]);
  const resolved = useActiveCopies(active, savedCharts);
  const [first, setFirst] = useState<{ id: string; note?: string; chart?: ChartData; failed?: boolean }>({ id: "" });
  useEffect(() => {
    let live = true;
    listSavedCharts({ includeSavedCopies: true }).then(rows => { if (live) setSavedCharts(rows); });
    return () => { live = false; };
  }, []);
  const chooseFirst = async (id: string) => {
    setFirst({ id });
    if (!id) return;
    const chart = await loadSavedChart(id);
    const result = chart && await resolveCopies(chart, savedCharts, id);
    setFirst(prev => prev.id !== id ? prev : result ? { id, ...result } : { id, failed: true });
  };
  const chart = first.chart ?? resolved?.chart ?? active;
  return <>
    <label>Chart 1 · preview only{" "}
      <select style={{maxWidth:"100%"}} value={first.id} onChange={e => void chooseFirst(e.target.value)}>
        <option value="">Active chart · {active.name}</option>
        {savedCharts.map(c => <option key={c.id} value={c.id}>{chartLabel(c)}</option>)}
      </select>
    </label>
    <div>{first.id ? first.note : resolved?.note}</div>
    {first.chart && <label>Chart 1 P6{" "}
      <select value={resolveMarriageGender(first.chart.gender) ?? ""} onChange={e => {
        const value = e.target.value;
        rememberP6(first.id, value);
        setFirst({ ...first, chart: { ...first.chart!, gender: value || undefined }, note: "P6 preview updated." });
      }}>
        <option value="">Unspecified · P6 unavailable</option>
        <option value="male">Male · Venus</option>
        <option value="female">Female · Mars</option>
      </select>
      {first.note?.startsWith("P6 suggested") && <button type="button" onClick={() => {
        rememberP6(first.id, first.chart?.gender ?? "");
        setFirst({ ...first, note: "P6 confirmed for this preview." });
      }}>Confirm</button>}
    </label>}
    {first.failed ? <p role="alert">Chart unavailable. Select another chart.</p>
      : (first.id ? !first.chart : !resolved) ? <p>Loading chart…</p>
      : <TimingView key={first.id || JSON.stringify([active.name, active.dob, active.tob, active.city])}
          chart={chart} hasUserChart={!!first.chart || hasUserChart} savedCharts={savedCharts} />}
  </>;
}

function chartLabel(c: SavedChartSummary) {
  const source = c.id.startsWith("saved:") ? "Saved" : c.id.startsWith("legacy:") ? "Legacy" : "Account";
  return `${c.name} · ${c.dob} · ${c.tob} · ${c.city} · ${source}`;
}

function TimingView({ chart, hasUserChart, savedCharts }: {
  chart: ChartData; hasUserChart: boolean; savedCharts: SavedChartSummary[];
}) {
  const divs = useMemo(() => {
    if (!hasUserChart) return [];
    try {
      return calculateDivisional(chart.planets, chart.lagnaNum, chart.lagnaLon)
        .filter(d => ["D1", "D9"].includes(d.key) && d.planets.length >= 9);
    } catch {
      return [];
    }
  }, [chart, hasUserChart]);
  const gender = resolveMarriageGender(chart.gender);
  const [refresh, setRefresh] = useState<{ chart: ChartData; asOf: Date; live: boolean } | null>(null);
  const retry = () => setRefresh(refresh?.chart === chart && !refresh.live
    ? { ...refresh } : { chart, asOf: new Date(), live: true });
  const snapshot = useMemo(() => {
    if (!chart || !hasUserChart) return null;
    try {
      const asOf = refresh?.chart === chart ? refresh.asOf : new Date();
      const build = createMarriageTimingBuilder(chart, gender ?? null);
      return { input: build(asOf), asOf, build, live: refresh?.chart !== chart || refresh.live };
    } catch {
      return null;
    }
  }, [chart, hasUserChart, gender, refresh]);
  const params = snapshot?.input;

  const [analysis, setAnalysis] = useState<{ snapshot: typeof snapshot; report?: AnalysisResult; error?: string }>();
  const [scan, setScan] = useState<{ snapshot: typeof snapshot; report?: MarriageWindowScanResult; error?: string }>();
  const [partnerError, setError] = useState("");
  const loading = analysis?.snapshot !== snapshot;
  const scanning = scan?.snapshot !== snapshot;
  const result = loading ? null : analysis?.report;
  const evidence = useMemo(() => {
    if (!snapshot || !result?.backendJson?.parameters) return null;
    return buildTimingEvidence(snapshot.build, result.backendJson.parameters, snapshot.asOf, chart.tz);
  }, [snapshot, result, chart]);
  const scanResult = scanning ? null : scan?.report;
  const error = partnerError || (!loading && analysis?.error) || (!scanning && scan?.error);
  const [activeTab, setActiveTab]   = useState<TabKey>("windows");
  const [partnerChart, setPartnerChart] = useState<ChartData | null>(null);
  const [partnerForm, setPartnerForm] = useState({
    name: "",
    dob: "",
    tob: "",
    city: "",
    gender: "" as "" | "male" | "female",
    lat: null as number | null,
    lon: null as number | null,
    tz: null as number | null,
  });
  const [partnerCity, setPartnerCity] = useState<CitySearchResult | null>(null);
  const [partnerSavedId, setPartnerSavedId] = useState("");
  const [partnerNote, setPartnerNote] = useState("");
  const pendingPartner = useRef(0);

  const partnerMilan = useMemo(() => {
    if (!chart || !hasUserChart || !partnerChart) return null;
    const self = getMilanMoon(chart.planets.Moon?.lon);
    const partner = getMilanMoon(partnerChart.planets.Moon?.lon);
    if (!self || !partner) return null;
    return calculateMilanPair(
      { name: chart.name, gender: chart.gender, ...self },
      { name: partnerChart.name, gender: partnerChart.gender, ...partner },
    );
  }, [chart, hasUserChart, partnerChart]);

  const partnerReadiness = useMemo(() => partnerReadinessFromChart(partnerChart), [partnerChart]);
  const mangalInsight = useMemo(() => {
    if (!chart || !hasUserChart) return null;
    try {
      return buildMangalDoshaInsight(chart);
    } catch {
      return null;
    }
  }, [chart, hasUserChart]);
  const mangalTiming = useMemo(() => mangalTimingAdjustment(mangalInsight), [mangalInsight]);

  const [partnerRule, setPartnerRule] = useState<{ chart: ChartData; value: string }>();
  const partnerGender = resolveMarriageGender(partnerRule?.chart === partnerChart ? partnerRule.value : partnerChart?.gender);
  const [joint, setJoint] = useState<{ gender?: string; chart: ChartData; base: MarriageWindowScanResult;
    months?: ReturnType<typeof rankMarriageMonths> }>();
  useEffect(() => {
    if (!partnerChart || !scanResult || !snapshot) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const partner = await scanMarriageWindowsAsync(partnerChart, partnerGender ?? null, snapshot.asOf, signal, 12);
        if (!signal.aborted) setJoint({ gender: partnerGender, chart: partnerChart, base: scanResult,
          months: rankMarriageMonths(scanResult.monthSamples, partner.monthSamples) });
      } catch {
        if (!signal.aborted) setJoint({ gender: partnerGender, chart: partnerChart, base: scanResult });
      }
    }, 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [partnerChart, partnerGender, scanResult, snapshot]);
  const currentJoint = joint && joint.gender === partnerGender && joint.chart === partnerChart && joint.base === scanResult ? joint : undefined;
  const outlook = partnerChart ? currentJoint?.months : scanResult?.monthly;
  const monthPanel = outlook ? <MarriageMonthPanel outlook={outlook} couple={!!partnerChart} missingP6={!gender || (!!partnerChart && !partnerGender)} />
    : <p>{currentJoint ? "Partner scan unavailable. Check the partner chart." : "Comparing both charts…"}</p>;

  const applyPartnerFromForm = () => {
    if (!partnerForm.name || !partnerForm.dob || !partnerForm.tob || !partnerForm.city) {
      setError("Please fill partner name, birth date, birth time, and birth city.");
      return;
    }
    try {
      setError("");
      setPartnerNote("");
      pendingPartner.current++;
      setPartnerSavedId("");
      setPartnerChart({
        ...calculateChart(
          partnerForm.name,
          partnerForm.dob,
          partnerForm.tob,
          partnerForm.city,
          partnerForm.lat ?? undefined,
          partnerForm.lon ?? undefined,
          partnerForm.tz ?? undefined,
        ),
        gender: partnerForm.gender || undefined,
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not calculate partner chart. Please select a city from the dropdown.",
      );
    }
  };

  const applyPartnerFromSaved = async (chartId: string) => {
    const request = ++pendingPartner.current;
    setPartnerNote("");
    setPartnerSavedId(chartId);
    setPartnerChart(null);
    setError("");
    if (!chartId) return;
    const loaded = await loadSavedChart(chartId);
    const result = loaded && await resolveCopies(loaded, savedCharts, chartId);
    if (request !== pendingPartner.current) return;
    if (result) { setPartnerChart(result.chart); setPartnerNote(result.note); }
    else setError("Partner chart unavailable. Select another chart.");
  };

  useEffect(() => {
    if (!snapshot || !chart) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function fetchAnalysis() {
      try {
        const response = await fetch("/api/astro/marriage-timing", {
          method: "POST", signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ knRaoTiming: snapshot?.input, divs, outputFormat: "full" }),
        });
        const data = await response.json();
        if (signal.aborted) return;
        setAnalysis(data.success ? { snapshot, report: data.report } : { snapshot, error: data.error ?? "Analysis failed" });
      } catch (e) {
        if (!signal.aborted) setAnalysis({ snapshot, error: e instanceof Error ? e.message : "Analysis failed" });
      }
    }
    void fetchAnalysis();
    const timer = setTimeout(async () => {
      try {
        const report = await scanMarriageWindowsAsync(chart, gender ?? null, snapshot.asOf, signal, 12);
        if (!signal.aborted) setScan({ snapshot, report });
      } catch {
        if (!signal.aborted) setScan({ snapshot, error: "Daily timing data is unavailable. Check your birth chart and retry." });
      }
    }, 100);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [chart, gender, snapshot, divs]);

  // ── Empty state ──────────────────────────────────────────────
  if (!chart || !hasUserChart) {
    return (
      <div className="empty">
        <div className="empty-icon">💍</div>
        <div className="empty-text">Birth Chart Required</div>
        <p style={{ fontSize:13, color:"#6B635B" }}>Generate your kundli first to see classical marriage timing analysis.</p>
      </div>
    );
  }

  if (!snapshot || !params) return <div className="empty" role="alert">Timing unavailable. Please check your birth time and chart location.
    {refresh && <button type="button" onClick={() => setRefresh(null)}>Use current time</button>}</div>;

  const score    = result?.backendJson?.timingScore ?? 0;
  const active   = result?.backendJson?.activeParameterCount ?? 0;
  const strength = result?.backendJson?.strengthLabel ?? "";
  const adjustedScore = result?.backendJson?.adjustedScore ?? score;
  const bonusScore    = result?.backendJson?.bonusScore ?? 0;
  const bonusActive   = result?.backendJson?.bonusActiveCount ?? 0;
  const bonusTotal    = result?.backendJson?.bonusTotalCount ?? 0;
  const bonusLayers   = (result?.backendJson?.bonusLayers ?? []) as Array<{
    id: string; name: string; rule: string; points: number; maxBonus: number; isActive: boolean; evidence: string[];
  }>;

  // ── TABS CONFIG ──────────────────────────────────────────────
  const TABS: [TabKey, string][] = [
    ["windows",   "📅 12 Months"],
    ["narrative", "📝 Analysis"],
    ["report",    "📋 Report"],
  ];

  return (
    <>
      {/* ── HEADER CARD ─────────────────────────────────────── */}
      <div className="header-card" style={{ marginBottom:16 }}>
        <div className="header-orb" />
        <div style={{ position:"relative", zIndex:1, display:"flex", alignItems:"center", gap:24, flexWrap:"wrap" }}>

          {loading ? (
            <div style={{ width:88, height:88, display:"flex", alignItems:"center", justifyContent:"center" }}>
              <div style={{ fontSize:40, color:"#c8a030" }}>✦</div>
            </div>
          ) : result ? (
            <ScoreRing score={score} />
          ) : (
            <div style={{ width:88, height:88, borderRadius:"50%", border:"2px dashed #FFFFFF",
              display:"flex", alignItems:"center", justifyContent:"center" }}>
              <span style={{ fontSize:32 }}>💍</span>
            </div>
          )}

          <div style={{ flex:1 }}>
            <div className="page-tag" style={{ marginBottom:4 }}>💍 CLASSICAL MARRIAGE TIMING ENGINE</div>
            <div style={{ fontFamily:"Cormorant Garamond,serif", fontSize:20, fontWeight:600,
              color: "#1A1A1A", marginBottom:6 }}>
              {chart.name}&apos;s Timing alignment today
            </div>
            {result && !loading && (
              <div style={{ display:"inline-flex", alignItems:"center", gap:6,
                background:`${scoreColor(score)}18`, border:`1px solid ${scoreColor(score)}44`,
                borderRadius:8, padding:"4px 12px" }}>
                <span style={{ fontFamily:"Cormorant Garamond,serif", fontSize:14, fontWeight:700,
                  color:scoreColor(score) }}>
                  {strengthDisplay(strength)} Readiness
                </span>
              </div>
            )}
            {loading && (
              <div style={{ fontSize:12, color:"#6B635B" }}>Analyzing classical timing parameters...</div>
            )}
          </div>

          {result && !loading && (
            <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
              <div className="hstat">
                <div className="hstat-n" style={{ color:scoreColor(score) }}>{score}</div>
                <div className="hstat-l">TODAY / 100</div>
              </div>
              <div className="hstat">
                <div className="hstat-n" style={{ color:"#22c55e" }}>{active}/8</div>
                <div className="hstat-l">FULFILLED</div>
              </div>
              {outlook?.ranked[0] && (
                <div className="hstat">
                  <div className="hstat-n" style={{ color:scoreColor(Math.round(outlook.ranked[0].index)) }}>
                    {Math.round(outlook.ranked[0].index)}
                  </div>
                  <div className="hstat-l">MONTH INDEX / 100</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <p style={{ color: "#574d40", fontSize: 14, marginBlock: 12 }}>
        The score shows how many timing rules align today. The month index compares windows across the scan.
        Neither predicts a wedding date or measures the probability of marriage.
      </p>
      {/* ── PARAMS CHIP STRIP ───────────────────────────────── */}
      {params && (
        <div className="summary-strip" style={{ marginBottom:16, fontSize:12, lineHeight:2 }}>
          {!gender && <span>P6 unavailable · </span>}
          {gender && (
            <span style={{ background: "#FAF7F2", border: "1px solid #D9CCB6", padding: "3px 9px", borderRadius: 999, marginRight: 8, fontWeight: 600 }}>
              {gender === "male" ? "P6: Male · Venus" : "P6: Female · Mars"}
            </span>
          )}
          <span className="planet-pill" style={{ marginRight:6 }}>MD: {params.currentMahadasha}</span>
          <span className="planet-pill" style={{ marginRight:6 }}>AD: {params.currentAntardasha}</span>
          <span className="planet-pill" style={{ marginRight:6 }}>PD: {params.pratyantardasha?.lord ?? "—"}</span>
          <span className="planet-pill" style={{ marginRight:6 }}>D1-7L: {params.d1SeventhLord}</span>
          <span className="planet-pill" style={{ marginRight:6 }}>D9-7L: {params.d9SeventhLord}</span>
          <span className="planet-pill" style={{ marginRight:6 }}>♄ {params.transitSaturn ? "H" + params.transitSaturn.house + " " + params.transitSaturn.sign : "—"}</span>
          <span className="planet-pill" style={{ marginRight:6 }}>♃ {params.transitJupiter ? "H" + params.transitJupiter.house + " " + params.transitJupiter.sign : "—"}</span>
          <span className="planet-pill" style={{ marginRight:6 }}>♀ {params.transitVenus ? "H" + params.transitVenus.house + " " + params.transitVenus.sign : "—"}</span>
          {params.mahadashaVargottama && <span className="badge badge-gold" style={{ marginRight:6 }}>MD Vargottama</span>}
          {params.antardashaVargottama && <span className="badge badge-purple">AD Vargottama</span>}
        </div>
      )}

      {/* ── ERROR ───────────────────────────────────────────── */}
      {error && (
        <div style={{ marginBottom:16, padding:"12px 16px", borderRadius:10,
          background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.3)",
          color:"#fca5a5", fontSize:13 }}>
          ⚠️ {error}&nbsp;
          <button onClick={retry} style={{ padding:"4px 10px",
            borderRadius:6, border:"1px solid rgba(239,68,68,0.4)", background:"transparent",
            color:"#fca5a5", cursor:"pointer", fontSize:11 }}>Retry</button>
        </div>
      )}

      {/* ── TABS ────────────────────────────────────────────── */}
      <div className="tabs" style={{ marginBottom:20 }}>
        {TABS.map(([key, label]) => (
          <button key={key} className={`tab${activeTab === key ? " active" : ""}`}
            onClick={() => setActiveTab(key)}>{label}</button>
        ))}
      </div>

      {evidence && (activeTab === "overview" || activeTab === "report") && (
        <div style={{ marginBottom: 14 }}><TimingEvidencePanel data={evidence} live={snapshot.live} /></div>
      )}

      {/* ── PARTNER COMPATIBILITY ─────────────────────────── */}
      <details className="card" style={{ marginBottom: 16 }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>
          Partner compatibility · {partnerChart?.name || "Add or select a saved chart"}
        </summary>
        <p style={{ fontSize: 12, color: "#6B635B", marginBottom: 12, lineHeight: 1.6 }}>
          Add a partner birth chart or pick a saved chart to score Ashtakoot (36-point) compatibility in commitment windows.
        </p>
        {savedCharts.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 10, color: "#6B635B", marginBottom: 6, letterSpacing: 1 }}>SAVED CHART</div>
            <select
              value={partnerSavedId}
              onChange={(e) => {
                const id = e.target.value;
                void applyPartnerFromSaved(id);
              }}
              style={{
                width: "100%",
                background: "#FAF7F2",
                border: "1px solid rgba(184,134,11,0.2)",
                borderRadius: 8,
                padding: "10px 12px",
                color: "#1A1A1A",
                fontSize: 12,
              }}
            >
              <option value="">— Select saved chart —</option>
              {savedCharts.map((c) => (
                <option key={c.id} value={c.id}>
                  {chartLabel(c)}
                </option>
              ))}
            </select>
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 10, marginBottom: 10 }}>
          <input
            placeholder="Partner name"
            value={partnerForm.name}
            onChange={(e) => setPartnerForm((f) => ({ ...f, name: e.target.value }))}
            className="pr-input"
            style={{ background: "#FAF7F2", border: "1px solid rgba(184,134,11,0.2)", borderRadius: 8, padding: "10px 12px", color: "#1A1A1A", fontSize: 12 }}
          />
          <input
            type="date"
            value={partnerForm.dob}
            onChange={(e) => setPartnerForm((f) => ({ ...f, dob: e.target.value }))}
            style={{ background: "#FAF7F2", border: "1px solid rgba(184,134,11,0.2)", borderRadius: 8, padding: "10px 12px", color: "#1A1A1A", fontSize: 12 }}
          />
          <input
            type="time"
            value={partnerForm.tob}
            onChange={(e) => setPartnerForm((f) => ({ ...f, tob: e.target.value }))}
            style={{ background: "#FAF7F2", border: "1px solid rgba(184,134,11,0.2)", borderRadius: 8, padding: "10px 12px", color: "#1A1A1A", fontSize: 12 }}
          />
          <select
            value={partnerForm.gender}
            onChange={(e) => {
              const g = e.target.value as "" | "male" | "female";
              setPartnerForm((f) => ({ ...f, gender: g }));
            }}
            style={{ background: "#FAF7F2", border: "1px solid rgba(184,134,11,0.2)", borderRadius: 8, padding: "10px 12px", color: "#1A1A1A", fontSize: 12 }}
          >
            <option value="">Gender (P6)</option>
            <option value="male">Male · Venus</option>
            <option value="female">Female · Mars</option>
          </select>
        </div>
        <div style={{ marginBottom: 10 }}>
          <CityAutocomplete
            label="Partner birth place"
            value={partnerCity}
            onQueryChange={(q) => setPartnerForm((f) => ({ ...f, city: q }))}
            onChange={(city) => {
              setPartnerCity(city);
              if (!city) {
                setPartnerForm((f) => ({ ...f, lat: null, lon: null, tz: null }));
                return;
              }
              setPartnerForm((f) => ({
                ...f,
                city: city.displayName,
                lat: city.latitude,
                lon: city.longitude,
                tz: ianaToUtcOffset(city.timezone, f.dob, f.tob),
              }));
            }}
          />
        </div>
        <button
          type="button"
          onClick={applyPartnerFromForm}
          style={{
            background: "rgba(200,160,48,0.15)",
            border: "1px solid rgba(200,160,48,0.35)",
            borderRadius: 8,
            padding: "10px 16px",
            color: "#e8cf8b",
            fontWeight: 700,
            cursor: "pointer",
            fontSize: 12,
          }}
        >
          Calculate partner chart
        </button>
        {partnerChart && <div style={{ marginTop:12 }}>
          {partnerNote && partnerRule?.chart !== partnerChart && <p>{partnerNote}</p>}
          <label>Partner P6 timing rule{" "}
            <select value={partnerGender ?? ""} onChange={e => {
              rememberP6(partnerSavedId, e.target.value);
              setPartnerRule({ chart:partnerChart, value:e.target.value });
            }}>
              <option value="">Unspecified · P6 unavailable</option>
              <option value="male">Male · Venus</option>
              <option value="female">Female · Mars</option>
            </select>
          </label>
          {partnerNote.startsWith("P6 suggested") && partnerRule?.chart !== partnerChart &&
            <button type="button" onClick={() => {
              rememberP6(partnerSavedId, partnerGender ?? "");
              setPartnerNote("P6 confirmed for this preview.");
            }}>Confirm</button>}
          <button type="button" onClick={() => { setPartnerChart(null); setPartnerSavedId(""); }}>Clear partner</button>
        </div>}
        {partnerMilan && (
          <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: 10, border: `1px solid ${partnerMilan.verdictColor}44`, background: `${partnerMilan.verdictColor}10` }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: partnerMilan.verdictColor }}>
              {partnerMilan.totalScore}/{partnerMilan.maxScore} Guna · {partnerMilan.verdict}
            </div>
            <p style={{ fontSize: 12, color: "#4A4238", marginTop: 6, lineHeight: 1.6 }}>{partnerMilan.recommendation}</p>
          </div>
        )}
        {partnerReadiness && (
          <div style={{ marginTop: 10, padding: "12px 14px", borderRadius: 10, border: `1px solid ${scoreColor(partnerReadiness.score)}44`, background: `${scoreColor(partnerReadiness.score)}10` }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: scoreColor(partnerReadiness.score) }}>
                Partner Chart Readiness · {partnerReadiness.status}
              </div>
              <span className="badge" style={{ color: scoreColor(partnerReadiness.score), border: `1px solid ${scoreColor(partnerReadiness.score)}44`, background: `${scoreColor(partnerReadiness.score)}14` }}>
                {partnerReadiness.score}/100
              </span>
            </div>
            <div style={{ marginTop: 8, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 8 }}>
              <div style={{ fontSize: 11, color: "#86efac", lineHeight: 1.55 }}>
                <strong>Supports:</strong> {partnerReadiness.signals.length ? partnerReadiness.signals.slice(0, 2).join(" ") : "No major partner support signal detected yet."}
              </div>
              <div style={{ fontSize: 11, color: "#fca5a5", lineHeight: 1.55 }}>
                <strong>Cautions:</strong> {partnerReadiness.cautions.length ? partnerReadiness.cautions.slice(0, 2).join(" ") : "No major partner readiness caution detected."}
              </div>
            </div>
          </div>
        )}
      </details>

      {/* ══════════════════════ OVERVIEW TAB ══════════════════ */}
      {activeTab === "overview" && (
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>

          {loading && <LoadingCard name={chart.name} />}

          {result && !loading && (
            <>
              {/* Score + Strength Card */}
              <div className="card" style={{ borderColor:`${scoreColor(score)}33` }}>
                <div style={{ display:"flex", alignItems:"center", gap:20, flexWrap:"wrap" }}>
                  <ScoreRing score={score} size={96} />
                  <div style={{ flex:1 }}>
                    <div className="card-tag">TIMING WINDOW — CLASSICAL RESEARCH LAYER</div>
                    <div style={{ fontFamily:"Cormorant Garamond,serif", fontSize:22, fontWeight:700,
                      color:scoreColor(score), marginBottom:6 }}>
                      {strengthDisplay(strength)} Readiness
                    </div>
                    <div style={{ fontSize:13, color:"#4A4238", lineHeight:1.8 }}>
                      {result.formats?.dashboardCard?.brief}
                    </div>
                    <div style={{ display:"flex", gap:8, marginTop:12, flexWrap:"wrap" }}>
                      {[
                        { label:"Fulfilled",          val:`${active}/8 √`,   col:"#22c55e"        },
                        { label:"Core Score",         val:`${score}/100`,    col:scoreColor(score) },
                        { label:"Observations",       val:`${bonusActive}/${bonusTotal} (+${bonusScore})`, col:"#38bdf8" },
                        { label:"Adjusted",           val:`${adjustedScore}/100`, col:scoreColor(adjustedScore) },
                        { label:"Mars Readiness",     val:`${mangalTiming.adjustment >= 0 ? "+" : ""}${mangalTiming.adjustment}`, col:mangalTiming.color },
                        { label:"Strength",           val:strengthDisplay(strength), col:scoreColor(score) },
                      ].map(stat => (
                        <div key={stat.label} style={{ padding:"6px 14px", borderRadius:8,
                          background:`${stat.col}18`, border:`1px solid ${stat.col}44`,
                          fontSize:12, color:stat.col, fontWeight:600 }}>
                          {stat.label}: {stat.val}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Mangal Dosha Timing Context */}
              <div className="card" style={{ borderColor:`${mangalTiming.color}33`,
                background:`linear-gradient(135deg,${mangalTiming.color}10,rgba(20,16,42,0.65))` }}>
                <div className="card-tag">✦ MANGAL DOSHA TIMING CONTEXT</div>
                <div style={{ display:"grid", gridTemplateColumns:"minmax(0,1fr) auto", gap:16, alignItems:"center" }}>
                  <div>
                    <div className="card-title serif" style={{ color:mangalTiming.color, marginBottom:6 }}>
                      {mangalTiming.label}
                    </div>
                    <div style={{ fontSize:12, color:"#4A4238", lineHeight:1.7 }}>
                      Classical timing remains the base score. This Mars layer adjusts commitment readiness by reading
                      Mangal severity, protection, activation and constructive potential.
                    </div>
                  </div>
                  <ScoreRing score={mangalTiming.score} size={74} />
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))", gap:8, marginTop:14 }}>
                  {[
                    { label:"Severity", val:mangalInsight ? `${mangalInsight.result.scores.natalSeverity}/100` : "—" },
                    { label:"Protection", val:mangalInsight ? `${mangalInsight.result.scores.protection}/100` : "—" },
                    { label:"Activation", val:mangalInsight ? `${mangalInsight.result.scores.activation}/100` : "—" },
                    { label:"Timing Delta", val:`${mangalTiming.adjustment >= 0 ? "+" : ""}${mangalTiming.adjustment}` },
                  ].map(item => (
                    <div key={item.label} style={{ padding:"8px 10px", borderRadius:8, border: "1px solid rgba(184,134,11,0.2)", background:"rgba(255,255,255,0.02)" }}>
                      <div style={{ fontSize:10, color:"#6B635B", textTransform:"uppercase", letterSpacing:1 }}>{item.label}</div>
                      <div style={{ fontSize:14, color: "#1A1A1A", fontWeight:700, marginTop:3 }}>{item.val}</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop:12, display:"grid", gap:6 }}>
                  {mangalTiming.notes.map(note => (
                    <div key={note} style={{ fontSize:11, color:"#6B635B", lineHeight:1.55 }}>• {note}</div>
                  ))}
                </div>
              </div>

              <details className="card">
                <summary style={{ cursor: "pointer" }}>
                  Timing evidence · PD {params.pratyantardasha?.lord ?? "unavailable"} · Punarbu {params.delay?.status ?? "unavailable"}
                </summary>
                {["D1", "D9"].map(key => {
                  const layer = result.shodashvargaWisdom?.find(item => item.key === key);
                  return layer && divs.some(d => d.key === key)
                    ? <div key={key}><strong>{layer.title}</strong><p>{layer.indicators.join(" · ")}</p></div>
                    : <p key={key}>{key} data unavailable</p>;
                })}
                {params.pratyantardasha && <p>
                  {params.pratyantardasha.lord} · {params.pratyantardasha.start.slice(0, 10)} to {params.pratyantardasha.end.slice(0, 10)} UTC.
                  {" "}{result.backendJson.pdSupport ? "Supports a tie-break." : "No independent tie-break."}
                </p>}
                <p>Punarbu is a traditional delay indicator. It does not determine a wedding date or change the score.</p>
                {params.delay?.factors.map(f => <div key={f}>{f}</div>)}
                {params.delay?.mitigations.map(f => <div key={f}>Mitigation · {f}</div>)}
              </details>

              {/* 8-Parameter Breakdown */}
              {result.backendJson?.parameters && (
                <div className="card">
                  <div className="card-tag">✦ 8-PARAMETER BREAKDOWN — CLASSICAL BINARY √/×</div>
                  <div className="card-title serif" style={{ marginBottom:4 }}>
                    {active}/8 Fulfilled — {active >= 6 ? "Classical Threshold Met ✦" : active >= 4 ? "Moderate Support" : "Below Threshold"}
                  </div>
                  <div style={{ fontSize:11, color:"#6B635B", marginBottom:14 }}>
                    √ fulfilled · ~ partial · × not met · — unavailable. Only fulfilled rules count toward the score.
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                    {Object.values(result.backendJson.parameters as Record<string, any>).map((p: any) => {
                      const isFulfilled = p.fulfilled === true;
                      const isPartial   = p.status === "partial";
                      const badge = p.status === "unavailable" ? "—" : isFulfilled ? "√" : isPartial ? "~" : "×";
                      const badgeCol = isFulfilled ? "#22c55e" : isPartial ? "#f97316" : "#6B635B";
                      const borderCol = isFulfilled ? "rgba(34,197,94,0.3)" : isPartial ? "rgba(249,115,22,0.2)" : "#FFFFFF";
                      const bg = isFulfilled ? "rgba(34,197,94,0.04)" : isPartial ? "rgba(249,115,22,0.03)" : "transparent";
                      return (
                        <div key={p.id} style={{ padding:"12px 16px", borderRadius:10,
                          border:`1px solid ${borderCol}`, background: bg,
                          display:"flex", alignItems:"center", gap:14 }}>
                          <div style={{ width:24, height:24, borderRadius:"50%", flexShrink:0,
                            background: `${badgeCol}22`, border:`1px solid ${badgeCol}55`,
                            display:"flex", alignItems:"center", justifyContent:"center",
                            fontFamily:"monospace", fontSize:14, fontWeight:700, color:badgeCol }}>
                            {badge}
                          </div>
                          <div style={{ flex:1 }}>
                            <div style={{ fontSize:13, fontWeight:600, color: "#1A1A1A", marginBottom:2 }}>
                              {p.name}
                            </div>
                            <div style={{ fontSize:11, color:"#6B635B" }}>{p.description}</div>
                            {p.evidence?.length > 0 && (
                              <div style={{ fontSize:11, color: isFulfilled ? "#166534" : isPartial ? "#92400e" : "#6B635B",
                                marginTop:4, lineHeight:1.5 }}>
                                {p.evidence.map((detail: string, index: number) => <div key={index}>{detail}</div>)}
                              </div>
                            )}
                          </div>
                          <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:4, minWidth:60 }}>
                            <div style={{ fontFamily:"Cormorant Garamond,serif", fontSize:20, fontWeight:700,
                              color: badgeCol }}>{badge}</div>
                            {isFulfilled && (
                              <div style={{ fontSize:9, color:"#22c55e", letterSpacing:1, fontWeight:700 }}>FULFILLED</div>
                            )}
                            {isPartial && (
                              <div style={{ fontSize:9, color:"#f97316", letterSpacing:1, fontWeight:700 }}>PARTIAL</div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Classical Observations (O2/O3) */}
              {bonusLayers.length > 0 && (
                <div className="card" style={{ borderColor:"rgba(56,189,248,0.25)" }}>
                  <div className="card-tag">✦ CLASSICAL OBSERVATIONS — O2 / O3</div>
                  <div className="card-title serif" style={{ marginBottom:6 }}>
                    Supporting Observations — {bonusActive}/{bonusTotal} active
                  </div>
                  <div style={{ fontSize:11, color:"#6B635B", marginBottom:14, lineHeight:1.6 }}>
                    O2 and O3 are supporting observations from classical timing research framework — not core parameters.
                    They add a small confidence nudge (+{bonusScore}) to the core {score}/100.
                    Adjusted: <strong style={{ color:scoreColor(adjustedScore) }}>{adjustedScore}/100</strong>.
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                    {bonusLayers.map(b => (
                      <div key={b.id} style={{ padding:"12px 16px", borderRadius:10,
                        border:`1px solid ${b.isActive ? "rgba(56,189,248,0.35)" : "#FFFFFF"}`,
                        background: b.isActive ? "rgba(56,189,248,0.05)" : "transparent" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                          <div style={{ width:8, height:8, borderRadius:"50%", flexShrink:0,
                            background: b.isActive ? "#38bdf8" : "#FFFFFF",
                            boxShadow: b.isActive ? "0 0 8px rgba(56,189,248,0.5)" : "none" }} />
                          <div style={{ flex:1 }}>
                            <div style={{ fontSize:13, fontWeight:600, color: "#1A1A1A" }}>{b.name}</div>
                            <div style={{ fontSize:11, color:"#6B635B" }}>{b.rule}</div>
                          </div>
                          <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:2, minWidth:60 }}>
                            <div style={{ fontFamily:"Cormorant Garamond,serif", fontSize:16, fontWeight:700,
                              color: b.isActive ? "#38bdf8" : "#6B635B" }}>+{b.points}<span style={{ fontSize:10, color:"#6B635B" }}>/{b.maxBonus}</span></div>
                            {b.isActive && <div style={{ fontSize:9, color:"#38bdf8", letterSpacing:1, fontWeight:700 }}>✓ ACTIVE</div>}
                          </div>
                        </div>
                        {b.isActive && b.evidence.length > 0 && (
                          <div style={{ marginTop:8, paddingTop:8, borderTop:"1px solid #FFFFFF",
                            fontSize:11, color:"#4A4238", lineHeight:1.6 }}>
                            {b.evidence[0]}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Safety Note */}
              <div style={{ padding:"12px 16px", borderRadius:10, background: "#FAF7F2",
                border: "1px solid rgba(184,134,11,0.2)", fontSize:11, color: "#6B635B", textAlign:"center" }}>
                These windows show when traditional timing rules align.
                Combine with D1 promise, D9 quality, Ashtakoot compatibility and practical readiness.
              </div>
            </>
          )}
        </div>
      )}

      {/* ══════════════════════ 18-MONTH WINDOW TAB ═══════════ */}
      {activeTab === "windows" && (
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>

          {(scanning || (!scanResult && !error)) && (
            <div className="card" style={{ textAlign:"center", padding:40 }}>
              <div style={{ fontSize:32, color:"#c8a030", marginBottom:12 }}>📅</div>
              <div style={{ fontFamily:"Cormorant Garamond,serif", fontSize:18, color: "#1A1A1A", marginBottom:8 }}>
                Scanning 12 Months...
              </div>
              <div style={{ fontSize:12, color:"#6B635B" }}>
                Checking dasha periods and transits day by day
              </div>
            </div>
          )}

          {scanResult && !scanning && (
            <>
              {monthPanel}
              {scanResult.transitions.length > 0 && (
                <div className="card">
                  <div className="card-tag">DASHA AND TRANSIT CHANGES</div>
                  <div style={{ maxHeight:260, overflowY:"auto" }}>
                    {scanResult.transitions.map(event => (
                      <div key={event.date + event.kind} style={{ display:"flex", flexWrap:"wrap", gap:10, padding:"8px 0", fontSize:13 }}>
                        <time dateTime={event.date}>{event.date}</time>
                        <strong>{event.kind}</strong>
                        <span>{event.from} → {event.to}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button onClick={retry} style={{ padding:"8px 16px", borderRadius:8,
                border:"1px solid rgba(200,160,48,0.3)", background:"rgba(200,160,48,0.06)",
                color:"#c8a030", cursor:"pointer", fontSize:12, fontWeight:600, alignSelf:"flex-end" }}>
                ↻ Re-Scan
              </button>
            </>
          )}
        </div>
      )}

      {/* ══════════════════════ NARRATIVE TAB ════════════════ */}
      {activeTab === "narrative" && (
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          {loading && <LoadingCard name={chart.name} />}
          {result && !loading && (
            <>
              {/* Headline */}
              <div className="card" style={{ borderColor:`${scoreColor(score)}33` }}>
                <div className="card-tag">✦ MARRIAGE TIMING — FULL NARRATIVE</div>
                <div className="card-title serif">
                  {result.formats?.dashboardCard?.title ?? "Classical Timing Assessment"}
                </div>
                <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap" }}>
                  <span className="badge badge-gold">Score: {score}/100</span>
                  <span className="badge" style={{
                    background:`${scoreColor(score)}18`, color:scoreColor(score),
                    border:`1px solid ${scoreColor(score)}44` }}>
                    {strengthDisplay(strength)}
                  </span>
                  <span className="badge badge-purple">{active}/8 √ Fulfilled</span>
                </div>
                <p style={{ fontSize:14, lineHeight:2.1, color:"#4A4238", whiteSpace:"pre-line" }}>
                  {result.userFacingNarrative}
                </p>
              </div>

              {/* Strongest evidence */}
              {result.backendJson?.strongestEvidence?.length > 0 && (
                <div className="card">
                  <div className="card-tag">✦ STRONGEST EVIDENCE</div>
                  <div className="card-title serif" style={{ marginBottom:12 }}>What&apos;s Supporting This Period</div>
                  {result.backendJson.strongestEvidence.map((ev: string, i: number) => (
                    <div key={i} style={{ padding:"10px 14px", borderRadius:8, marginBottom:8,
                      background:"rgba(200,160,48,0.05)", border:"1px solid rgba(200,160,48,0.2)",
                      fontSize:12, color:"#4A4238", lineHeight:1.7 }}>
                      <span style={{ color:"#c8a030", fontWeight:700 }}>✦ </span>{ev}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ══════════════════════ PDF REPORT TAB ═══════════════ */}
      {activeTab === "report" && (
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          {loading && <LoadingCard name={chart.name} />}
          {result && !loading && (
            <>
              {/* Report Header */}
              <div className="card" style={{ borderColor:"rgba(200,160,48,0.3)",
                background:"linear-gradient(135deg,rgba(200,160,48,0.05),rgba(124,58,237,0.04))" }}>
                <div className="card-tag">📋 MARRIAGE TIMING VALIDATOR — CLASSICAL RESEARCH LAYER</div>
                <div className="card-title serif" style={{ fontSize:22 }}>
                  {result.formats?.pdfSection?.title ?? "Marriage Timing Report"}
                </div>
                <div style={{ display:"flex", gap:10, flexWrap:"wrap", marginBottom:16 }}>
                  <span className="badge badge-gold">Score: {score}/100</span>
                  <span className="badge" style={{ background:`${scoreColor(score)}18`,
                    color:scoreColor(score), border:`1px solid ${scoreColor(score)}44` }}>
                    {strengthDisplay(strength)} Readiness
                  </span>
                  <span className="badge badge-purple">{active}/8 √ Fulfilled</span>
                </div>
                <p style={{ fontSize:13, lineHeight:1.9, color:"#4A4238" }}>
                  {result.formats?.pdfSection?.narrative}
                </p>
              </div>

              {/* All Parameters — PDF Style */}
              <div className="card">
                <div className="card-tag">✦ ALL 8 PARAMETERS — DETAILED</div>
                <div className="card-title serif" style={{ marginBottom:16 }}>Classical Timing Parameter Analysis</div>
                <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                  {(result.formats?.pdfSection?.parameters ?? []).map((p: any, i: number) => {
                    const isFulfilled = p.status === "fulfilled";
                    const isPartial   = p.status === "partial";
                    const badge = p.status === "unavailable" ? "—" : isFulfilled ? "√" : isPartial ? "~" : "×";
                    const badgeCol = isFulfilled ? "#22c55e" : isPartial ? "#f97316" : "#6B635B";
                    return (
                    <div key={i} style={{ padding:"16px 18px", borderRadius:12,
                      background: isFulfilled ? "rgba(34,197,94,0.04)" : isPartial ? "rgba(249,115,22,0.03)" : "rgba(0,0,0,0.15)",
                      border:`1px solid ${isFulfilled ? "rgba(34,197,94,0.25)" : isPartial ? "rgba(249,115,22,0.2)" : "#FFFFFF"}` }}>
                      <div style={{ display:"flex", justifyContent:"space-between",
                        alignItems:"center", marginBottom:10 }}>
                        <div style={{ fontFamily:"Cormorant Garamond,serif", fontSize:16,
                          fontWeight:600, color: "#1A1A1A" }}>{p.name}</div>
                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                          <div style={{ background:`${badgeCol}22`, padding:"4px 14px", borderRadius:6,
                            fontSize:22, fontFamily:"monospace", color: badgeCol, fontWeight:700 }}>
                            {badge}
                          </div>
                          {isFulfilled && <span className="badge badge-gold">FULFILLED</span>}
                        </div>
                      </div>
                      <p style={{ fontSize:12, color:"#6B635B", lineHeight:1.8, margin:0 }}>
                        {p.explanation}
                      </p>
                    </div>
                    );
                  })}
                </div>
              </div>

              {/* Expert Interpretation */}
              <div className="card">
                <div className="card-tag">✦ EXPERT INTERPRETATION</div>
                <div className="card-title serif" style={{ marginBottom:12 }}>Reading Summary</div>
                <p style={{ fontSize:13, lineHeight:1.9, color:"#4A4238" }}>
                  {result.formats?.pdfSection?.interpretation}
                </p>
              </div>

              {scanResult && monthPanel}

              {/* Safety Boundary */}
              <div style={{ padding:"14px 18px", borderRadius:10, background: "#FAF7F2",
                border: "1px solid rgba(184,134,11,0.2)", fontSize:12, color: "#6B635B", lineHeight:1.8 }}>
                ⚠️ <strong style={{ color:"#6B635B" }}>Safety Boundary:</strong>&nbsp;
                {result.overallIntegration?.safetyBoundary ??
                  "No death, widowhood, infertility, divorce certainty or guaranteed negative event prediction. This engine gives timing confidence layers only. Combine with D1 marriage promise, D9 quality, Ashtakoot, KP 2-7-11 and real-life readiness for complete picture."}
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Refresh button ───────────────────────────────────── */}
      {result && !loading && (
        <div style={{ marginTop:16, textAlign:"right" }}>
          <button onClick={retry}
            style={{ padding:"8px 16px", borderRadius:8,
              border:"1px solid rgba(200,160,48,0.3)", background:"rgba(200,160,48,0.06)",
              color:"#c8a030", cursor:"pointer", fontSize:12, fontWeight:600 }}>
            ↻ Refresh All Analysis
          </button>
        </div>
      )}
    </>
  );
}

// ── Loading Card ──────────────────────────────────────────────
function LoadingCard({ name }: { name: string }) {
  return (
    <div className="card" style={{ textAlign:"center", padding:48 }}>
      <div style={{ fontSize:40, marginBottom:16, color:"#c8a030" }}>✦</div>
      <div style={{ fontFamily:"Cormorant Garamond,serif", fontSize:18, color: "#1A1A1A", marginBottom:8 }}>
        Analyzing Classical Timing Parameters...
      </div>
      <div style={{ fontSize:12, color:"#6B635B" }}>
        Evaluating 8 timing parameters for {name}
      </div>
    </div>
  );
}
