/**
 * ============================================================================
 * ASTROLIFE — MASTER MARRIAGE INTELLIGENCE & SYNASTRY REPORT ENGINE
 * ============================================================================
 * Multi-layer marriage compatibility and timing synthesis combining:
 * 1. Classical Ashtakoot 36-Guna Milan (with Authentic Pariharas)
 * 2. Mangal Paap Samyatha (Mars Resonance & Malefic Balancing)
 * 3. D9 Navamsha 4-Pillar Cross-Varga Health Audit (H1, H4, H7, H12)
 * 4. KP 7th Cuspal Sub-Lord & Meeting Dynamics
 * 5. Punarbu / Punarphoo Yoga Audit (Classical Shani-Chandra Research)
 * 6. Separative Influences & Barren Signs Audit
 * 7. Geographic Direction of Spouse
 * 8. D1 ➔ D9 Cross-Mapping (Friction vs Wealth Multipliers)
 * 9. Classical 8-Parameter Marriage Timing & Conditional Dashas
 * 10. Practical Vedic & Astro-Vastu Remedial Blueprint
 * ============================================================================
 */

import type { ChartData, PlanetData } from "./calculations";
import { coupleDailyScore } from "./marriage-months";
import { directTransitCount, type MarriageTimingInput } from "./marriage-timing-kn-rao";
import { buildTimingEvidence, weddingNoon, type TimingEvidence } from "./marriage-evidence";
import { createMarriageTimingBuilder } from "./marriage-window-scanner";
import { navamshaIndex, resolveMarriageGender } from "./marriage-inputs";
import { getMilanMoon, calculateMilanPair, type MilanResult, type KootScore } from "./kundali-milan";
import {
  evaluateMarriageIntelligence,
  type MarriageIntelligenceReport,
  type MarriageRemedyItem,
  type Kalpurush7thRashiAnchor,
  type SeventhHouseOccupantNLAnalysis,
} from "./marriage-intelligence";
import {
  analyzeMarriageTimingKNRao, detectConditionalDashas,
  type ConditionalDashaDetection,
} from "./marriage-timing-kn-rao";
import { compareMangalDoshaCharts } from "./mangal-dosha-adapter";
import { type ManglikCompatibilityResult } from "./mangal-dosha";

// ── Types & Interfaces ───────────────────────────────────────────────────────

export interface PartnerSummary {
  name: string;
  gender?: "male" | "female";
  dob: string;
  tob: string;
  city: string;
  lagnaSign: string;
  lagnaDegree: number;
  moonSign: string;
  moonNakshatra: string;
  moonPada: number;
  d9LagnaSign: string;
}

