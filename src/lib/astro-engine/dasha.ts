import { classifyZodiacPada } from "./zodiac-pada";
// src/lib/astro-engine/dasha.ts
// AstroLife — Complete Dasha + Navtara Engine
// Vimshottari system | Lahiri Ayanamsa | 3-level: Maha + Antar + Pratyantar

import { type ChartData, parseLocalDateToUtcMs } from "./calculations";

// ── CONSTANTS ────────────────────────────────────────────────────────────────

export const NAKSHATRAS = [
  "Ashwini","Bharani","Krittika","Rohini","Mrigashira","Ardra",
  "Punarvasu","Pushya","Ashlesha","Magha","Purva Phalguni","Uttara Phalguni",
  "Hasta","Chitra","Swati","Vishakha","Anuradha","Jyeshtha",
  "Mula","Purva Ashadha","Uttara Ashadha","Shravana","Dhanishtha",
  "Shatabhisha","Purva Bhadrapada","Uttara Bhadrapada","Revati",
] as const;
export type Nakshatra = typeof NAKSHATRAS[number];

export const VIMSHOTTARI_ORDER = [
  "Ketu","Venus","Sun","Moon","Mars","Rahu","Jupiter","Saturn","Mercury",
] as const;
export type DashaLord = typeof VIMSHOTTARI_ORDER[number];

export const DASHA_YEARS: Record<DashaLord, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7,
  Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};

export const NAKSHATRA_LORD: Record<Nakshatra, DashaLord> = {
  Ashwini: "Ketu",       Bharani: "Venus",     Krittika: "Sun",
  Rohini: "Moon",        Mrigashira: "Mars",   Ardra: "Rahu",
  Punarvasu: "Jupiter",  Pushya: "Saturn",     Ashlesha: "Mercury",
  Magha: "Ketu",         "Purva Phalguni": "Venus", "Uttara Phalguni": "Sun",
  Hasta: "Moon",         Chitra: "Mars",       Swati: "Rahu",
  Vishakha: "Jupiter",   Anuradha: "Saturn",   Jyeshtha: "Mercury",
  Mula: "Ketu",          "Purva Ashadha": "Venus", "Uttara Ashadha": "Sun",
  Shravana: "Moon",      Dhanishtha: "Mars",   Shatabhisha: "Rahu",
  "Purva Bhadrapada": "Jupiter", "Uttara Bhadrapada": "Saturn", Revati: "Mercury",
};

export const NAVTARA = [
  { num: 1, name: "Janma",        nature: "neutral",        meaning: "Self & Body",           icon: "☉" },
  { num: 2, name: "Sampat",       nature: "benefic",        meaning: "Wealth & Prosperity",   icon: "◆" },
  { num: 3, name: "Vipat",        nature: "malefic",        meaning: "Danger & Obstacles",    icon: "☠" },
  { num: 4, name: "Kshema",       nature: "benefic",        meaning: "Wellbeing & Comfort",   icon: "✦" },
  { num: 5, name: "Pratyak",      nature: "malefic",        meaning: "Impediments & Delays",  icon: "⚡" },
  { num: 6, name: "Sadhana",      nature: "benefic",        meaning: "Achievement & Success", icon: "★" },
  { num: 7, name: "Naidhana",     nature: "malefic",        meaning: "Loss & Endings",        icon: "☽" },
  { num: 8, name: "Mitra",        nature: "benefic",        meaning: "Friends & Support",     icon: "♥" },
  { num: 9, name: "Parama Mitra", nature: "highly_benefic", meaning: "Greatest Ally",         icon: "✿" },
] as const;

// ── TYPES ────────────────────────────────────────────────────────────────────

export interface NakshatraInfo {
  index: number;
  name: Nakshatra;
  pada: number;
  lord: DashaLord;
  longitude: number;
  degreeInNakshatra: number;
  completedPercent: number;
}

export interface DashaPeriod {
  lord: DashaLord;
  level: "mahadasha" | "antardasha" | "pratyantardasha" | "sookshma" | "prana";
  startDate: Date;
  endDate: Date;
  durationDays: number;
  isActive: boolean;
  progressPercent: number;
  daysRemaining: number;
  parent?: DashaLord;
  grandParent?: DashaLord;
  fullStartMs?: number;
  fullEndMs?: number;
}

export interface DashaPeriodSnapshot {
  lord?: unknown;
  planet?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  start?: unknown;
  end?: unknown;
  parent?: unknown;
  grandParent?: unknown;
}

