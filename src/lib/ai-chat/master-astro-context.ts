// src/lib/ai-chat/master-astro-context.ts
// AstroLife Master Multi-Engine Context Generator for AI Chat
// Unifies ALL 13+ Astrological & Esoteric Engines into a single, structured,
// evidence-rich context payload for LLM prompts.

import type { ChartData, PlanetData } from "../astro-engine/calculations";
import { runNavtaraIntelligence } from "../astro-engine/navtara-engine";
import { resolvePlanetTattvaRemedy } from "../astro-engine/navtara-remedies";
import { buildNakshatraRemedyLlmPromptBlock } from "../astro-engine/nakshatra-remedy-engine";
import { evaluateTransitNakshatraRemedy } from "../astro-engine/transit-nakshatra-remedies";
import { evaluateDashaActivationWindows } from "../astro-engine/transit-trigger";
import { runKPEngine } from "../astro-engine/kp";
import { calculateLalKitab } from "../astro-engine/lalkitab";
import { buildJaiminiChart } from "../astro-engine/jaimini";
import { detectYogas, calculateYogaScore } from "../astro-engine/yogas";
import { calculateAshtakavarga } from "../astro-engine/ashtakavarga";
import { calculateShadbala } from "../astro-engine/shadbala";
import { calculateMedical } from "../astro-engine/medical";
import { calculateNumerology } from "../astro-engine/numerology";
import { buildNatalChartFromAnyChart, generateGemstoneReport, SIGN_RULERS, type ZodiacSign } from "../astro-engine/gemstone";
import { calculateSpecialLagnas } from "../astro-engine/special-lagnas";
import { calculateVastu } from "../astro-engine/vastu";
import { runAstroVastuHitEngine } from "../astro-engine/astro-vastu-hit-engine";
import { runVastuPurushaMandalaEngine } from "../astro-engine/vastu-purusha-mandala-engine";
import { calculateSarvatobhadra } from "../astro-engine/sarvatobhadra";
import { scanMarriageWindows } from "../astro-engine/marriage-window-scanner";
import { calculateLineageKarma } from "../astro-engine/lineage-karma";
import { evaluateMarriageIntelligence } from "../astro-engine/marriage-intelligence";
import { detectConditionalDashas } from "../astro-engine/marriage-timing-kn-rao";
import { evaluateCorePlanetRemedy, getMoonSharingGuide, resolveContextualRemedies } from "../astro-engine/core-planet-remedies";
import { buildMasterTransitRadarDossier } from "../astro-engine/property-transit-predictor";
import { evaluateVargaCrossDignity, evaluateExaltedInMKS, evaluateWhoseProblemIsIt, type VargaDignity } from "../astro-engine/d1-vs-varga-dignity";
import { evaluateFunctionalDebilityGemstoneGuard, evaluateNadiDebilityPeak } from "../astro-engine/functional-debility-guard";
import { evaluateKetuSynergy } from "../astro-engine/ketu-synergy-circuit";
import { evaluateTwelfthHouseIntelligence } from "../astro-engine/twelfth-house-intelligence";
import { evaluateMoonDispositorHealthTiming } from "../astro-engine/transit-health-timing";
import { evaluateTradingRisk } from "../astro-engine/trading-risk-guardrail";
import { evaluateCareerSpecifier } from "../astro-engine/career-specifier";
import { resolvePilgrimagePrescription } from "../astro-engine/pilgrimage-engine";
import { getTrikaBhavaRemedyAnalysis } from "../astro-engine/trika-remedies-engine";
import { generateSimpleKundliDossierData } from "../astro-engine/simple-kundli-dossier-engine";
import { buildFutureTransitTimeline } from "../astro-engine/future-transit-timeline";
import { computeNatalOuterPlanets } from "../astro-engine/outer-planets-engine";
import { auditUserWearables, PRESET_SAMPLE_ITEMS } from "../astro-engine/bio-wearable-audit-engine";
import { generateAstroTattooAudit } from "../astro-engine/astro-tattoo-engine";
import { evaluateAllGoalActivations } from "../astro-engine/goal-house-activation-engine";
import { evaluateDateMuhurat } from "../astro-engine/muhurat";
import { detectMoonBoundarySensitivity } from "../astro-engine/lunar-boundary";
import { normalizeChartForTransit } from "../astro-engine/chart-normalize";
import { calculateTransitReport } from "../astro-engine/transits";
import { generateTransitPurchaseGuidance } from "../astro-engine/transit-purchase-guidance";
import { calculatePrashna } from "../astro-engine/prashna";

/**
 * Builds a comprehensive, unified astrological context from ALL engines.
 * Each section is wrapped in protective try-catches to ensure 100% resilience.
 */