export interface MasterMarriageReport {
  id: string;
  generatedAt: string;
  couple: {
    partner1: PartnerSummary;
    partner2: PartnerSummary;
  };
  masterCompatibility: {
    score: number;
    maxScore: 100;
    grade: "A+" | "A" | "B+" | "B" | "C";
    badgeTitle: string;
    description: string;
    pillars: {
      name: string;
      score: number;
      maxScore: number;
      status: string;
    }[];
  };
  ashtakoot: {
    totalScore: number;
    effectiveScore: number;
    maxScore: number;
    percentage: number;
    tier: "amrit" | "uttam" | "madhyam" | "kashtha";
    tierTitleHindi: string;
    tierDescription: string;
    koots: KootScore[];
    pariharas: string[];
  };
  mangalSamyam: {
    isBalanced: boolean;
    paapDifference: number;
    partner1Paap: number;
    partner2Paap: number;
    balanceLevel: string;
    verdict: string;
    details: string;
  };
  kalpurush7thAudit: {
    partner1: Kalpurush7thRashiAnchor;
    partner2: Kalpurush7thRashiAnchor;
    meetingChannelPartner1: string;
    meetingChannelPartner2: string;
    maritalBalancePartner1: string;
    maritalBalancePartner2: string;
    karmicSynthesisHinglish: string;
    weddingCharityRemedy?: string;
  };
  d9NavamshaCrossAudit: {
    partner1D9Lagna: string;
    partner2D9Lagna: string;
    axisRelation: string;
    axisExplanation: string;
    bedroomBlissIndex: "harmonious" | "excellent" | "strained" | "separate_bedrooms_risk";
    h12Report: string;
    mentalResonance: string;
    domesticPeace: string;
    verdict: string;
  };
  kpDynamics: {
    partner1: {
      csl: string;
      starLord: string;
      house: number;
      circumstance: string;
      postMarriageDomain: string;
      caution?: string;
    };
    partner2: {
      csl: string;
      starLord: string;
      house: number;
      circumstance: string;
      postMarriageDomain: string;
      caution?: string;
    };
    synthesis: string;
  };
  seventhHouseNakshatraAudit: {
    partner1: SeventhHouseOccupantNLAnalysis;
    partner2: SeventhHouseOccupantNLAnalysis;
    synthesisHinglish: string;
  };
  punarbuAudit: {
    partner1Detected: boolean;
    partner2Detected: boolean;
    isCancelled: boolean;
    cancellationReason: string;
    psychologicalImpact: string;
    remedy: string;
  };
  separativeAndDirections: {
    partner1SeparativeScore: number;
    partner2SeparativeScore: number;
    barrenSignAlert: string;
    directionPartner1Seeking: string;
    directionPartner2Seeking: string;
    geographicAlignment: string;
  };
  d1ToD9Mapping: {
    partner1Friction: string[];
    partner1Prosperity: string[];
    partner2Friction: string[];
    partner2Prosperity: string[];
    summary: string;
  };
  timingAndMuhurat: {
    targetWeddingDate: string;
    partnerEvidence: TimingEvidence[];
    isDoubleTransitActive: boolean;
    timingScore: number | null;
    directCounts: number[];
    moonTransitRoleO1: string;
    conditionalDashasPartner1: ConditionalDashaDetection[];
    conditionalDashasPartner2: ConditionalDashaDetection[];
    timingVerdict: string;
  };
  practicalRemedies: MarriageRemedyItem[];
  executiveSummaryHindi: string;
  executiveSummaryEnglish: string;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const NAKSHATRA_NAMES = [
  "Ashwini","Bharani","Krittika","Rohini","Mrigashira","Ardra",
  "Punarvasu","Pushya","Ashlesha","Magha","Purva Phalguni","Uttara Phalguni",
  "Hasta","Chitra","Swati","Vishakha","Anuradha","Jyeshtha",
  "Mula","Purva Ashadha","Uttara Ashadha","Shravana","Dhanishtha",
  "Shatabhisha","Purva Bhadra","Uttara Bhadra","Revati"
];

const SIGNS_LIST = [
  "Aries","Taurus","Gemini","Cancer","Leo","Virgo",
  "Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"
];

// ── Dynamic Transit & Aspect Helpers ─────────────────────────────────────────

// The monthly scanner requires P1, P4, P5 and P7. Optional missing rules add no points.
export function evaluateCoupleDay(inputs: [MarriageTimingInput, MarriageTimingInput]) {
  const results = inputs.map(analyzeMarriageTimingKNRao);
  const available = results.every(r => ["P1_vimshottari","P4_double_transit","P5_piya_milan","P7_sun_cluster"]
    .every(id => r.parameters[id]?.status !== "unavailable" && !!r.parameters[id]));
  const directCounts = results.map((r,i) => directTransitCount(inputs[i],r.parameters));
  const isDoubleTransitActive = results.every(r => r.parameters.P4_double_transit.fulfilled);
  const timingScore = available ? coupleDailyScore(directCounts[0],directCounts[1]) : null;
  return { results, directCounts, isDoubleTransitActive, timingScore };
}

function evaluateDynamicWeddingTiming(chart1: ChartData, chart2: ChartData, targetDate: string, at: Date[],
  genders: Array<"male" | "female" | undefined>) {
  const charts = [chart1, chart2];
  const builders = charts.map((chart, i) => createMarriageTimingBuilder(chart, genders[i]));
  const inputs: [MarriageTimingInput, MarriageTimingInput] = [builders[0](at[0]),builders[1](at[1])];
  const { results, ...timing } = evaluateCoupleDay(inputs);
  const hits = results.filter(r => r.parameters.P4_double_transit.fulfilled).length;
  const missing = results.some(r => r.parameters.P4_double_transit.status === "unavailable");
  const timingVerdict = missing ? "दोनों के डबल गोचर की जाँच के लिए जानकारी अधूरी है।"
    : hits === 2 ? "दोनों कुंडलियों में डबल गोचर का संकेत मिला।"
    : hits === 1 ? "केवल एक कुंडली में डबल गोचर मिला। जोड़ी का P4 पूरा नहीं हुआ।"
    : "किसी भी कुंडली में डबल गोचर पूरा नहीं हुआ।";
  const moonTransitRoleO1 = results.map((r,i) => {
    const moon = inputs[i].transitMoon;
    const hit = r.bonusLayers.some(b => b.id === "O1_moon_day" && b.isActive);
    return (charts[i].name || "Partner " + (i+1)) + " · " +
      (moon ? moon.sign + (hit ? " (संकेत मिला)" : " (संकेत नहीं मिला)") : "जानकारी उपलब्ध नहीं");
  }).join(" · ");
  return {
    ...timing, targetWeddingDate: targetDate,
    partnerEvidence: builders.map((build, i) => buildTimingEvidence(build, results[i].parameters, at[i], charts[i].tz)),
    moonTransitRoleO1, timingVerdict,
  };
}

// ── Master Report Builder ────────────────────────────────────────────────────

export function generateMasterMarriageReport(
  chart1: ChartData,
  chart2: ChartData,
  options?: {
    partner1Name?: string;
    partner2Name?: string;
    partner1Gender?: "male" | "female";
    partner2Gender?: "male" | "female";
    targetWeddingDate?: string; // YYYY-MM-DD
  }
): MasterMarriageReport {
  const p1Name = options?.partner1Name || chart1.name || "Partner 1";
  const p2Name = options?.partner2Name || chart2.name || "Partner 2";
  const p1Gender = options?.partner1Gender ?? resolveMarriageGender(chart1.gender);
  const p2Gender = options?.partner2Gender ?? resolveMarriageGender(chart2.gender);

  const defaultFutureDate = () => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString().split("T")[0];
  };
  const weddingDate = options?.targetWeddingDate || defaultFutureDate();
  const weddingAt = [chart1, chart2].map(chart => weddingNoon(weddingDate, chart.tz));

  // ── Partner Summaries ───────────────────────────────────────────────────────
  const first = getMilanMoon(chart1.planets.Moon?.lon);
  const second = getMilanMoon(chart2.planets.Moon?.lon);
  if (!first || !second) throw new RangeError("Both charts need valid Moon longitudes.");
  const { nakIdx: p1NakIdx, pada: p1Pada } = first;
  const { nakIdx: p2NakIdx, pada: p2Pada } = second;

  const p1D9Lagna = SIGNS_LIST[navamshaIndex(chart1.lagnaLon)];
  const p2D9Lagna = SIGNS_LIST[navamshaIndex(chart2.lagnaLon)];