export type DashaResolutionReason =
  | "invalid_as_of"
  | "no_active_mahadasha"
  | "ambiguous_mahadasha"
  | "no_active_antardasha"
  | "ambiguous_antardasha";

export interface ActiveDashaResolution<TMahadasha, TAntardasha = never> {
  status: "active" | "mahadasha_only" | "unavailable";
  asOfMs?: number;
  mahadasha?: TMahadasha;
  antardasha?: TAntardasha;
  reason?: DashaResolutionReason;
}

function dashaDateMs(value: unknown): number | undefined {
  const ms = value instanceof Date
    ? value.getTime()
    : typeof value === "number"
      ? value
      : typeof value === "string"
        ? Date.parse(value)
        : Number.NaN;
  return Number.isFinite(ms) ? ms : undefined;
}

function dashaPeriodBounds(period: DashaPeriodSnapshot): { startMs: number; endMs: number } | undefined {
  const startMs = dashaDateMs(period.startDate ?? period.start);
  const endMs = dashaDateMs(period.endDate ?? period.end);
  if (startMs === undefined || endMs === undefined || startMs >= endMs) return undefined;
  return { startMs, endMs };
}

function dashaPeriodLord(period: DashaPeriodSnapshot): string | undefined {
  const lord = typeof period.lord === "string" ? period.lord : period.planet;
  return typeof lord === "string" && VIMSHOTTARI_ORDER.includes(lord as DashaLord) ? lord : undefined;
}

export function resolveUniqueDashaPeriod<T extends DashaPeriodSnapshot>(periods: readonly T[], asOf: Date | number | string): T | undefined {
  const atMs = dashaDateMs(asOf);
  if (atMs === undefined) return undefined;
  const matches = periods.filter((period) => {
    const bounds = dashaPeriodBounds(period);
    return dashaPeriodLord(period) !== undefined && bounds !== undefined &&
      atMs >= bounds.startMs && atMs < bounds.endMs;
  });
  return matches.length === 1 ? matches[0] : undefined;
}

/**
 * Resolve a period from its dates, never from cached `active`/`isActive` flags.
 * Child periods must be contained by the exact active parent interval.
 */
export function resolveActiveDashaPeriods<
  TMahadasha extends DashaPeriodSnapshot,
  TAntardasha extends DashaPeriodSnapshot = never,
>(input: {
  mahadashas: readonly TMahadasha[] | null | undefined;
  antardashas?: readonly TAntardasha[] | null;
  asOf: Date | number | string;
}): ActiveDashaResolution<TMahadasha, TAntardasha> {
  const asOfMs = dashaDateMs(input.asOf);
  if (asOfMs === undefined) return { status: "unavailable", reason: "invalid_as_of" };

  const activeMahadashas = (input.mahadashas ?? []).filter((period) => {
    const bounds = dashaPeriodBounds(period);
    return dashaPeriodLord(period) !== undefined && bounds !== undefined &&
      asOfMs >= bounds.startMs && asOfMs < bounds.endMs;
  });

  if (activeMahadashas.length === 0) {
    return { status: "unavailable", asOfMs, reason: "no_active_mahadasha" };
  }
  if (activeMahadashas.length > 1) {
    return { status: "unavailable", asOfMs, reason: "ambiguous_mahadasha" };
  }

  const mahadasha = activeMahadashas[0];
  const children = input.antardashas;
  if (children == null) return { status: "mahadasha_only", asOfMs, mahadasha, reason: "no_active_antardasha" };

  const mdBounds = dashaPeriodBounds(mahadasha);
  const mdLord = dashaPeriodLord(mahadasha);
  if (!mdBounds || !mdLord) return { status: "unavailable", asOfMs, reason: "no_active_mahadasha" };

  const activeAntardashas = children.filter((period) => {
    const bounds = dashaPeriodBounds(period);
    const lord = dashaPeriodLord(period);
    if (!bounds || !lord || bounds.startMs < mdBounds.startMs || bounds.endMs > mdBounds.endMs) return false;
    if (period.parent != null && period.parent !== mdLord) return false;
    if (period.grandParent != null && period.grandParent !== mdLord) return false;
    return asOfMs >= bounds.startMs && asOfMs < bounds.endMs;
  });

  if (activeAntardashas.length === 0) {
    return { status: "mahadasha_only", asOfMs, mahadasha, reason: "no_active_antardasha" };
  }
  if (activeAntardashas.length > 1) {
    return { status: "mahadasha_only", asOfMs, mahadasha, reason: "ambiguous_antardasha" };
  }

  return { status: "active", asOfMs, mahadasha, antardasha: activeAntardashas[0] };
}

