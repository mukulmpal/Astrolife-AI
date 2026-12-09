"use client";

import { useMemo, useState } from "react";
import type { ChartData } from "@/lib/astro-engine/calculations";
import {
  analyzeYoginiPeriod,
  buildYoginiDashaSystem,
  getYoginiAntardashas,
  getYoginiPratyantardashas,
  getYoginiSookshmas,
  type YoginiPeriod,
} from "@/lib/astro-engine/yogini-dasha";

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function fmtDur(years: number) {
  if (years >= 1) {
    const y = Math.floor(years);
    const m = Math.round((years - y) * 12);
    return m > 0 ? `${y}y ${m}m` : `${y}y`;
  }
  const days = Math.round(years * 365.25);
  if (days >= 30) return `${(days / 30.4).toFixed(1)}m`;
  return `${Math.max(1, days)}d`;
}

function toneStyles(tone: "supportive" | "mixed" | "challenging") {
  if (tone === "supportive") {
    return { badge: "bg-emerald-50 text-emerald-800 border-emerald-200", label: "Supportive", scoreColor: "text-emerald-700" };
  }
  if (tone === "challenging") {
    return { badge: "bg-rose-50 text-rose-800 border-rose-200", label: "Caution / Remedy", scoreColor: "text-rose-700" };
  }
  return { badge: "bg-amber-50 text-amber-800 border-amber-200", label: "Mixed / Dual", scoreColor: "text-amber-800" };
}