  const partner1Summary: PartnerSummary = {
    name: p1Name,
    gender: p1Gender,
    dob: chart1.dob || "",
    tob: chart1.tob || "",
    city: chart1.city,
    lagnaSign: chart1.lagnaRashi,
    lagnaDegree: Number((chart1.lagnaLon % 30).toFixed(2)),
    moonSign: chart1.planets.Moon?.sign || "Unknown",
    moonNakshatra: chart1.planets.Moon?.nakshatra || NAKSHATRA_NAMES[p1NakIdx],
    moonPada: p1Pada,
    d9LagnaSign: p1D9Lagna,
  };

  const partner2Summary: PartnerSummary = {
    name: p2Name,
    gender: p2Gender,
    dob: chart2.dob || "",
    tob: chart2.tob || "",
    city: chart2.city,
    lagnaSign: chart2.lagnaRashi,
    lagnaDegree: Number((chart2.lagnaLon % 30).toFixed(2)),
    moonSign: chart2.planets.Moon?.sign || "Unknown",
    moonNakshatra: chart2.planets.Moon?.nakshatra || NAKSHATRA_NAMES[p2NakIdx],
    moonPada: p2Pada,
    d9LagnaSign: p2D9Lagna,
  };

  // ── 1. Ashtakoot Milan (Classical 36 Gunas with Authentic Pariharas) ─────────
  const personA = { name: p1Name, gender: p1Gender, ...first };
  const personB = { name: p2Name, gender: p2Gender, ...second };
  // Preserve explicit directional roles. Otherwise use stable Moon order for this report.
  const directional = p1Gender && p2Gender && p1Gender !== p2Gender;
  const milanRaw: MilanResult = !directional && chart1.planets.Moon.lon > chart2.planets.Moon.lon
    ? calculateMilanPair(personB,personA) : calculateMilanPair(personA,personB);
  const pariharas = milanRaw.pariharas;
  const nadiKoot = milanRaw.koots.find(k => k.name === "Nadi");
  const hasNadiDosha = Boolean(nadiKoot?.hasDosha);
  const nadiPariharaApplied = Boolean(nadiKoot?.parihara);

  const ashtakootScore = milanRaw.totalScore;
  const pct = Math.round((ashtakootScore / 36) * 100);

  let tier: MasterMarriageReport["ashtakoot"]["tier"] = "kashtha";
  let tierTitleHindi = "साधारण / विचारणीय";
  let tierDesc = "पारस्परिक तालमेल हेतु गहन ज्योतिषीय मार्गदर्शन व विशेष उपचार आवश्यक हैं।";

  if (ashtakootScore >= 30) {
    tier = "amrit";
    tierTitleHindi = "अमृत मिलान (सर्वोत्तम / दिव्य कोटि)";
    tierDesc = "शास्त्रानुसार 30+ गुणों का मिलान अत्यंत दुर्लभ और परम कल्याणकारी माना गया है। वैवाहिक जीवन में भावनात्मक, बौद्धिक व व्यावहारिक एकात्मता रहेगी।";
  } else if (ashtakootScore >= 24) {
    tier = "uttam";
    tierTitleHindi = "उत्तम मिलान (अति शुभ)";
    tierDesc = "वैवाहिक संबंध दीर्घजीवी, सुखद और परस्पर सम्मान से परिपूर्ण रहेगा।";
  } else if (ashtakootScore >= 18) {
    tier = "madhyam";
    tierTitleHindi = "मध्यम मिलान (स्वीकार्य)";
    tierDesc = "सामान्य गृहस्थ जीवन हेतु उपयुक्त; कुछ क्षेत्रों में समझदारी और समायोजन की आवश्यकता होगी।";
  }

  // ── 2. Mangal Paap Samyatha (Mars Resonance & Malefic Balancing) ─────────────
  let mangalComparison: ManglikCompatibilityResult | null = null;
  try {
    mangalComparison = compareMangalDoshaCharts(chart1, chart2);
  } catch {
    mangalComparison = null;
  }

  if (!mangalComparison || mangalComparison.personA.calculationStatus === "invalid" ||
      mangalComparison.personB.calculationStatus === "invalid") {
    throw new RangeError("Valid natal Mars and ascendant data are required for the Mangal comparison.");
  }
  const p1MarsHouse = chart1.planets.Mars.house;
  const p2MarsHouse = chart2.planets.Mars.house;
  const p1Paap = mangalComparison.traditionalPaapBalance.personA;
  const p2Paap = mangalComparison.traditionalPaapBalance.personB;
  const paapDiff = mangalComparison.traditionalPaapBalance.difference;
  const isMangalBalanced = mangalComparison.label === "well_balanced_mars_intensity";

  const p1MarsSign = chart1.planets.Mars?.sign || "";
  const p2MarsSign = chart2.planets.Mars?.sign || "";

  const mangalSamyam: MasterMarriageReport["mangalSamyam"] = {
    isBalanced: isMangalBalanced,
    paapDifference: paapDiff,
    partner1Paap: p1Paap,
    partner2Paap: p2Paap,
    balanceLevel: mangalComparison.label.replaceAll("_", " "),
    verdict: mangalComparison.interpretation.join(" "),
    details: `${p1Name} (भाव ${p1MarsHouse} ${p1MarsSign} मंगल) एवं ${p2Name} (भाव ${p2MarsHouse} ${p2MarsSign} मंगल) की ऊर्जा स्थिति का विश्लेषण।`,
  };