export function buildMasterAstroContext(chart: ChartData | null | undefined): string {
  if (!chart || !chart.planets || !chart.lagnaRashi) {
    return "";
  }

  const sections: string[] = [];

  // ── 1. CORE NATAL IDENTITY ──────────────────────────────────────────────────
  try {
    const activeMD = chart.dashas?.find((d) => d.active);
    const activeAD = chart.antardasha?.find((a) => a.active);
    const planetSummary = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]
      .map((p) => {
        const d = chart.planets[p];
        if (!d) return null;
        const retro = d.retrograde ? " (R)" : "";
        const dignity = d.dignity ? ` [${d.dignity}]` : "";
        return `${p}: ${d.sign} H${d.house} (${d.degree}°${d.minutes}' ${d.nakshatra} P${d.pada})${dignity}${retro}`;
      })
      .filter(Boolean)
      .join("; ");

    sections.push(`### 1. CORE NATAL IDENTITY & PLACEMENTS
- Native: ${chart.name || "Seeker"} | DOB: ${chart.dob} ${chart.tob} | Place: ${chart.city} (Lat ${chart.lat?.toFixed(2)}°, Lon ${chart.lon?.toFixed(2)}°)
- Ascendant (Lagna): ${chart.lagnaRashi} at ${chart.lagnaLon?.toFixed(2)}°
- Planetary Coordinates: ${planetSummary}
- Active Vimshottari Dasha: Mahadasha ${activeMD?.planet || "Unknown"} (${activeMD?.start?.getFullYear() ?? ""}-${activeMD?.end?.getFullYear() ?? ""}) · Antardasha ${activeAD?.planet || "Unknown"}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Core identity error:", err);
  }

  // ── 2. NAVTARA MASTER ENGINE INTELLIGENCE ───────────────────────────────────
  try {
    const navtara = runNavtaraIntelligence(chart);
    const activeAudit = navtara.dashaAudit;

    const layer1 = activeAudit?.layers?.[0];
    const layer2 = activeAudit?.layers?.[1];
    const layer3 = activeAudit?.layers?.[2];

    const layer1Info = layer1
      ? `Layer 1 (${layer1.label}: ${layer1.planet}): Tara #${layer1.tara.taraNum} ${layer1.tara.name} (${layer1.tara.category}, ${layer1.paryaya})`
      : "Layer 1: N/A";

    const layer2Info = layer2
      ? `Layer 2 (${layer2.label}: ${layer2.planet}): Tara #${layer2.tara.taraNum} ${layer2.tara.name} (${layer2.tara.category})`
      : "Layer 2: N/A";

    const layer3Info = layer3
      ? `Layer 3 (${layer3.label} [${layer3.basis}]: ${layer3.planet}): Tara #${layer3.tara.taraNum} ${layer3.tara.name} (${layer3.tara.category})`
      : "";

    const patternInfo = activeAudit
      ? `Dasha Pattern: ${activeAudit.pattern} (${activeAudit.patternSeverity} severity) — ${activeAudit.patternDescription}`
      : "Dasha Audit: Pending";

    const boundaryText = navtara.boundaryAlerts.length > 0
      ? navtara.boundaryAlerts.map((b) => `${b.alertText} [${b.severity}]`).join("; ")
      : "All planets secure well within Nakshatra boundaries (no Lahiri-KP boundary shifts).";

    // Active Dasha Tattva Remedy
    let tattvaRemedyText = "";
    if (activeAudit?.activeMahadasha) {
      const dPlanet = activeAudit.activeMahadasha;
      const pData = chart.planets[dPlanet];
      if (pData) {
        const rem = resolvePlanetTattvaRemedy(
          dPlanet,
          pData.sign,
          pData.signNum,
          pData.house,
          pData.bhavaHouse !== pData.house ? pData.bhavaHouse : undefined
        );
        tattvaRemedyText = `Tattva Upay: Element ${rem.tattva} (${rem.tattvaVector.sanskritName}). Method: ${rem.harmonizationGuidance}`;
        if (rem.specificPrescription) {
          tattvaRemedyText += ` Specific Substance: ${rem.specificPrescription.substances.join(", ")} (${rem.specificPrescription.traditionalMethod}).`;
        }
      }
    }

    // Transit Trigger Windows
    let triggerWindowsText = "";
    if (activeAudit?.activeMahadasha) {
      const dPlanet = activeAudit.activeMahadasha;
      const isConcern = activeAudit.pattern === "DOUBLE_CONCERN" || activeAudit.pattern === "TRIPLE_CONCERN";
      const triggers = evaluateDashaActivationWindows(dPlanet, isConcern);
      triggerWindowsText = triggers.map((t) => `${t.triggerPlanet} into ${t.targetSign} (${t.windowType === "ACTIVATION_WINDOW" ? "Golden Activation" : "Caution Period"})`).join("; ");
    }

    sections.push(`### 2. NAVTARA MASTER ENGINE (CHITRAPAKSHA & KP SYNERGY)
- Birth Star (Janma Nakshatra): ${navtara.birthNakshatra.name} (Pada ${navtara.birthPada}) · Lord: ${navtara.birthNakshatra.lord} · Devta: ${navtara.birthNakshatra.devta} · Quality: ${navtara.birthNakshatra.primaryQuality}
- 27th Support Star Shield (Preceding Star): ${navtara.supportStarShield.nakshatra.name} (${navtara.supportStarShield.nakshatra.lord}) — Anchor: ${navtara.supportStarShield.anchors.symbol} / ${navtara.supportStarShield.anchors.bird} (Archetype: Mor-Pankh Shield)
- Birth Star Quality Profile: Channelling Lord ${navtara.qualityProfile.channellingLord} · Innate Temperament: ${navtara.qualityProfile.temperamentTitle} (${navtara.qualityProfile.description})
- 3-Layer Dasha Audit:
  ✦ ${layer1Info}
  ✦ ${layer2Info}
  ${layer3Info ? `✦ ${layer3Info}` : ""}
  ✦ ${patternInfo}
- Boundary Sensitivity Alerts: ${boundaryText}
${tattvaRemedyText ? `- Remedial Prescription: ${tattvaRemedyText}` : ""}
${triggerWindowsText ? `- Dasha Transit Triggers: ${triggerWindowsText}` : ""}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Navtara error:", err);
  }

  // ── 2B. AUTHENTIC NAKSHATRA & ELEMENTAL REMEDY INTELLIGENCE ─────────────────
  try {
    const nakshatraRemedyBlock = buildNakshatraRemedyLlmPromptBlock(chart);
    if (nakshatraRemedyBlock) {
      sections.push(nakshatraRemedyBlock);
    }
  } catch (err) {
    console.warn("[MasterAstroContext] Nakshatra remedy block error:", err);
  }

  // ── 2C. TRANSIT NAKSHATRA & 27 SHIVLING UPACHARAS ENGINE ─────────────────────
  try {
    const transitRemedy = evaluateTransitNakshatraRemedy(chart);
    if (transitRemedy) {
      const shiv = transitRemedy.shivlingRemedy;
      const adShiv = transitRemedy.antardashaShivlingRemedy;
      const takYog = transitRemedy.distanceAnalysis;
      const belief = transitRemedy.beliefGuidanceHinglish;

      const pRemedies = transitRemedy.house6PlantRemedies.map((r) => `${r.planet}: ${r.plantName} — ${r.careInstructionsHinglish}`).join("; ");
      const fRemedies = transitRemedy.house8FruitRemedies.map((r) => `${r.planet}: ${r.fruitName} — ${r.donationGuidanceHinglish}`).join("; ");
      const dRemedies = transitRemedy.house12DonationRemedies.map((r) => `${r.planet} (${r.targetCategory}): ${r.donationTypeHinglish} — ${r.warningHinglish}`).join("; ");

      sections.push(`### 2C. TRANSIT NAKSHATRA & 27 SHIVLING UPACHARAS ENGINE
- Active Mahadasha Lord (${transitRemedy.activeDashaLord}) Transit Placement:
  ✦ Transit: ${transitRemedy.transitSign} in Nakshatra #${transitRemedy.transitNakshatraNumber} (${transitRemedy.transitNakshatra})
  ✦ Navtara from Moon: Tara #${transitRemedy.taraNumber} ${transitRemedy.taraName} (${transitRemedy.taraRelationType}) — ${transitRemedy.taraExplanationHinglish}
  ✦ Prescribed Shivling Upachara: Upachara #${shiv.upacharaNumber} ${shiv.upacharaName} — ${shiv.hindiTitle}
  ✦ Sacred Offering: ${shiv.itemOrOffering}
  ✦ Significance: ${shiv.significanceHinglish}
  ✦ Procedure: ${shiv.procedureNarrativeHinglish}
${adShiv ? `- Active Antardasha Lord (${transitRemedy.activeAntardashaLord}) Transit Upachara:
  ✦ Transit: ${transitRemedy.antardashaTransitSign} in Nakshatra #${transitRemedy.antardashaTransitNakshatraNumber} (${transitRemedy.antardashaTransitNakshatra})
  ✦ Shivling Upachara: Upachara #${adShiv.upacharaNumber} ${adShiv.upacharaName} (${adShiv.hindiTitle}) — Offering: ${adShiv.itemOrOffering}` : ""}
${takYog ? `- Dasha-Antardasha Distance & Harmonics:
  ✦ Mutual Axis: ${takYog.mutualAxis} (${takYog.impactDescriptionHinglish})
  ✦ Tak Yog (6/8 Alert): ${takYog.isTakYog ? `⚠️ ACTIVE: ${takYog.takYogRemedyHinglish}` : "Clean (No Tak Yog friction)"}` : ""}
- House 6/8/12 Remedial Regimen:
  ✦ 6th House Plant Shraddha (Blind Faith): ${belief.house6MessageHinglish} | Placements: ${pRemedies || "None"}
  ✦ 8th House Fruits & Transformation: ${fRemedies || "None"}
  ✦ 12th House Strict Parikshan (Never Blindly Believe): ${belief.house12MessageHinglish} | Donations: ${dRemedies || "None"}`);
    }
  } catch (err) {
    console.warn("[MasterAstroContext] Transit Nakshatra Shivling error:", err);
  }

  // ── 2D. PRE-COMPUTED MAJOR TRANSIT TIMELINE (2025–2030) ──────────────────
  try {
    const moonSign = chart.planets?.Moon?.sign || chart.lagnaRashi;
    const timeline = buildFutureTransitTimeline(chart.lagnaRashi, moonSign);
    sections.push(timeline.promptBlock);
  } catch (err) {
    console.warn("[MasterAstroContext] Future transit timeline error:", err);
  }

  // ── 3. KP SYSTEM (KRISHNAMURTI PADDHATI) ────────────────────────────────────
  try {
    const kp = runKPEngine(chart);
    const keyCusps = [
      kp.cusps[0] ? `H1 (Lagna): ${kp.cusps[0].sign} | Star: ${kp.cusps[0].starLord} | Sub: ${kp.cusps[0].subLord}` : null,
      kp.cusps[1] ? `H2 (Wealth): ${kp.cusps[1].sign} | Sub: ${kp.cusps[1].subLord}` : null,
      kp.cusps[6] ? `H7 (Marriage): ${kp.cusps[6].sign} | Star: ${kp.cusps[6].starLord} | Sub: ${kp.cusps[6].subLord}` : null,
      kp.cusps[9] ? `H10 (Career): ${kp.cusps[9].sign} | Star: ${kp.cusps[9].starLord} | Sub: ${kp.cusps[9].subLord}` : null,
      kp.cusps[10] ? `H11 (Gains): ${kp.cusps[10].sign} | Sub: ${kp.cusps[10].subLord}` : null,
    ].filter(Boolean).join(" · ");

    const topicPromises = kp.significators
      .filter((s) => ["career", "marriage", "wealth", "health"].includes(s.topic))
      .map((s) => `${s.label}: Score ${s.score}/100 (${s.verdict.toUpperCase()}) — ${s.cuspPromise} | Dasha Link: ${s.dashaLink}`)
      .join("\n  ✦ ");

    const bhavaShifts = kp.rows
      .filter((r) => r.bhavaShift !== 0)
      .map((r) => `${r.name}: Whole Sign H${r.rashiHouse} → Placidus Bhava H${r.bhavaHouse} (${r.bhavaShift > 0 ? "+1 forward" : "-1 backward"})`)
      .join("; ");

    sections.push(`### 3. KP SYSTEM (KRISHNAMURTI PADDHATI & PLACIDUS CUSPS)
- Key House Cusps & Sub-Lords:
  ✦ ${keyCusps}
- KP Event Topic Promises (2-6-10-11 for Career, 2-7-11 for Marriage, 2-11 for Wealth):
  ✦ ${topicPromises}
- Placidus Bhava Shifts: ${bhavaShifts || "No house shifts; all planets remain in their whole sign bhava."}`);
  } catch (err) {
    console.warn("[MasterAstroContext] KP error:", err);
  }

  // ── 4. LAL KITAB SYSTEM ─────────────────────────────────────────────────────
  try {
    const lk = calculateLalKitab(chart.planets, chart.dob, chart.lagnaNum);

    const kismatInfo = lk.kismat
      ? `Kismat Jagane Wala Grah: ${lk.kismat.planet} in House ${lk.kismat.house} (Score: ${lk.kismat.score}/95) — ${lk.kismat.interpretation}`
      : "Kismat Grah: Balanced";

    const rinsInfo = lk.rins && lk.rins.length > 0
      ? lk.rins.map((r) => `${r.rin} (H${r.house} ${r.planet}): Upay — ${r.upaya}`).join("\n  ✦ ")
      : "No severe ancestral Rin/Debt active in chart.";

    const pakkaPlanets = lk.planets.filter((p) => p.status === "pakka").map((p) => `${p.planet} (H${p.house})`).join(", ") || "None";
    const dushmanPlanets = lk.planets.filter((p) => p.status === "dushman").map((p) => `${p.planet} (H${p.house})`).join(", ") || "None";
    const soyaPlanets = lk.coreAccuracy.filter((c) => c.soya).map((c) => `${c.planet} (H${c.house})`).join(", ") || "None";

    const varshInfo = lk.varshphal
      ? `Current Age Varshphal (Year ${lk.varshphal.year}): ${lk.varshphal.summary}. Shubh: ${lk.varshphal.shubhPlanets.join(", ") || "None"} | Caution: ${lk.varshphal.cautionPlanets.join(", ") || "None"}`
      : "";

    sections.push(`### 4. LAL KITAB (RED BOOK KARMIC INTELLIGENCE)
- ${kismatInfo}
- Planetary Ghar Status:
  ✦ Pakka Ghar (Own Strong Base): ${pakkaPlanets}
  ✦ Dushman Ghar (Enemy House Tension): ${dushmanPlanets}
  ✦ Soya Grah (Dormant requiring trigger): ${soyaPlanets}
- Active Karmic Debts (Rin Siddhant):
  ✦ ${rinsInfo}
${varshInfo ? `- Annual Varshphal: ${varshInfo}` : ""}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Lal Kitab error:", err);
  }

  // ── 5. JAIMINI SUTRAS & CHARA DASHA (LAYER 4) ──────────────────────────────
  try {
    const jaimini = buildJaiminiChart(chart);

    const karakasSummary = jaimini.karakas
      .map((k) => `${k.role}: ${k.planet} in ${k.sign} (${k.degreeInSign.toFixed(1)}°) — ${k.signifies}`)
      .join("\n  ✦ ");

    const arudhasSummary = [
      jaimini.arudhas.find((a) => a.shortName === "AL"),
      jaimini.arudhas.find((a) => a.shortName === "UL"),
      jaimini.arudhas.find((a) => a.shortName === "A10"),
    ]
      .filter(Boolean)
      .map((a) => `${a?.name} (${a?.shortName}): in ${a?.sign}`)
      .join(" · ");

    const charaDashaInfo = jaimini.currentDasha
      ? `Active Chara Dasha: ${jaimini.currentDasha.sign} (${jaimini.currentDasha.startDate.getFullYear()} - ${jaimini.currentDasha.endDate.getFullYear()}) [${jaimini.direction} Sequence]${jaimini.activeAD ? ` · Antardasha: ${jaimini.activeAD.adSign}` : ""}`
      : "Chara Dasha: Pending";

    const gk = jaimini.gkAnalysis;
    const bkSub = jaimini.bkSubconscious;
    const mk = jaimini.mkEducation;
    const pk = jaimini.pkPurvaPunya;
    const lm = jaimini.loveMarriageAnalysis;
    const dk = jaimini.dkAnalysis;
    const akAmk = jaimini.akAmkAnalysis;
    const kk = jaimini.karakamsha;
    const dl = jaimini.currentDashaLagna;
    const retro = jaimini.retrogradeActivation;

    const afflictedPlanetsStr = gk.afflictedPlanets
      .filter((p) => !p.isAdjacentProtected)
      .map((p) => `${p.planet} in ${p.sign} (${p.effect})`)
      .join("; ") || "None";

    const adjacentProtectedStr = gk.afflictedPlanets
      .filter((p) => p.isAdjacentProtected)
      .map((p) => `${p.planet} in ${p.sign}`)
      .join(", ") || "None";

    const retroStr = retro.length > 0
      ? retro.map((r) => `${r.planet} (H${r.houseFromLagna}): ${r.guidance}`).join("\n  ✦ ")
      : "No retrograde planets requiring activation.";

    const dashaLagnaStr = dl
      ? `Active Dasha Lagna (${dl.dashaSign}):\n  ✦ AK in H${dl.akAnalysis.house} (${dl.akAnalysis.status}): ${dl.akAnalysis.verdict}\n  ✦ AmK in H${dl.amkAnalysis.house} (${dl.amkAnalysis.status}): ${dl.amkAnalysis.verdict}\n  ✦ GK in H${dl.gkAnalysis.house}: ${dl.gkAnalysis.warning}\n  ✦ DK in H${dl.dkAnalysis.house}: ${dl.dkAnalysis.verdict}`
      : "Dasha Lagna: Pending";

    sections.push(`### 5. JAIMINI SUTRAS & CHARA DASHA (LAYER 4 SYSTEM — DO NOT MIX FORMULAS WITH VEDIC/KP)
- Chara Karakas (Degree-Wise Hierarchy, Rahu/Ketu Strictly Excluded):
  ✦ ${karakasSummary}
- Dynamic Dasha Lagna (5th Pillar of Jaimini — Rotating Active Dasha as Lagna):
  ✦ ${dashaLagnaStr}
- Karakamsha Kundali (D9 Navamsha Base: AK ${kk.akPlanet} in ${kk.d9Sign} establishes Karakamsha Lagna; D1 natal planets remain in natal signs):
  ✦ Soul Essence: ${kk.staticAnalysis.soulPurpose}
  ✦ Wealth Source (H2 from Karakamsha): ${kk.staticAnalysis.wealthSource}
  ✦ Career Destiny (H10 from Karakamsha): ${kk.staticAnalysis.careerDestiny}
- Gnatikaraka (GK — Problem, Rog, Karz & Obstacle Radar — SABSE IMPORTANT):
  ✦ GK Planet: ${gk.gkPlanet} in House ${gk.gkHouseFromLagna} (${gk.gkSign})
  ${gk.isGkLagnaLord ? `✦ ⚠️ ${gk.gkLagnaLordDiagnosis}\n  ` : ""}✦ House Testing: ${gk.houseProblem}
  ✦ Disease Tendencies: ${gk.diseases.join(", ")}
  ✦ GK Drishti on Planets: ${afflictedPlanetsStr}
  ✦ Adjacent Sign Rule Protection: ${adjacentProtectedStr} (Protected from GK aspect)
  ✦ Prescribed Upay (Remedies): ${gk.remedies.join(" | ")}
  ✦ ⛔ STRICT GEMSTONE WARNING: NEVER wear the gemstone of GK (${gk.gkPlanet})! It inflates disease, debt, and lawsuits.
  ✦ GK Active Alert: ${gk.isCurrentDashaAfflicted ? "⚠️ YES — CURRENT CHARA DASHA ACTIVATES GK KARMIC TESTING!" : "No active GK dasha"}
- BK Subconscious Mind & Repeated Failure Skill Mastery:
  ✦ BK Planet: ${bkSub.bkPlanet} in House ${bkSub.bkHouseFromLagna} (${bkSub.bkSign})
  ✦ Subconscious Drive: ${bkSub.subconsciousDrive}
  ✦ Initial Failure Testing Zone: ${bkSub.failureTestZone}
  ✦ Ultimate Mastery Skill: ${bkSub.masterySkill}
- MK Education Stream & Parental Nature:
  ✦ MK Planet: ${mk.mkPlanet} in House ${mk.mkHouseFromLagna} (${mk.mkSign})
  ✦ Education Stream: ${mk.educationStream}
  ✦ Parental Nature: ${mk.parentalNature}
  ✦ Mental Peace Source: ${mk.mentalPeaceSource}
- PK Purva Punya & Progeny Blessing:
  ✦ PK Planet: ${pk.pkPlanet} in House ${pk.pkHouseFromLagna} (${pk.pkSign})
  ✦ Past Life Good Karma: ${pk.purvaPunyaStatus}
  ✦ Intellect Style: ${pk.intellectQuality}
  ✦ Progeny Blessing & Nature: ${pk.progenyBlessing} (Timing Signs: ${pk.progenyTimingSigns.join(", ")})
- Love Marriage Indicator (Bhavat Bhavam: 5th from 7th = 11th House):
  ✦ Status: ${lm.isLoveMarriageIndicated ? "❤️ Love / Romance Driven Marriage Indicated" : "Traditional / Arranged Family Alignment"}
  ✦ Verdict: ${lm.verdict}
  ${lm.evidence.length > 0 ? `✦ Evidence: ${lm.evidence.join(" | ")}` : ""}
- Darakaraka (DK — Spouse & Marriage Timing):
  ✦ DK Planet: ${dk.dkPlanet} in ${dk.dkSign}
  ✦ Spouse Archetype: ${dk.spousePersona} (Key Traits: ${dk.spouseTraits.join(", ")})
  ${dk.hasDkObstacle ? `✦ ⚠️ ${dk.dkObstacleWarning}\n  ` : ""}✦ Marriage Timing Windows: ${dk.marriageTimingSigns.join(", ")} Chara Dashas
- AK/AmK Status, Life Horizon & Rajayoga:
  ✦ AK (${akAmk.akPlanet} in H${akAmk.akHouseFromLagna} ${akAmk.akSign}): ${akAmk.akStatus} — Fame Timing: ${akAmk.akFameTimingSigns.join(", ")}
  ✦ AK Life Horizon (Classical Shastric Rule: "Us house ke bahar life nahi ja sakti"): ${akAmk.akLifeSphere.classicalRule} (${akAmk.akLifeSphere.focus})
  ✦ AK Physical & Personality Clues: ${akAmk.akPhysicalMentalTraits.join("; ")}
  ✦ AmK (${akAmk.amkPlanet} in H${akAmk.amkHouseFromLagna} ${akAmk.amkSign}): ${akAmk.amkStatus} (${akAmk.amkCareerField}) — Wealth Surge: ${akAmk.amkGrowthTimingSigns.join(", ")}
  ✦ AmK Wealth Channel ("Wahan se paisa aayega"): ${akAmk.amkWealthChannel.channel} (Key Fields: ${akAmk.amkWealthChannel.practicalField})
  ✦ Rajayoga Status: ${akAmk.rajayogaTier} (${akAmk.rajayogaDescription})
- Retrograde Planet Potential & Activation (Hanuman-ji Principle):
  ✦ ${retroStr}
- Arudha Padas: ${arudhasSummary} (AL = Public Perception, UL = True Marriage Partner)
- ${charaDashaInfo}
- Focus Note: In Jaimini timing, focus sharply on Antardasha within the active Chara Dasha for exact manifestation windows.`);
  } catch (err) {
    console.warn("[MasterAstroContext] Jaimini error:", err);
  }

  // ── 6. YOGAS & COMBINATIONS ─────────────────────────────────────────────────
  try {
    const allYogas = detectYogas(chart.planets, chart.lagnaNum, "elite");
    const presentYogas = allYogas.filter((y) => y.present);
    const yogaScore = calculateYogaScore(presentYogas);

    const rajaYogas = presentYogas.filter((y) => y.category === "Raja Yogas" || y.category === "Pancha Mahapurusha").map((y) => y.name).join(", ") || "None";
    const dhanaYogas = presentYogas.filter((y) => y.category === "Dhana Yogas").map((y) => y.name).join(", ") || "None";
    const doshas = presentYogas.filter((y) => y.isDosha).map((y) => `${y.name}${y.remedy ? ` (Upay: ${y.remedy})` : ""}`).join("; ") || "None";
    const spiritualYogas = presentYogas.filter((y) => y.category === "Spiritual Yogas").map((y) => y.name).join(", ") || "None";

    sections.push(`### 6. CLASSICAL YOGAS & DOSHAS
- Overall Yoga Score: ${yogaScore.total}/100 (${yogaScore.rating}) | Rare Yogas Present: ${yogaScore.rareCount}
- Raja Yogas & Mahapurusha: ${rajaYogas}
- Dhana Yogas (Wealth Formations): ${dhanaYogas}
- Spiritual & Dharma Yogas: ${spiritualYogas}
- Active Doshas & Afflictions: ${doshas}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Yogas error:", err);
  }

  // ── 7. ASHTAKAVARGA (SAV) ───────────────────────────────────────────────────
  try {
    const akv = calculateAshtakavarga(chart.planets, chart.lagnaNum);

    const housePoints = akv.houses
      .map((h) => `H${h.house} (${h.name}): ${h.score} pts [${h.grade}]`)
      .join(" · ");

    const strongestHouses = akv.strongest.map((idx) => `H${idx + 1} (${akv.houses[idx]?.name || ""})`).join(", ");
    const weakestHouses = akv.weakest.map((idx) => `H${idx + 1} (${akv.houses[idx]?.name || ""})`).join(", ");

    sections.push(`### 7. ASHTAKAVARGA (SARVASHTAKAVARGA ENERGETIC MATRIX)
- Total SAV Bindus: ${akv.sarvaTotal} / 337 baseline standard (${akv.sarvaTotal >= 337 ? "Strong Cosmic Momentum" : "Requires Targeted Remedial Support"})
- House Strengths: ${housePoints}
- Highest Support Areas (Effortless fruition >= 28 pts): ${strongestHouses}
- Vulnerable Life Areas (Requires conscious discipline & remedies < 25 pts): ${weakestHouses}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Ashtakavarga error:", err);
  }

  // ── 8. SHADBALA (PLANETARY POTENCIES) ───────────────────────────────────────
  try {
    const birthHour = parseInt(chart.tob?.split(":")[0] || "12", 10);
    const shadbala = calculateShadbala(chart.planets, isNaN(birthHour) ? 12 : birthHour);

    const planetRanks = shadbala.planets
      .map((p) => `${p.planet}: ${p.percentage}% [${p.grade}] (Dig: ${p.digBala}/10, Sthana: ${p.sthanaBala}/10)`)
      .join(" · ");

    sections.push(`### 8. SHADBALA (6-FOLD PLANETARY POTENCY)
- Strongest Graha: ${shadbala.strongest} | Weakest Graha: ${shadbala.weakest} | Average Chart Potency: ${shadbala.avgStrength}%
- Planetary Scores: ${planetRanks}
- Potency Guidance: ${shadbala.summary}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Shadbala error:", err);
  }

  // ── 9. AYURVEDA & MEDICAL ASTROLOGY ─────────────────────────────────────────
  try {
    const medical = calculateMedical(chart);

    const tridoshaStr = `Vata ${medical.tridoshaBreakdown.vata}%, Pitta ${medical.tridoshaBreakdown.pitta}%, Kapha ${medical.tridoshaBreakdown.kapha}% → Dominant: ${medical.tridoshaBreakdown.dominant} (${medical.tridoshaBreakdown.constitutionType})`;
    const agniStr = `${medical.agniProfile.title} (${medical.agniProfile.type}) — ${medical.agniProfile.tendency}. Protocol: ${medical.agniProfile.balancingProtocol}`;
    const ojasStr = `Ojas Resilience Index: ${medical.ojasScore}/100 (${medical.ojasRating})`;

    const concerns = medical.topConcerns.length > 0
      ? medical.topConcerns.join(", ")
      : "Balanced vitality, no acute Ayurvedic dosha aggravation.";

    sections.push(`### 9. AYURVEDIC CONSTITUTION & MEDICAL ASTROLOGY
- Tri-Dosha Prakriti: ${tridoshaStr}
- Agni (Digestive Fire): ${agniStr}
- ${ojasStr}
- Vulnerable Anatomical Zones / Sensitivities: ${concerns} (Overall Risk: ${medical.riskLevel.toUpperCase()})
- Health Guardrail: Astrological guidance supports lifestyle balance only; consult licensed medical professionals for physical symptoms.`);
  } catch (err) {
    console.warn("[MasterAstroContext] Medical error:", err);
  }

  // ── 10. NUMEROLOGY ENGINE ───────────────────────────────────────────────────
  try {
    const num = calculateNumerology(chart.name || "Seeker", chart.dob);

    const karmicDebts = num.karmicDebts.length > 0
      ? num.karmicDebts.map((d) => `Number ${d.number}: ${d.meaning} (Remedy: ${d.remedy})`).join("; ")
      : "None";

    sections.push(`### 10. NUMEROLOGY BLUEPRINT (PYTHAGOREAN & VEDIC SYNERGY)
- Life Path Number: ${num.lifePath.value} (${num.lifePath.archetype}) · Ruling Planet: ${num.lifePath.planet} · Keyword: ${num.lifePath.keyword}
  ✦ Lucky Days: ${num.lifePath.luckyDays} | Lucky Colors: ${num.lifePath.luckyColors.join(", ")} | Compatible Numbers: ${num.lifePath.compatibleWith.join(", ")}
- Destiny Number: ${num.destiny.value} (${num.destiny.archetype}) | Soul Urge: ${num.soulUrge.value} (${num.soulUrge.archetype}) | Personality: ${num.personality.value}
- Current Personal Year: Year ${num.personalYear.value} (${num.personalYear.archetype}) — ${num.personalYear.theme} (${num.personalYear.desc})
- Active Pinnacle: ${num.activePinnacle ? `${num.activePinnacle.label} (${num.activePinnacle.number}) — ${num.activePinnacle.theme}` : "None"}
- Active Challenge: ${num.activeChallenge ? `${num.activeChallenge.label} (${num.activeChallenge.number}) — ${num.activeChallenge.meaning}` : "None"}
- Karmic Debts: ${karmicDebts}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Numerology error:", err);
  }

  // ── 11. RATNA & UPAYS (GEMSTONES & REMEDIES) ────────────────────────────────
  try {
    const natalChart = buildNatalChartFromAnyChart(chart);
    const gems = generateGemstoneReport(natalChart, chart);

    const primaryGem = `${gems.primaryGemstone.gemstone} (${gems.primaryGemstone.planet}) — Metal: ${gems.primaryGemstone.wearing.metal}, Finger: ${gems.primaryGemstone.wearing.finger}, Day: ${gems.primaryGemstone.wearing.day}. Mantra: "${gems.primaryGemstone.wearing.mantra}"`;
    const avoidGems = gems.avoidGemstones.map((g) => `${g.gemstone} (${g.planet})`).join(", ") || "None";

    sections.push(`### 11. RATNA & UPAYS (GEMSTONES & SACRED REMEDIES)
- Primary Auspicious Gemstone: ${primaryGem}
- Secondary Supportive Gems: ${gems.secondaryGemstones.map((g) => `${g.gemstone} (${g.planet})`).join(", ") || "None"}
- STRICTLY PROHIBITED GEMS (Varjit Ratna — Do NOT wear): ${avoidGems}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Gemstones error:", err);
  }

  // ── 12. ASTRO SOUND & RAGAS ─────────────────────────────────────────────────
  try {
    sections.push(`### 12. ASTRO SOUND & THERAPEUTIC RAGAS
- Mind Calm & Emotional Resilience: Raga Yaman, Ahir Bhairav, Bhoopali
- Restorative Sleep & Vata Soothing: Raga Bageshri, Hindolam, Revati
- Career Focus & Solar Vitality: Raga Bhairav, Hamsadhwani, Brindavani Sarang
- Protocol: 15–20 minutes evening or early morning listening in calm posture.`);
  } catch (err) {
    console.warn("[MasterAstroContext] Astro Sound error:", err);
  }

  // ── 13. SPECIAL LAGNAS & WEALTH PADAS ─────────────────────────────────────────
  try {
    const spl = calculateSpecialLagnas(chart);
    const hl = spl.sunriseItems.find((i) => i.key === "HL");
    const gl = spl.sunriseItems.find((i) => i.key === "GL");
    const sl = spl.sreeLagna;
    const a2 = spl.arudhaItems.find((i) => i.key === "A2");
    const a7 = spl.arudhaItems.find((i) => i.key === "A7");
    const a10 = spl.arudhaItems.find((i) => i.key === "A10");

    sections.push(`### 13. SPECIAL LAGNAS & WEALTH PADAS (PROSPERITY & POWER)
- Hora Lagna (HL — Wealth & Material Inflow): ${hl?.sign || "N/A"} (${hl?.degreeText || ""}) in H${hl?.house || "N/A"} · Lord: ${hl?.lord || "N/A"}
  ✦ Meaning: ${hl?.meaning || ""}
- Ghati Lagna (GL — Power, Authority & Public Command): ${gl?.sign || "N/A"} (${gl?.degreeText || ""}) in H${gl?.house || "N/A"} · Lord: ${gl?.lord || "N/A"}
  ✦ Meaning: ${gl?.meaning || ""}
- Sree Lagna (SL — Lakshmi Blessings & Prosperity Channel): ${sl?.sign || "N/A"} in H${sl?.house || "N/A"} · Lord: ${sl?.lord || "N/A"}
- Financial & Career Arudha Padas:
  ✦ Dhana Pada (A2 — Visible Wealth & Speech): ${a2?.sign || "N/A"} in H${a2?.house || "N/A"}
  ✦ Dara Pada (A7 — Business Alliances & Public Partners): ${a7?.sign || "N/A"} in H${a7?.house || "N/A"}
  ✦ Karma Pada (A10 — Career Fame & Professional Authority): ${a10?.sign || "N/A"} in H${a10?.house || "N/A"}
- Special Lagna Synthesis: ${spl.summary}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Special Lagnas error:", err);
  }

  // ── 14. ASTRO-VASTU & HIT THEORY INTELLIGENCE (3-5-8 RULE & SPATIAL RADAR) ───
  try {
    const activeMD = chart.dashas?.find((d) => d.active)?.planet;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const vastu = calculateVastu(chart.planets as any, activeMD);
    const hitDossier = runAstroVastuHitEngine(chart);

    const strongNames = vastu.strongZones.map((z) => `${z.dir} (${z.name}, ${z.score}pts)`).join(", ") || "None";
    const weakNames = vastu.weakZones.map((z) => `${z.dir} (${z.name}, ${z.score}pts)`).join(", ") || "None";
    const keyRemedies = vastu.weakZones.slice(0, 3).map((z) => `${z.dir} (${z.domain}): ${z.remedy}`).join("\n  ✦ ");
    const psych = vastu.psychBridge.slice(0, 2).join(" ");

    let hitSection = "";
    if (hitDossier) {
      const policeText = hitDossier.trafficPoliceBlockades.length > 0
        ? hitDossier.trafficPoliceBlockades.map(b => `[COSMIC FRICTION LOCK] ${b.blockingPlanet} is blocking ${b.dashaLordRole} Lord ${b.dashaLordName} with ${b.hitAngle}° Hit! Location: ${b.physicalLocation.direction} zone. Action: ${b.physicalLocation.actionRequired}`).join("\n  ✦ ")
        : "None (Active Dasha lords are moving without 90°/180° planetary obstruction).";

      const killerHitsText = hitDossier.killerHits180.slice(0, 3).map(k => `${k.sourceName} (H${k.sourceHouse} ${k.sourceDirection}) -> ${k.targetName} [${k.exactDiff}° exact diff]`).join("\n  ✦ ") || "No 180° killer hits active.";

      const shiftsText = hitDossier.shiftingPrescriptions.slice(0, 2).map(s => `${s.problematicPlanet} attacking ${s.afflictedTarget}: Shift to ${s.targetDirection} (House ${s.targetHouse} - ${s.targetSignName}). Body Therapy: ${s.bodyPartTherapy.instructions}`).join("\n  ✦ ") || "No critical shifts required.";

      const conflictsText = hitDossier.genericVastuConflicts.map(c => `[${c.dangerLevel}] ${c.zoneName}: Generic MahaVastu rule clashes with chart! ${c.personalAstroVastuReality} Recommendation: ${c.recommendation}`).join("\n  ✦ ") || "No critical generic Vastu conflicts.";

      hitSection = `
- ⚡ ASTRO-VASTU HIT THEORY (3-5-8 RULE & COMPOUND DEGREES):
  ✦ Active Dasha Cosmic Friction Lock (ऊर्जा गतिरोध):
    ${policeText}
  ✦ Critical 180° Killer Hits on Vital Houses:
    ✦ ${killerHitsText}
  ✦ 120° Protective Shield Shifting & Body Dot Prescriptions:
    ✦ ${shiftsText}
  ✦ Personal Astro-Vastu vs Generic MahaVastu Conflicts:
    ✦ ${conflictsText}
  ✦ Subtle Astro-Vastu Guardrails (Authentic Shastric Directives):
    ✦ [FAMILY CROSS-HIT ISOLATION]: If placing an item in a shared house zone could cross-hit another family member's chart, KEEP REMEDY EXCLUSIVELY in the native's personal pocket, wallet, bedroom, or private study desk (e.g. 4-5 red chilies or copper coin in personal pocket).
    ✦ [WRIST THREAD CAUTION]: The wrist represents Gemini (3rd House). Never tie colored sacred threads on wrists blindly if Gemini/Mercury rules dusthanas (6/8/12), as it immediately triggers anxiety and severs friends/gains.
    ✦ [NAVEL 2-INCH BOUNDARY & GHEE INVARIANT]: Dot therapy for Virgo/Mercury must stay strictly within 2 inches above or 2 inches below the navel. When Mercury is Lagna Lord and Mars or Aries sits in dusthanas (6, 8, 12), red vermilion/sindoor on body or navel is strictly prohibited (भड़क जाएगा और रक्तचाप/एसिडिटी बढ़ा देगा); only pure cow desi ghee is prescribed on and around the navel to soothe internal fire.
    ✦ [FEET THREAD & SILVER GHUNGROO TRAP]: For Aquarius/Pisces Lagna or Saturn in 1st/12th, wearing black threads with silver ghungroos on ankles bridges the Saturn-Rahu-Moon maraka circuit to ground energy, triggering family crises and psychological overwhelm. Must be cut immediately.
    ✦ [ASTRO-TATTOO SOMATOTOPIC INVARIANT]: Female tattoos/dots MUST strictly occupy the Left anatomical quadrant (वाम अंग); Male strictly Right (दक्षिण अंग). Marriage goal activates 7th house anatomical sign; Health activates 5th house (negates 6th house disease). Venus activations require turquoise/sky blue ink plus natural attar/perfume.
    ✦ [STUCK MONEY & LOAN RECOVERY (11TH CUSP SUB-LORD KETU)]: When 11th cusp sub-lord is Ketu or under 180° hit from Mars/Sun, avoid direct aggressive confrontation. Feed two-colored or black-and-white street dogs with sweet jaggery bread on Wednesdays/Saturdays, and keep fennel seeds (saunf) + khand wrapped in cloth beside pillow for 43 days to unlock blocked funds.`;
    }

    let mandalaSection = "";
    try {
      const mandala = runVastuPurushaMandalaEngine(chart);
      if (mandala) {
        const occult = mandala.occultDiagnostic;
        const dusthanaPads = mandala.nativeMappings
          .filter((m) => m.isDusthanaBlocked && m.devata.layer === "OuterPerimeter")
          .slice(0, 4)
          .map((m) => `${m.devata.padCode} (${m.devata.nameHi} - H${m.nativeHouseNum})`)
          .join(", ") || "None";

        const supremePads = mandala.nativeMappings
          .filter((m) => !m.isDusthanaBlocked && m.devata.auspiciousness === "Supreme" && m.devata.layer === "OuterPerimeter")
          .slice(0, 4)
          .map((m) => `${m.devata.padCode} (${m.devata.nameHi})`)
          .join(", ");

        mandalaSection = `
- 🏛️ 45 DEVATAS & 32 ENTRANCE MANDALA (SHILPA SHASTRA + ASTRO-VASTU):
  ✦ Brahmasthan Navel Formula: Consecrate center with Ganga Jal, Raw Cow Milk, Turmeric & Saffron.
  ✦ Occult/Tantra Diagnostic: ${occult.diagnosticTitle} — ${occult.shastricRemedyGuidance}
  ✦ Chart-Specific Dusthana Entrances (DO NOT OPEN/ACTIVATE): ${dusthanaPads}
  ✦ Top Supreme Auspicious Entrances for Native: ${supremePads}
  ✦ Bar Chart 5-Elements Balancing: If zone depleted -> bring behind forward (Parent element); if extended -> bring ahead back (Child element).
  ✦ Subtle Directives: White is Space/Metal (Cream is neutral); South iron gate needs Peach/Cherry; NE Toilet must NEVER be cut with cutter (use 3" green tape/paint + 0W green bulb); Sleeping head strictly South or East.`;
      }
    } catch (e) {
      console.warn("[MasterAstroContext] Vastu Purusha Mandala error:", e);
    }

    sections.push(`### 14. ASTRO-VASTU & HIT THEORY INTELLIGENCE (3-5-8 RULE & SPATIAL RADAR)
- Overall Home/Workspace Vastu Score: ${vastu.overallScore}/100
- Strongest Zones (Effortless Flow): ${strongNames}
- Vulnerable / Blocked Zones (Requiring Remedial Attention): ${weakNames}
- Priority Spatial Corrections:
  ✦ ${keyRemedies || "Keep North and East clutter-free; place light water elements in Ishanya (NE)."}
- Astro-Vastu Psychological Link: ${psych}${hitSection}${mandalaSection}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Astro-Vastu error:", err);
  }

  // ── 14B. TRIKA BHAVA MATRIX & SACRED MITIGATION (6TH, 8TH, 12TH DUSTHANAS) ───
  try {
    const p6 = Object.entries(chart.planets).find(([, p]) => p.house === 6)?.[0];
    const p8 = Object.entries(chart.planets).find(([, p]) => p.house === 8)?.[0];
    const p12 = Object.entries(chart.planets).find(([, p]) => p.house === 12)?.[0];
    const trika = getTrikaBhavaRemedyAnalysis({
      house6Planet: p6,
      house8Planet: p8,
      house12Planet: p12,
    });
    const spec = trika.chartSpecificPrescription;

    sections.push(`### 14B. TRIKA BHAVA (6, 8, 12) REMEDIAL MATRIX & PREVENTIVE TITHE
- 6th House (Roga/Rina/Shatru) Plant Shield:
  ✦ Target Planet: ${spec?.house6Planet || "None in 6th"} ➔ Plant: ${spec?.activePlantRemedy?.plantNameHi} (${spec?.activePlantRemedy?.plantNameEn})
  ✦ Protocol: ${spec?.activePlantRemedy?.mediumSpecificationHi} | ${spec?.activePlantRemedy?.wateringProtocolHi}
  ✦ Ailment/Debt Relief: ${spec?.activePlantRemedy?.targetAilmentDebtHi}
- 8th House (Peeda/Accidents/Sudden Traumas) Fruit & Bhojan Daan:
  ✦ Target Planet: ${spec?.house8Planet || "None in 8th"} ➔ Daan Item: ${spec?.activeFruitRemedy?.fruitOrFoodHi} (${spec?.activeFruitRemedy?.quantityHi})
  ✦ Venue & Timing: ${spec?.activeFruitRemedy?.donationVenueHi} on ${spec?.activeFruitRemedy?.timingDayHi}
  ✦ Protection: ${spec?.activeFruitRemedy?.targetPeedaHi}
- 12th House (Vyaya/Hospital/Penalties) KP Voluntary Tithe:
  ✦ Target Planet: ${spec?.house12Planet || "None in 12th"} ➔ Voluntary Expense: ${spec?.activeTitheRemedy?.voluntaryActionHi}
  ✦ Involuntary Drain Prevented: ${spec?.activeTitheRemedy?.preventedInvoluntaryDrainHi}
  ✦ Recipient & Budget: ${spec?.activeTitheRemedy?.recommendedBudgetOrItemHi} to ${spec?.activeTitheRemedy?.targetRecipientHi}
  ✦ KP Principle: ${spec?.activeTitheRemedy?.kpPrincipleHi}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Trika Bhava matrix error:", err);
  }

  // ── 15. SARVATOBHADRA CHAKRA & GOCHAR VEDHA ──────────────────────────────────
  try {
    const svb = calculateSarvatobhadra(chart);

    const sensitiveInfo = svb.natalInSensitive.length > 0
      ? svb.natalInSensitive.map((s) => `${s.planet} in ${s.zoneName} (${s.nakshatra}) — ${s.meaning}`).join("\n  ✦ ")
      : "No natal planets in extreme friction zones.";

    const vedhaAlerts = svb.vedhaAlerts.slice(0, 4).map((a) => `${a.planet} in ${a.nakshatra} (${a.zoneName}): ${a.description}`).join("\n  ✦ ");

    sections.push(`### 15. SARVATOBHADRA CHAKRA & TRANSIT VEDHA INTELLIGENCE
- Birth Star & Index: ${svb.birthNakshatra} (Index #${svb.birthNakshatraIndex + 1})
- Current Transit Gochar Assessment: ${svb.currentPeriodAssessment} — ${svb.currentPeriodReason}
- Transit Vedha Balance: ${svb.beneficVedhaCount} Benefic vs ${svb.maleficVedhaCount} Malefic Vedha hits
- Sensitive Natal Zones Active:
  ✦ ${sensitiveInfo}
${vedhaAlerts ? `- Active Gochar Vedha Signals:\n  ✦ ${vedhaAlerts}` : ""}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Sarvatobhadra error:", err);
  }

  // ── 16. CLASSICAL MARRIAGE TIMING & RESEARCH ENGINE ──────────────────────────────
  try {
    const marriageScan = scanMarriageWindows(chart);
    const bestWin = marriageScan.bestWindow;
    const outlook = marriageScan.overallOutlook;

    sections.push(`### 16. CLASSICAL 8-PARAMETER MARRIAGE & RELATIONSHIP TIMING
- Research Study Model: 8 Core Parameters (Vimshottari PAC in D1/D9, Chara Dasha DK/UL, Double Transit Jupiter+Saturn on 1/7 axis, Vivah Saham, Piya Milan connection)
- Overall Timing Outlook: ${outlook}
- Daily samples ranked: ${marriageScan.daysRanked}/${marriageScan.daysScanned}
- Peak sample (planning only): ${bestWin ? `${bestWin.date} (core ${bestWin.score}/100, adjusted ${bestWin.adjustedScore}/100) — ${bestWin.keyFactor}` : "Unavailable"}
- Missing inputs: ${bestWin?.missingInputs.join(", ") || (bestWin ? "None" : "Insufficient data")}
- Sampled PD: ${bestWin?.pratyantardasha?.lord ?? "unavailable"}
- Double Transit Status: ${bestWin?.parameters.find(p => p.id === "P4_double_transit")?.status ?? "unavailable"}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Classical Marriage Timing error:", err);
  }

  // ── 17. LINEAGE KARMA, PITRU INTELLIGENCE & KULA DEVATA ─────────────────────
  try {
    const lineage = calculateLineageKarma(chart, { nativeName: chart.name || "Seeker", btrConfidence: "High" });
    const obstaclesActive = lineage.obstacles
      .filter((o) => o.active)
      .map((o) => `${o.domain} [${o.severity}]: ${o.humanExperienceText}`)
      .join("\n  ✦ ") || "No severe lineage blockages detected.";

    sections.push(`### 17. LINEAGE KARMA, PITRU INTELLIGENCE & KULA DEVATA (7-LAYER SYNTHESIS)
- Executive Lineage Summary: "${lineage.executiveSummary.oneSentenceSummary}"
- Core Ancestral Theme: ${lineage.executiveSummary.coreLineageTheme}
- Ancestral Gate Status: ${lineage.ancestralGatePassed ? "PASSED (Valid lineage evidence)" : "GATED (General interpretation)"}
- Kula Devata (The Roots / Family Foundation):
  ✦ Guardian Deity: ${lineage.kulaDevata.suggestedDeity.traditionalMaleName} / ${lineage.kulaDevata.suggestedDeity.traditionalFemaleName}
  ✦ Connection Status: ${lineage.kulaDevata.connectionStatus} — ${lineage.kulaDevata.rootsGuidance}
  ✦ Simple Offering: ${lineage.kulaDevata.simplePranamOffering}
- Ishta Devata (The Wings / Soul's Personal Guide):
  ✦ Soul Deity: ${lineage.ishtaDevata.suggestedDeity.deityName} (Atmakaraka ${lineage.ishtaDevata.atmakarakaPlanet} in Karakamsa D9 ${lineage.ishtaDevata.karakamsaSign})
  ✦ Dhyana Mantra: ${lineage.ishtaDevata.soulDhyanaMantra}
- Elemental Ancestral Analysis:
  ✦ Saturn's Blocked Element: ${lineage.elemental.saturnElement} — ${lineage.elemental.saturnBlockageTheme}
  ✦ Balance: ${lineage.elemental.selfExpressiveCount} Self-Expressive (Fire/Air) vs ${lineage.elemental.selfRepressiveCount} Self-Repressive (Earth/Water)
  ✦ Water Houses (4-8-12): Learned in H4 (${lineage.elemental.waterHousesTrilogy.fourthHouseLearned}), Carried in H8 (${lineage.elemental.waterHousesTrilogy.eighthHouseCarried}), Release in H12 (${lineage.elemental.waterHousesTrilogy.twelfthHouseRelease})
- Nodal Lineage Mapping (Classical Nodal Lineage):
  ✦ Rahu (Paternal Grandfather / Dada): H${lineage.nodalLineage.rahuPaternalGrandfather.house} (${lineage.nodalLineage.rahuPaternalGrandfather.sign})
  ✦ Ketu (Maternal Grandfather / Nana): H${lineage.nodalLineage.ketuMaternalGrandfather.house} (${lineage.nodalLineage.ketuMaternalGrandfather.sign})
  ✦ Gandamoola: ${lineage.nodalLineage.gandamoola.isGandamoola ? `Active in ${lineage.nodalLineage.gandamoola.nakshatra} P${lineage.nodalLineage.gandamoola.pada}` : "None"}
- Somatic Energy Field (Polarity Therapy):
  ✦ Sensitive System: ${lineage.somatic.vulnerableOrganSystem}
  ✦ Restoration: ${lineage.somatic.restorativeSomaticPractice}
- Real-Life Obstacle Diagnostics:
  ✦ ${obstaclesActive}
- Positive Ancestral Gifts (Pitru Anugraha):
  ✦ ${lineage.anugraha.inheritedGifts.join("; ") || "General ancestral resilience"}
- AstroLife Remedy Intelligence (v2.2 Production Standard):
  ✦ Top Essential Practice 1: ${lineage.remedyIntelligence?.topEssentialPractices?.[0]?.title || "Family history dialogue"} (${lineage.remedyIntelligence?.topEssentialPractices?.[0]?.oneLinePurpose || ""})
  ✦ Top Essential Practice 2: ${lineage.remedyIntelligence?.topEssentialPractices?.[1]?.title || "Pitru Tarpan"} (${lineage.remedyIntelligence?.topEssentialPractices?.[1]?.oneLinePurpose || ""})
  ✦ Top Essential Practice 3: ${lineage.remedyIntelligence?.topEssentialPractices?.[2]?.title || "Financial Clarity"} (${lineage.remedyIntelligence?.topEssentialPractices?.[2]?.oneLinePurpose || ""})
  ✦ Gemstone Contraindication: ${lineage.remedyIntelligence?.gemstoneEligibility?.reason || "Strictly gated"}
  ✦ 30-Day Self-Observation: ${lineage.remedyIntelligence?.thirtyDayAuditGuide?.questions?.[0] || "Reflect on family peace"}
- Vedic Computational Antahkarana Model:
  ✦ CPU (Ahamkara / I-ness): ${lineage.antahkarana?.ahamkara.cpuSignificator || "Atmakaraka"} | Tripod: ${lineage.antahkarana?.ahamkara.tripod.sthoolaLagna || ""}, ${lineage.antahkarana?.ahamkara.tripod.sookshmaMoon || ""}
  ✦ Memory/Cache (Chitta): Subconscious impressions in ${lineage.antahkarana?.chitta.subconsciousRootVargas.join(", ") || "D60, D45, D30"}
  ✦ ALU/Logic (Buddhi): ${lineage.antahkarana?.buddhi.aluController || "AmK + Jupiter"} (Transmitter: ${lineage.antahkarana?.buddhi.transmitter || "Mercury"})
  ✦ I/O Controller (Manas): ${lineage.antahkarana?.manas.ioController || "Moon + Mercury"}
- Vedic Tarpana & Karma Release Mechanism:
  ✦ Homam vs Tarpana: Homam burns personal past-life karma; Tarpana washes inherited ancestral debts (Rina).
  ✦ Internal Genetics: Ancestors are present inside as karmic predispositions. Tarpana releases this internal conditioning.
  ✦ Jivat-Pitruk: Living father does NOT prevent son/grandson from performing Tarpana for ancestor debts.
- Language Rule: When presenting to native, strictly follow Language Style Guide v2.1 (no fear, no curses, practical empowerment, 4-tier remedy hierarchy).`);
  } catch (err) {
    console.warn("[MasterAstroContext] Lineage Karma error:", err);
  }

  // ── 18. KP MARRIAGE INTELLIGENCE, D9 NAVAMSHA & REMEDIAL BLUEPRINT ──────────
  try {
    const mi = evaluateMarriageIntelligence(chart);
    const remediesStr = mi.remedies
      .slice(0, 4)
      .map((r) => `✦ ${r.title} [${r.category}]: ${r.procedure}`)
      .join("\n  ");

    const condDashas = detectConditionalDashas(chart);
    const applicableDashas = condDashas.filter((d) => d.isApplicable);
    const dashasStr = applicableDashas.length > 0
      ? applicableDashas.map((d) => `✦ ${d.dashaName}: ${d.conditionDescription} (${d.researchRule})`).join("\n  ")
      : "✦ Standard Vimshottari Dasha remains the primary sovereign timing clock (no conditional overrides).";

    sections.push(`### 18. KP MARRIAGE INTELLIGENCE, D9 NAVAMSHA & PROVEN REMEDIES
- 7th Cusp Sub-Lord (${mi.meetingContext.sourceStarLord} Star in H${mi.meetingContext.starLordHouse}):
  ✦ Meeting Circumstances: ${mi.meetingContext.circumstance}
  ✦ Spouse Nature: ${mi.meetingContext.partnerNature}
  ${mi.meetingContext.caution ? `✦ Caution: ${mi.meetingContext.caution}` : ""}
- 7th Rashi Post-Marriage Manifestation (${mi.rashiImpact.signName}):
  ✦ Life Domain: ${mi.rashiImpact.lifeDomainActivated}
  ✦ Behavioral Dynamic: ${mi.rashiImpact.behavioralDynamics}
- D9 Navamsha 4-Pillar Health Audit (Lagna: ${mi.d9Audit.d9LagnaSign}):
  ✦ H1 (Mindset): ${mi.d9Audit.pillars.h1NativeMindset.interpretation} [Severity: ${mi.d9Audit.pillars.h1NativeMindset.severity}]
  ✦ H4 (Domestic Peace): ${mi.d9Audit.pillars.h4MaritalPeace.interpretation} [Severity: ${mi.d9Audit.pillars.h4MaritalPeace.severity}]
  ✦ H7 (Spouse Stability): ${mi.d9Audit.pillars.h7SpouseNature.interpretation} [Severity: ${mi.d9Audit.pillars.h7SpouseNature.severity}]
  ✦ H12 (Bedroom Bliss): ${mi.d9Audit.pillars.h12BedroomBliss.interpretation} [Index: ${mi.d9Audit.bedroomBlissStatus}]
- Punarbu / Punarphoo Yoga Audit (Classical Shani-Chandra Research):
  ✦ Status: ${mi.punarbuYoga.detected ? `ACTIVE [Severity: ${mi.punarbuYoga.severity}]` : "CLEAN (No Punarbu Yoga)"}
  ✦ Conditions: ${mi.punarbuYoga.conditions.join("; ") || "None"}
  ✦ Neutralization / Cancelled: ${mi.punarbuYoga.isCancelled ? `YES (${mi.punarbuYoga.cancellationFactors.join(", ")})` : "No cancellation"}
  ✦ Manifestation: ${mi.punarbuYoga.effects}
- Separative Influences Audit (Sun, Saturn, Rahu, Ketu, 12L):
  ✦ Total Separative Score: ${mi.separativeAudit.totalSeparativeScore}
  ✦ Interpretation: ${mi.separativeAudit.interpretation}
  ✦ 7th Lord Affliction: ${mi.separativeAudit.seventhLordAfflicted ? mi.separativeAudit.seventhLordSeparators.join(", ") : "Protected"}
- Barren Signs & Spouse Direction:
  ✦ Barren Placements: ${mi.barrenAudit.barrenPlacements.join(", ") || "None"} (${mi.barrenAudit.interpretation})
  ✦ Spouse Direction: ${mi.marriageDirection.primaryDirectionHindi} (${mi.marriageDirection.rationale})
- D1 ➔ D9 Cross-Mapping Manifestation:
  ✦ Friction Zones: ${mi.d1ToD9Mapping.trikInD9.map((t) => `D1 H${t.d1House} in D9 H${t.d9House}`).join(", ")}
  ✦ Prosperity Zones: ${mi.d1ToD9Mapping.wealthInD9.map((w) => `D1 H${w.d1House} in D9 H${w.d9House}`).join(", ")}
- Conditional Dashas (Classical Research):
  ${dashasStr}
- Special Dynamics:
  ✦ Dual/Second Marriage Potential: ${mi.dualMarriage.notes}
  ✦ Renunciation/Sanyas/Denial Status: ${mi.sanyasDenial.interpretation}
  ✦ Intimacy/Orientation Vector: ${mi.intimacyAudit.interpretation} (Astro-Vastu: ${mi.intimacyAudit.vastuZone})
- Recommended Practical Remedies:
  ${remediesStr}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Marriage Intelligence error:", err);
  }

  // ── 19. CORE PLANET REMEDIES, SATURN 7TH HOUSE GROWTH RADAR & PROPERTY PREDICTOR ───
  try {
    const activeMD = chart.dashas?.find((d) => d.active) ?? chart.dashas?.[0];
    const mdPlanet = activeMD?.planet || "Jupiter";
    const coreRemedy = evaluateCorePlanetRemedy(mdPlanet, chart);
    const moonH = chart.planets.Moon?.house || 4;
    const moonSign = chart.planets.Moon?.sign || "Cancer";
    const moonGuide = getMoonSharingGuide(moonH, moonSign);
    const transitRadar = buildMasterTransitRadarDossier(chart);

    const bnnStr = transitRadar?.bnnTransitConjunctions.length
      ? transitRadar.bnnTransitConjunctions.map((b) => `✦ Shani + Natal ${b.natalPlanet} in ${b.transitSignName} (H${b.houseNumber}): ${b.esotericMeaningHinglish}`).join("\n  ")
      : "✦ No direct natal planet conjunction in transit Aquarius sign.";

    const dashaContext = resolveContextualRemedies("dasha", chart);
    const dashaFormulasStr = dashaContext?.specialFormulas.length
      ? dashaContext.specialFormulas.map((f) => `✦ ${f.title}: ${f.exactDosage} (${f.timing}) — ${f.expectedResultHinglish}`).join("\n  ")
      : "✦ Standard dasha regimen.";
    const dashaWarningsStr = dashaContext?.strictWarnings.length
      ? dashaContext.strictWarnings.join("; ")
      : "No contraindication alerts.";

    sections.push(`### 19. CORE PLANET REMEDIES, SATURN 7TH HOUSE GROWTH RADAR & PROPERTY PREDICTOR
- Active Dasha Planet (${mdPlanet}):
  ✦ Dignity Status: ${coreRemedy?.isFavorable ? "FAVORABLE (Power-Up / Gemstone Allowed)" : "AFFLICTED / DUSHTANA (Mitigation / NEVER Wear Gemstone!)"}
  ✦ Recommendation: ${coreRemedy?.primaryHeadline}
  ✦ Gemstone Ruling: ${coreRemedy?.gemstoneAdvice.canWearStone ? `Wear ${coreRemedy.gemstoneAdvice.stoneDetails?.name} on ${coreRemedy.gemstoneAdvice.stoneDetails?.finger} (${coreRemedy.gemstoneAdvice.stoneDetails?.metal})` : "NEVER WEAR GEMSTONE (Charity & Mantra Japa only!)"}
  ✦ Elemental Disposal Vehicle: ${coreRemedy?.elementalDisposalRule.actionTitleHinglish} (${coreRemedy?.elementalDisposalRule.trikonaName}) — ${coreRemedy?.elementalDisposalRule.actionExplanationHinglish}
  ✦ Charity Dosages: ${coreRemedy?.charityFormulas.map((c) => `${c.item} [${c.quantity}] on ${c.day} to ${c.targetRecipient}`).join("; ") || "None (Favorable planet — do japa and arghya)"}
- Contextual Dasha Special Formulas & Prohibitions:
  ${dashaFormulasStr}
  ✦ Strict Warnings: ${dashaWarningsStr}
- Moon Psychological Heart-Sharing Sanctuary (Moon in H${moonH} ${moonSign}):
  ✦ Designated Confidant: ${moonGuide.confidantTitleHinglish}
  ✦ Emotional Principle: ${moonGuide.narrativeHinglish}
  ✦ Warning: ${moonGuide.warningHinglish}
- Saturn 7th House Growth Radar (Transit Shani):
  ✦ Past 2.5y (Shani in Makara H${transitRadar?.pastCycle.saturnTransitHouse}): Elevated H${transitRadar?.pastCycle.elevatedGrowthHouse} (${transitRadar?.pastCycle.growthThemeHinglish})
  ✦ Current 2.5y (Shani in Kumbha H${transitRadar?.currentCycle.saturnTransitHouse}): Elevated H${transitRadar?.currentCycle.elevatedGrowthHouse} (${transitRadar?.currentCycle.growthThemeHinglish})
  ✦ Next 2.5y (Shani in Meena H${transitRadar?.futureCycle.saturnTransitHouse}): Elevated H${transitRadar?.futureCycle.elevatedGrowthHouse} (${transitRadar?.futureCycle.growthThemeHinglish})
- BNN Transit Conjunctions in Aquarius:
  ${bnnStr}
- Property Timing Predictor:
  ✦ Status: ${transitRadar?.propertyForecast.headlineHinglish} [${transitRadar?.propertyForecast.timingStatus}]
  ✦ Script Rationale: ${transitRadar?.propertyForecast.verbatimRationaleHinglish}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Core Planet Remedies error:", err);
  }

  // ── 20. ADVANCED CLINICAL ASTROLOGY, MULTI-VARGA DIGNITY & PRACTICAL GUARDRAILS ──
  try {
    const lagnaSign = chart.lagnaRashi || "Aries";
    const activeMD = chart.dashas?.find((d) => d.active) ?? chart.dashas?.[0];
    const mdPlanet = activeMD?.planet || "Jupiter";

    // 1. Multi-Varga Cross-Dignity evaluation for Sun, Moon, Venus, Mars, Jupiter, Saturn, Mercury
    const keyPlanets: ("Sun" | "Moon" | "Mars" | "Mercury" | "Jupiter" | "Venus" | "Saturn")[] = [
      "Sun",
      "Moon",
      "Mars",
      "Mercury",
      "Jupiter",
      "Venus",
      "Saturn",
    ];
    const vargaFindings: string[] = [];

    for (const p of keyPlanets) {
      const pD1 = chart.planets[p];
      if (!pD1) continue;
      const toVargaDignity = (value: string | undefined): VargaDignity => {
        const normalized = value ? `${value.charAt(0).toUpperCase()}${value.slice(1).toLowerCase()}` : "";
        return ["Exalted", "Own", "Friendly", "Neutral", "Enemy", "Debilitated"].find(
          (dignity) => dignity === normalized
        ) as VargaDignity | undefined ?? "Neutral";
      };
      const d1Dignity = toVargaDignity(pD1.dignity);
      const d9Value = (pD1 as PlanetData & { d9Dignity?: string }).d9Dignity;
      const pD9Dignity = toVargaDignity(d9Value || (d1Dignity === "Exalted" ? "Debilitated" : "Neutral"));

      const cross = evaluateVargaCrossDignity({
        planet: p,
        d1SignNum: 0,
        d1House: pD1.house,
        d1Dignity: d1Dignity || "Neutral",
        d9SignNum: 0,
        d9House: 1,
        d9Dignity: pD9Dignity,
      });

      if (cross.pattern !== "Harmonious_Balance") {
        vargaFindings.push(`✦ ${cross.headlineHinglish}: ${cross.visionScopeD1} ➔ ${cross.termsOfEngagementD9} [Strategy: ${cross.dashaStrategyHinglish}]`);
      }
    }

    // 2. Functional Debility Gemstone Contraindications
    const debilityAlerts: string[] = [];
    for (const p of keyPlanets) {
      const pD1 = chart.planets[p];
      if (!pD1) continue;
      const guard = evaluateFunctionalDebilityGemstoneGuard(p, pD1.sign);
      if (guard.hasFunctionalDebility && guard.profile) {
        const safeAlt = guard.profile.safeAlternativeRemedies?.stoneOrMetal || "Natural substitute metals";
        debilityAlerts.push(
          `✦ ${p} in ${pD1.sign} (Functional Superpower): ${guard.profile.functionalSuperpowerHinglish} | 🛑 FATAL GEMSTONE: DO NOT WEAR ${guard.profile.fatalGemstone} (${guard.profile.whyGemstoneIsFatalHinglish}) | Safe Alternative: ${safeAlt}`
        );
      }
    }

    // 3. Ketu Conjunction Synergy
    const ketuPos = chart.planets.Ketu;
    const ketuSynergies: string[] = [];
    if (ketuPos) {
      for (const p of keyPlanets) {
        const pD1 = chart.planets[p];
        if (pD1 && pD1.house === ketuPos.house) {
          const syn = evaluateKetuSynergy(p, pD1.dignity, ketuPos.nakshatra);
          if (syn.hasKetuConjunction && syn.profile) {
            ketuSynergies.push(`✦ Ketu + ${p} in H${ketuPos.house} (${syn.profile.titleHinglish}): ${syn.profile.innateMasteryHinglish} | Anti-PR Rule: ${syn.antiPrWarningHinglish} | Trigger: ${syn.flowTriggerHinglish}`);
          }
        }
      }
    }

    // 4. 12th House Hidden Currency (Sampada) & Incubation
    const fourthLordPlanet = SIGN_RULERS[chart.lagnaRashi as ZodiacSign] || "Moon";
    const twelfthH = evaluateTwelfthHouseIntelligence(
      lagnaSign,
      chart.planets[fourthLordPlanet]?.house || 4,
      mdPlanet,
      "Jupiter",
      6,
      8,
      12
    );

    // 5. Moon Dispositor Transit Health Timing
    const moonSign = chart.planets.Moon?.sign || "Cancer";
    const healthTiming = evaluateMoonDispositorHealthTiming(
      moonSign,
      undefined,
      undefined,
      false,
      Boolean(chart.planets.Mercury?.house === 6 || chart.planets.Saturn?.house === 6),
      Boolean(chart.planets.Mercury?.house === 3),
      Boolean(chart.planets.Mercury?.house === 2 || chart.planets.Saturn?.house === 2)
    );

    // 6. Derivatives & Revenge Trading Addiction Risk
    const tradingAudit = evaluateTradingRisk({
      fifthLordAfflicted: Boolean(chart.planets.Rahu?.house === 5 || chart.planets.Saturn?.house === 5),
      rahuInFifthEighthOrTwelfth: Boolean([5, 8, 12].includes(chart.planets.Rahu?.house || 0)),
      moonAfflictedBySaturnMarsRahu: Boolean(
        [chart.planets.Saturn?.house, chart.planets.Mars?.house, chart.planets.Rahu?.house].includes(
          chart.planets.Moon?.house
        )
      ),
      activeDashaEighthOrTwelfth: Boolean(activeMD?.planet === "Saturn" || activeMD?.planet === "Rahu"),
      hasSubstantialLossesOrDebt: false,
    });

    // 7. Career Specifier D10
    const careerSpec = evaluateCareerSpecifier({
      d10SixthLordInLagna: false,
      d10TenthLordWithRahu: false,
      d10FourthLordDashaActive: false,
      d10LagnaHasKetu: Boolean(chart.planets.Ketu?.house === 10 || chart.planets.Ketu?.house === 1),
      mercuryKetuConjunction: Boolean(chart.planets.Mercury?.house === chart.planets.Ketu?.house),
      risingNakshatra: chart.planets.Sun?.nakshatra,
      moonNakshatra: chart.planets.Moon?.nakshatra,
    });

    // 8. Marana Karaka Sthana (MKS) Exalted Parabola
    const mksAlerts: string[] = [];
    for (const p of keyPlanets) {
      const pD1 = chart.planets[p];
      if (!pD1) continue;
      const mksAudit = evaluateExaltedInMKS(p, pD1.house, pD1.dignity || "");
      if (mksAudit.isRiseToFallParabola) {
        mksAlerts.push(`✦ ${mksAudit.archetypeHinglish}: ${mksAudit.risePhaseHinglish} 🛑 ${mksAudit.fallWarningHinglish}`);
      }
    }

    // 9. "Whose Problem Is It?" Karmic Transfer Rule
    const whoseProblem = evaluateWhoseProblemIsIt(mdPlanet, false, false);

    // 10. Saturn 4th House "Buy Back Time" Strategy
    const saturnIn4 = chart.planets.Saturn?.house === 4;

    // 11. Nadi Debility Peak Zenith Windows
    const nadiDebility = evaluateNadiDebilityPeak(chart);
    const nadiDebilityFindings = nadiDebility.evaluatedPlanets.map(
      (ep) => `✦ ${ep.planet} (${ep.sign} ${ep.degree.toFixed(1)}°): Zenith Window ${ep.profile.overallPeakAgeRange} (Exact Sub-Window: ${ep.matchedSubWindow} — ${ep.subPhaseDetail}). ${ep.actionableAdviceHinglish}`
    );

    // 12. 12 Jyotirlinga Pilgrimage Sanctuary & 40-Day Assimilation Protocol
    const pilgrimage = resolvePilgrimagePrescription(chart);

    sections.push(`### 20. ADVANCED CLINICAL ASTROLOGY, MULTI-VARGA DIGNITY & PRACTICAL GUARDRAILS
- Multi-Varga Cross-Dignity & The Founder's Dilemma:
  ${vargaFindings.length ? vargaFindings.join("\n  ") : "✦ Balanced harmonic dignity across D1, D9 and D10."}
${mksAlerts.length ? `- MKS Exalted "Rise-to-Fall" Parabola:\n  ${mksAlerts.join("\n  ")}` : ""}
- Functional Debility & Gemstone Fallacy Guard:
  ${debilityAlerts.length ? debilityAlerts.join("\n  ") : "✦ No debilitated functional superpower at risk of gemstone contraindication."}
- Nadi Debility Peak Zenith Windows (Debility Inversion Alchemy):
  ${nadiDebilityFindings.length ? nadiDebilityFindings.join("\n  ") : "✦ No debilitated planets triggering Nadi zenith windows."}
- Ketu Conjunction Synergy & The Anti-PR Rule:
  ${ketuSynergies.length ? ketuSynergies.join("\n  ") : "✦ No tight Ketu-planet conjunction requiring Anti-PR flow calibration."}
- 12th House Sacred Currency (Sampada) & Incubation Protocol (${lagnaSign} Lagna ➔ ${twelfthH.sampadaProfile.twelfthSign} 12H):
  ✦ Archetype: ${twelfthH.sampadaProfile.archetypeTitleHinglish}
  ✦ Hidden Currency: ${twelfthH.sampadaProfile.hiddenCurrencyHinglish}
  ✦ Preservation Rule: ${twelfthH.sampadaProfile.sacredPreservationGuidanceHinglish}
  ${twelfthH.fourthLordAlienationInsight ? `✦ 4th Lord in 12th House: ${twelfthH.fourthLordAlienationInsight}` : ""}
  ${twelfthH.viparitaRajaYoga.hasVRY ? `✦ Viparita Raja Yoga (${twelfthH.viparitaRajaYoga.type}): ${twelfthH.viparitaRajaYoga.groundZeroWillpowerHinglish}` : ""}
- Moon Dispositor Health & Degree-Level Timing:
  ✦ Natal Moon Dispositor: ${healthTiming.dispositorPlanet}
  ✦ Exact Degree Recovery Window: ${healthTiming.exactDegreeRecoveryWindowHinglish}
  ${healthTiming.environmentalClutterRemedyHinglish ? `✦ Environmental Remediation: ${healthTiming.environmentalClutterRemedyHinglish}` : ""}
  ${healthTiming.nerveBurnoutTalismanHinglish ? `✦ Nerve & 3rd House Support: ${healthTiming.nerveBurnoutTalismanHinglish}` : ""}
  ${healthTiming.vocalThyroidGuardrail ? `✦ Vocal/Thyroid Clinical Guardrail: ${healthTiming.vocalThyroidGuardrail.mandatoryClinicalDisclaimerHinglish}` : ""}
- Speculative Trading & F&O Risk Circuit Breaker:
  ✦ Risk Status: ${tradingAudit.speculativeRuinRisk} [Revenge Loop: ${tradingAudit.isRevengeTradingActive ? "ACTIVE" : "INACTIVE"}]
  ✦ Action Directive: ${tradingAudit.circuitBreakerAction}
  ✦ Diagnosis: ${tradingAudit.psychologicalDiagnosisHinglish}
  ✦ Financial Guardrail: ${tradingAudit.mandatoryFinancialGuardrailHinglish}
  ✦ Career Pivot: ${tradingAudit.careerPivotDirectiveHinglish}
- Career Niche Specifier:
  ✦ Archetype: ${careerSpec.primaryTitleHinglish}
  ✦ Niche: ${careerSpec.subDomainNicheHinglish}
  ✦ Workplace Mobility: ${careerSpec.officeMobilityStatusHinglish}
  ${careerSpec.deepTechSignature ? `✦ Deep-Tech: ${careerSpec.deepTechSignature}` : ""}
  ${careerSpec.leadershipArchetypeHinglish ? `✦ Leadership Signature: ${careerSpec.leadershipArchetypeHinglish}` : ""}
- Karmic Diagnostics & Strategic Decision Rules:
  ✦ "Whose Problem Is It?" Audit: ${whoseProblem.whoSuffersHinglish} [Dasha: ${whoseProblem.bhogaPlanet}] — ${whoseProblem.karmicTransferInsightHinglish}
  ${saturnIn4 ? "✦ Saturn 4th House 'Buy Back Time' Rule: संपत्ति, वाहन या पारिवारिक निर्णयों में कभी जल्दबाजी न करें; 30-90 दिन टालने पर शनि की परिपक्वता नुकसान से बचाती है।" : ""}
- 12 Jyotirlinga Pilgrimage Sanctuary & 40-Day Energy Assimilation:
  ✦ Primary Sanctuary: ${pilgrimage.primaryJyotirlinga.hindiTitle} (${pilgrimage.primaryJyotirlinga.location}) [Freq: ${pilgrimage.primaryJyotirlinga.healingFrequencyHz}Hz | Rashi: ${pilgrimage.primaryJyotirlinga.rashiName}]
  ✦ Astrological Trigger: ${pilgrimage.primaryMatchReasonHinglish}
  ✦ Life-Crisis Resolved: ${pilgrimage.primaryJyotirlinga.lifeCrisisTrigger}
  ✦ Karmic Knot Dissolved: ${pilgrimage.primaryJyotirlinga.karmicKnotDissolved}
  ✦ Sacred Offering: ${pilgrimage.primaryJyotirlinga.sacredOffering}
  ✦ Beej Mantra: ${pilgrimage.primaryJyotirlinga.beejMantra}
  ✦ Secondary Sanctuaries: ${pilgrimage.secondaryJyotirlingas.map((s) => `${s.profile.name} (${s.profile.hindiTitle})`).join(", ")}
  ✦ 40-Day Energy Assimilation Rule: ${pilgrimage.energyAssimilationRuleHinglish}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Advanced Clinical Astrology error:", err);
  }

  // ── 21. SHASTRIC LIFE DOSSIER & EDITORIAL STORYTELLING ──────────────────────
  try {
    const dossier = generateSimpleKundliDossierData(chart);
    if (dossier) {
      const yogas = dossier.masterRajyogas
        .map((y, i) => `${i + 1}. ${y.title}: ${y.desc} ➔ ${y.outcome}`)
        .join("\n  ✦ ");
      const challenges = dossier.karmicChallenges
        .map((c, i) => `${i + 1}. ${c.title}: ${c.desc} ➔ Guru Advice: ${c.advice}`)
        .join("\n  ✦ ");
      const idealFields = dossier.career.idealFields
        .map((f, i) => `${i + 1}. ${f.title} (${f.desc})`)
        .join("; ");
      const milestones = dossier.timelines.milestones
        .map((m) => `${m.age} (${m.years}): ${m.title} — ${m.desc}`)
        .join("; ");
      const fatherAdvice = dossier.fatherlyAdvice
        .map((a, i) => `${i + 1}. ${a.title}: ${a.advice}`)
        .join("\n  ✦ ");
      const sacredRemedies = dossier.remedies
        .map((r, i) => `${i + 1}. ${r.title}: ${r.practice} (Benefit: ${r.benefit})`)
        .join("\n  ✦ ");

      sections.push(`### 21. SHASTRIC LIFE DOSSIER & EDITORIAL STORYTELLING (HUMAN-TONE SYNTHESIS)
- Master Rajyogas:
  ✦ ${yogas || "None identified"}
- Karmic Challenges & Remedial Directives:
  ✦ ${challenges || "Clean chart balance"}
- Core Personality, Work Style & Destiny Key:
  ✦ Lagna Trait: ${dossier.personality.lagnaTrait}
  ✦ House & Focus: ${dossier.personality.houseOutcome}
  ✦ Hidden Superpower: ${dossier.personality.hiddenTrait}
  ✦ Destiny Key (भाग्य-कुंजी): ${dossier.personality.destinyKey}
- Career, Wealth & Micro-Vastu Alignment:
  ✦ Dominant Apex Role: ${dossier.career.roleTitle}
  ✦ Role Execution: ${dossier.career.roleSummary}
  ✦ Top Ideal Fields: ${idealFields}
  ✦ Wealth Flow: ${dossier.career.wealthFlow}
  ✦ Micro-Vastu: Work Facing ${dossier.career.microVastu.deskDirection} | Sleep Direction ${dossier.career.microVastu.sleepDirection} — ${dossier.career.microVastu.explanation}
- 100% Dynamic Marriage & Spouse Engine (D-1 + D-9 Navamsha + Manglik + Jaimini Darakaraka):
  ✦ Spouse Nature: ${dossier.marriage.spouseNature}
  ✦ Meeting Venue / Context: ${dossier.marriage.meetingVenue}
  ✦ Marriage Type & Dynamics: ${dossier.marriage.marriageTypeTitle} — ${dossier.marriage.marriageTypeExplanation}
  ✦ Kalatra Bhagya (Marital Fortune): ${dossier.marriage.kalatraBhagyaNote}
- Vimshottari Timeline, Turning Point & Milestones:
  ✦ Active Dasha Climate: ${dossier.activeDashaBadge} (${dossier.timelines.dashaWindow}) — ${dossier.timelines.timeClimate}
  ✦ Golden Turning Point: ${dossier.timelines.turningPoint.heading} (${dossier.timelines.turningPoint.dates}) — ${dossier.timelines.turningPoint.impact}
  ✦ Age-Stage Milestones: ${milestones}
- Protective Life Guardrails (Fatherly Advice):
  ✦ ${fatherAdvice}
- Authorized Gemstone & Sacred Remedies:
  ✦ Prescribed Gemstone: ${dossier.gemstone.primaryStone} (${dossier.gemstone.englishStone}) | Metal: ${dossier.gemstone.metal} | Finger: ${dossier.gemstone.finger} | Time: ${dossier.gemstone.dayTime} | Benefits: ${dossier.gemstone.benefits} | Safe Alternative: ${dossier.gemstone.alternative}
  ✦ Sacred Remedies:
  ✦ ${sacredRemedies}
- Guru's Final Life Blessing:
  ✦ ${dossier.conclusion}`);
    }
  } catch (err) {
    console.warn("[MasterAstroContext] Shastric Life Dossier error:", err);
  }

  // ── 22. OUTER PLANETS DEEP-SPACE INTELLIGENCE (INDRA, VARUN, YAM) ───────────
  try {
    const natalLons = Object.fromEntries(Object.entries(chart.planets).map(([k, v]) => [k, v.lon]));
    const outer = computeNatalOuterPlanets(chart.jd, chart.lagnaNum, natalLons);
    const outerLines = outer.evaluations
      .map((e) => `✦ ${e.name} (${e.devanagariName}): ${e.rashiName} H${e.house} (${e.degreeInRashi.toFixed(1)}°, ${e.motionState}) — ${e.synthesis}`)
      .join("\n");

    sections.push(`### 22. OUTER PLANETS DEEP-SPACE INTELLIGENCE (INDRA, VARUN, YAM)
${outerLines}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Outer planets error:", err);
  }

  // ── 23. BIO-WEARABLES & METALLIC AUDIT (SMARTWATCH, RINGS, METALS) ──────────
  try {
    const wearable = auditUserWearables(chart, PRESET_SAMPLE_ITEMS);
    const critical = wearable.itemsAudited
      .filter((i) => i.severity === "CRITICAL_REMOVE")
      .map((i) => `${i.locationTitleHi} [${i.itemTitleHi}]: ${i.badgeText} — ${i.correctiveRecommendation}`)
      .join("; ");

    sections.push(`### 23. BIO-WEARABLES & METALLIC AUDIT (SMARTWATCH, RINGS, METALS)
- Summary: ${wearable.generalVerdictSummary}
- Critical Metallic Clashes: ${critical || "None detected on body"}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Bio-wearable error:", err);
  }

  // ── 24. ASTRO-TATTOO & SACRED BODY ANATOMY MANIFESTATION ────────────────────
  try {
    const tat = generateAstroTattooAudit(chart);
    const p = tat.prescription;

    sections.push(`### 24. ASTRO-TATTOO & SACRED BODY ANATOMY MANIFESTATION
- Target Goal: ${p.goalTitleHindi}
- Recommended Safe Body Zone: ${p.anatomicalLocation.detailedPlacement}
- Activating Planet & Medium: ${p.activatingPlanet.name} (${p.activatingPlanet.hindiName}) — ${p.activatingPlanet.color.colorNameHindi} (${p.activatingPlanet.color.hexColor})
- Shastric Mechanism: ${p.houseSignificatorsExplanation}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Astro-tattoo error:", err);
  }

  // ── 25. GOAL HOUSE ACTIVATION & DIRECTIONAL TRIGGERS ────────────────────────
  try {
    const goals = evaluateAllGoalActivations(chart);
    const goalLines = [
      goals.foreign_travel ? `✦ Foreign Travel (3-9-12): ${goals.foreign_travel.shastricVerdictHi} [${goals.foreign_travel.negationHouseWarning?.warningHi ?? "11th-house negation check unavailable"}]` : null,
      goals.property_purchase ? `✦ Property Purchase (4-11): ${goals.property_purchase.shastricVerdictHi}` : null,
      goals.partnership_risk_audit ? `✦ Partnership Risk (7-8): ${goals.partnership_risk_audit.shastricVerdictHi}` : null,
      goals.lagna_mandatory_shield ? `✦ Lagna Vitality Shield: ${goals.lagna_mandatory_shield.shastricVerdictHi}` : null,
    ].filter(Boolean).join("\n");

    sections.push(`### 25. GOAL HOUSE ACTIVATION & DIRECTIONAL TRIGGERS
${goalLines}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Goal house activation error:", err);
  }

  // ── 26. MUHURAT & REAL-TIME AUSPICIOUS TIMING ───────────────────────────────
  try {
    const muhurat = evaluateDateMuhurat(new Date(), "business", chart.tz, { lat: chart.lat, lon: chart.lon }, chart.planets.Moon?.nakshatra);

    sections.push(`### 26. MUHURAT & REAL-TIME AUSPICIOUS TIMING
- Business/General Muhurat at ${muhurat.evaluatedLocalTime} local time: ${muhurat.rating} (${muhurat.score}/100)
- ${muhurat.bestTimeOfDay}
- Shastra Summary: ${muhurat.shastraSummary}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Muhurat error:", err);
  }

  // ── 27. LUNAR BOUNDARY PRECISION & BIRTH TIME CONFIDENCE ────────────────────
  try {
    const moonLon = chart.planets?.Moon?.lon;
    if (typeof moonLon === "number") {
      const boundary = detectMoonBoundarySensitivity(moonLon);
      const boundaryText = boundary.isSensitive
        ? `⚠️ Moon within ${boundary.distanceToBoundaryDeg.toFixed(2)}° of ${boundary.boundaryType} boundary. High birth-time sensitivity alert.`
        : "Moon is comfortably centered within Nakshatra core (High birth-time confidence).";

      sections.push(`### 27. LUNAR BOUNDARY PRECISION & BIRTH TIME CONFIDENCE
- Birth-Time Sensitivity: ${boundaryText}`);
    }
  } catch (err) {
    console.warn("[MasterAstroContext] Lunar boundary error:", err);
  }

  // ── 28. TRANSIT PURCHASE GUIDANCE (TODAY'S BUY/AVOID RECOMMENDATIONS) ────────
  try {
    const tc = normalizeChartForTransit(chart);
    const rep = calculateTransitReport({ chart: tc, base: "moon", date: new Date() });
    const guidance = generateTransitPurchaseGuidance(rep);
    const purchaseLines = guidance.windows
      .map((w) => `✦ ${w.title}: ${w.verdict} (${w.score}/100) — ${w.timing}`)
      .join("\n  ");

    sections.push(`### 28. TRANSIT PURCHASE GUIDANCE (TODAY'S BUY/AVOID ADVICE)
- Daily Purchasing Climate: ${guidance.summary || "Evaluate with normal diligence"}
  ${purchaseLines}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Transit purchase guidance error:", err);
  }

  // ── 29. PRASHNA & REAL-TIME HORARY ORACLE (QUERY MOMENT ASTROLOGY) ───────────
  try {
    const lat = chart.lat ?? 28.6139;
    const lon = chart.lon ?? 77.2090;
    const tz = chart.tz ?? 5.5;
    const prashna = calculatePrashna("Current seeker consultation", "general", lat, lon, tz);

    sections.push(`### 29. PRASHNA & REAL-TIME HORARY ASTROLOGY (QUERY MOMENT ORACLE)
- Horary Chart: Lagna ${prashna.lagnaRashi} (Lord ${prashna.lagnaLord} in H${prashna.lagnaLordHouse}) | Moon in ${prashna.moonSign} (${prashna.moonNakshatra}, H${prashna.moonHouse}) | Hora: ${prashna.hora}
- Shastric Verdict: ${prashna.verdict.toUpperCase()} (Score ${prashna.score}/100) — ${prashna.shastricVerdict}
- Practical Timing Window: ${prashna.timingWindow || "Unspecified"}
- Decision Protocol: ${prashna.decisionProtocol || "Proceed with caution"}`);
  } catch (err) {
    console.warn("[MasterAstroContext] Prashna error:", err);
  }


  return `\n══════════════════════════════════════════════════════════════════════
ASTROLIFE MASTER MULTI-ENGINE CALCULATED CONTEXT (UNIFIED EVIDENCE)
══════════════════════════════════════════════════════════════════════
${sections.join("\n\n")}
══════════════════════════════════════════════════════════════════════`;
}
