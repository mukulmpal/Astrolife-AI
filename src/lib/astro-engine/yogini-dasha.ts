// ============================================================================
// src/lib/astro-engine/yogini-dasha.ts
// ASTROLIFE — UNIFIED 3-PILLAR YOGINI DASHA ENGINE (36-Year Cycle)
//
// Synthesizes 3 classical & practitioner lineages, 100% computed from ChartData:
//  1. Parashari / Uttarakhand-Bengal-Rajasthan Tradition:
//     - (Janma Nakshatra 1..27 + 3) % 8 birth start + exact Moon balance
//     - 4-Level Recursive Hierarchy: Mahadasha -> Antardasha -> Pratyantardasha -> Sookshma
//     - Exact Activated House Signatures, Lagna/Yogakaraka override, D9/D10 check,
//       Anti-Myth Retrograde guard (retrograde never flips exalted <-> debilitated),
//       Ulka / Sankata Luminaries remedies & advisor rule.
//  2. Occurrence-Cycle Dasha Lagna & Positive Channeling Tradition:
//     - 1st / 2nd / 3rd Cycle Occurrence Counter -> Cycle Nakshatra lookup
//     - Generalized 4-Pada Proportional Sign Split across Dual-Sign Nakshatras
//     - Rotated Dasha Lagna house lordships + Dual-Lord activation
//     - Positive Utilization / Profession Paths & 27-Nakshatra Upachara linkage.
//  3. P.V.R. Narasimha Rao ("Vedic Astrology: An Integrated Approach", pp. 226-252):
//     - Tripod of Life (Sun = Soul/MD, Moon = Mind/AD, Lagna = Body/PD) & Paaka Rasi
//     - Classical Dasa Lagna judgment rules (3/6 malefics, 1/5/9/8 benefics, 11th gains)
//     - Jaimini Arudha Pada (AL, A10, UL, HL, GL) activation & 3-part intra-dasha split.
// ============================================================================

import {
  RASHIS,
  computePlanets,
  parseLocalDateToUtcMs,
  type ChartData,
  type PlanetData,
} from "./calculations";
import { getNakshatraFromLongitude, getNavtara, NAKSHATRAS, type Nakshatra, type NavtaraResult } from "./dasha";
import { calculateDivisional, type DivChart } from "./divisional";
import { calculateArudhas, type ArudhaPada } from "./jaimini";
import {
  HOUSE_6_PLANTS,
  HOUSE_8_FRUITS,
  HOUSE_12_DONATIONS,
  SHIVLING_27_UPACHARE,
  type ShivlingUpachara,
} from "./transit-nakshatra-remedies";

// ── TYPES & CONSTANTS ────────────────────────────────────────────────────────

export type YoginiName =
  | "Mangala"
  | "Pingala"
  | "Dhanya"
  | "Bhramari"
  | "Bhadrika"
  | "Ulka"
  | "Siddha"
  | "Sankata";

export type YoginiLordPlanet =
  | "Moon"
  | "Sun"
  | "Jupiter"
  | "Mars"
  | "Mercury"
  | "Saturn"
  | "Venus"
  | "Rahu";

export type YoginiLevel = "mahadasha" | "antardasha" | "pratyantardasha" | "sookshma";
export type YoginiTone = "supportive" | "mixed" | "challenging";

export interface YoginiSpec {
  index: number; // 1..8
  name: YoginiName;
  sanskritName: string;
  years: number;
  lord: YoginiLordPlanet;
  color: string;
  activatedHouses: readonly number[];
  archetypeTheme: string;
  baseKeywords: readonly string[];
  behavioralRule?: string;
}

export const YOGINI_TOTAL_CYCLE_YEARS = 36;
const YEAR_MS = 365.24219 * 24 * 60 * 60 * 1000;
const NAKSHATRA_SPAN_DEG = 360 / 27; // 13°20'

export const YOGINI_SEQUENCE: readonly YoginiSpec[] = [
  {
    index: 1,
    name: "Mangala",
    sanskritName: "मङ्गला",
    years: 1,
    lord: "Moon",
    color: "#38BDF8",
    activatedHouses: [1, 4, 5, 7, 9, 11],
    archetypeTheme: "Auspicious Beginnings, Domestic Harmony & Victory Over Rivals",
    baseKeywords: ["Mangalik karya", "Vehicles & home", "Progeny & spouse", "Fortune & gains"],
  },
  {
    index: 2,
    name: "Pingala",
    sanskritName: "पिङ्गला",
    years: 2,
    lord: "Sun",
    color: "#F97316",
    activatedHouses: [3, 8],
    archetypeTheme: "1st Half Vidya / 2nd Half Wealth · Assertive Authority & Krura Friction",
    baseKeywords: ["Enterprise & initiatives", "Studies in 1st half", "Wealth in 2nd half", "Sudden transformations"],
  },
  {
    index: 3,
    name: "Dhanya",
    sanskritName: "धान्या",
    years: 3,
    lord: "Jupiter",
    color: "#EAB308",
    activatedHouses: [1, 4, 5, 6, 7, 10, 11],
    archetypeTheme: "Abundance, Sovereign Respect, Victory & Spiritual Expansion",
    baseKeywords: ["Prosperity & bullion", "Career & recognition", "Competition victory", "Family blessings"],
  },
  {
    index: 4,
    name: "Bhramari",
    sanskritName: "भ्रामरी",
    years: 4,
    lord: "Mars",
    color: "#EF4444",
    activatedHouses: [3, 6],
    archetypeTheme: "Movement, Restless Relocation, 3Ds Friction (or Drive & Promotion when Dignified)",
    baseKeywords: ["Relocation & travel", "Debts / Disputes / Courage", "Physical intensity", "Operational grit"],
  },
  {
    index: 5,
    name: "Bhadrika",
    sanskritName: "भद्रिका",
    years: 5,
    lord: "Mercury",
    color: "#22C55E",
    activatedHouses: [2, 9, 11],
    archetypeTheme: "Multi-Source Wealth, Intellect, Network Alliances & Charitable Merit",
    baseKeywords: ["Multiple income streams", "Skill mastery", "Govt awards & recognition", "Recurring gains"],
  },
  {
    index: 6,
    name: "Ulka",
    sanskritName: "उल्का",
    years: 6,
    lord: "Saturn",
    color: "#6366F1",
    activatedHouses: [6, 8, 12],
    archetypeTheme: "Karmic Crucible, Relentless Perseverance & Structural Grit",
    baseKeywords: ["Endurance & toil", "Decision pressure", "Structural discipline", "Slow-forged reward"],
  },
  {
    index: 7,
    name: "Siddha",
    sanskritName: "सिद्धा",
    years: 7,
    lord: "Venus",
    color: "#EC4899",
    activatedHouses: [9, 10, 11],
    archetypeTheme: "Elevation, Material Mastery, Family Expansion & Public Honor",
    baseKeywords: ["Wealth elevation", "Livelihood peak", "Social respect", "Marriage & progeny joy"],
  },
  {
    index: 8,
    name: "Sankata",
    sanskritName: "सङ्कटा",
    years: 8,
    lord: "Rahu",
    color: "#8B5CF6",
    activatedHouses: [6, 8, 12],
    archetypeTheme: "Shadow Trials, Sudden Pivot & Karmic Reversal (Monumental Rise if Strong in D1/D9/D10)",
    baseKeywords: ["Judgment audit", "Foreign/unconventional push", "Hidden losses vs sudden breakthrough", "Advisor check"],
    behavioralRule: "In Sankata, pause solo high-stakes leaps — always validate decisions with wise elders or mentors.",
  },
] as const;

export function getYoginiSpec(name: YoginiName): YoginiSpec {
  const found = YOGINI_SEQUENCE.find((y) => y.name === name);
  if (!found) throw new RangeError(`Unknown Yogini: ${name}`);
  return found;
}

// ── V.P. Goel 24-Slot Circular Yogini Chakra (Ch. 2, pp. 14-19 & p. 30) ──────
// Reconciles 24 Yogini-Nakshatra slots (3x8) with 27 Nakshatras (Abhijit excluded).
// Three pairs share slots: (P.Bhadrapada/Ashwini), (U.Bhadrapada/Bharani), (Revati/Krittika).
// Every native starts at their Janma Nakshatra slot and advances +1 slot per MD step.

export type CycleNakshatraName = Nakshatra;

export interface ChakraSlotSpec {
  slot: number; // 0..23
  yogini: YoginiName;
  primary: Nakshatra;
  dubbed?: Nakshatra;
}

export const YOGINI_CHAKRA_24: readonly ChakraSlotSpec[] = [
  { slot: 0,  yogini: "Mangala",  primary: "Ardra" },
  { slot: 1,  yogini: "Pingala",  primary: "Punarvasu" },
  { slot: 2,  yogini: "Dhanya",   primary: "Pushya" },
  { slot: 3,  yogini: "Bhramari", primary: "Ashlesha" },
  { slot: 4,  yogini: "Bhadrika", primary: "Magha" },
  { slot: 5,  yogini: "Ulka",     primary: "Purva Phalguni" },
  { slot: 6,  yogini: "Siddha",   primary: "Uttara Phalguni" },
  { slot: 7,  yogini: "Sankata",  primary: "Hasta" },
  { slot: 8,  yogini: "Mangala",  primary: "Chitra" },
  { slot: 9,  yogini: "Pingala",  primary: "Swati" },
  { slot: 10, yogini: "Dhanya",   primary: "Vishakha" },
  { slot: 11, yogini: "Bhramari", primary: "Anuradha" },
  { slot: 12, yogini: "Bhadrika", primary: "Jyeshtha" },
  { slot: 13, yogini: "Ulka",     primary: "Mula" },
  { slot: 14, yogini: "Siddha",   primary: "Purva Ashadha" },
  { slot: 15, yogini: "Sankata",  primary: "Uttara Ashadha" },
  { slot: 16, yogini: "Mangala",  primary: "Shravana" },
  { slot: 17, yogini: "Pingala",  primary: "Dhanishtha" },
  { slot: 18, yogini: "Dhanya",   primary: "Shatabhisha" },
  { slot: 19, yogini: "Bhramari", primary: "Purva Bhadrapada", dubbed: "Ashwini" },
  { slot: 20, yogini: "Bhadrika", primary: "Uttara Bhadrapada", dubbed: "Bharani" },
  { slot: 21, yogini: "Ulka",     primary: "Revati", dubbed: "Krittika" },
  { slot: 22, yogini: "Siddha",   primary: "Rohini" },
  { slot: 23, yogini: "Sankata",  primary: "Mrigashira" },
] as const;

const DUBBED_START_SET = new Set<Nakshatra>(["Ashwini", "Bharani", "Krittika"]);