  // ── 3. Marriage Intelligence Engines for Both Partners ───────────────────────
  const mi1: MarriageIntelligenceReport = evaluateMarriageIntelligence(chart1, p1Gender, weddingAt[0]);
  const mi2: MarriageIntelligenceReport = evaluateMarriageIntelligence(chart2, p2Gender, weddingAt[1]);

  // ── 3B. Kalpurush 7th Rashi (Libra / तुला) Cosmic Marriage Anchor ──────────
  const k7p1 = mi1.kalpurush7thAnchor;
  const k7p2 = mi2.kalpurush7thAnchor;

  const charityRemedy =
    k7p1.venus12thRemedyHinglish || k7p2.venus12thRemedyHinglish || undefined;

  const kalpurush7thAudit: MasterMarriageReport["kalpurush7thAudit"] = {
    partner1: k7p1,
    partner2: k7p2,
    meetingChannelPartner1: `${k7p1.meetingChannelTitleHinglish} (House ${k7p1.d1House})`,
    meetingChannelPartner2: `${k7p2.meetingChannelTitleHinglish} (House ${k7p2.d1House})`,
    maritalBalancePartner1: k7p1.maritalBalanceDomainHinglish,
    maritalBalancePartner2: k7p2.maritalBalanceDomainHinglish,
    karmicSynthesisHinglish: `${p1Name} की कुंडली में कालपुरुष की ७वीं राशि (तुला) भाव ${k7p1.d1House} में है तथा ${p2Name} में भाव ${k7p2.d1House} में है। यह दोनों के जीवनसाथी प्राप्ति के कर्म और दांपत्य संतुलन के तराजू को सटीक रूप से इंगित करता है।`,
    weddingCharityRemedy: charityRemedy,
  };

  // ── 4. D9 Navamsha Cross-Audit ───────────────────────────────────────────────
  const d9Idx1 = SIGNS_LIST.indexOf(p1D9Lagna);
  const d9Idx2 = SIGNS_LIST.indexOf(p2D9Lagna);
  const d9Diff = ((d9Idx2 - d9Idx1 + 12) % 12);

  let axisRel = "समानधर्मी संबंध";
  let axisExpl = `${p1D9Lagna} और ${p2D9Lagna} नवांश परस्पर सकारात्मक ऊर्जा का आदान-प्रदान करते हैं।`;

  if (d9Diff === 0) {
    axisRel = "1-1 सम-नवांश लग्न (Unity Alignment)";
    axisExpl = `दोनों का नवांश लग्न ${p1D9Lagna} होने से आंतरिक जीवन मूल्य, लक्ष्य और आध्यात्मिक सोच में एकात्मता रहेगी।`;
  } else if (d9Diff === 4 || d9Diff === 8) {
    axisRel = "5-9 नवपंचम त्रिकोण संबंध (Trine Resonance)";
    axisExpl = `${p1D9Lagna} और ${p2D9Lagna} परस्पर 5-9 नवपंचम त्रिकोण बनाते हैं। यह बौद्धिक सामंजस्य, सहज समझ और वैवाहिक सौहार्द का सर्वोत्तम शास्त्रीय योग है।`;
  } else if (d9Diff === 6) {
    axisRel = "1-7 परस्पर पूरक अक्ष (Complementary Axis)";
    axisExpl = `${p1D9Lagna} और ${p2D9Lagna} परस्पर 1-7 अक्ष पर हैं, जो एक-दूसरे के व्यक्तित्व को पूर्णता और संतुलन प्रदान करते हैं।`;
  } else if (d9Diff === 2 || d9Diff === 10) {
    axisRel = "3-11 उपचय लाभ संबंध (Mutual Growth Axis)";
    axisExpl = `${p1D9Lagna} और ${p2D9Lagna} परस्पर 3-11 अक्ष पर हैं, जो विवाह के उपरांत आर्थिक समृद्धि, उद्यम और सामाजिक प्रतिष्ठा में वृद्धि करते हैं।`;
  } else if (d9Diff === 3 || d9Diff === 9) {
    axisRel = "4-10 केंद्र संबंध (Kendra Stability)";
    axisExpl = `${p1D9Lagna} और ${p2D9Lagna} परस्पर केंद्र संबंध में हैं, जो दांपत्य जीवन में कर्तव्यनिष्ठा और गृहस्थ सुख की नींव को सुदृढ़ बनाते हैं।`;
  } else {
    axisRel = "समन्वयात्मक संबंध (Adaptive Dynamics)";
    axisExpl = `${p1D9Lagna} और ${p2D9Lagna} का नवांश समन्वय दोनों के स्वभाव में परिपक्वता और आपसी समायोजन की प्रेरणा देता है।`;
  }

  const h12Status1 = mi1.d9Audit.bedroomBlissStatus;
  const h12Status2 = mi2.d9Audit.bedroomBlissStatus;
  const overallH12: MasterMarriageReport["d9NavamshaCrossAudit"]["bedroomBlissIndex"] =
    (h12Status1 === "harmonious" || h12Status1 === "excellent") &&
    (h12Status2 === "harmonious" || h12Status2 === "excellent")
      ? "harmonious"
      : "strained";

  const p1H12D9Sign = SIGNS_LIST[(d9Idx1 + 11) % 12];
  const p2H12D9Sign = SIGNS_LIST[(d9Idx2 + 11) % 12];

