"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { calculateTransitReport, TransitBase } from "@/lib/astro-engine/transits";
import { normalizeChartForTransit, toRashi } from "@/lib/astro-engine/chart-normalize";
import { useUserChart } from "@/lib/user-chart";
import NorthIndianChart from "@/components/north-indian-chart";
import { NakshatraChakraWheel } from "@/components/dasha/NakshatraChakraWheel";
import { runNavtaraIntelligence } from "@/lib/astro-engine/navtara-engine";
import { EngineStateCard } from "@/components/engine-state-card";
import { PremiumFeature } from "@/components/premium-feature";
import { useLanguage } from "@/lib/language-context";
import "@/app/dashboard/shared.css";

const TransitRipplePanelV2 = dynamic(
  () => import("@/components/transit/TransitRipplePanelV2").then((mod) => mod.TransitRipplePanelV2),
  { ssr: false },
);

const AREA_ICON: Record<string, string> = {
  career: "💼",
  love: "💞",
  money: "💰",
  health: "🧘",
  family: "🏡",
  spirituality: "🕉️",
};

const BASE_COPY: Record<TransitBase, { label: string; short: string; detail: string; bestFor: string }> = {
  moon: {
    label: "Moon Base",
    short: "Default daily reading",
    detail: "Reads transits from your Moon sign. Best for emotional pressure, felt timing, mental state, and day-to-day decision rhythm.",
    bestFor: "Use first for daily guidance, caution windows, and how the transit will feel.",
  },
  lagna: {
    label: "Lagna Base",
    short: "External event layer",
    detail: "Reads transits from your ascendant. Best for visible events, practical outcomes, body, work, family, and real-world movement.",
    bestFor: "Use second to confirm whether the Moon signal can manifest as an external event.",
  },
};

function startOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(12, 0, 0, 0);
  return copy;
}