export function resolveChakraNakshatraForStep(
  birthNak: Nakshatra,
  stepIdxFromBirth: number
): { nakshatra: Nakshatra; dubbedPartner?: Nakshatra; chakraSlot: number } {
  const birthEntry =
    YOGINI_CHAKRA_24.find((s) => s.primary === birthNak || s.dubbed === birthNak) ??
    YOGINI_CHAKRA_24[0];
  const slotObj = YOGINI_CHAKRA_24[(birthEntry.slot + stepIdxFromBirth) % 24];

  if (stepIdxFromBirth === 0) {
    return {
      nakshatra: birthNak,
      dubbedPartner: slotObj.primary === birthNak ? slotObj.dubbed : slotObj.primary,
      chakraSlot: slotObj.slot,
    };
  }
  // When birth occurred in dubbed Ashwini/Bharani/Kritika band during Cycle 1 walk to Rohini
  const useDubbedInFirstCycle = DUBBED_START_SET.has(birthNak) && stepIdxFromBirth < 4;
  const chosen = useDubbedInFirstCycle && slotObj.dubbed ? slotObj.dubbed : slotObj.primary;
  return {
    nakshatra: chosen,
    dubbedPartner: chosen === slotObj.primary ? slotObj.dubbed : slotObj.primary,
    chakraSlot: slotObj.slot,
  };
}

export interface CycleNakshatraSpan {
  nakshatra: CycleNakshatraName;
  nakshatraNumber: number; // 1..27
  lord: string;
  padas: Array<{ sign: string; signNum: number; count: number }>; // sum = 4
  upacharaFallbackStar: Nakshatra;
}

const NAKSHATRA_V_ORDER_LORDS = [
  "Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury",
] as const;

const DUAL_SIGN_PADAS: Partial<Record<CycleNakshatraName, Array<{ signNum: number; count: number }>>> = {
  Krittika: [{ signNum: 0, count: 1 }, { signNum: 1, count: 3 }],
  Mrigashira: [{ signNum: 1, count: 2 }, { signNum: 2, count: 2 }],
  Punarvasu: [{ signNum: 2, count: 3 }, { signNum: 3, count: 1 }],
  "Uttara Phalguni": [{ signNum: 4, count: 1 }, { signNum: 5, count: 3 }],
  Chitra: [{ signNum: 5, count: 2 }, { signNum: 6, count: 2 }],
  Vishakha: [{ signNum: 6, count: 3 }, { signNum: 7, count: 1 }],
  "Uttara Ashadha": [{ signNum: 8, count: 1 }, { signNum: 9, count: 3 }],
  Dhanishtha: [{ signNum: 9, count: 2 }, { signNum: 10, count: 2 }],
  "Purva Bhadrapada": [{ signNum: 10, count: 3 }, { signNum: 11, count: 1 }],
};

export function resolveCycleNakshatraSpan(nak: CycleNakshatraName): CycleNakshatraSpan {
  const idx0 = NAKSHATRAS.indexOf(nak);
  if (idx0 < 0) throw new RangeError(`Invalid Nakshatra: ${nak}`);
  const lord = NAKSHATRA_V_ORDER_LORDS[idx0 % 9];
  const dual = DUAL_SIGN_PADAS[nak];
  let padas: Array<{ sign: string; signNum: number; count: number }>;
  if (dual) {
    padas = dual.map((d) => ({ sign: RASHIS[d.signNum], signNum: d.signNum, count: d.count }));
  } else {
    const midDeg = idx0 * NAKSHATRA_SPAN_DEG + NAKSHATRA_SPAN_DEG / 2;
    const signNum = Math.floor((midDeg % 360) / 30);
    padas = [{ sign: RASHIS[signNum], signNum, count: 4 }];
  }
  return {
    nakshatra: nak,
    nakshatraNumber: idx0 + 1,
    lord,
    padas,
    upacharaFallbackStar: nak,
  };
}

// ── CORE YOGINI INTERFACES ───────────────────────────────────────────────────

export interface YoginiBirthStart {
  janmaNakshatra: Nakshatra;
  janmaNakshatraNumber: number; // 1..27
  moonSiderealLon: number;
  degreeInNakshatra: number;
  completedFraction: number;
  remainingFraction: number;
  startingYogini: YoginiSpec;
  remainingYearsAtBirth: number;
  formulaTrace: string;
}

export interface YoginiPeriod {
  yogini: YoginiName;
  sanskritName: string;
  lord: YoginiLordPlanet;
  color: string;
  level: YoginiLevel;
  occurrenceNumber: number; // 1, 2, 3... from birth
  cycleNumber: number; // 1 (0-36y), 2 (36-72y), 3 (72-108y)
  startDate: Date;
  endDate: Date;
  durationYears: number;
  durationDays: number;
  isActive: boolean;
  progressPercent: number;
  daysRemaining: number;
  parentYogini?: YoginiName;
  parentLord?: YoginiLordPlanet;
  grandParentYogini?: YoginiName;
  cycleNakshatra?: CycleNakshatraName;
  dubbedPartnerStar?: Nakshatra;
  cycleNakshatraLord?: string;
}

export interface VPGoelFormulaInsight {
  threeReferencePoints: {
    nakshatraLordInD1: string;
    nakshatraLordInProgress: string;
    dashaLordFromNakshatraLordHouse: number;
    dashaFromNakInterpretation: string;
  };
  rahuKetuNodeContext?: {
    nodePlanet: string;
    dispositor: string;
    dispositorHouseInD1: number;
    conjoinedWithNode: string[];
    sankataKetuNote?: string;
  };
  promiseFulfillingSubLord: {
    planet: string;
    matchingYoginiAD?: YoginiName;
    note: string;
  };
  overridePlanets: string[];
  dualInfluencedPlanets: string[];
  eleventhAndBirthLagnaCross: {
    birthLagnaHouseInProgress: number;
    isBirth11thAsProgressLagna: boolean;
    isBirthLagnaInProgress11th: boolean;
    progress11thLord: string;
    progress11thOccupants: string[];
    highlightNote: string;
  };
}

export interface LiveGocharOverlay {
  saturnSign: string;
  saturnNakshatra: Nakshatra;
  saturnHouseInProgress: number;
  jupiterSign: string;
  jupiterNakshatra: Nakshatra;
  jupiterHouseInProgress: number;
  rahuSign: string;
  rahuHouseInProgress: number;
  alerts: string[];
  summary: string;
}

export interface YoginiHumanStory {
  headline: string;
  openingChapter: string;
  innerShiftAndTiming: string;
  practicalGuidance: string;
  remedyStory: string;
}

export interface RotatedPlanetView {
  planet: string;
  natalSign: string;
  natalSignNum: number;
  natalHouse: number;
  dignity: string;
  retrograde: boolean;
  rotatedHouse: number;
  rotatedLordshipHouses: number[];
  isDualKeyLord: boolean;
  roleTag: string;
}

export interface PadaSplitDashaLagnaSegment {
  sign: string;
  signNum: number;
  padas: number;
  proportionPercent: number;
  startDate: Date;
  endDate: Date;
  durationMonths: number;
  isActiveSegment: boolean;
  yoginiLordView: RotatedPlanetView;
  cycleNakshatraLordView: RotatedPlanetView;
  pvrDasaLagnaScoreDelta: number;
  pvrSignals: string[];
  activeArudhasInSign: string[];
}

export interface ThreePartDivision {
  part: 1 | 2 | 3;
  label: string;
  startDate: Date;
  endDate: Date;
  dominantDriver: string;
  interpretation: string;
}

export interface YoginiPeriodAnalysis {
  yogini: YoginiName;
  lord: YoginiLordPlanet;
  occurrenceNumber: number;
  cycleNakshatra: CycleNakshatraName;
  cycleNakshatraLord: string;
  score: number; // 15..95 calibrated purely from ChartData
  tone: YoginiTone;
  functionalRole: string;
  ruledHouses: number[];
  natalHouse: number;
  natalSign: string;
  natalDignity: string;
  retrograde: boolean;
  neechabhangaActive: boolean;
  neechabhangaReason?: string;
  retrogradeMythGuardNote?: string;
  navtara: NavtaraResult;
  divisionalStrength: {
    d9Sign: string;
    d9House: number;
    d9Dignity: string;
    d10Sign: string;
    d10House: number;
    d10Dignity: string;
    d7House: number;
    d4House: number;
    isVargottama: boolean;
    summary: string;
  };
  activatedHouses: {
    house: number;
    sign: string;
    signLord: string;
    occupants: string[];
  }[];
  halfSplitNote?: string;
  paakaRasi: {
    sign: string;
    signNum: number;
    pvrSignals: string[];
    activeArudhas: string[];
  };
  tripodOfLife: {
    sunSoulHouse: number;
    moonMindHouse: number;
    lagnaBodyHouse: number;
    summary: string;
  };
  dashaLagnaSegments: PadaSplitDashaLagnaSegment[];
  threeParts: ThreePartDivision[];
  vpGoelFormula: VPGoelFormulaInsight;
  antardashaModifier?: {
    adYogini: YoginiName;
    adLord: YoginiLordPlanet;
    adRole: string;
    adDignity: string;
    adD9Dignity: string;
    heavyPunchNote: string;
    delta: number;
  };
  positiveChanneling: {
    needed: boolean;
    reason: string;
    paths: string[];
  };
  remedies: {
    cycleNakshatraUpachara: ShivlingUpachara;
    natalLordNakshatraUpachara: ShivlingUpachara;
    ishtaDeityAdaptation: string;
    specificMantras: string[];
    behavioralRule?: string;
    trikonaVehicleHint?: string;
  };
  scoreDrivers: string[];
  chartNarrative: string;
  liveGochar: LiveGocharOverlay;
  humanStory: YoginiHumanStory;
}

export interface YoginiDashaSystemResult {
  birthStart: YoginiBirthStart;
  current: {
    mahadasha: YoginiPeriod;
    antardasha: YoginiPeriod;
    pratyantardasha: YoginiPeriod;
    sookshma: YoginiPeriod;
  };
  timeline: YoginiPeriod[];
  currentAntardashas: YoginiPeriod[];
  currentPratyantardashas: YoginiPeriod[];
  currentSookshmas: YoginiPeriod[];
  currentAnalysis: YoginiPeriodAnalysis;
  vimshottariBridge: string;
}

// ── INTERNAL HELPERS (100% CHART-DERIVED) ────────────────────────────────────

const NATURAL_BENEFICS = new Set(["Jupiter", "Venus", "Mercury", "Moon"]);
const NATURAL_MALEFICS = new Set(["Sun", "Mars", "Saturn", "Rahu", "Ketu"]);
const mod = (x: number, m: number) => ((x % m) + m) % m;

const SIGN_LORDS_BY_NUM = [
  "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
  "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
] as const;

function getSignLordSafe(signNum: number): string {
  return SIGN_LORDS_BY_NUM[mod(signNum, 12)] ?? "Sun";
}

function getHousesOwnedByPlanet(planet: string, baseLagnaNum: number): number[] {
  const owned: number[] = [];
  for (let h = 1; h <= 12; h++) {
    const sNum = mod(baseLagnaNum + h - 1, 12);
    if (getSignLordSafe(sNum) === planet) owned.push(h);
  }
  return owned;
}

function getHouseFromRef(planetSignNum: number, refSignNum: number): number {
  return mod(planetSignNum - refSignNum, 12) + 1;
}