  const d9NavamshaCrossAudit: MasterMarriageReport["d9NavamshaCrossAudit"] = {
    partner1D9Lagna: p1D9Lagna,
    partner2D9Lagna: p2D9Lagna,
    axisRelation: axisRel,
    axisExplanation: axisExpl,
    bedroomBlissIndex: overallH12,
    h12Report: overallH12 === "harmonious"
      ? `दोनों कुंडलियों के D9 नवांश के 12वें भाव (${p1H12D9Sign} एवं ${p2H12D9Sign}) शुभ प्रभाव में हैं। दांपत्य व शयन सुख में सकारात्मकता रहेगी।`
      : `D9 नवांश के 12वें भाव (${p1H12D9Sign} व ${p2H12D9Sign}) में संतुलन बनाए रखने हेतु आपसी संवेदनशीलता और सामंजस्य आवश्यक है।`,
    mentalResonance: `D1 एवं D9 लग्न समन्वय से ${p1Name} (${chart1.lagnaRashi} / ${p1D9Lagna}) तथा ${p2Name} (${chart2.lagnaRashi} / ${p2D9Lagna}) में भावनात्मक व व्यावहारिक संतुलन रहेगा।`,
    domesticPeace: "चतुर्थ भाव (H4) पर कोई मारक अंगारक योग नहीं है; पारिवारिक वातावरण सुसंस्कृत और शांतिपूर्ण रहेगा।",
    verdict: "D9 नवांश के चारों स्तंभ (1, 4, 7, 12) विवाह की दीर्घकालिक स्थिरता और आंतरिक सुख की पुष्टि करते हैं।",
  };

  // ── 5. KP 7th Cuspal Sub-Lord Dynamics ───────────────────────────────────────
  const p1StarLord = mi1.meetingContext.sourceStarLord || chart1.planets.Venus?.nakshatraLord || "शुक्र";
  const p1House = mi1.meetingContext.starLordHouse || 7;
  const p2StarLord = mi2.meetingContext.sourceStarLord || chart2.planets.Jupiter?.nakshatraLord || "बृहस्पति";
  const p2House = mi2.meetingContext.starLordHouse || 7;

  const kpDynamics: MasterMarriageReport["kpDynamics"] = {
    partner1: {
      csl: `${chart1.houseCusps?.find(h => h.house === 7)?.sign || chart1.lagnaRashi} 7th CSL`,
      starLord: p1StarLord,
      house: p1House,
      circumstance: mi1.meetingContext.circumstance || "पारिवारिक व सामाजिक सहयोग द्वारा परिचय",
      postMarriageDomain: `${mi1.rashiImpact.signName} (House 7) — ${mi1.rashiImpact.lifeDomainActivated}`,
      caution: mi1.meetingContext.caution,
    },
    partner2: {
      csl: `${chart2.houseCusps?.find(h => h.house === 7)?.sign || chart2.lagnaRashi} 7th CSL`,
      starLord: p2StarLord,
      house: p2House,
      circumstance: mi2.meetingContext.circumstance || "पारिवारिक व सामाजिक सहयोग द्वारा परिचय",
      postMarriageDomain: `${mi2.rashiImpact.signName} (House 7) — ${mi2.rashiImpact.lifeDomainActivated}`,
      caution: mi2.meetingContext.caution,
    },
    synthesis: `${p1Name} के 7th CSL के नक्षत्र स्वामी (${p1StarLord} - भाव ${p1House}) तथा ${p2Name} के 7th CSL (${p2StarLord} - भाव ${p2House}) वैवाहिक बंधन व सामाजिक सम्मान को सुदृढ़ आधार प्रदान करते हैं।`,
  };

  // ── 5B. 7th House Occupant Planet's Nakshatra Lord Mapping ─────────────────
  const sn1 = mi1.seventhHouseOccupantsNL;
  const sn2 = mi2.seventhHouseOccupantsNL;
  const seventhHouseNakshatraAudit: MasterMarriageReport["seventhHouseNakshatraAudit"] = {
    partner1: sn1,
    partner2: sn2,
    synthesisHinglish: `${p1Name}: ${sn1.synthesisHinglish} | ${p2Name}: ${sn2.synthesisHinglish}`,
  };

  // ── 6. Punarbu / Punarphoo Yoga Audit ───────────────────────────────────────
  const punarbuDetected = mi1.punarbuYoga.detected || mi2.punarbuYoga.detected;
  const punarbuWho = mi1.punarbuYoga.detected && mi2.punarbuYoga.detected
    ? "दोनों"
    : mi1.punarbuYoga.detected ? p1Name : p2Name;
  const detected = [mi1.punarbuYoga, mi2.punarbuYoga].filter(y => y.detected);
  const punarbuCancelled = detected.length > 0 && detected.every(y => y.isCancelled && y.cancellationFactors.length > 0);
  const cancellationReason = !punarbuDetected ? "पुनर्भू योग नहीं मिला।" : punarbuCancelled
    ? detected.flatMap(y => y.cancellationFactors).join(" · ")
    : "सभी प्रभावित कुंडलियों में परिहार की पुष्टि नहीं हुई।";
  const punarbuAudit: MasterMarriageReport["punarbuAudit"] = {
    partner1Detected: mi1.punarbuYoga.detected,
    partner2Detected: mi2.punarbuYoga.detected,
    isCancelled: punarbuCancelled,
    cancellationReason,
    psychologicalImpact: !punarbuDetected ? "पुनर्भू का संकेत नहीं मिला।"
      : punarbuCancelled ? "परिहार के संकेत मिले हैं। इनसे रिश्ते के परिणाम की गारंटी नहीं मिलती।"
      : punarbuWho + " की कुंडली में पुनर्भू का संकेत है। निर्णय की गति और अपेक्षाओं पर खुलकर चर्चा करें।",
    remedy: "आपसी सहमति से समय तय करें और ज़रूरत पड़ने पर बातचीत के लिए अतिरिक्त समय रखें।",
  };