export interface DashaTree {
  current: {
    mahadasha: DashaPeriod;
    antardasha: DashaPeriod;
    pratyantardasha: DashaPeriod;
  };
  timeline: DashaPeriod[];
  antardashas: DashaPeriod[];
  pratyantardashas: DashaPeriod[];
  birthNakshatra: NakshatraInfo;
}

export interface NavtaraResult {
  taraNum: number;
  taraName: string;
  nature: string;
  meaning: string;
  icon: string;
  janmaNakshatra: Nakshatra;
  todayNakshatra: string;
  cycleNumber: number;
  advice: string;
}

// ── NAKSHATRA ────────────────────────────────────────────────────────────────

export function getNakshatraFromLongitude(siderealLong: number): NakshatraInfo {
  const SPAN = 360 / 27;
  const { nakshatraIndex: index, degreeInNakshatra, pada } = classifyZodiacPada(siderealLong);
  const name = NAKSHATRAS[index];
  return {
    index, name, pada,
    lord: NAKSHATRA_LORD[name],
    longitude: siderealLong,
    degreeInNakshatra,
    completedPercent: (degreeInNakshatra / SPAN) * 100,
  };
}

// ── DASHA ENGINE ─────────────────────────────────────────────────────────────

const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;
const DASHA_TOTAL_YEARS = 120;

function makePeriod(
  lord: DashaLord,
  level: DashaPeriod["level"],
  startMs: number,
  endMs: number,
  parent?: DashaLord,
  grandParent?: DashaLord,
  now = Date.now()
): DashaPeriod {
  startMs = Math.trunc(startMs);
  endMs = Math.trunc(endMs);
  const isActive = now >= startMs && now < endMs;
  const durationDays = (endMs - startMs) / 86400000;
  const daysRemaining = isActive ? Math.max(0, Math.ceil((endMs - now) / 86400000)) : 0;
  const rawProgress = isActive
    ? Math.min(100, Math.max(0, ((now - startMs) / (endMs - startMs)) * 100))
    : now >= endMs ? 100 : 0;
  const progressPercent = Math.round(rawProgress * 10000) / 10000;
  return {
    lord, level, isActive, durationDays, daysRemaining, progressPercent,
    startDate: new Date(startMs),
    endDate: new Date(endMs),
    ...(parent ? { parent } : {}),
    ...(grandParent ? { grandParent } : {}),
  };
}

export function getMahadashas(birthDate: Date, nak: NakshatraInfo, atMs = Date.now()): DashaPeriod[] {
  const startIdx = VIMSHOTTARI_ORDER.indexOf(nak.lord);
  const completedFrac = nak.completedPercent / 100;
  const balanceYears = DASHA_YEARS[nak.lord] * (1 - completedFrac);

  const periods: DashaPeriod[] = [];
  let cursor = birthDate.getTime();

  const firstEnd = cursor + balanceYears * MS_PER_YEAR;
  const first = makePeriod(nak.lord, "mahadasha", cursor, firstEnd, undefined, undefined, atMs);
  first.fullStartMs = Math.trunc(firstEnd - DASHA_YEARS[nak.lord] * MS_PER_YEAR);
  first.fullEndMs = Math.trunc(firstEnd);
  periods.push(first);
  cursor = firstEnd;

  for (let i = 1; i < 9; i++) {
    const lord = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const end = cursor + DASHA_YEARS[lord] * MS_PER_YEAR;
    periods.push(makePeriod(lord, "mahadasha", cursor, end, undefined, undefined, atMs));
    cursor = end;
  }
  return periods;
}