function classifyFunctionalRole(planet: string, lagnaNum: number): {
  role: string;
  ruledHouses: number[];
  isLagnaLord: boolean;
  isYogakaraka: boolean;
  isTrikona: boolean;
  isKendra: boolean;
  isDusthanaOnly: boolean;
  hasDusthana: boolean;
} {
  const ruledHouses = getHousesOwnedByPlanet(planet, lagnaNum);
  const lagnaLord = getSignLordSafe(lagnaNum);
  const isLagnaLord = planet === lagnaLord;
  const hasKendra = ruledHouses.some((h) => [1, 4, 7, 10].includes(h));
  const hasTrikona = ruledHouses.some((h) => [5, 9].includes(h));
  const isYogakaraka = !isLagnaLord && hasKendra && hasTrikona;
  const hasDusthana = ruledHouses.some((h) => [6, 8, 12].includes(h));
  const isDusthanaOnly = ruledHouses.length > 0 && ruledHouses.every((h) => [6, 8, 12].includes(h));

  let role = "Neutral Co-Significator";
  if (isLagnaLord) role = "Lagna Lord";
  else if (isYogakaraka) role = "Yogakaraka";
  else if (hasTrikona && !hasDusthana) role = "Pure Trikona Lord";
  else if (hasTrikona) role = "Mixed Trikona + Dusthana Lord";
  else if (hasKendra && !hasDusthana) role = "Kendra Lord";
  else if (ruledHouses.includes(11) && !hasDusthana) role = "Labha (11th) Lord";
  else if (isDusthanaOnly) role = `Dusthana Lord (H${ruledHouses.join("/H")})`;
  else if (hasDusthana) role = `Mixed House Lord (H${ruledHouses.join("/H")})`;
  else if (planet === "Rahu") role = "Karmic Node (Rahu)";

  return {
    role,
    ruledHouses,
    isLagnaLord,
    isYogakaraka,
    isTrikona: hasTrikona,
    isKendra: hasKendra,
    isDusthanaOnly,
    hasDusthana,
  };
}

function detectNeechabhanga(
  planet: string,
  pd: PlanetData,
  chart: ChartData,
  d9Chart?: DivChart
): { active: boolean; reason?: string } {
  if (!pd.dignity?.toLowerCase().includes("debilitated")) {
    return { active: false };
  }
  const moonSignNum = chart.planets?.Moon?.signNum ?? chart.lagnaNum;
  const dispName = getSignLordSafe(pd.signNum);
  const disp = chart.planets?.[dispName];
  const reasons: string[] = [];

  if (disp) {
    const dispFromLagna = getHouseFromRef(disp.signNum, chart.lagnaNum);
    const dispFromMoon = getHouseFromRef(disp.signNum, moonSignNum);
    if ([1, 4, 7, 10].includes(dispFromLagna)) {
      reasons.push(`sign dispositor ${dispName} is in Kendra (H${dispFromLagna} from Lagna)`);
    }
    if ([1, 4, 7, 10].includes(dispFromMoon)) {
      reasons.push(`dispositor ${dispName} is in Kendra from Moon (H${dispFromMoon})`);
    }
    if (disp.dignity?.includes("Exalted") || disp.dignity?.includes("Own")) {
      reasons.push(`dispositor ${dispName} is ${disp.dignity} in ${disp.sign}`);
    }
  }

  // Planet exalted in this sign sitting in Kendra or conjoined
  const EXALTED_IN_SIGN: Record<number, string> = {
    0: "Sun", 1: "Moon", 3: "Jupiter", 5: "Mercury", 6: "Saturn", 9: "Mars", 11: "Venus",
  };
  const exLord = EXALTED_IN_SIGN[mod(pd.signNum, 12)];
  const exPlanet = exLord ? chart.planets?.[exLord] : undefined;
  if (exPlanet) {
    if (exPlanet.signNum === pd.signNum) {
      reasons.push(`conjoined ${exLord} (which exalts in ${pd.sign})`);
    } else if ([1, 4, 7, 10].includes(getHouseFromRef(exPlanet.signNum, chart.lagnaNum))) {
      reasons.push(`${exLord} sits in Lagna Kendra`);
    }
  }

  // Benefic / Own-sign planet conjoined in same sign
  const conjoinedStrong = Object.entries(chart.planets || {}).filter(
    ([n, op]) => n !== planet && op.signNum === pd.signNum && (op.dignity?.includes("Own") || op.dignity?.includes("Exalted"))
  );
  if (conjoinedStrong.length > 0) {
    reasons.push(`supported in ${pd.sign} by strong ${conjoinedStrong.map(([n]) => n).join(", ")}`);
  }

  // D9 Exalted / Own cancellation
  const d9P = d9Chart?.planets?.find((x) => x.planet === planet);
  if (d9P && (d9P.dignity === "Exalted" || d9P.dignity === "Own")) {
    reasons.push(`fortified (${d9P.dignity}) in D-9 Navamsha (${d9P.sign})`);
  }

  return reasons.length > 0 ? { active: true, reason: reasons.join("; ") } : { active: false };
}

function getAllAspectingPlanets(targetSignNum: number, chart: ChartData): string[] {
  const aspectors: string[] = [];
  for (const [pName, pd] of Object.entries(chart.planets || {})) {
    const pSign = pd.signNum;
    const hDiff = mod(targetSignNum - pSign, 12) + 1;
    if (hDiff === 7) {
      aspectors.push(pName);
      continue;
    }
    if (pName === "Mars" && (hDiff === 4 || hDiff === 8)) aspectors.push(pName);
    if (pName === "Jupiter" && (hDiff === 5 || hDiff === 9)) aspectors.push(pName);
    if (pName === "Saturn" && (hDiff === 3 || hDiff === 10)) aspectors.push(pName);
    if ((pName === "Rahu" || pName === "Ketu") && (hDiff === 5 || hDiff === 9)) aspectors.push(pName);
  }
  return Array.from(new Set(aspectors));
}

function resolveEffectiveRole(
  planet: string,
  planets: Record<string, { signNum: number } | undefined> | undefined,
  lagnaNum: number
) {
  if (planet !== "Rahu") return classifyFunctionalRole(planet, lagnaNum);
  const pData = planets?.Rahu;
  if (!pData) return classifyFunctionalRole("Rahu", lagnaNum);
  const disp = getSignLordSafe(pData.signNum);
  return classifyFunctionalRole(disp, lagnaNum);
}

export function evaluateRefDasaLagnaRules(
  refSignNum: number,
  chartOrPlanets: ChartData | Record<string, { signNum: number; dignity?: string }>,
  arudhas: ArudhaPada[] = []
): { delta: number; signals: string[]; activeArudhas: string[] } {
  const planets: Record<string, { signNum: number; dignity?: string }> =
    "planets" in chartOrPlanets && chartOrPlanets.planets
      ? (chartOrPlanets.planets as Record<string, { signNum: number; dignity?: string }>)
      : (chartOrPlanets as Record<string, { signNum: number; dignity?: string }>);
  let delta = 0;
  const signals: string[] = [];
  const refSign = RASHIS[mod(refSignNum, 12)];
  const refLord = getSignLordSafe(refSignNum);
  const refLordData = planets?.[refLord];

  // PVR p. 251: Lord of Dasa Lagna strength
  if (refLordData?.dignity?.includes("Exalted")) {
    delta += 10;
    signals.push(`Dasha Lagna (${refSign}) lord ${refLord} is Exalted`);
  } else if (refLordData?.dignity?.includes("Own") || refLordData?.dignity?.includes("Mool")) {
    delta += 7;
    signals.push(`Dasha Lagna (${refSign}) lord ${refLord} is in Own/Mooltrikona sign`);
  } else if (refLordData?.dignity?.includes("Debilitated")) {
    delta -= 7;
    signals.push(`Dasha Lagna (${refSign}) lord ${refLord} is Debilitated`);
  }

  for (const [pName, pd] of Object.entries(planets || {})) {
    const h = getHouseFromRef(pd.signNum, refSignNum);
    const isBen = NATURAL_BENEFICS.has(pName);
    const isMal = NATURAL_MALEFICS.has(pName);

    // PVR p. 251: Natural malefics in 3rd & 6th from Dasa Lagna give success; natural benefics struggle
    if (h === 3 || h === 6) {
      if (isMal) {
        delta += 4;
        signals.push(`${pName} in Upachaya H${h} from ${refSign} yields competitive victory`);
      } else if (isBen) {
        delta -= 2;
      }
    }
    // Natural benefics in Trikonas (1,5,9) & 8th from Dasa Lagna
    if ([1, 5, 9, 8].includes(h)) {
      if (isBen) {
        delta += 4;
        signals.push(`Benefic ${pName} protects H${h} from ${refSign}`);
      } else if (isMal && h !== 8) {
        delta -= 3;
      }
    }
    // Any planet in 11th from Dasa Lagna ensures gains
    if (h === 11) {
      delta += 5;
      signals.push(`${pName} in H11 Labha from ${refSign} triggers tangible gains`);
    }
    // 2nd & 5th benefics
    if ((h === 2 || h === 5) && isBen) {
      delta += 3;
    }
    // 4th house benefics vs malefics
    if (h === 4) {
      delta += isBen ? 3 : -3;
    }
    // Rahu in 8th or 12th from Dasa Lagna
    if (pName === "Rahu" && (h === 8 || h === 12)) {
      delta -= 4;
      signals.push(`Rahu in H${h} from ${refSign} cautions against overthinking & anxiety`);
    }
  }

  // Vipareeta rule: Dusthana lord from Dasa Lagna debilitated
  for (const dh of [6, 8, 12]) {
    const dhSign = mod(refSignNum + dh - 1, 12);
    const dhLord = getSignLordSafe(dhSign);
    if (planets?.[dhLord]?.dignity?.includes("Debilitated")) {
      delta += 3;
      signals.push(`H${dh} lord ${dhLord} from ${refSign} debilitated (Vipareeta relief)`);
    }
  }

  const activeArudhas = arudhas
    .filter((a) => a.signNum === mod(refSignNum, 12))
    .map((a) => `${a.shortName} (${a.name})`);
  if (activeArudhas.length > 0) {
    delta += 4;
    signals.push(`${refSign} hosts ${activeArudhas.slice(0, 3).join(", ")} — activates material manifestation`);
  }

  return {
    delta: Math.max(-18, Math.min(20, delta)),
    signals: signals.slice(0, 5),
    activeArudhas,
  };
}