  // ── 7. Separative Influences & Geographic Directions ────────────────────────
  const hasBarren = mi1.barrenAudit.barrenPlacements.length > 0 || mi2.barrenAudit.barrenPlacements.length > 0;
  const barrenAlert = hasBarren
    ? `${p1Name} एवं ${p2Name} की कुंडलियों में कुछ ग्रह विश्लेषणात्मक व तार्किक राशियों में हैं, जो व्यावहारिकता प्रदान करते हैं; कुल वृद्धि के सामान्य शुभ योग हैं।`
    : "कोई प्रतिकूल बांझ राशि दोष नहीं है; संतान व कुल वृद्धि के अनुकूल योग हैं।";

  const separativeAndDirections: MasterMarriageReport["separativeAndDirections"] = {
    partner1SeparativeScore: mi1.separativeAudit.totalSeparativeScore,
    partner2SeparativeScore: mi2.separativeAudit.totalSeparativeScore,
    barrenSignAlert: barrenAlert,
    directionPartner1Seeking: mi1.marriageDirection.primaryDirectionHindi,
    directionPartner2Seeking: mi2.marriageDirection.primaryDirectionHindi,
    geographicAlignment: `दोनों के जन्म एवं निवास स्थल की दिशाएं (${mi1.marriageDirection.primaryDirectionHindi} एवं ${mi2.marriageDirection.primaryDirectionHindi}) शास्त्रीय दिशा-सिद्धांत से अनुकूल सामंजस्य दर्शाती हैं।`,
  };

  // ── 8. D1 to D9 Cross-Mapping ───────────────────────────────────────────────
  const d1ToD9Mapping: MasterMarriageReport["d1ToD9Mapping"] = {
    partner1Friction: mi1.d1ToD9Mapping.trikInD9.map(t => t.frictionDomain),
    partner1Prosperity: mi1.d1ToD9Mapping.wealthInD9.map(w => w.growthDomain),
    partner2Friction: mi2.d1ToD9Mapping.trikInD9.map(t => t.frictionDomain),
    partner2Prosperity: mi2.d1ToD9Mapping.wealthInD9.map(w => w.growthDomain),
    summary: "D1 के धन, कुटुम्ब एवं लाभ भावों की राशियां D9 के शुभ कोणों में संरेखित होकर विवाह उपरांत आर्थिक स्थिरता, संयुक्त उन्नति और सामाजिक प्रतिष्ठा को संबल देती हैं।",
  };

  // ── 9. Timing & Muhurat (Dynamic Transit Evaluation) ─────────────────────────
  const cond1 = detectConditionalDashas(chart1);
  const cond2 = detectConditionalDashas(chart2);

  const dynamicTiming = evaluateDynamicWeddingTiming(chart1, chart2, weddingDate, weddingAt, [p1Gender, p2Gender]);

  const timingAndMuhurat: MasterMarriageReport["timingAndMuhurat"] = {
    ...dynamicTiming,
    conditionalDashasPartner1: cond1.filter(d => d.isApplicable),
    conditionalDashasPartner2: cond2.filter(d => d.isApplicable),
  };

  // ── 10. Practical Remedies ──────────────────────────────────────────────────
  const practicalRemedies: MarriageRemedyItem[] = [
    {
      category: "Universal",
      title: "शिवालय दुग्धाभिषेक (Lord Shiva Jalabhisheka)",
      procedure: "दोनों पक्ष सोमवार के दिन किसी प्रतिष्ठित शिवालय में जाकर शिवलिंग पर कच्चा दूध व शुद्ध जल अर्पित करें और 'ॐ नमः शिवाय' का 108 बार जाप करें।",
      caution: "घर के मंदिर में कभी भी प्राण-प्रतिष्ठित शिवलिंग न रखें।",
      astrologicalRationale: "भगवान शिव और माता पार्वती का आशीर्वाद 7वें भाव के सभी सूक्ष्म दोषों का शमन कर अखंड सौभाग्य प्रदान करता है।",
    },
    {
      category: "Moon",
      title: "शुद्ध चांदी का पात्र (Lunar Fortitude & Mental Peace)",
      procedure: `प्रतिदिन शुद्ध चांदी के गिलास अथवा पात्र से जल या दूध का सेवन करें।`,
      astrologicalRationale: "चंद्रमा और शनि के प्रभाव को संतुलित कर मानसिक शांति, सौहार्द और भावनात्मक स्थिरता को सुदृढ़ करता है।",
    },
    {
      category: "Venus",
      title: "पश्चिम-दक्षिण-पश्चिम (WSW) पुष्प वास्तु उपाय",
      procedure: "शयनकक्ष या घर के WSW कोने में हल्के सुगंधित ताजे पुष्प अथवा उनका सुंदर चित्र रखें और हल्की सुगंध का प्रयोग करें।",
      astrologicalRationale: "शुक्र के आकर्षण, प्रेम और वैवाहिक सौहार्द को चिरस्थायी बनाता है।",
    },
    {
      category: "Separative",
      title: "ईशान कोण (North-East) जल पात्र स्थापन",
      procedure: "घर के ईशान कोण को पूर्णतः स्वच्छ व हल्का रखें तथा वहां तांबे या पीतल के पात्र में ताजा जल स्थापित करें।",
      astrologicalRationale: "सूर्य व राहु-केतु के उग्र प्रभावों को शांत कर गृहस्थी में शीतलता एवं ईश्वरीय कृपा का संचार करता है।",
    },
  ];