function subdividePeriod(
  parentPeriod: DashaPeriod,
  level: DashaPeriod["level"],
  parentLord: DashaLord,
  grandParent: DashaLord | undefined,
  atMs: number,
): DashaPeriod[] {
  const visibleStart = parentPeriod.startDate.getTime();
  const visibleEnd = parentPeriod.endDate.getTime();
  const fullStart = parentPeriod.fullStartMs ?? visibleStart;
  const fullEnd = parentPeriod.fullEndMs ?? visibleEnd;
  const startIndex = VIMSHOTTARI_ORDER.indexOf(parentPeriod.lord);
  const periods: DashaPeriod[] = [];
  let cursor = fullStart;

  for (let i = 0; i < 9; i++) {
    const lord = VIMSHOTTARI_ORDER[(startIndex + i) % 9];
    const end = i === 8 ? fullEnd : cursor + (fullEnd - fullStart) * DASHA_YEARS[lord] / DASHA_TOTAL_YEARS;
    const clippedStart = Math.max(visibleStart, Math.trunc(cursor));
    const clippedEnd = Math.min(visibleEnd, Math.trunc(end));
    if (clippedStart < clippedEnd) {
      const period = makePeriod(lord, level, clippedStart, clippedEnd, parentLord, grandParent, atMs);
      if (clippedStart !== Math.trunc(cursor) || clippedEnd !== Math.trunc(end)) {
        period.fullStartMs = Math.trunc(cursor);
        period.fullEndMs = Math.trunc(end);
      }
      periods.push(period);
    }
    cursor = end;
  }
  return periods;
}

export function getAntardashas(md: DashaPeriod, atMs = Date.now()): DashaPeriod[] {
  return subdividePeriod(md, "antardasha", md.lord, undefined, atMs);
}

export function getPratyantardashas(ad: DashaPeriod, md: DashaPeriod, atMs = Date.now()): DashaPeriod[] {
  return subdividePeriod(ad, "pratyantardasha", ad.lord, md.lord, atMs);
}

export function getSookshmadashas(
  pd: DashaPeriod,
  ad: DashaPeriod,
  md: DashaPeriod,
  atMs = Date.now()
): DashaPeriod[] {
  return subdividePeriod(pd, "sookshma", pd.lord, ad.lord, atMs);
}

export function getPranadashas(
  sd: DashaPeriod,
  pd: DashaPeriod,
  ad: DashaPeriod,
  md: DashaPeriod,
  atMs = Date.now()
): DashaPeriod[] {
  return subdividePeriod(sd, "prana", sd.lord, pd.lord, atMs);
}

export function getCurrentDashaHierarchy5Levels(
  birthDate: Date,
  nak: NakshatraInfo,
  atDate: Date = new Date()
) {
  const atMs = atDate.getTime();
  if (!Number.isFinite(atMs) || !Number.isFinite(birthDate.getTime())) {
    throw new RangeError("Dasha dates must be valid");
  }
  const timeline = getMahadashas(birthDate, nak, atMs);
  const mdResolution = resolveActiveDashaPeriods({ mahadashas: timeline, asOf: atMs });
  const currentMD = mdResolution.mahadasha;
  if (!currentMD) throw new RangeError("No Dasha period exists at the requested date");

  const antardashas = getAntardashas(currentMD, atMs);
  const adResolution = resolveActiveDashaPeriods({ mahadashas: [currentMD], antardashas, asOf: atMs });
  const currentAD = adResolution.antardasha;
  const currentPD = currentAD ? resolveUniqueDashaPeriod(getPratyantardashas(currentAD, currentMD, atMs), atMs) : undefined;
  const currentSD = currentPD && currentAD ? resolveUniqueDashaPeriod(getSookshmadashas(currentPD, currentAD, currentMD, atMs), atMs) : undefined;
  const currentPrana = currentSD && currentPD && currentAD
    ? resolveUniqueDashaPeriod(getPranadashas(currentSD, currentPD, currentAD, currentMD, atMs), atMs)
    : undefined;
  if (!currentAD || !currentPD || !currentSD || !currentPrana) {
    throw new RangeError("Dasha hierarchy is unavailable at the requested date");
  }

  return {
    mahadasha: currentMD,
    antardasha: currentAD,
    pratyantardasha: currentPD,
    sookshma: currentSD,
    prana: currentPrana,
  };
}