export function YoginiDashaExplorer({ chart }: { chart: ChartData }) {
  const system = useMemo(() => buildYoginiDashaSystem(chart), [chart]);
  const [cycleTab, setCycleTab] = useState<number>(system.current.mahadasha.cycleNumber || 1);
  const [selectedMD, setSelectedMD] = useState<YoginiPeriod>(system.current.mahadasha);
  const [selectedAD, setSelectedAD] = useState<YoginiPeriod | null>(system.current.antardasha);
  const [selectedPD, setSelectedPD] = useState<YoginiPeriod | null>(system.current.pratyantardasha);

  const cycleTimeline = useMemo(
    () => system.timeline.filter((p) => p.cycleNumber === cycleTab),
    [system.timeline, cycleTab]
  );

  const activeADList = useMemo(() => getYoginiAntardashas(selectedMD), [selectedMD]);
  const effectiveAD = useMemo(
    () => activeADList.find((a) => a.yogini === selectedAD?.yogini && a.parentYogini === selectedMD.yogini) ?? activeADList[0],
    [activeADList, selectedAD, selectedMD]
  );
  const activePDList = useMemo(() => getYoginiPratyantardashas(effectiveAD), [effectiveAD]);
  const effectivePD = useMemo(
    () => activePDList.find((p) => p.yogini === selectedPD?.yogini && p.parentYogini === effectiveAD.yogini) ?? activePDList[0],
    [activePDList, selectedPD, effectiveAD]
  );
  const activeSDList = useMemo(() => getYoginiSookshmas(effectivePD), [effectivePD]);

  const analysis = useMemo(
    () => analyzeYoginiPeriod(chart, selectedMD, effectiveAD),
    [chart, selectedMD, effectiveAD]
  );
  const ts = toneStyles(analysis.tone);

  return (
    <div className="space-y-6">
      {/* Birth Start Formula & Vimshottari Bridge */}
      <section className="rounded-2xl border border-[rgba(184,134,11,0.28)] bg-[#FAF8F5] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#B8860B] font-bold">
              ✦ 36-Year Yogini Clock · Birth Calculation Proof
            </p>
            <p className="text-sm font-bold text-[#1A1A1A] mt-1">{system.birthStart.formulaTrace}</p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${ts.badge}`}>
            Score {analysis.score}/95 · {ts.label}
          </span>
        </div>
        <p className="text-xs text-[#6B635B] leading-relaxed">{system.vimshottariBridge}</p>
      </section>

      {/* Live 4-Level Hierarchy Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Yogini Mahadasha", p: system.current.mahadasha, extra: `Occ #${system.current.mahadasha.occurrenceNumber} · ${system.current.mahadasha.cycleNakshatra}` },
          { label: "Yogini Antardasha", p: system.current.antardasha, extra: `in ${system.current.mahadasha.yogini} MD` },
          { label: "Pratyantardasha", p: system.current.pratyantardasha, extra: `in ${system.current.antardasha.yogini} AD` },
          { label: "Sookshma Dasha", p: system.current.sookshma, extra: `${system.current.sookshma.lord} Micro-Trigger` },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[rgba(184,134,11,0.24)] bg-white p-4 shadow-sm"
            style={{ borderTop: `3px solid ${item.p.color}` }}
          >
            <p className="text-[10px] uppercase tracking-widest text-[#6B635B] font-bold">{item.label}</p>
            <p className="text-xl font-bold text-[#1A1A1A] mt-1">
              {item.p.yogini} <span className="text-sm font-semibold text-[#B8860B]">({item.p.lord})</span>
            </p>
            <p className="text-[11px] text-[#6B635B] mt-0.5">{item.extra}</p>
            <div className="mt-2 h-1.5 w-full bg-[#EFE9DD] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${item.p.progressPercent.toFixed(1)}%`, background: item.p.color }}
              />
            </div>
            <p className="text-[11px] text-[#6B635B] mt-1.5">
              {fmtDate(item.p.startDate)} – {fmtDate(item.p.endDate)}
            </p>
          </div>
        ))}
      </section>

      {/* 36-Year Cycle Switcher + MD Timeline */}
      <section className="rounded-2xl border border-[rgba(184,134,11,0.22)] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#B8860B] font-bold">
              108-Year Timeline Across 3 Occurrence Cycles
            </p>
            <p className="text-xs text-[#6B635B] mt-0.5">
              Click any Yogini period to inspect Cycle Nakshatra, Pada-split Dasha Lagna & Upachara remedies.
            </p>
          </div>
          <div className="flex gap-2">
            {[
              { c: 1, label: "Cycle 1 (0–36y)" },
              { c: 2, label: "Cycle 2 (36–72y)" },
              { c: 3, label: "Cycle 3 (72–108y)" },
            ].map((btn) => (
              <button
                key={btn.c}
                onClick={() => setCycleTab(btn.c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  cycleTab === btn.c
                    ? "bg-[#B8860B] text-white border-[#B8860B]"
                    : "bg-[#FAF7F2] text-[#6B635B] border-amber-900/15 hover:bg-amber-50"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {cycleTimeline.map((md) => {
            const isSel = md.startDate.getTime() === selectedMD.startDate.getTime() && md.yogini === selectedMD.yogini;
            return (
              <button
                key={`${md.yogini}-${md.occurrenceNumber}-${md.startDate.getTime()}`}
                onClick={() => {
                  setSelectedMD(md);
                  const ads = getYoginiAntardashas(md);
                  const actAd = ads.find((a) => a.isActive) ?? ads[0];
                  setSelectedAD(actAd);
                  const pds = getYoginiPratyantardashas(actAd);
                  setSelectedPD(pds.find((p) => p.isActive) ?? pds[0]);
                }}
                className={`text-left rounded-xl p-3.5 border transition ${
                  isSel
                    ? "border-[#B8860B] bg-[#FAF6EC] ring-1 ring-[#B8860B]/40"
                    : "border-[rgba(184,134,11,0.18)] bg-[#FFFEFA] hover:border-[#B8860B]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: md.color }} />
                    <span className="font-bold text-sm text-[#1A1A1A]">
                      {md.yogini} <span className="text-[#B8860B]">({md.lord})</span>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100/70 text-[#8A6400] font-bold">
                      {md.occurrenceNumber}x · {md.cycleNakshatra}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {md.isActive && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold">
                        ACTIVE
                      </span>
                    )}
                    <span className="text-xs font-bold text-[#6B635B]">{fmtDur(md.durationYears)}</span>
                  </div>
                </div>
                <p className="text-[11px] text-[#6B635B] mt-1">
                  {fmtDate(md.startDate)} – {fmtDate(md.endDate)} · Cycle Lord: {md.cycleNakshatraLord}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Paragraph-Driven Human Story (Plain Language For Seekers) */}
      <section className="rounded-2xl border border-[rgba(184,134,11,0.3)] bg-[#FFFCF6] p-5 sm:p-6 shadow-sm space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-[#B8860B] font-bold">
              ✦ Your Personal Yogini Story (Human-Tone Reading)
            </p>
            <h3 className="text-lg sm:text-xl font-bold text-[#1A1A1A] mt-0.5">
              {analysis.humanStory.headline}
            </h3>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${ts.badge}`}>
            {selectedMD.yogini} · {analysis.score}%
          </span>
        </div>

        <div className="space-y-3 text-sm text-[#3A332C] leading-relaxed">
          <p>{analysis.humanStory.openingChapter}</p>
          <p>{analysis.humanStory.innerShiftAndTiming}</p>
          <p>{analysis.humanStory.practicalGuidance}</p>
          <p className="rounded-xl bg-[#FAF5E8] border border-amber-900/15 p-3 text-[13px] text-[#2B241D]">
            <strong className="text-[#8A6400]">Simple Ritual &amp; Reset: </strong>
            {analysis.humanStory.remedyStory}
          </p>
        </div>
      </section>

      {/* 3-Pillar Per-Chart Deep Analysis */}
      <section className="rounded-2xl border border-[rgba(184,134,11,0.28)] bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-amber-900/10 pb-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#B8860B] font-bold">
              Deep 3-Pillar Audit · {selectedMD.yogini} ({analysis.lord}) + {effectiveAD.yogini} AD ({effectiveAD.lord})
            </p>
            <h3 className="text-xl font-bold text-[#1A1A1A] mt-1">
              Occ #{analysis.occurrenceNumber}: {analysis.cycleNakshatra} Star (Lord {analysis.cycleNakshatraLord})
            </h3>
            <p className="text-sm text-[#4A4238] mt-1.5 leading-relaxed">{analysis.chartNarrative}</p>
          </div>
          <div className="text-right">
            <div className={`text-3xl font-extrabold ${ts.scoreColor}`}>{analysis.score}%</div>
            <div className="text-[11px] text-[#6B635B] font-semibold">{analysis.functionalRole}</div>
          </div>
        </div>

        {/* Pillar 1: Parashari Dignity, Vargas, Tripod, Paaka Rasi */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#FAF8F5] border border-amber-900/12 p-4 space-y-2">
            <p className="text-xs uppercase tracking-wider text-[#B8860B] font-bold">
              1. Parashari Role, Vargas &amp; Tripod of Life
            </p>
            <p className="text-xs text-[#1A1A1A]">
              <strong>Natal Placement:</strong> {analysis.lord} in H{analysis.natalHouse} ({analysis.natalSign}) · Dignity:{" "}
              <strong>{analysis.natalDignity}</strong>
              {analysis.retrograde ? " · Retrograde" : ""}
              {analysis.neechabhangaActive ? ` · Neechabhanga (${analysis.neechabhangaReason})` : ""}
            </p>
            <p className="text-xs text-[#1A1A1A]">
              <strong>Vargas:</strong> {analysis.divisionalStrength.summary}
            </p>
            <p className="text-xs text-[#1A1A1A]">
              <strong>Navtara:</strong> {analysis.navtara.icon} {analysis.navtara.taraName} (#{analysis.navtara.taraNum}) —{" "}
              {analysis.navtara.meaning}
            </p>
            <p className="text-xs text-[#4A4238]">
              <strong>PVR Tripod:</strong> {analysis.tripodOfLife.summary}
            </p>
            <p className="text-xs text-[#4A4238]">
              <strong>Paaka Rasi ({analysis.paakaRasi.sign}):</strong>{" "}
              {analysis.paakaRasi.pvrSignals.join(" · ") || "Neutral house distribution"}
            </p>
            {analysis.retrogradeMythGuardNote && (
              <p className="text-[11px] text-amber-900 bg-amber-100/60 rounded-lg p-2">
                ✦ {analysis.retrogradeMythGuardNote}
              </p>
            )}
            {analysis.halfSplitNote && (
              <p className="text-[11px] text-indigo-900 bg-indigo-50 rounded-lg p-2">✦ {analysis.halfSplitNote}</p>
            )}
          </div>

          {/* Activated Houses Table */}
          <div className="rounded-xl bg-[#FAF8F5] border border-amber-900/12 p-4">
            <p className="text-xs uppercase tracking-wider text-[#B8860B] font-bold mb-2">
              2. Activated Natal Houses &amp; Lords ({selectedMD.yogini})
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {analysis.activatedHouses.map((ah) => (
                <div key={ah.house} className="rounded-lg bg-white border border-amber-900/10 p-2 text-xs">
                  <div className="font-bold text-[#1A1A1A]">
                    H{ah.house} · {ah.sign}
                  </div>
                  <div className="text-[11px] text-[#6B635B]">Lord: {ah.signLord}</div>
                  {ah.occupants.length > 0 && (
                    <div className="text-[10px] text-[#B8860B] font-semibold mt-0.5">In: {ah.occupants.join(", ")}</div>
                  )}
                </div>
              ))}
            </div>
            {analysis.antardashaModifier && (
              <p className="text-xs text-[#1A1A1A] mt-3 p-2 rounded-lg bg-white border border-amber-900/10">
                <strong>Sub-Period Trigger:</strong> {analysis.antardashaModifier.heavyPunchNote}
              </p>
            )}
          </div>
        </div>

        {/* Pillar 2: Generalized 4-Pada Split Dasha Lagna Rotation */}
        <div className="rounded-xl bg-[#FAF8F5] border border-amber-900/12 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs uppercase tracking-wider text-[#B8860B] font-bold">
              3. Rotated Yogini Dasha Lagna (Pada-Split Sign Windows)
            </p>
            <span className="text-[11px] text-[#6B635B]">
              {analysis.cycleNakshatra} → {analysis.dashaLagnaSegments.length} Lagna Segment(s)
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.dashaLagnaSegments.map((seg) => (
              <div
                key={`${seg.sign}-${seg.padas}`}
                className={`rounded-xl bg-white p-3.5 border ${
                  seg.isActiveSegment ? "border-[#B8860B] ring-1 ring-[#B8860B]/30" : "border-amber-900/12"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-bold text-sm text-[#1A1A1A]">
                    {seg.sign} Dasha Lagna ({seg.padas}/4 Padas · {seg.proportionPercent}%)
                  </span>
                  <span className="text-[11px] font-bold text-[#B8860B]">{seg.durationMonths} mos</span>
                </div>
                <p className="text-[11px] text-[#6B635B] mb-2">
                  {fmtDate(seg.startDate)} – {fmtDate(seg.endDate)}
                </p>
                <div className="space-y-1 text-xs text-[#1A1A1A]">
                  <p>
                    • <strong>Yogini Lord ({seg.yoginiLordView.planet}):</strong> Rotated H{seg.yoginiLordView.rotatedHouse} (Rules H
                    {seg.yoginiLordView.rotatedLordshipHouses.join("/H")})
                  </p>
                  <p>
                    • <strong>Star Lord ({seg.cycleNakshatraLordView.planet}):</strong> Rotated H
                    {seg.cycleNakshatraLordView.rotatedHouse} (Rules H{seg.cycleNakshatraLordView.rotatedLordshipHouses.join("/H")})
                  </p>
                  {seg.activeArudhasInSign.length > 0 && (
                    <p className="text-[11px] text-emerald-800">✦ Arudhas in {seg.sign}: {seg.activeArudhasInSign.join(", ")}</p>
                  )}
                  {seg.pvrSignals.length > 0 && (
                    <p className="text-[11px] text-[#6B635B]">{seg.pvrSignals.slice(0, 2).join(" · ")}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* 3-Equal-Parts PVR Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
            {analysis.threeParts.map((tpItem) => (
              <div key={tpItem.part} className="rounded-lg bg-white border border-amber-900/10 p-2.5">
                <p className="text-[10px] font-bold uppercase text-[#B8860B]">{tpItem.label}</p>
                <p className="text-[11px] font-semibold text-[#1A1A1A] mt-0.5">{tpItem.dominantDriver}</p>
                <p className="text-[11px] text-[#6B635B] mt-0.5">{fmtDate(tpItem.startDate)} – {fmtDate(tpItem.endDate)}</p>
              </div>
            ))}
          </div>

          {/* V.P. Goel Ch. 3 Formula: 3 Reference Points, Promise AD, Override & 11th Cross */}
          <div className="rounded-xl bg-white border border-amber-900/12 p-3.5 space-y-1.5 text-xs text-[#1A1A1A]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#B8860B]">
              ✦ V.P. Goel Formula Audit (24-Slot Circular Chakra · Progress Exchange)
            </p>
            <p>
              <strong>3 Reference Points:</strong> (1) {analysis.vpGoelFormula.threeReferencePoints.nakshatraLordInD1} · (2){" "}
              {analysis.vpGoelFormula.threeReferencePoints.nakshatraLordInProgress} · (3){" "}
              {analysis.vpGoelFormula.threeReferencePoints.dashaFromNakInterpretation}
            </p>
            <p>
              <strong>Promise-Fulfilling AD:</strong> {analysis.vpGoelFormula.promiseFulfillingSubLord.note}
            </p>
            {analysis.vpGoelFormula.overridePlanets.length > 0 && (
              <p className="text-amber-900">
                <strong>Mutual Overrider Planets (influence both Dasha &amp; Star lords):</strong>{" "}
                {analysis.vpGoelFormula.overridePlanets.join(", ")}
              </p>
            )}
            {analysis.vpGoelFormula.rahuKetuNodeContext && (
              <p className="text-indigo-900">
                <strong>Node Dispositor Rule ({analysis.vpGoelFormula.rahuKetuNodeContext.nodePlanet}):</strong> Acts via{" "}
                {analysis.vpGoelFormula.rahuKetuNodeContext.dispositor} (Natal H
                {analysis.vpGoelFormula.rahuKetuNodeContext.dispositorHouseInD1})
                {analysis.vpGoelFormula.rahuKetuNodeContext.conjoinedWithNode.length > 0
                  ? ` + conjoined ${analysis.vpGoelFormula.rahuKetuNodeContext.conjoinedWithNode.join(", ")}`
                  : ""}
                {analysis.vpGoelFormula.rahuKetuNodeContext.sankataKetuNote
                  ? ` · ${analysis.vpGoelFormula.rahuKetuNodeContext.sankataKetuNote}`
                  : ""}
              </p>
            )}
            <p>
              <strong>Birth Lagna ↔ 11th Cross:</strong>{" "}
              {analysis.vpGoelFormula.eleventhAndBirthLagnaCross.highlightNote}
            </p>
            <div className="mt-2 pt-2 border-t border-amber-900/10">
              <p className="text-[11px] font-bold text-[#0369a1]">
                ✦ {analysis.liveGochar.summary}
              </p>
              {analysis.liveGochar.alerts.length > 0 && (
                <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[11px] text-[#334155]">
                  {analysis.liveGochar.alerts.map((al, i) => (
                    <li key={i}>{al}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Pillar 3: Positive Channeling + Upachara & Mantra Remedies */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#FAF8F5] border border-amber-900/12 p-4 space-y-2">
            <p className="text-xs uppercase tracking-wider text-[#B8860B] font-bold">
              4. Positive Utilization &amp; Career Alignment
            </p>
            <p className="text-xs text-[#4A4238]">{analysis.positiveChanneling.reason}</p>
            <ul className="list-disc pl-4 space-y-1 text-xs text-[#1A1A1A]">
              {analysis.positiveChanneling.paths.map((path, idx) => (
                <li key={idx}>{path}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-[#FAF8F5] border border-amber-900/12 p-4 space-y-2">
            <p className="text-xs uppercase tracking-wider text-[#B8860B] font-bold">
              5. Shastric Mantras &amp; 27-Nakshatra Upachara
            </p>
            <div className="rounded-lg bg-white border border-amber-900/10 p-2.5 space-y-1 text-xs text-[#1A1A1A]">
              <p>
                <strong>Primary Upachara ({analysis.cycleNakshatra}):</strong> #
                {analysis.remedies.cycleNakshatraUpachara.upacharaNumber}{" "}
                {analysis.remedies.cycleNakshatraUpachara.upacharaName} —{" "}
                {analysis.remedies.cycleNakshatraUpachara.hindiTitle}
              </p>
              <p className="text-[11px] text-[#4A4238]">
                <strong>Samagri:</strong> {analysis.remedies.cycleNakshatraUpachara.itemOrOffering}
              </p>
              <p className="text-[11px] text-[#4A4238]">
                {analysis.remedies.cycleNakshatraUpachara.procedureNarrativeHinglish}
              </p>
              <p className="text-[11px] text-[#6B635B] pt-1 border-t border-amber-900/10">
                <strong>Lord Star Upachara ({analysis.lord}):</strong> #
                {analysis.remedies.natalLordNakshatraUpachara.upacharaNumber}{" "}
                {analysis.remedies.natalLordNakshatraUpachara.upacharaName} (
                {analysis.remedies.natalLordNakshatraUpachara.itemOrOffering})
              </p>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-xs text-[#1A1A1A]">
              {analysis.remedies.specificMantras.map((m, idx) => (
                <li key={idx}>{m}</li>
              ))}
            </ul>
            {analysis.remedies.behavioralRule && (
              <p className="text-[11px] font-semibold text-rose-800 bg-rose-50 rounded-lg p-2">
                ⚠ Behavioral Rule: {analysis.remedies.behavioralRule}
              </p>
            )}
            {analysis.remedies.trikonaVehicleHint && (
              <p className="text-[11px] text-[#4A4238]">{analysis.remedies.trikonaVehicleHint}</p>
            )}
          </div>
        </div>

        {/* AD / PD / Sookshma Drill-Down */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <div className="rounded-xl bg-[#FAF8F5] border border-amber-900/12 p-3">
            <p className="text-[10px] font-bold uppercase text-[#B8860B] mb-2">
              Antardashas in {selectedMD.yogini}
            </p>
            <div className="space-y-1">
              {activeADList.map((ad) => {
                const isPromise = ad.yogini === analysis.vpGoelFormula.promiseFulfillingSubLord.matchingYoginiAD;
                const isActiveAdMatch =
                  ad.yogini === system.current.antardasha.yogini &&
                  selectedMD.startDate.getTime() === system.current.mahadasha.startDate.getTime();
                return (
                  <button
                    key={`${ad.yogini}-${ad.startDate.getTime()}`}
                    onClick={() => {
                      setSelectedAD(ad);
                      const pds = getYoginiPratyantardashas(ad);
                      setSelectedPD(pds[0]);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex justify-between items-center border ${
                      effectiveAD.yogini === ad.yogini
                        ? "bg-white border-[#B8860B] font-bold text-[#1A1A1A]"
                        : "bg-white/60 border-transparent text-[#4A4238] hover:bg-white"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 flex-wrap">
                      <span>
                        {ad.yogini} ({ad.lord})
                      </span>
                      {isPromise && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-[#8A6400] font-extrabold">
                          ★ Promise
                        </span>
                      )}
                      {isActiveAdMatch && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-extrabold">
                          NOW
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-[#6B635B]">{fmtDur(ad.durationYears)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF8F5] border border-amber-900/12 p-3">
            <p className="text-[10px] font-bold uppercase text-[#B8860B] mb-2">
              Pratyantardashas in {effectiveAD.yogini}
            </p>
            <div className="space-y-1">
              {activePDList.map((pd) => (
                <button
                  key={`${pd.yogini}-${pd.startDate.getTime()}`}
                  onClick={() => setSelectedPD(pd)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex justify-between items-center border ${
                    effectivePD.yogini === pd.yogini
                      ? "bg-white border-[#B8860B] font-bold text-[#1A1A1A]"
                      : "bg-white/60 border-transparent text-[#4A4238] hover:bg-white"
                  }`}
                >
                  <span>
                    {pd.yogini} ({pd.lord})
                  </span>
                  <span className="text-[10px] text-[#6B635B]">{fmtDur(pd.durationYears)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF8F5] border border-amber-900/12 p-3">
            <p className="text-[10px] font-bold uppercase text-[#B8860B] mb-2">
              Sookshmas in {effectivePD.yogini}
            </p>
            <div className="space-y-1">
              {activeSDList.map((sd) => (
                <div
                  key={`${sd.yogini}-${sd.startDate.getTime()}`}
                  className={`px-2.5 py-1.5 rounded-lg text-xs flex justify-between items-center border ${
                    sd.isActive ? "bg-emerald-50 border-emerald-300 font-bold" : "bg-white/60 border-transparent"
                  }`}
                >
                  <span>
                    {sd.yogini} ({sd.lord})
                  </span>
                  <span className="text-[10px] text-[#6B635B]">
                    {fmtDate(sd.startDate)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