function getPositiveChannelingPaths(lord: YoginiLordPlanet, natalHouse: number, rotatedHouse: number): string[] {
  const baseByPlanet: Record<YoginiLordPlanet, string[]> = {
    Sun: ["Government contracts & public-sector liaising", "Executive administration, policy leadership & structured teaching"],
    Moon: ["Hospitality, counseling, travel logistics & public nurturing", "Liquid cash-flow services, design & emotional coaching"],
    Jupiter: ["Advisory, Jyotish/spiritual mentorship, academia & institutional finance", "Legal counsel, ethics leadership & knowledge publishing"],
    Mars: ["Civil construction, infrastructure engineering & technical execution", "Surgery, fitness/sports training, defense & structured litigation"],
    Mercury: ["Digital commerce, analytics, media/writing & multi-channel trading", "Accounting, negotiation, software architecture & teaching"],
    Saturn: ["Real estate infrastructure, manufacturing, operations & compliance", "Long-horizon systems building, logistics & disciplined service"],
    Venus: ["Design, luxury retail, diplomacy, arts, wellness & client partnerships", "Asset curation, creative production & relationship advisory"],
    Rahu: ["Cross-border trade, AI/deep-tech innovation, cinema/media & scale platforms", "Research, unconventional problem-solving & foreign partnerships"],
  };
  const list = [...(baseByPlanet[lord] || [])];
  if ([6, 8, 12].includes(natalHouse) || [6, 8, 12].includes(rotatedHouse)) {
    list.push(
      natalHouse === 6 || rotatedHouse === 6
        ? "Service, healthcare, dispute resolution, debt restructuring or competitive auditing (aligns 6th-house grit)"
        : natalHouse === 8 || rotatedHouse === 8
        ? "Research, forensics, occult/Jyotish mastery, insurance or deep transformation consulting (aligns 8th-house depth)"
        : "International projects, remote global clients, hospital/charitable institutions or ashram retreats (aligns 12th-house flow)"
    );
  }
  return list;
}

function lookupUpachara(nak: CycleNakshatraName): ShivlingUpachara {
  return (
    SHIVLING_27_UPACHARE.find((u) => u.nakshatraName === nak) ??
    SHIVLING_27_UPACHARE[0]
  );
}

function getConjoinedPlanets(targetPlanet: string, chart: ChartData): string[] {
  const target = chart.planets?.[targetPlanet];
  if (!target) return [];
  return Object.entries(chart.planets || {})
    .filter(([name, pd]) => name !== targetPlanet && pd.signNum === target.signNum)
    .map(([name]) => name);
}

function doesPlanetInfluenceTarget(
  sourcePlanet: string,
  targetPlanet: string,
  chart: ChartData
): boolean {
  const src = chart.planets?.[sourcePlanet];
  const tgt = chart.planets?.[targetPlanet];
  if (!src || !tgt || sourcePlanet === targetPlanet) return false;
  if (src.signNum === tgt.signNum) return true;
  return getAllAspectingPlanets(tgt.signNum, chart).includes(sourcePlanet);
}

// ── BIRTH FORMULA & TIMELINE GENERATORS ──────────────────────────────────────

export function calculateYoginiBirthStart(chart: ChartData): YoginiBirthStart {
  const moonLon = mod(chart.planets?.Moon?.lon ?? 0, 360);
  const calc = getNakshatraFromLongitude(moonLon);
  const nakIndex0 = Math.floor(moonLon / NAKSHATRA_SPAN_DEG) % 27;
  const janmaNak = NAKSHATRAS[nakIndex0];
  const janmaNakshatraNumber = nakIndex0 + 1;
  const degInNak = moonLon % NAKSHATRA_SPAN_DEG;
  const completedFraction = degInNak / NAKSHATRA_SPAN_DEG;
  const remainingFraction = Math.max(0.0001, 1 - completedFraction);

  // Classic Parashari formula verified in Transcript #1: (Janma Nakshatra 1..27 + 3) % 8 (0 -> 8 Sankata)
  const rawMod = (janmaNakshatraNumber + 3) % 8;
  const yoginiNum1to8 = rawMod === 0 ? 8 : rawMod;
  const startingYogini = YOGINI_SEQUENCE[yoginiNum1to8 - 1];
  const remainingYearsAtBirth = startingYogini.years * remainingFraction;

  return {
    janmaNakshatra: (calc?.name as Nakshatra) || janmaNak,
    janmaNakshatraNumber,
    moonSiderealLon: Number(moonLon.toFixed(4)),
    degreeInNakshatra: Number(degInNak.toFixed(4)),
    completedFraction,
    remainingFraction,
    startingYogini,
    remainingYearsAtBirth,
    formulaTrace: `(${janmaNakshatraNumber} [${janmaNak}] + 3) mod 8 = ${yoginiNum1to8} (${startingYogini.name}) · ${(remainingFraction * 100).toFixed(1)}% balance (${remainingYearsAtBirth.toFixed(2)} yrs)`,
  };
}

function makeSubPeriodProgress(startDate: Date, endDate: Date, asOfMs: number) {
  const startMs = startDate.getTime();
  const endMs = endDate.getTime();
  const span = Math.max(1, endMs - startMs);
  const isActive = asOfMs >= startMs && asOfMs < endMs;
  const progressPercent = isActive
    ? Math.min(100, Math.max(0, ((asOfMs - startMs) / span) * 100))
    : asOfMs >= endMs
    ? 100
    : 0;
  const daysRemaining = isActive
    ? Math.max(0, Math.ceil((endMs - asOfMs) / (24 * 60 * 60 * 1000)))
    : 0;
  const durationDays = span / (24 * 60 * 60 * 1000);
  const durationYears = span / YEAR_MS;
  return { isActive, progressPercent, daysRemaining, durationDays, durationYears };
}

export function generateYoginiTimeline(
  chart: ChartData,
  maxYears = 108,
  asOf: Date = new Date()
): YoginiPeriod[] {
  const birthStart = calculateYoginiBirthStart(chart);
  const birthMs = parseLocalDateToUtcMs(chart.dob, chart.tob, chart.tz ?? 5.5);
  const asOfMs = asOf.getTime();
  const timeline: YoginiPeriod[] = [];
  const occurrenceCount: Record<YoginiName, number> = {
    Mangala: 0, Pingala: 0, Dhanya: 0, Bhramari: 0,
    Bhadrika: 0, Ulka: 0, Siddha: 0, Sankata: 0,
  };

  let curMs = birthMs;
  let yearsElapsed = 0;
  let seqIdx = birthStart.startingYogini.index - 1;
  let stepIdx = 0;
  let isFirstAtBirth = true;

  while (yearsElapsed < maxYears) {
    const spec = YOGINI_SEQUENCE[seqIdx % 8];
    const durYrs = isFirstAtBirth ? birthStart.remainingYearsAtBirth : spec.years;
    const durMs = durYrs * YEAR_MS;
    const startDate = new Date(curMs);
    const endDate = new Date(curMs + durMs);

    occurrenceCount[spec.name] += 1;
    const occ = occurrenceCount[spec.name];
    // Track 8-Yogini pass index cleanly (0..7 => Cycle 1, 8..15 => Cycle 2, 16..23 => Cycle 3)
    const cycleNum = Math.floor(stepIdx / 8) + 1;
    const chakraResolved = resolveChakraNakshatraForStep(birthStart.janmaNakshatra, stepIdx);
    const cycleSpan = resolveCycleNakshatraSpan(chakraResolved.nakshatra);
    const prog = makeSubPeriodProgress(startDate, endDate, asOfMs);

    timeline.push({
      yogini: spec.name,
      sanskritName: spec.sanskritName,
      lord: spec.lord,
      color: spec.color,
      level: "mahadasha",
      occurrenceNumber: occ,
      cycleNumber: cycleNum,
      startDate,
      endDate,
      durationYears: durYrs,
      durationDays: prog.durationDays,
      isActive: prog.isActive,
      progressPercent: prog.progressPercent,
      daysRemaining: prog.daysRemaining,
      cycleNakshatra: chakraResolved.nakshatra,
      dubbedPartnerStar: chakraResolved.dubbedPartner,
      cycleNakshatraLord: cycleSpan.lord,
    });

    curMs += durMs;
    yearsElapsed += durYrs;
    seqIdx += 1;
    stepIdx += 1;
    isFirstAtBirth = false;
  }

  return timeline;
}

function buildYoginiChildren(
  parent: YoginiPeriod,
  childLevel: YoginiLevel,
  asOf: Date = new Date()
): YoginiPeriod[] {
  const parentSpec = getYoginiSpec(parent.yogini);
  const startIdx = parentSpec.index - 1;
  const parentStartMs = parent.startDate.getTime();
  const parentSpanMs = Math.max(1, parent.endDate.getTime() - parentStartMs);
  const asOfMs = asOf.getTime();
  const list: YoginiPeriod[] = [];
  let cursorMs = parentStartMs;

  for (let i = 0; i < 8; i++) {
    const spec = YOGINI_SEQUENCE[(startIdx + i) % 8];
    const spanMs = (parentSpanMs * spec.years) / YOGINI_TOTAL_CYCLE_YEARS;
    const startDate = new Date(cursorMs);
    const endDate = new Date(cursorMs + spanMs);
    const prog = makeSubPeriodProgress(startDate, endDate, asOfMs);

    list.push({
      yogini: spec.name,
      sanskritName: spec.sanskritName,
      lord: spec.lord,
      color: spec.color,
      level: childLevel,
      occurrenceNumber: parent.occurrenceNumber,
      cycleNumber: parent.cycleNumber,
      startDate,
      endDate,
      durationYears: prog.durationYears,
      durationDays: prog.durationDays,
      isActive: prog.isActive,
      progressPercent: prog.progressPercent,
      daysRemaining: prog.daysRemaining,
      parentYogini: parent.yogini,
      parentLord: parent.lord,
      grandParentYogini: parent.parentYogini,
    });

    cursorMs += spanMs;
  }

  return list;
}

export function getYoginiAntardashas(md: YoginiPeriod, asOf: Date = new Date()): YoginiPeriod[] {
  return buildYoginiChildren(md, "antardasha", asOf);
}

export function getYoginiPratyantardashas(ad: YoginiPeriod, asOf: Date = new Date()): YoginiPeriod[] {
  return buildYoginiChildren(ad, "pratyantardasha", asOf);
}

export function getYoginiSookshmas(pd: YoginiPeriod, asOf: Date = new Date()): YoginiPeriod[] {
  return buildYoginiChildren(pd, "sookshma", asOf);
}

// ── 3-PILLAR PER-CHART ANALYZER ──────────────────────────────────────────────