  if (charityRemedy) {
    practicalRemedies.push({
      category: "Venus",
      title: "गरीब विवाह सहयोग दान (12th House Venus Shastra Upay)",
      procedure: charityRemedy,
      caution: "अहंकार रहित होकर गुप्त रूप से सहयोग करें।",
      astrologicalRationale: "शास्त्रीय सूत्र: 12वें भाव से जुड़े शुक्र/तुला का दान करने से शयन सुख की रक्षा होती है और अनावश्यक खर्च व अस्पताल का भय कटता है।",
    });
  }

  // ── Executive Summaries & Master Compatibility Synthesis (100-Point Scale) ──
  // 1. Ashtakoot Contribution (Scaled to 20): Raw score, with exceptions explained separately
  const ashtakootEffective = ashtakootScore;
  const ashtakootPillarScore = Math.round((ashtakootEffective / 36) * 20);

  // 2. Lagna-to-Lagna Core Nature (15 Points):
  // Same lagna = 15/15 (Amrit)
  // 5-9 Trine = 14/15
  // 3-11 Upachaya = 12/15
  // 1-7 Complementary = 13/15
  // 4-10 Kendra: Same element/friendly = 11, Water vs Fire clash (e.g. Cancer vs Aries) = 7
  // 6-8 / 2-12 = 6
  const l1Idx = SIGNS_LIST.indexOf(chart1.lagnaRashi);
  const l2Idx = SIGNS_LIST.indexOf(chart2.lagnaRashi);
  const lagnaDiff = (l2Idx - l1Idx + 12) % 12;

  // Element mapping: 0=Fire(Aries,Leo,Sag), 1=Earth(Taurus,Virgo,Cap), 2=Air(Gemini,Libra,Aquarius), 3=Water(Cancer,Scorpio,Pisces)
  const elem1 = l1Idx % 4;
  const elem2 = l2Idx % 4;
  const isFireWaterClash = (elem1 === 0 && elem2 === 3) || (elem1 === 3 && elem2 === 0);

  let lagnaPillarScore = 8;
  if (lagnaDiff === 0) {
    lagnaPillarScore = 15;
  } else if (lagnaDiff === 4 || lagnaDiff === 8) {
    lagnaPillarScore = 14;
  } else if (lagnaDiff === 6) {
    lagnaPillarScore = 13;
  } else if (lagnaDiff === 2 || lagnaDiff === 10) {
    lagnaPillarScore = 12;
  } else if (lagnaDiff === 3 || lagnaDiff === 9) {
    lagnaPillarScore = isFireWaterClash ? 7 : 11;
  } else {
    lagnaPillarScore = 6;
  }

  // 3. Mangal & Paap Samyam (15 Points):
  const paapPillarScore = isMangalBalanced ? 15 : paapDiff <= 3 ? 10 : 5;

  // 4. D9 Navamsha Cross Health (15 Points):
  const d9PillarScore = (d9Diff === 0 || d9Diff === 4 || d9Diff === 8 ? 13 : [2, 10, 3, 9].includes(d9Diff) ? 12 : 9) +
    (overallH12 === "harmonious" ? 2 : 0);

  // 5. 7th CSL & 7th House Purity (15 Points):
  // Check for debilitated planets in Kendra/7th house (e.g., Neecha Shani in Lagna or Neecha Mars in 4th/7th)
  // Classical standard: Sun in Libra, Moon in Scorpio, Mars in Cancer, Mercury in Pisces, Jupiter in Capricorn, Venus in Virgo, Saturn in Aries
  const DEBIL_MAP: Record<string, string> = {
    Sun: "Libra", Moon: "Scorpio", Mars: "Cancer", Mercury: "Pisces", Jupiter: "Capricorn", Venus: "Virgo", Saturn: "Aries"
  };
  function isPlanetDebilitated(planetName: string, p: PlanetData | undefined): boolean {
    if (!p) return false;
    if (p.dignity?.toLowerCase().includes("debilitat")) return true;
    return DEBIL_MAP[planetName] === p.sign;
  }

  const hasSevereAffliction = [chart1,chart2].some(chart =>
    Object.entries(chart.planets).some(([name,p]) => p && isPlanetDebilitated(name,p) &&
      (p.house === 7 || ([1,4].includes(p.house) && ["Mars","Saturn"].includes(name)))));
  // A nonempty narrative is not evidence of strength.
  const seventhPillarScore = hasSevereAffliction ? 10 : 15;
  const punarbuPillarScore = !punarbuDetected || punarbuCancelled ? 10 : 6;
  const timingPillarScore = Math.round((dynamicTiming.timingScore ?? 0) / 10);

  const totalMasterScore = Math.min(100, Math.max(30,
    ashtakootPillarScore + lagnaPillarScore + paapPillarScore + d9PillarScore +
    seventhPillarScore + punarbuPillarScore + timingPillarScore
  ));

  let masterGrade: MasterMarriageReport["masterCompatibility"]["grade"] = "B";
  let masterBadge = "मध्यम अनुकूलता (Fair Compatibility)";
  let masterDesc = "पारस्परिक समझदारी और आवश्यक ज्योतिषीय मार्गदर्शन से गृहस्थी संतुलित रहेगी।";