function shiftDays(d: Date, days: number) {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function toDateInputValue(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function TransitPage() {
  const { tp, ts } = useLanguage();
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "overview"
      ? "overview"
      : searchParams.get("tab") === "chart"
      ? "chart"
      : "ripple";
  const [base, setBase] = useState<TransitBase>("moon");
  const [selectedDate, setSelectedDate] = useState<Date>(() => startOfDay(new Date()));
  const [pageTab, setPageTab] = useState<"overview" | "chart" | "ripple">(initialTab);
  const [chartStyle, setChartStyle] = useState<"kundli" | "navtara">("kundli");
  const { chart: userChart, loading, hasUserChart } = useUserChart();

  // The tab mirrors Next's external URL state when browser navigation changes the query string.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "overview") {
      setPageTab("overview");
    } else if (tabParam === "chart") {
      setPageTab("chart");
    } else if (tabParam === "ripple") {
      setPageTab("ripple");
    }
  }, [searchParams]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const navtaraIntel = useMemo(() => {
    if (!userChart) return null;
    try {
      return runNavtaraIntelligence(userChart);
    } catch (e) {
      console.warn("Failed to build Navtara for transit page:", e);
      return null;
    }
  }, [userChart]);

  const transitChart = useMemo(() => {
    if (!userChart) return null;
    return normalizeChartForTransit(userChart);
  }, [userChart]);

  const report = useMemo(() => {
    if (!transitChart) return null;
    return calculateTransitReport({ chart: transitChart, base, date: selectedDate });
  }, [transitChart, base, selectedDate]);

  const [transitOverlayMode, setTransitOverlayMode] = useState<"natal" | "gochar" | "dual">("dual");

  const natalView = useMemo(() => {
    if (!userChart) return null;
    const lagnaNum =
      base === "lagna"
        ? (typeof userChart.lagnaNum === "number" ? userChart.lagnaNum : toRashi(userChart.lagnaRashi))
        : (userChart.planets?.Moon?.signNum ?? Math.floor(((userChart.planets?.Moon?.lon ?? 0) % 360) / 30) % 12);

    const planets: Record<string, { house: number; retrograde: boolean; signNum: number; rashi: number }> = {};
    if (userChart.planets) {
      for (const [name, p] of Object.entries(userChart.planets)) {
        const signNum = typeof p.signNum === "number" ? p.signNum : Math.floor(((p.lon ?? 0) % 360) / 30) % 12;
        const houseFromBase = ((signNum - lagnaNum + 12) % 12) + 1;
        planets[name] = {
          house: houseFromBase,
          signNum,
          rashi: signNum,
          retrograde: Boolean(p.retrograde),
        };
      }
    }
    return { lagnaNum, planets };
  }, [userChart, base]);

  const chartView = useMemo(() => {
    if (!userChart || !report) return null;
    const lagnaNum =
      base === "lagna"
        ? (typeof userChart.lagnaNum === "number" ? userChart.lagnaNum : toRashi(userChart.lagnaRashi))
        : (userChart.planets?.Moon?.signNum ?? Math.floor(((userChart.planets?.Moon?.lon ?? 0) % 360) / 30) % 12);

    const planets: Record<
      string,
      { house: number; retrograde: boolean; signNum: number; rashi: number }
    > = {};
    for (const p of report.planets) {
      planets[p.planet] = {
        house: p.houseFromBase,
        signNum: p.rashi,
        rashi: p.rashi,
        retrograde: p.retrograde,
      };
    }
    return { lagnaNum, planets };
  }, [userChart, report, base]);

  const areaScores = Array.isArray(report?.areaScores) ? report.areaScores : [];
  const topArea = [...areaScores].sort((a, b) => b.score - a.score)[0] ?? {
    area: "balance",
    score: 50,
    summary: "Keep actions steady today.",
  };
  const alerts = Array.isArray(report?.alerts) ? report.alerts : [];
  const caution = alerts.filter((a) => a.severity === "high" || a.severity === "medium");
  const opportunities = alerts.filter((a) => a.type === "opportunity");
  const planets = Array.isArray(report?.planets) ? report.planets : [];

  return (
    <main className="tr-wrap">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Outfit:wght@300;400;500;600&display=swap');
        .tr-wrap {
          min-height: 100vh;
          background: var(--al-bg, #FAF7F2);
          color: var(--al-text, #1A1A1A);
          padding: 24px 16px 90px;
          font-family: var(--font-outfit), 'Outfit', sans-serif;
        }
        .tr-shell {
          max-width: 1140px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .tr-hero {
          background: #FFFFFF;
          border: 1px solid rgba(184, 134, 11, 0.28);
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 20px -4px rgba(184, 134, 11, 0.12);
        }
        .tr-kicker {
          font-size: 10px;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: #8C6508;
          margin-bottom: 8px;
          font-weight: 700;
          font-family: monospace;
        }
        .tr-title {
          font-family: var(--font-cormorant), 'Cormorant Garamond', Georgia, serif;
          font-size: 32px;
          line-height: 1.1;
          color: #1A1A1A;
          font-weight: 700;
        }
        .tr-sub {
          font-size: 13px;
          color: #5C5248;
          margin-top: 6px;
        }
        .tr-row {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          align-items: center;
          justify-content: space-between;
        }
        .tr-switch {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .tr-btn {
          padding: 7px 13px;
          border-radius: 10px;
          border: 1px solid rgba(184, 134, 11, 0.22);
          background: #FAF5EB;
          color: #5C5248;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
          transition: all 0.15s ease;
        }
        .tr-btn.active {
          border-color: #B8860B;
          background: #FFFFFF;
          color: #8C6508;
          font-weight: 700;
          box-shadow: 0 2px 6px rgba(184, 134, 11, 0.15);
        }
        .tr-base-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }
        .tr-base-card {
          text-align: left;
          padding: 13px 14px;
          border-radius: 12px;
          border: 1px solid rgba(184, 134, 11, 0.2);
          background: #FAF7F2;
          color: #5C5248;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .tr-base-card.active {
          border-color: #B8860B;
          background: #FFFDF5;
          color: #1A1A1A;
          box-shadow: 0 2px 6px rgba(184, 134, 11, 0.12);
        }
        .tr-base-title {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 13px;
          font-weight: 800;
          color: inherit;
        }
        .tr-base-tag {
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.9px;
          color: #8C6508;
          font-family: monospace;
          font-weight: 700;
        }
        .tr-base-copy {
          margin: 7px 0 0;
          font-size: 12px;
          line-height: 1.55;
          color: #5C5248;
        }
        .tr-base-card.active .tr-base-copy {
          color: #3D3834;
        }
        .tr-date {
          display: flex;
          gap: 8px;
          align-items: center;
          flex-wrap: wrap;
        }
        .tr-date input {
          background: #FAF7F2;
          border: 1px solid rgba(184, 134, 11, 0.25);
          border-radius: 8px;
          color: #1A1A1A;
          padding: 7px 10px;
          font-size: 12px;
        }
        .tr-grid {
          display: grid;
          grid-template-columns: repeat(12, 1fr);
          gap: 14px;
        }
        .tr-card {
          background: #FFFFFF;
          border: 1px solid rgba(184, 134, 11, 0.25);
          border-radius: 16px;
          padding: 20px 24px;
          box-shadow: 0 4px 20px -4px rgba(184, 134, 11, 0.12);
        }
        .span-8 { grid-column: span 8; }
        .span-4 { grid-column: span 4; }
        .span-12 { grid-column: span 12; }
        .tr-h {
          font-family: var(--font-cormorant), 'Cormorant Garamond', Georgia, serif;
          font-size: 22px;
          color: #1A1A1A;
          font-weight: 700;
        }
        .tr-p {
          font-size: 13.5px;
          color: #3D3834;
          line-height: 1.7;
        }
        .tr-pill {
          font-size: 10px;
          color: #8C6508;
          border: 1px solid rgba(184, 134, 11, 0.25);
          background: #FAF5EB;
          padding: 3px 8px;
          border-radius: 999px;
          font-weight: bold;
          font-family: monospace;
        }
        .tr-alerts {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          margin-top: 12px;
        }
        .tr-alert {
          background: #FAF8F5;
          border: 1px solid rgba(184, 134, 11, 0.2);
          border-left: 4px solid #B8860B;
          border-radius: 12px;
          padding: 14px 16px;
        }
        .tr-alert h4 {
          font-size: 13.5px;
          margin-bottom: 6px;
          color: #1A1A1A;
          font-weight: 700;
        }
        .tr-alert p {
          font-size: 13px;
          color: #5C5248;
          line-height: 1.65;
        }
        .tr-areas {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }
        .tr-area {
          background: #FAF8F5;
          border: 1px solid rgba(184, 134, 11, 0.2);
          border-left: 4px solid rgba(184, 134, 11, 0.4);
          border-radius: 12px;
          padding: 14px 16px;
        }
        .tr-area-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }
        .tr-bar {
          height: 6px;
          border-radius: 999px;
          background: #E8E2D8;
          overflow: hidden;
        }
        .tr-fill {
          height: 100%;
          background: linear-gradient(90deg, #B8860B, #D4AF37);
        }
        .tr-planets {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }
        .tr-planet {
          background: #FAF8F5;
          border: 1px solid rgba(184, 134, 11, 0.2);
          border-left: 4px solid #B8860B;
          border-radius: 12px;
          padding: 14px 16px;
        }
        .tr-muted {
          color: #6B635B;
          font-size: 12px;
        }
        .tr-chart-wrap {
          display: flex;
          justify-content: center;
          padding: 12px 0;
        }
        @media (max-width: 1024px) {
          .span-8, .span-4 { grid-column: span 12; }
          .tr-planets, .tr-areas { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 640px) {
          .tr-wrap { padding: 16px 12px 80px; }
          .tr-title { font-size: 26px; }
          .tr-areas, .tr-planets, .tr-alerts, .tr-base-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <PremiumFeature feature="Transits (Gochar Engine)" requiredTier="elite">
        <div className="tr-shell">
        {/* Top Unified Gochar Nav Bar */}
        <section
          className="rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 transition-all"
          style={{
            background: "#FFFFFF",
            border: "1px solid rgba(184, 134, 11, 0.28)",
            boxShadow: "0 4px 20px -4px rgba(184, 134, 11, 0.12)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🪐</span>
            <div>
              <div
                className="font-serif text-lg sm:text-xl font-bold"
                style={{ color: "#1A1A1A" }}
              >
                Vedic Gochar & Transit Intelligence
              </div>
              <div
                className="font-mono text-[9px] uppercase tracking-wider font-bold"
                style={{ color: "#8C6508" }}
              >
                Moshier Analytical Ephemeris 0.01° Sidereal Lahiri
              </div>
            </div>
          </div>

          <div
            className="flex items-center p-1 rounded-xl text-xs"
            style={{
              background: "#FAF5EB",
              border: "1px solid rgba(184, 134, 11, 0.25)",
            }}
          >
            {(["overview", "chart", "ripple"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all ${
                  pageTab === tab
                    ? "bg-[#FFFFFF] text-[#8C6508] font-bold shadow-xs border border-[#B8860B]"
                    : "text-[#6B635B] hover:text-[#1A1A1A]"
                }`}
                onClick={() => setPageTab(tab)}
              >
                {tab === "overview"
                  ? "Daily Overview"
                  : tab === "chart"
                  ? "Moon/Lagna Chart"
                  : "Interactive Ripple 2.0"}
              </button>
            ))}
          </div>
        </section>

        {pageTab === "ripple" ? (
          <TransitRipplePanelV2 />
        ) : loading || !hasUserChart || !report ? (
          <EngineStateCard
            title="Transit Engine"
            loading={loading}
            loadingText="Loading your current Gochar..."
            emptyText="Please complete onboarding to unlock transit analysis."
          />
        ) : pageTab === "chart" ? (
          <section className="tr-card span-12">
            <div className="tr-row" style={{ marginBottom: 12 }}>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="tr-h">Transit Chart</h2>
                <div className="tr-switch">
                  <button
                    type="button"
                    className={`tr-btn ${chartStyle === "kundli" ? "active" : ""}`}
                    onClick={() => setChartStyle("kundli")}
                  >
                    North Indian Kundli
                  </button>
                  <button
                    type="button"
                    className={`tr-btn ${chartStyle === "navtara" ? "active" : ""}`}
                    onClick={() => setChartStyle("navtara")}
                  >
                    27-Nakshatra Navtara Chakra
                  </button>
                </div>
              </div>

              {chartStyle === "kundli" && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="tr-switch">
                    <button
                      type="button"
                      className={`tr-btn ${transitOverlayMode === "natal" ? "active" : ""}`}
                      onClick={() => setTransitOverlayMode("natal")}
                    >
                      ✦ Natal Planets
                    </button>
                    <button
                      type="button"
                      className={`tr-btn ${transitOverlayMode === "gochar" ? "active" : ""}`}
                      onClick={() => setTransitOverlayMode("gochar")}
                    >
                      Live Gochar Transits
                    </button>
                    <button
                      type="button"
                      className={`tr-btn ${transitOverlayMode === "dual" ? "active" : ""}`}
                      onClick={() => setTransitOverlayMode("dual")}
                    >
                      Dual Overlay
                    </button>
                  </div>
                  <div className="tr-switch">
                    <button
                      type="button"
                      className={`tr-btn ${base === "moon" ? "active" : ""}`}
                      onClick={() => setBase("moon")}
                    >
                      Moon base
                    </button>
                    <button
                      type="button"
                      className={`tr-btn ${base === "lagna" ? "active" : ""}`}
                      onClick={() => setBase("lagna")}
                    >
                      Lagna base
                    </button>
                  </div>
                </div>
              )}
            </div>

            {chartStyle === "kundli" ? (
              <>
                <p className="tr-p" style={{ marginBottom: 16 }}>
                  {transitOverlayMode === "natal"
                    ? `Showing your permanent natal birth chart planets in houses from your ${base === "lagna" ? "ascendant" : "Moon sign"}.`
                    : transitOverlayMode === "gochar"
                    ? `Showing today's live transit planets moving through houses from your ${base === "lagna" ? "ascendant" : "Moon sign"}.`
                    : `Dual Overlay active: Comparing your birth chart planets with today's live Gochar transits side-by-side in each house.`}
                </p>
                {chartView && (
                  <div className="tr-chart-wrap" style={{ flexDirection: "column", alignItems: "center", gap: 12 }}>
                    <NorthIndianChart
                      lagnaNum={chartView.lagnaNum}
                      planets={transitOverlayMode === "gochar" ? chartView.planets : (natalView?.planets || chartView.planets)}
                      overlayPlanets={transitOverlayMode === "dual" ? chartView.planets : undefined}
                      size={340}
                    />
                    {transitOverlayMode === "dual" && (
                      <div className="flex items-center gap-4 text-xs font-semibold" style={{ background: "#FAF7F2", padding: "6px 16px", borderRadius: "999px", border: "1px solid rgba(184,134,11,0.2)" }}>
                        <span className="flex items-center gap-1.5 text-[#1A1A1A]">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#f97316]" />
                          <span>Natal Planets (जन्मकालिक)</span>
                        </span>
                        <span className="text-[#8C6508]">|</span>
                        <span className="flex items-center gap-1.5 text-[#059669]">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#059669]" />
                          <span>Live Gochar ᴳ (आज का गोचर)</span>
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="py-2">
                <p className="tr-p" style={{ marginBottom: 16 }}>
                  Live Gochar Transits mapped directly over your 27-Nakshatra Navtara Chakra. Color signs identify: 🔴 Red (Vadha 7, Vipat 3, Pratyari 5), 🟠 Orange (Janma 1, 10, 19), 🟢 Green (Sampat 2, Kshema 4, Sadhaka 6, Mitra 8, Parama Mitra 9).
                </p>
                {navtaraIntel && userChart && (
                  <NakshatraChakraWheel
                    intel={navtaraIntel}
                    tp={tp}
                    chart={userChart}
                    initialMode="GOCHAR"
                    transitDate={selectedDate}
                  />
                )}
              </div>
            )}
          </section>
        ) : (
          <>
            <section className="tr-hero">
              <div className="tr-row">
                <div>
                  <div className="tr-kicker">Live Gochar</div>
                  <h1 className="tr-title">Moon-First Transit Engine</h1>
                  <p className="tr-sub">
                    {selectedDate.toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}{" "}
                    · {BASE_COPY[base].label}
                  </p>
                </div>
                <div className="tr-date">
                  <button
                    type="button"
                    className="tr-btn"
                    onClick={() => setSelectedDate((d) => shiftDays(d, -1))}
                  >
                    ← Prev
                  </button>
                  <input
                    type="date"
                    value={toDateInputValue(selectedDate)}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setSelectedDate(startOfDay(new Date(`${e.target.value}T12:00:00`)));
                    }}
                  />
                  <button
                    type="button"
                    className="tr-btn"
                    onClick={() => setSelectedDate((d) => shiftDays(d, 1))}
                  >
                    Next →
                  </button>
                  <button
                    type="button"
                    className="tr-btn"
                    onClick={() => setSelectedDate(startOfDay(new Date()))}
                  >
                    Now
                  </button>
                </div>
              </div>
            </section>

            <section className="tr-hero" style={{ padding: 16 }}>
              <div className="tr-base-grid">
                {(["moon", "lagna"] as const).map((nextBase) => (
                  <button
                    key={nextBase}
                    type="button"
                    className={`tr-base-card ${base === nextBase ? "active" : ""}`}
                    onClick={() => setBase(nextBase)}
                  >
                    <div className="tr-base-title">
                      <span>{BASE_COPY[nextBase].label}</span>
                      <span className="tr-base-tag">{BASE_COPY[nextBase].short}</span>
                    </div>
                    <p className="tr-base-copy">{BASE_COPY[nextBase].detail}</p>
                  </button>
                ))}
              </div>
            </section>

            <section className="tr-grid">
              <article className="tr-card span-8">
                <h2 className="tr-h">Best window: {topArea.area}</h2>
                <p className="tr-p">{report.summary}</p>
                <p className="tr-muted" style={{ marginTop: 10 }}>
                  {BASE_COPY[base].bestFor}
                </p>
              </article>
              <article className="tr-card span-4">
                <h3 className="tr-h">{report.baseLabel}</h3>
                <p className="tr-p">{BASE_COPY[base].detail}</p>
              </article>

              {caution.length > 0 && (
                <article className="tr-card span-12">
                  <div className="tr-row">
                    <h3 className="tr-h">Transit alerts</h3>
                    <span className="tr-pill">{caution.length} active</span>
                  </div>
                  <div className="tr-alerts">
                    {caution.slice(0, 4).map((a, i) => (
                      <div className="tr-alert" key={`${a.title}-${i}`}>
                        <h4>{a.title}</h4>
                        <p>{a.description}</p>
                      </div>
                    ))}
                  </div>
                </article>
              )}

              {opportunities.length > 0 && (
                <article className="tr-card span-12">
                  <h3 className="tr-h">Opportunities</h3>
                  <div className="tr-alerts">
                    {opportunities.slice(0, 4).map((a, i) => (
                      <div className="tr-alert" key={`${a.title}-${i}`}>
                        <h4>{a.title}</h4>
                        <p>{a.description}</p>
                      </div>
                    ))}
                  </div>
                </article>
              )}

              <article className="tr-card span-12">
                <h3 className="tr-h">Life area strength</h3>
                <div className="tr-areas">
                  {areaScores.map((a) => (
                    <div className="tr-area" key={a.area}>
                      <div className="tr-area-top">
                        <strong>
                          {AREA_ICON[a.area]} {a.area}
                        </strong>
                        <strong>{a.score}</strong>
                      </div>
                      <div className="tr-bar">
                        <div className="tr-fill" style={{ width: `${a.score}%` }} />
                      </div>
                      <p className="tr-muted" style={{ marginTop: 8 }}>
                        {a.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </article>

              <article className="tr-card span-12">
                <h3 className="tr-h">Planetary positions</h3>
                <div className="tr-planets">
                  {planets.map((p) => (
                    <div className="tr-planet" key={p.planet}>
                      <div className="tr-row">
                        <strong>{tp(p.planet)}</strong>
                        <span className="tr-muted">{p.effect}</span>
                      </div>
                      <p className="tr-muted">
                        {ts(p.rashiName)} {p.degreeInRashi}°{p.retrograde ? " (R)" : ""}
                      </p>
                      <p className="tr-muted">
                        H{p.houseFromBase} from {p.baseLabel}
                      </p>
                      {p.natalHitPlanets.length > 0 && (
                        <p className="tr-muted">
                          Activates: {p.natalHitPlanets.join(", ")}
                        </p>
                      )}
                      <p className="tr-p" style={{ marginTop: 6 }}>
                        {p.note}
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            </section>
          </>
        )}
      </div>
      </PremiumFeature>
    </main>
  );
}