export function analyzeYoginiPeriod(
  chart: ChartData,
  mdPeriod: YoginiPeriod,
  adPeriod?: YoginiPeriod,
  asOf: Date = new Date(),
  precomputed?: { divCharts?: DivChart[]; arudhas?: ArudhaPada[] }
): YoginiPeriodAnalysis {
  const spec = getYoginiSpec(mdPeriod.yogini);
  const lord = spec.lord;
  const lagnaNum = mod(chart.lagnaNum ?? Math.floor((chart.lagnaLon ?? 0) / 30), 12);
  const lordData = chart.planets?.[lord] ?? {
    lon: 0, sign: "Aries", signNum: 0, degree: 0, minutes: 0,
    house: 1, rashiHouse: 1, bhavaHouse: 1, bhavaShift: 0, bhavaNote: "",
    nakshatra: "Ashwini", nakshatraLord: "Ketu", pada: 1,
    retrograde: false, dignity: "Neutral", navamsha: "Aries",
  };

  // Divisional charts (D9 Navamsha, D10 Dasamsha, D7 Saptamsha, D4 Chaturthamsha)
  const divCharts =
    precomputed?.divCharts ??
    calculateDivisional(chart.planets as never, lagnaNum, chart.lagnaLon ?? lagnaNum * 30);
  const d9 = divCharts.find((c) => c.key === "D9");
  const d10 = divCharts.find((c) => c.key === "D10");
  const d7 = divCharts.find((c) => c.key === "D7");
  const d4 = divCharts.find((c) => c.key === "D4");
  const arudhas = precomputed?.arudhas ?? calculateArudhas(chart);

  // Pillar 1: Parashari Functional Role + Dignity + Anti-Myth + Neechabhanga
  const roleInfo = classifyFunctionalRole(lord, lagnaNum);
  const nb = detectNeechabhanga(lord, lordData, chart, d9);
  const isVargottama = Boolean(d9?.planets?.some((p) => p.planet === lord && p.signNum === lordData.signNum));
  const d9P = d9?.planets?.find((p) => p.planet === lord);
  const d10P = d10?.planets?.find((p) => p.planet === lord);
  const d7P = d7?.planets?.find((p) => p.planet === lord);
  const d4P = d4?.planets?.find((p) => p.planet === lord);

  const moonNakIdx = Math.floor(mod(chart.planets?.Moon?.lon ?? 0, 360) / NAKSHATRA_SPAN_DEG) % 27;
  const janmaNak = NAKSHATRAS[moonNakIdx];
  const lordNatalNak = (NAKSHATRAS.includes(lordData.nakshatra as Nakshatra) ? lordData.nakshatra : "Ashwini") as Nakshatra;
  const navtara = getNavtara(janmaNak, lordNatalNak);

  let score = 52;
  const scoreDrivers: string[] = [];

  // Delegate Rahu's functional role to its sign dispositor & conjoined lords
  const rahuDisp = lord === "Rahu" ? getSignLordSafe(lordData.signNum) : null;
  const effectiveRoleInfo = resolveEffectiveRole(lord, chart.planets, lagnaNum);
  const roleLabelForDriver = rahuDisp ? `${lord} (via dispositor ${rahuDisp}: ${effectiveRoleInfo.role})` : lord;

  if (effectiveRoleInfo.isLagnaLord) {
    score += 14;
    scoreDrivers.push(`${roleLabelForDriver} acts as Lagna Lord — channels energy into personal stature & authority`);
  } else if (effectiveRoleInfo.isYogakaraka) {
    score += 14;
    scoreDrivers.push(`${roleLabelForDriver} acts as Yogakaraka for ${chart.lagnaRashi} Lagna — produces Rajayoga uplift`);
  } else if (effectiveRoleInfo.isTrikona) {
    score += 9;
    scoreDrivers.push(`${roleLabelForDriver} governs Trikona (${effectiveRoleInfo.ruledHouses.map((h) => `H${h}`).join("/")})`);
  } else if (effectiveRoleInfo.isKendra) {
    score += 5;
    scoreDrivers.push(`${roleLabelForDriver} governs Kendra (${effectiveRoleInfo.ruledHouses.map((h) => `H${h}`).join("/")})`);
  } else if (effectiveRoleInfo.isDusthanaOnly) {
    score -= 7;
    scoreDrivers.push(`${roleLabelForDriver} governs Dusthana (${effectiveRoleInfo.ruledHouses.map((h) => `H${h}`).join("/")})`);
  }

  if (lord === "Rahu") {
    const conjoined = getConjoinedPlanets("Rahu", chart);
    const hasStrongPartner = conjoined.some((p) => {
      const r = classifyFunctionalRole(p, lagnaNum);
      return r.isLagnaLord || r.isYogakaraka || r.isTrikona || r.isKendra;
    });
    if (hasStrongPartner) {
      score += 8;
      scoreDrivers.push(`Rahu conjoined ${conjoined.join(", ")} in H${lordData.house} — Rajayoga scale amplifier`);
    }
  }

  // Fix B: House placement + Upachaya H3/H6 Natural Malefic dominance
  if ([1, 4, 5, 7, 9, 10, 11].includes(lordData.house)) {
    score += lordData.house === 11 ? 10 : lordData.house === 9 || lordData.house === 10 ? 8 : 6;
    scoreDrivers.push(`${lord} placed in supportive Natal H${lordData.house} (${lordData.sign})`);
  } else if ((lordData.house === 3 || lordData.house === 6) && NATURAL_MALEFICS.has(lord)) {
    score += 6;
    scoreDrivers.push(`Natural malefic ${lord} in Upachaya H${lordData.house} (${lordData.sign}) — competitive breakthrough`);
  } else if ([6, 8, 12].includes(lordData.house)) {
    score -= effectiveRoleInfo.isLagnaLord ? 2 : 7;
    scoreDrivers.push(`${lord} occupies Natal H${lordData.house} (${lordData.sign}) — demands conscious channeling`);
  }

  // Dignity + Explicit Anti-Myth Guard
  const digLow = (lordData.dignity || "").toLowerCase();
  if (digLow.includes("exalted")) {
    score += 12;
    scoreDrivers.push(`${lord} is Exalted in ${lordData.sign}`);
  } else if (digLow.includes("own") || digLow.includes("mool")) {
    score += 8;
    scoreDrivers.push(`${lord} is in ${lordData.dignity} (${lordData.sign})`);
  } else if (digLow.includes("debilitated")) {
    if (nb.active) {
      score += 4;
      scoreDrivers.push(`${lord} debilitated in ${lordData.sign}, cancelled via Neechabhanga (${nb.reason})`);
    } else {
      score -= 10;
      scoreDrivers.push(`${lord} is Debilitated in ${lordData.sign}`);
    }
  }

  let retrogradeMythGuardNote: string | undefined;
  if (lordData.retrograde && (digLow.includes("exalted") || digLow.includes("debilitated"))) {
    retrogradeMythGuardNote = `${lord} is retrograde while ${lordData.dignity}: classical rule preserved — retrogression intensifies effort/cheshta, it NEVER inverts exalted ↔ debilitated dignity.`;
  }

  // Divisional D9 + D10 Boost
  if (isVargottama) {
    score += 6;
    scoreDrivers.push(`${lord} is Vargottama (D1 + D9 in ${lordData.sign})`);
  }
  if (d9P?.dignity === "Exalted" || d9P?.dignity === "Own") {
    score += 5;
    scoreDrivers.push(`${lord} holds ${d9P.dignity} dignity in D9 Navamsha (${d9P.sign})`);
  } else if (d9P?.dignity === "Debilitated") {
    score -= 4;
  }
  if (d10P && ([1, 4, 7, 10, 11].includes(d10P.house) || d10P.dignity === "Exalted" || d10P.dignity === "Own")) {
    score += 9;
    scoreDrivers.push(`${lord} fortified in D10 Dasamsha (H${d10P.house} ${d10P.sign})`);
  }

  // Navtara contribution
  if (navtara.nature === "highly_benefic") score += 6;
  else if (navtara.nature === "benefic") score += 4;
  else if (navtara.nature === "malefic") score -= 6;
  scoreDrivers.push(`Natal ${lordNatalNak} sits in ${navtara.taraName} Tara (#${navtara.taraNum}, ${navtara.meaning})`);

  // Base Yogini Archetype calibration (soft prior, respects dispositor protection!)
  const hasEffectiveProtection =
    effectiveRoleInfo.isLagnaLord ||
    effectiveRoleInfo.isYogakaraka ||
    (lord === "Rahu" && (effectiveRoleInfo.isTrikona || effectiveRoleInfo.isKendra));
  if (mdPeriod.yogini === "Dhanya" || mdPeriod.yogini === "Siddha" || mdPeriod.yogini === "Bhadrika" || mdPeriod.yogini === "Mangala") {
    score += 4;
  } else if (mdPeriod.yogini === "Sankata" || mdPeriod.yogini === "Ulka") {
    score -= hasEffectiveProtection ? 1 : 5;
  } else if (mdPeriod.yogini === "Bhramari" || mdPeriod.yogini === "Pingala") {
    score -= hasEffectiveProtection ? 0 : 2;
  }

  // Activated Houses Table (dynamic per chart)
  const activatedHouses = spec.activatedHouses.map((h) => {
    const sNum = mod(lagnaNum + h - 1, 12);
    const sign = RASHIS[sNum];
    const signLord = getSignLordSafe(sNum);
    const occupants = Object.entries(chart.planets || {})
      .filter(([, pd]) => pd.house === h)
      .map(([name]) => name);
    return { house: h, sign, signLord, occupants };
  });

  const halfSplitNote =
    mdPeriod.yogini === "Pingala"
      ? `Pingala Dual-Half Nuance: First year (${mdPeriod.startDate.getFullYear()}) favors education, research & competitive preparation; second half shifts focus toward wealth mobilization alongside H3/H8 vigilance.`
      : undefined;

  // Pillar 2: V.P. Goel 24-Slot Circular Nakshatra & Generalized 4-Pada Proportional Progress Lagna
  const birthSpecIdx = calculateYoginiBirthStart(chart).startingYogini.index - 1;
  const offsetFromBirth = mod(spec.index - 1 - birthSpecIdx, 8);
  const inferredStepIdx = Math.max(0, mdPeriod.occurrenceNumber - 1) * 8 + offsetFromBirth;
  const cycleNak: Nakshatra =
    mdPeriod.cycleNakshatra ?? resolveChakraNakshatraForStep(janmaNak, inferredStepIdx).nakshatra;
  const cycleSpan = resolveCycleNakshatraSpan(cycleNak);
  const nakLordData = chart.planets?.[cycleSpan.lord];

  const mdStartMs = mdPeriod.startDate.getTime();
  const mdSpanMs = Math.max(1, mdPeriod.endDate.getTime() - mdStartMs);
  const asOfMs = asOf.getTime();
  let segCursor = mdStartMs;

  const dashaLagnaSegments: PadaSplitDashaLagnaSegment[] = cycleSpan.padas.map((padaSeg) => {
    const prop = padaSeg.count / 4;
    const segMs = mdSpanMs * prop;
    const sDate = new Date(segCursor);
    const eDate = new Date(segCursor + segMs);
    segCursor += segMs;

    const pvrRef = evaluateRefDasaLagnaRules(padaSeg.signNum, chart, arudhas);
    const yRotatedHouse = getHouseFromRef(lordData.signNum, padaSeg.signNum);
    const yLordships = getHousesOwnedByPlanet(lord, padaSeg.signNum);

    const nSignNum = nakLordData?.signNum ?? padaSeg.signNum;
    const nRotatedHouse = getHouseFromRef(nSignNum, padaSeg.signNum);
    const nLordships = getHousesOwnedByPlanet(cycleSpan.lord, padaSeg.signNum);

    return {
      sign: padaSeg.sign,
      signNum: padaSeg.signNum,
      padas: padaSeg.count,
      proportionPercent: Math.round(prop * 100),
      startDate: sDate,
      endDate: eDate,
      durationMonths: Number((segMs / (30.4375 * 24 * 60 * 60 * 1000)).toFixed(1)),
      isActiveSegment: asOfMs >= sDate.getTime() && asOfMs < eDate.getTime(),
      yoginiLordView: {
        planet: lord,
        natalSign: lordData.sign,
        natalSignNum: lordData.signNum,
        natalHouse: lordData.house,
        dignity: lordData.dignity,
        retrograde: lordData.retrograde,
        rotatedHouse: yRotatedHouse,
        rotatedLordshipHouses: yLordships,
        isDualKeyLord: true,
        roleTag: `Yogini Lord (${spec.name})`,
      },
      cycleNakshatraLordView: {
        planet: cycleSpan.lord,
        natalSign: nakLordData?.sign ?? padaSeg.sign,
        natalSignNum: nSignNum,
        natalHouse: nakLordData?.house ?? 1,
        dignity: nakLordData?.dignity ?? "Neutral",
        retrograde: Boolean(nakLordData?.retrograde),
        rotatedHouse: nRotatedHouse,
        rotatedLordshipHouses: nLordships,
        isDualKeyLord: true,
        roleTag: `Nakshatra Lord (${cycleNak})`,
      },
      pvrDasaLagnaScoreDelta: pvrRef.delta,
      pvrSignals: pvrRef.signals,
      activeArudhasInSign: pvrRef.activeArudhas,
    };
  });

  // Blend active segment's PVR Dasha Lagna delta so Cycle 1, 2, and 3 meaningfully diverge
  const primarySeg = dashaLagnaSegments.find((s) => s.isActiveSegment) ?? dashaLagnaSegments[0];
  score += Math.round((primarySeg?.pvrDasaLagnaScoreDelta ?? 0) * 0.65);

  // Pillar 3: PVR Paaka Rasi, Tripod of Life (Sun / Moon / Lagna), 3 Equal Parts
  const paakaEval = evaluateRefDasaLagnaRules(lordData.signNum, chart, arudhas);
  const sunSignNum = chart.planets?.Sun?.signNum ?? lagnaNum;
  const moonSignNum = chart.planets?.Moon?.signNum ?? lagnaNum;
  const sunSoulHouse = getHouseFromRef(lordData.signNum, sunSignNum);
  const moonMindHouse = getHouseFromRef((adPeriod ? chart.planets?.[adPeriod.lord]?.signNum : lordData.signNum) ?? lordData.signNum, moonSignNum);
  const lagnaBodyHouse = lordData.house;

  const partSpanMs = mdSpanMs / 3;
  const refSignForParts = primarySeg?.signNum ?? lordData.signNum;
  const refSignName = RASHIS[refSignForParts];
  const refLordName = getSignLordSafe(refSignForParts);
  const refOccupants = Object.entries(chart.planets || {})
    .filter(([, p]) => p.signNum === refSignForParts)
    .map(([n]) => n);
  const refAspectors = getAllAspectingPlanets(refSignForParts, chart);

  const threeParts: ThreePartDivision[] = [
    {
      part: 1,
      label: `First Third · ${refSignName} Rashi Sign Theme`,
      startDate: new Date(mdStartMs),
      endDate: new Date(mdStartMs + partSpanMs),
      dominantDriver: `${refSignName} Rashi & its Arudhas (${primarySeg?.activeArudhasInSign.join(", ") || "House Focus"})`,
      interpretation: `Initial opening phase establishes ${refSignName} themes (${spec.baseKeywords[0]}).`,
    },
    {
      part: 2,
      label: `Middle Third · Sign Lord ${refLordName} Authority`,
      startDate: new Date(mdStartMs + partSpanMs),
      endDate: new Date(mdStartMs + 2 * partSpanMs),
      dominantDriver: `${refLordName} (${chart.planets?.[refLordName]?.dignity ?? "Neutral"}, Natal H${chart.planets?.[refLordName]?.house ?? 1})`,
      interpretation: `Core execution governed by ${refLordName} from Natal H${chart.planets?.[refLordName]?.house ?? 1} (${chart.planets?.[refLordName]?.sign ?? refSignName}).`,
    },
    {
      part: 3,
      label: `Final Third · Occupants & Aspectors`,
      startDate: new Date(mdStartMs + 2 * partSpanMs),
      endDate: new Date(mdPeriod.endDate.getTime()),
      dominantDriver: `Occupants: ${refOccupants.join(", ") || "None"} · Aspectors: ${refAspectors.join(", ") || "None"}`,
      interpretation: `Culmination delivers fruits of planets sitting in or aspecting ${refSignName} (${refOccupants.concat(refAspectors).slice(0, 3).join(", ") || "sign lord fruition"}).`,
    },
  ];

  // V.P. Goel Chapter 3 Formula Rules (p. 31)
  const progSignNum = primarySeg?.signNum ?? lordData.signNum;
  const nakSignNumForRef = nakLordData?.signNum ?? progSignNum;
  const dashaFromNakHouse = getHouseFromRef(lordData.signNum, nakSignNumForRef);
  const dashaFromNakInterpretation = [1, 4, 5, 7, 9, 10, 11].includes(dashaFromNakHouse)
    ? `${lord} (Dasha Lord) occupies auspicious H${dashaFromNakHouse} from ${cycleSpan.lord} (Nakshatra Lord) — smooth mutual delivery`
    : [6, 8, 12].includes(dashaFromNakHouse)
    ? `${lord} occupies H${dashaFromNakHouse} from ${cycleSpan.lord} (Nakshatra Lord) — requires structural adjustments & pacing`
    : `${lord} occupies H${dashaFromNakHouse} from ${cycleSpan.lord} — steady effort-driven manifestation`;

  let rahuKetuNodeContext: VPGoelFormulaInsight["rahuKetuNodeContext"];
  if (cycleSpan.lord === "Rahu" || cycleSpan.lord === "Ketu" || mdPeriod.yogini === "Sankata") {
    const nodePlanet = cycleSpan.lord === "Rahu" || cycleSpan.lord === "Ketu" ? cycleSpan.lord : "Rahu";
    const nodeData = chart.planets?.[nodePlanet];
    const dispPlanet = nodeData ? getSignLordSafe(nodeData.signNum) : "Mercury";
    const dispData = chart.planets?.[dispPlanet];
    const conjoined = getConjoinedPlanets(nodePlanet, chart);
    const ketuData = chart.planets?.Ketu;
    rahuKetuNodeContext = {
      nodePlanet,
      dispositor: dispPlanet,
      dispositorHouseInD1: dispData?.house ?? 1,
      conjoinedWithNode: conjoined,
      sankataKetuNote:
        mdPeriod.yogini === "Sankata" && ketuData
          ? `Sankata Ketu check: Ketu sits in H${ketuData.house} (${ketuData.sign}), co-influencing outcomes via ${getSignLordSafe(ketuData.signNum)}`
          : undefined,
    };
  }

  // Override & Dual-Influenced Planets (p. 31)
  const allPlanetNames = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
  const overridePlanets = allPlanetNames.filter(
    (p) => doesPlanetInfluenceTarget(p, lord, chart) && doesPlanetInfluenceTarget(p, cycleSpan.lord, chart)
  );
  const dualInfluencedPlanets = allPlanetNames.filter(
    (p) => doesPlanetInfluenceTarget(lord, p, chart) && doesPlanetInfluenceTarget(cycleSpan.lord, p, chart)
  );

  const effectivePromiseLord =
    (cycleSpan.lord === "Rahu" || cycleSpan.lord === "Ketu") && rahuKetuNodeContext
      ? rahuKetuNodeContext.dispositor
      : cycleSpan.lord;
  const matchingYoginiSpec = YOGINI_SEQUENCE.find((y) => y.lord === effectivePromiseLord);
  const promiseFulfillingSubLord: VPGoelFormulaInsight["promiseFulfillingSubLord"] = {
    planet: effectivePromiseLord,
    matchingYoginiAD: matchingYoginiSpec?.name,
    note: matchingYoginiSpec
      ? `${matchingYoginiSpec.name} Antardasha (${effectivePromiseLord}) typically crystallizes the main events promised by ${cycleNak}`
      : `Dispositor ${effectivePromiseLord} sub-periods govern tangible delivery`,
  };

  // Birth Lagna & 11th House Cross-Exchange in Progress Chart
  const birthLagnaHouseInProgress = getHouseFromRef(lagnaNum, progSignNum);
  const birth11thSign = mod(lagnaNum + 10, 12);
  const isBirth11thAsProgressLagna = progSignNum === birth11thSign;
  const isBirthLagnaInProgress11th = birthLagnaHouseInProgress === 11;
  const prog11thSign = mod(progSignNum + 10, 12);
  const progress11thLord = getSignLordSafe(prog11thSign);
  const progress11thOccupants = Object.entries(chart.planets || {})
    .filter(([, p]) => p.signNum === prog11thSign)
    .map(([n]) => n);

  const landmarkFlags: string[] = [];
  if (isBirth11thAsProgressLagna) landmarkFlags.push("Birth 11th House becomes Progress Lagna (expansion cycle)");
  if (isBirthLagnaInProgress11th) landmarkFlags.push("Birth Lagna falls in Progress 11th House (personal realization cycle)");
  if ([1, 4, 5, 7, 9, 10, 11].includes(dashaFromNakHouse)) score += 3;
  if (isBirth11thAsProgressLagna || isBirthLagnaInProgress11th) score += 5;

  const vpGoelFormula: VPGoelFormulaInsight = {
    threeReferencePoints: {
      nakshatraLordInD1: `${cycleSpan.lord} in Natal H${nakLordData?.house ?? 1} (${nakLordData?.sign ?? primarySeg?.sign}, ${nakLordData?.dignity ?? "Neutral"})`,
      nakshatraLordInProgress: `${cycleSpan.lord} in Progress H${primarySeg?.cycleNakshatraLordView.rotatedHouse ?? 1} (Rules H${primarySeg?.cycleNakshatraLordView.rotatedLordshipHouses.join("/H")})`,
      dashaLordFromNakshatraLordHouse: dashaFromNakHouse,
      dashaFromNakInterpretation,
    },
    rahuKetuNodeContext,
    promiseFulfillingSubLord,
    overridePlanets,
    dualInfluencedPlanets,
    eleventhAndBirthLagnaCross: {
      birthLagnaHouseInProgress,
      isBirth11thAsProgressLagna,
      isBirthLagnaInProgress11th,
      progress11thLord,
      progress11thOccupants,
      highlightNote:
        landmarkFlags.length > 0
          ? landmarkFlags.join(" · ")
          : `Birth Lagna (${chart.lagnaRashi}) sits in Progress H${birthLagnaHouseInProgress}; Progress H11 (${RASHIS[prog11thSign]}) ruled by ${progress11thLord}${progress11thOccupants.length ? ` hosting ${progress11thOccupants.join(", ")}` : ""}`,
    },
  };

  // Antardasha Heavy-Punch Override Check (Amitabh Bachchan / Parashari rule)
  let antardashaModifier: YoginiPeriodAnalysis["antardashaModifier"];
  if (adPeriod) {
    const adRoleInfo = resolveEffectiveRole(adPeriod.lord, chart.planets, lagnaNum);
    const adData = chart.planets?.[adPeriod.lord];
    const adD9 = d9?.planets?.find((p) => p.planet === adPeriod.lord);
    let adDelta = 0;
    if (adRoleInfo.isLagnaLord || adRoleInfo.isYogakaraka) adDelta += 8;
    else if (adRoleInfo.isTrikona) adDelta += 5;
    else if (adRoleInfo.isDusthanaOnly) adDelta -= 5;
    if (adData?.dignity?.includes("Exalted") || adData?.dignity?.includes("Own")) adDelta += 6;
    if (adData && [6, 8, 12].includes(adData.house) && !adRoleInfo.isLagnaLord) adDelta -= 4;
    if (adD9?.dignity === "Exalted" || adD9?.dignity === "Own") adDelta += 3;

    score += Math.round(adDelta * 0.45);
    const adDispNote = adPeriod.lord === "Rahu" && adData ? ` (via ${getSignLordSafe(adData.signNum)}: ${adRoleInfo.role})` : `: ${adRoleInfo.role}`;
    const heavyPunchNote =
      adDelta >= 6
        ? `${adPeriod.yogini} AD (${adPeriod.lord}${adDispNote}, H${adData?.house ?? "?"} ${adData?.sign ?? ""}) acts as a strong positive catalyst inside ${spec.name} MD.`
        : adDelta <= -4
        ? `${adPeriod.yogini} AD (${adPeriod.lord}${adDispNote}, H${adData?.house ?? "?"}) introduces frictional pressure inside ${spec.name} MD — emphasize caution and remedies.`
        : `${adPeriod.yogini} AD (${adPeriod.lord}${adDispNote}, H${adData?.house ?? "?"}) runs balanced sub-period energy.`;

    antardashaModifier = {
      adYogini: adPeriod.yogini,
      adLord: adPeriod.lord,
      adRole: adRoleInfo.role,
      adDignity: adData?.dignity ?? "Neutral",
      adD9Dignity: adD9?.dignity ?? "Neutral",
      heavyPunchNote,
      delta: adDelta,
    };
  }

  // Fix C: Smooth floor compression below 40 prevents artificial 15% cliff collapses
  const rawScore = Math.round(score);
  const dampedScore = rawScore < 40 ? Math.round(40 - (40 - rawScore) * 0.55) : rawScore;
  const finalScore = Math.min(95, Math.max(22, dampedScore));
  const tone: YoginiTone = finalScore >= 65 ? "supportive" : finalScore >= 46 ? "mixed" : "challenging";

  // Positive Channeling (for afflicted / 6-8-12 / debilitated placements — Mohali Govt Contractor rule)
  const needsChanneling =
    digLow.includes("debilitated") ||
    [6, 8, 12].includes(lordData.house) ||
    [6, 8, 12].includes(primarySeg?.yoginiLordView.rotatedHouse ?? 1) ||
    navtara.nature === "malefic" ||
    tone !== "supportive";

  const channelingPaths = getPositiveChannelingPaths(
    lord,
    lordData.house,
    primarySeg?.yoginiLordView.rotatedHouse ?? lordData.house
  );

  // Remedies: Combined Transcript #1 (Ulka / Sankata / Luminaries) + Transcript #2 (27-Nakshatra Upachara for Ishta Devata)
  const cycleUpachara = lookupUpachara(cycleNak);
  const lordNatalUpachara = lookupUpachara(lordNatalNak);
  const specificMantras: string[] = [];
  if (mdPeriod.yogini === "Sankata") {
    specificMantras.push(
      "Luminaries Pacification: Daily Surya Gayatri / Vedic Mantra & Chandra Vedic Mantra (King & Queen of planets harmonize Rahu/Sankata)",
      "Temple / Gurudwara Seva & sincere elder/mentor consultation before major financial or career choices"
    );
  } else if (mdPeriod.yogini === "Ulka") {
    specificMantras.push(
      "Dasharatha Krita Shani Stotra (3x daily) + Shani Chalisa recitation",
      "Light mustard/sesame oil diya beneath a Peepal tree on Saturdays & charity at Tirupati Balaji / Shani temple"
    );
  } else if (mdPeriod.yogini === "Bhramari") {
    specificMantras.push(
      `Hanuman Chalisa / Rinamochaka Mangala Stotra — channels Mars drive (${roleInfo.isLagnaLord ? "supports Lagna authority" : "stabilizes restlessness & 3Ds"})`
    );
  } else {
    specificMantras.push(
      `${lord} Vedic Mantra & Ishta Devata Smarana aligned to Natal ${lordNatalNak} (${lordNatalUpachara.upacharaName})`
    );
  }

  let trikonaVehicleHint: string | undefined;
  if (lordData.house === 6 && HOUSE_6_PLANTS[lord]) {
    trikonaVehicleHint = `H6 Plant Therapy: ${HOUSE_6_PLANTS[lord].plantName} — ${HOUSE_6_PLANTS[lord].care}`;
  } else if (lordData.house === 8 && HOUSE_8_FRUITS[lord]) {
    trikonaVehicleHint = `H8 Fruit Seva: ${HOUSE_8_FRUITS[lord].fruitName} — ${HOUSE_8_FRUITS[lord].guidance}`;
  } else if (lordData.house === 12 && HOUSE_12_DONATIONS[lord]) {
    trikonaVehicleHint = `H12 Secret Charity: ${HOUSE_12_DONATIONS[lord].target} — ${HOUSE_12_DONATIONS[lord].donation}`;
  }

  const divSummary = `D9: ${d9P ? `H${d9P.house} ${d9P.sign} (${d9P.dignity})` : "N/A"} · D10: ${d10P ? `H${d10P.house} ${d10P.sign} (${d10P.dignity})` : "N/A"}${isVargottama ? " · Vargottama" : ""}`;

  // ── Live Gochar Trigger Overlay (Transcript #2 Q&A Rule) ──
  const asOfJd = asOf.getTime() / 86400000 + 2440587.5;
  const transitLons = computePlanets(asOfJd);
  const satLon = mod(transitLons.Saturn ?? 330, 360);
  const jupLon = mod(transitLons.Jupiter ?? 60, 360);
  const rahLon = mod(transitLons.Rahu ?? 300, 360);
  const satSignNum = Math.floor(satLon / 30);
  const jupSignNum = Math.floor(jupLon / 30);
  const rahSignNum = Math.floor(rahLon / 30);
  const satNak = getNakshatraFromLongitude(satLon).name;
  const jupNak = getNakshatraFromLongitude(jupLon).name;
  const satHInProg = getHouseFromRef(satSignNum, progSignNum);
  const jupHInProg = getHouseFromRef(jupSignNum, progSignNum);
  const rahHInProg = getHouseFromRef(rahSignNum, progSignNum);

  const gocharAlerts: string[] = [];
  if (satNak === cycleNak) {
    gocharAlerts.push(`Transit Saturn is currently passing directly over your running Cycle Star (${cycleNak}) — demands disciplined execution.`);
  }
  if (jupNak === cycleNak) {
    gocharAlerts.push(`Transit Jupiter blesses your running Cycle Star (${cycleNak}) — accelerates breakthrough & wisdom.`);
  }
  if ([1, 4, 8, 10, 12].includes(satHInProg)) {
    gocharAlerts.push(
      `Saturn transits H${satHInProg} (${RASHIS[satSignNum]} · ${satNak}) from your ${primarySeg?.sign} Progress Lagna — ` +
      (satHInProg === 12
        ? "watch foreign/overseas commitments, sleep, and hidden expenses closely."
        : satHInProg === 8
        ? "avoid sudden unhedged risks; slow structural mastery pays off."
        : "heavy responsibility on self/home/work brings lasting results when paced calmly.")
    );
  }
  if ([1, 5, 9, 10, 11].includes(jupHInProg)) {
    gocharAlerts.push(`Jupiter transits auspicious H${jupHInProg} (${RASHIS[jupSignNum]} · ${jupNak}) from Progress Lagna — opens protective guidance and growth.`);
  }
  if (rahSignNum === progSignNum || rahSignNum === lordData.signNum) {
    gocharAlerts.push(`Transit Rahu activates your ${rahSignNum === progSignNum ? "Progress Lagna" : `${lord} Paaka Rasi`} — expect unconventional pivots; double-check facts.`);
  }

  const liveGochar: LiveGocharOverlay = {
    saturnSign: RASHIS[satSignNum],
    saturnNakshatra: satNak,
    saturnHouseInProgress: satHInProg,
    jupiterSign: RASHIS[jupSignNum],
    jupiterNakshatra: jupNak,
    jupiterHouseInProgress: jupHInProg,
    rahuSign: RASHIS[rahSignNum],
    rahuHouseInProgress: rahHInProg,
    alerts: gocharAlerts,
    summary: `Live Gochar over ${primarySeg?.sign} Progress Lagna: Saturn in H${satHInProg} (${RASHIS[satSignNum]} · ${satNak}), Jupiter in H${jupHInProg} (${RASHIS[jupSignNum]}), Rahu in H${rahHInProg} (${RASHIS[rahSignNum]}).`,
  };

  // ── Paragraph-Driven Human Story (100% Chart-Specific, Zero Hardcoding) ──
  const mdStartFmt = mdPeriod.startDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
  const mdEndFmt = mdPeriod.endDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
  const isProtectedRole = roleInfo.isLagnaLord || roleInfo.isYogakaraka;

  const plainArchetypeFeeling: Record<YoginiName, string> = {
    Mangala: "fresh starts, family warmth, movement, and turning a corner away from nagging delays",
    Pingala: "intense personal ambition and sharp friction when pushed too hard — first easing into learning/skill growth and later stabilizing finances",
    Dhanya: "quiet expansion, right mentors showing up, financial breathing room, and respect for patient wisdom",
    Bhramari: "restless change, extra travel or role shifts, and minor fire-fighting around obligations — yet strong upward propulsion when channeled deliberately",
    Bhadrika: "sharp clarity, new conversations opening multiple income doors, and tangible rewards for communicating your skill clearly",
    Ulka: "carrying real responsibility where shortcuts simply do not work, forcing you to build durable structure step by step",
    Siddha: "ease, refined relationships, creative polish, asset building, and doors opening socially and professionally",
    Sankata: "unfamiliar territory, tests of judgment, and sudden bends in the road that strip away blind spots while rewarding deep reinvention",
  };

  const splitStoryClause =
    dashaLagnaSegments.length > 1
      ? `Notice how this ${spec.name} chapter physically changes gear partway through: from ${dashaLagnaSegments[0].startDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" })} to ${dashaLagnaSegments[0].endDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" })} (${dashaLagnaSegments[0].proportionPercent}% of the window) life centers around ${dashaLagnaSegments[0].sign} themes, and then smoothly pivots into ${dashaLagnaSegments[1].sign} priorities until ${dashaLagnaSegments[1].endDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}.`
      : `Throughout this entire window (${mdStartFmt} to ${mdEndFmt}), your focus stays anchored in ${primarySeg?.sign} territory without sudden mid-course direction whipsaws.`;

  const mdChildren = getYoginiAntardashas(mdPeriod, asOf);
  const promiseAd = vpGoelFormula.promiseFulfillingSubLord.matchingYoginiAD
    ? mdChildren.find((a) => a.yogini === vpGoelFormula.promiseFulfillingSubLord.matchingYoginiAD)
    : undefined;
  const promiseDateObj = (promiseAd ?? adPeriod ?? mdPeriod).startDate.toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });

  const protectionSentence = isProtectedRole
    ? `Because ${lord} itself is your ${roleInfo.role} for ${chart.lagnaRashi} Lagna, even the tougher edges of ${spec.name} cannot hold you down for long — pressure turns directly into stature, promotion, or inner authority.`
    : nb.active
    ? `On the surface ${lord} sits in ${lordData.sign} (${lordData.dignity}), which might look delicate — yet your chart carries an active Neechabhanga cancellation (${nb.reason}), so initial tests reliably flip into late-stage strength.`
    : [6, 8, 12].includes(lordData.house)
    ? `In your birth chart, ${lord} occupies House ${lordData.house} (${lordData.sign}), which means rewards do not drop passively into your lap; they unlock specifically through disciplined effort, clean boundaries, and service.`
    : `Because ${lord} sits comfortably in House ${lordData.house} (${lordData.sign}, ${lordData.dignity}), this phase gives you dependable ground to build on in real life.`;

  const adColorSentence = adPeriod && antardashaModifier
    ? `Right inside this ${spec.name} wave, the active sub-chapter of ${adPeriod.yogini} (${adPeriod.lord}, sitting in House ${chart.planets?.[adPeriod.lord]?.house ?? "?"}) is what you feel day-to-day right now: ${antardashaModifier.delta >= 6 ? "it acts like an open green light inside the larger cycle." : antardashaModifier.delta <= -4 ? "it asks you to slow down, verify details twice, and protect your peace before reacting." : "it keeps daily life balanced if you stay consistent."}`
    : "";

  const gocharStorySentence = gocharAlerts.length > 0
    ? `In today's live sky, ${gocharAlerts[0]}`
    : `Today's slow planets (${liveGochar.jupiterSign} Jupiter in your H${jupHInProg} progress sector and ${liveGochar.saturnSign} Saturn in H${satHInProg}) reinforce steady, predictable execution right now.`;

  const houseSignifMap: Record<number, string> = {
    1: "identity, health, and personal leadership",
    2: "family finances, savings, and how you speak",
    3: "courage, short trips, skills, and digital expression",
    4: "home, mother, inner peace, vehicles, and property",
    5: "learning, children, creativity, and sharp judgment",
    6: "daily routines, solving disputes, and health habits",
    7: "marriage, key partnerships, and public standing",
    8: "deep research, shared finances, and inner resilience",
    9: "mentors, higher belief, travel, and quiet grace",
    10: "career reputation, visible work, and authority",
    11: "gains, trusted networks, and milestone fulfillment",
    12: "rest, foreign ties, letting go, and spiritual grounding",
  };

  const humanStory: YoginiHumanStory = {
    headline: `${spec.name} Chapter (${lord}) for ${chart.lagnaRashi} Lagna · ${tone === "supportive" ? "Clear Momentum Window" : tone === "mixed" ? "Dual-Gear Transition Chapter" : "Structured Resilience & Pivot"}`,
    openingChapter:
      `From ${mdStartFmt} to ${mdEndFmt}, you are walking through your ${mdPeriod.occurrenceNumber === 1 ? "first" : mdPeriod.occurrenceNumber === 2 ? "second" : "third"} lifetime experience of ${spec.name} Yogini (ruled by ${lord}), which naturally brings ${plainArchetypeFeeling[spec.name]}. ${protectionSentence} ${adColorSentence}`.trim(),
    innerShiftAndTiming:
      `${splitStoryClause} Looking through the ${cycleNak} star lens (ruled by ${cycleSpan.lord}), the main theme centers around ${houseSignifMap[primarySeg?.yoginiLordView.rotatedHouse ?? 1] || "personal evolution"} — and notice that your birth Ascendant (${chart.lagnaRashi}) sits in House ${vpGoelFormula.eleventhAndBirthLagnaCross.birthLagnaHouseInProgress} of this phase, tuning your focus toward ${houseSignifMap[vpGoelFormula.eleventhAndBirthLagnaCross.birthLagnaHouseInProgress] || "core priorities"}. ${vpGoelFormula.promiseFulfillingSubLord.note} (starting sub-cycle reference ${promiseDateObj}). ${gocharStorySentence}`,
    practicalGuidance:
      `The smartest way to surf ${spec.name} in real life is not to fight ${lord}'s energy, but to give it an intentional daily outlet: ${channelingPaths.slice(0, 2).join(" or ")}. Pay special attention to your Natal Houses ${spec.activatedHouses.slice(0, 4).join(", ")} where your chart converts effort into real movement.${spec.behavioralRule ? ` Most importantly: ${spec.behavioralRule}` : ""}`,
    remedyStory:
      `To keep this chapter smooth without overcomplicating anything, pair one practical mindset shift with the ${cycleUpachara.upacharaName} (#${cycleUpachara.upacharaNumber} ${cycleNak}) ritual (${cycleUpachara.itemOrOffering}) offered to your Ishta Devata or Shivling: ${cycleUpachara.procedureNarrativeHinglish}${specificMantras[0] ? ` Alongside this, anchor your week with ${specificMantras[0]}.` : ""}`,
  };

  const chartNarrative =
    `${spec.name} Yogini (#${mdPeriod.occurrenceNumber} time, governed by ${lord}) evaluates through ` +
    `${roleInfo.role} status for ${chart.lagnaRashi} Lagna in Natal H${lordData.house} (${lordData.sign}, ${lordData.dignity}` +
    `${nb.active ? " with Neechabhanga" : ""}). ` +
    `Cycle #${mdPeriod.occurrenceNumber} maps to ${cycleNak} Nakshatra (Lord ${cycleSpan.lord}), activating rotated ${primarySeg?.sign} Dasha Lagna ` +
    `where ${lord} sits in H${primarySeg?.yoginiLordView.rotatedHouse} (ruling H${primarySeg?.yoginiLordView.rotatedLordshipHouses.join("/H")}) and ${cycleSpan.lord} sits in H${primarySeg?.cycleNakshatraLordView.rotatedHouse} ` +
    `(ruling H${primarySeg?.cycleNakshatraLordView.rotatedLordshipHouses.join("/H")}). ` +
    `${antardashaModifier ? antardashaModifier.heavyPunchNote : ""}`;

  return {
    yogini: spec.name,
    lord,
    occurrenceNumber: mdPeriod.occurrenceNumber,
    cycleNakshatra: cycleNak,
    cycleNakshatraLord: cycleSpan.lord,
    score: finalScore,
    tone,
    functionalRole: roleInfo.role,
    ruledHouses: roleInfo.ruledHouses,
    natalHouse: lordData.house,
    natalSign: lordData.sign,
    natalDignity: lordData.dignity,
    retrograde: lordData.retrograde,
    neechabhangaActive: nb.active,
    neechabhangaReason: nb.reason,
    retrogradeMythGuardNote,
    navtara,
    divisionalStrength: {
      d9Sign: d9P?.sign ?? lordData.navamsha,
      d9House: d9P?.house ?? lordData.house,
      d9Dignity: d9P?.dignity ?? "—",
      d10Sign: d10P?.sign ?? lordData.sign,
      d10House: d10P?.house ?? lordData.house,
      d10Dignity: d10P?.dignity ?? "—",
      d7House: d7P?.house ?? lordData.house,
      d4House: d4P?.house ?? lordData.house,
      isVargottama,
      summary: divSummary,
    },
    activatedHouses,
    halfSplitNote,
    paakaRasi: {
      sign: lordData.sign,
      signNum: lordData.signNum,
      pvrSignals: paakaEval.signals,
      activeArudhas: paakaEval.activeArudhas,
    },
    tripodOfLife: {
      sunSoulHouse,
      moonMindHouse,
      lagnaBodyHouse,
      summary: `Sun-Soul ref (MD): ${lord} in H${sunSoulHouse} from Sun · Moon-Mind ref (AD): H${moonMindHouse} from Moon · Lagna-Body ref (PD): H${lagnaBodyHouse}`,
    },
    dashaLagnaSegments,
    threeParts,
    vpGoelFormula,
    antardashaModifier,
    positiveChanneling: {
      needed: needsChanneling,
      reason: needsChanneling
        ? `${lord} has intensity/friction (${lordData.dignity}, Natal H${lordData.house}, Rotated H${primarySeg?.yoginiLordView.rotatedHouse}) — conscious channeling converts tension into stability.`
        : `${lord} flows cleanly in Natal H${lordData.house} — amplify these aligned channels.`,
      paths: channelingPaths,
    },
    remedies: {
      cycleNakshatraUpachara: cycleUpachara,
      natalLordNakshatraUpachara: lordNatalUpachara,
      ishtaDeityAdaptation: `Perform ${cycleUpachara.upacharaName} (#${cycleUpachara.upacharaNumber} for ${cycleNak}) toward your Ishta Devata / Shivling (and ${lordNatalUpachara.upacharaName} for ${lord}'s natal ${lordNatalNak} star).`,
      specificMantras,
      behavioralRule: spec.behavioralRule,
      trikonaVehicleHint,
    },
    scoreDrivers,
    chartNarrative,
    liveGochar,
    humanStory,
  };
}