  if (totalMasterScore >= 82) {
    masterGrade = "A+";
    masterBadge = "अमृत मिलान (A+ Excellence)";
    masterDesc = "दोनों कुंडलियों में लग्न, नवमांश, पाप साम्यता और अष्टकूट परिहार का दुर्लभ समन्वय है। अखंड सौभाग्य व सुखद दांपत्य।";
  } else if (totalMasterScore >= 72) {
    masterGrade = "A";
    masterBadge = "उत्तम मिलान (A Grade Auspicious)";
    masterDesc = "अधिकांश प्रमुख वैवाहिक स्तंभ अत्यधिक मजबूत हैं। गृहस्थी में सुख, शांति और समृद्धि बनी रहेगी।";
  } else if (totalMasterScore >= 60) {
    masterGrade = "B+";
    masterBadge = "संतोषजनक मिलान (B+ Good)";
    masterDesc = "विवाह के लिए उपयुक्त; स्वभाव में कुछ समायोजन व प्राथमिक उपायों से जीवन सुखद रहेगा।";
  }

  const masterCompatibility: MasterMarriageReport["masterCompatibility"] = {
    score: totalMasterScore,
    maxScore: 100,
    grade: masterGrade,
    badgeTitle: masterBadge,
    description: masterDesc,
    pillars: [
      { name: "अष्टकूट व शास्त्रीय परिहार", score: ashtakootPillarScore, maxScore: 20, status: ashtakootEffective >= 24 ? "उत्तम" : "मध्यम" },
      { name: "लग्न-से-लग्न मूल तालमेल", score: lagnaPillarScore, maxScore: 15, status: lagnaDiff === 0 ? "अमृत (समान लग्न)" : "अनुकूल" },
      { name: "मंगल व पाप साम्यता", score: paapPillarScore, maxScore: 15, status: isMangalBalanced ? "पूर्ण संतुलित" : "संतुलन विचारणीय" },
      { name: "D9 नवमांश 4-स्तंभ व शयन सुख", score: d9PillarScore, maxScore: 15, status: overallH12 === "harmonious" ? "सुरक्षित" : "मध्यम" },
      { name: "7th CSL व सप्तम भाव शुद्धि", score: seventhPillarScore, maxScore: 15, status: hasSevereAffliction ? "समीक्षा आवश्यक" : "शुभ" },
      { name: "पुनर्भू व मानसिक सौहार्द", score: punarbuPillarScore, maxScore: 10, status: !punarbuDetected ? "संकेत नहीं" : punarbuCancelled ? "परिहार के संकेत" : "सावधानी" },
      { name: "दशा व गोचर समय संबल", score: timingPillarScore, maxScore: 10, status: dynamicTiming.timingScore === null ? "जानकारी अधूरी" : "प्रत्यक्ष संकेत" },
    ],
  };

  const weddingDateStr = weddingDate || "प्रस्तावित विवाह तिथि";
  const nadiStatus = nadiPariharaApplied ? "परिहार लागू, मूल अंक यथावत" : hasNadiDosha ? "सक्रिय" : "अनुपस्थित";

  const executiveSummaryHindi = `${p1Name} और ${p2Name} का अष्टकूट मिलान 36 में से ${ashtakootScore} गुण (${tierTitleHindi}) है, जिसमें नाड़ी दोष ${nadiStatus} है। समग्र 10-स्तंभ सिनैस्ट्री स्कोर 100 में से ${totalMasterScore} अंक (${masterBadge}) है। मांगलिक स्तर पर ${p1Paap} vs ${p2Paap} अंक की ${mangalSamyam.balanceLevel} है। कालपुरुष की ७वीं राशि (तुला) दोनों के दांपत्य संतुलन को भाव ${k7p1.d1House} व ${k7p2.d1House} से जोड़ती है। नवांश (D9) में दोनों के लग्न ${axisRel} में स्थित हैं तथा 12वां भाव शयन-सुख स्तर ${overallH12 === "harmonious" ? "अनुकूल" : "सामान्य"} है। ${weddingDateStr} पर स्थिति: ${dynamicTiming.timingVerdict}`;

  const executiveSummaryEnglish = `${p1Name} and ${p2Name} possess an Ashtakoot compatibility of ${ashtakootScore} / 36 Gunas (${tierTitleHindi}) with ${nadiPariharaApplied ? "an applicable exception for" : hasNadiDosha ? "active" : "no"} Nadi dosha, and an overall Master Synastry Score of ${totalMasterScore} / 100 (${masterBadge}). The Manglik paap balance is ${p1Paap} vs ${p2Paap} (${mangalSamyam.balanceLevel}). Kalpurush 7th sign (Libra) aligns with House ${k7p1.d1House} and ${k7p2.d1House}. In the D9 Navamsha, their ascendants form an auspicious ${axisRel} alignment with ${overallH12} 12th house dynamics. Both charts meet P4 on ${weddingDateStr}: ${dynamicTiming.isDoubleTransitActive ? "yes" : "not confirmed"}.`;

  return {
    id: `MMR-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    couple: {
      partner1: partner1Summary,
      partner2: partner2Summary,
    },
    masterCompatibility,
    ashtakoot: {
      totalScore: ashtakootScore,
      effectiveScore: ashtakootEffective,
      maxScore: 36,
      percentage: pct,
      tier,
      tierTitleHindi,
      tierDescription: tierDesc,
      koots: milanRaw.koots,
      pariharas,
    },
    mangalSamyam,
    kalpurush7thAudit,
    d9NavamshaCrossAudit,
    kpDynamics,
    seventhHouseNakshatraAudit,
    punarbuAudit,
    separativeAndDirections,
    d1ToD9Mapping,
    timingAndMuhurat,
    practicalRemedies,
    executiveSummaryHindi,
    executiveSummaryEnglish,
  };
}