export function buildDashaTree(birthDate: Date, nak: NakshatraInfo): DashaTree {
  const now = Date.now();
  const timeline = getMahadashas(birthDate, nak, now);
  const currentMD = resolveActiveDashaPeriods({ mahadashas: timeline, asOf: now }).mahadasha;
  if (!currentMD) throw new RangeError("No Dasha period exists at the current date");
  const antardashas = getAntardashas(currentMD, now);
  const currentAD = resolveActiveDashaPeriods({ mahadashas: [currentMD], antardashas, asOf: now }).antardasha;
  if (!currentAD) throw new RangeError("Current Antardasha is unavailable");
  const pratyantardashas = getPratyantardashas(currentAD, currentMD, now);
  const currentPD = resolveUniqueDashaPeriod(pratyantardashas, now);
  if (!currentPD) throw new RangeError("Current Pratyantardasha is unavailable");

  return {
    current: { mahadasha: currentMD, antardasha: currentAD, pratyantardasha: currentPD },
    timeline,
    antardashas,
    pratyantardashas,
    birthNakshatra: nak,
  };
}

// ── NAVTARA ──────────────────────────────────────────────────────────────────

const NAVTARA_ADVICE: Record<string, string> = {
  "Janma":        "Focus on self-care. Begin new ventures carefully.",
  "Sampat":       "Excellent for financial dealings, investments, and gains.",
  "Vipat":        "Avoid travel, new starts, and risky decisions today.",
  "Kshema":       "Good for health, family matters, and comfort.",
  "Pratyak":      "Delays likely. Be patient. Avoid confrontations.",
  "Sadhana":      "Best for focused work, skill development, and goals.",
  "Naidhana":     "Rest and reflect. Avoid major decisions and travel.",
  "Mitra":        "Good for social connections, partnerships, and meetings.",
  "Parama Mitra": "Outstanding day — pursue your most important goals.",
};

export function getNavtara(janmaNakshatra: Nakshatra, todayNakshatraName: string): NavtaraResult {
  const janmaIdx = NAKSHATRAS.indexOf(janmaNakshatra);
  const todayIdx = NAKSHATRAS.indexOf(todayNakshatraName as Nakshatra);
  if (janmaIdx < 0 || todayIdx < 0) {
    throw new RangeError("Navtara requires valid birth and transit Nakshatras");
  }
  let distance = todayIdx - janmaIdx;
  if (distance < 0) distance += 27;
  const taraPosition = distance % 9;
  const tara = NAVTARA[taraPosition];
  return {
    taraNum: taraPosition + 1,
    taraName: tara.name,
    nature: tara.nature,
    meaning: tara.meaning,
    icon: tara.icon,
    janmaNakshatra,
    todayNakshatra: todayNakshatraName,
    cycleNumber: Math.floor(distance / 9) + 1,
    advice: NAVTARA_ADVICE[tara.name] ?? "",
  };
}

// ── PLANET METADATA ──────────────────────────────────────────────────────────

export const LORD_COLOR: Record<DashaLord, string> = {
  Sun:     "#f97316",
  Moon:    "#e2e8f0",
  Mars:    "#ef4444",
  Mercury: "#22c55e",
  Jupiter: "#eab308",
  Venus:   "#ec4899",
  Saturn:  "#6366f1",
  Rahu:    "#8b5cf6",
  Ketu:    "#a78bfa",
};

export const LORD_ICON: Record<DashaLord, string> = {
  Sun: "☀", Moon: "☽", Mars: "♂", Mercury: "☿",
  Jupiter: "♃", Venus: "♀", Saturn: "♄", Rahu: "☊", Ketu: "☋",
};

export const LORD_YEARS_DESC: Record<DashaLord, string> = {
  Sun: "6 years", Moon: "10 years", Mars: "7 years", Mercury: "17 years",
  Jupiter: "16 years", Venus: "20 years", Saturn: "19 years", Rahu: "18 years", Ketu: "7 years",
};

// ── BRIDGE: ChartData → DashaTree ────────────────────────────────────────────

export function buildDashaTreeFromChart(chart: ChartData): DashaTree {
  const moonSidereal = chart.planets.Moon.lon;
  const nak = getNakshatraFromLongitude(moonSidereal);
  const birthDate = new Date(parseLocalDateToUtcMs(chart.dob, chart.tob, chart.tz ?? 5.5));
  return buildDashaTree(birthDate, nak);
}

// ── HELPERS ──────────────────────────────────────────────────────────────────

export function formatDashaDate(d: Date): string {
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDaysRemaining(days: number): string {
  if (days > 365) {
    const yrs = Math.floor(days / 365);
    const mo  = Math.floor((days % 365) / 30);
    return mo > 0 ? `${yrs}y ${mo}m left` : `${yrs}y left`;
  }
  if (days > 30) return `${Math.floor(days / 30)}m ${days % 30}d left`;
  return `${days}d left`;
}