// ── MASTER UNIFIED ENTRYPOINT ────────────────────────────────────────────────

export function buildYoginiDashaSystem(
  chart: ChartData,
  asOf: Date = new Date()
): YoginiDashaSystemResult {
  const birthStart = calculateYoginiBirthStart(chart);
  const timeline = generateYoginiTimeline(chart, 108, asOf);
  const activeMD = timeline.find((m) => m.isActive) ?? timeline[0];
  const currentAntardashas = getYoginiAntardashas(activeMD, asOf);
  const activeAD = currentAntardashas.find((a) => a.isActive) ?? currentAntardashas[0];
  const currentPratyantardashas = getYoginiPratyantardashas(activeAD, asOf);
  const activePD = currentPratyantardashas.find((p) => p.isActive) ?? currentPratyantardashas[0];
  const currentSookshmas = getYoginiSookshmas(activePD, asOf);
  const activeSookshma = currentSookshmas.find((s) => s.isActive) ?? currentSookshmas[0];

  const currentAnalysis = analyzeYoginiPeriod(chart, activeMD, activeAD, asOf);

  // Bridge to running Vimshottari Mahadasha for Blueprint synthesis
  const asOfMs = asOf.getTime();
  const vimMD = chart.dashas?.find((d) => {
    const s = d.start instanceof Date ? d.start.getTime() : Date.parse(String(d.start));
    const e = d.end instanceof Date ? d.end.getTime() : Date.parse(String(d.end));
    return Number.isFinite(s) && Number.isFinite(e) && asOfMs >= s && asOfMs < e;
  });
  const vimshottariBridge = vimMD
    ? `Vimshottari ${vimMD.planet} MD gives the long-horizon foundation while ${activeMD.yogini} MD (${activeMD.lord}) + ${activeAD.yogini} AD (${activeAD.lord}) expose the fast 36-year event catalyst [${currentAnalysis.score}% · ${currentAnalysis.tone}].`
    : `${activeMD.yogini} MD (${activeMD.lord}) + ${activeAD.yogini} AD (${activeAD.lord}) scores ${currentAnalysis.score}% (${currentAnalysis.tone}).`;

  return {
    birthStart,
    current: {
      mahadasha: activeMD,
      antardasha: activeAD,
      pratyantardasha: activePD,
      sookshma: activeSookshma,
    },
    timeline,
    currentAntardashas,
    currentPratyantardashas,
    currentSookshmas,
    currentAnalysis,
    vimshottariBridge,
  };
}
