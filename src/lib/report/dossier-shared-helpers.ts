/**
 * ============================================================================
 * ASTROLIFE — SHARED DOSSIER CORE HELPERS (M1 Single Source of Truth)
 * ============================================================================
 * Centralizes deterministic astrological lookups, longitude/DMS formatting,
 * active Mahadasha/Antardasha resolution (safe across JSON serialization),
 * House-indexed SAV accessors, 27-Nakshatra Ashtakoota metadata, gender
 * lateralization safety, North Indian SVG rendering, and rolling 12-month
 * dynamic transit radar computation.
 * ============================================================================
 */

import type { ChartData, DashaEntry, PlanetData, VedicPlanet } from "../astro-engine/calculations";
import { buildAntarDasha, computePlanets, getJD, getMahadashaFullStart, NAK } from "../astro-engine/calculations";
import { resolveActiveDashaPeriods } from "../astro-engine/dasha";
import {
  getGenderLateralization,
  getPlanetaryDignity,
  type GenderLateralization,
} from "../astro/human-translator";
import type { PackageDossierOptions } from "./package-dossier-html-generator";

// ─────────────────────────────────────────────────────────────────────────────
// CANONICAL CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

export const SIGN_NAMES = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
] as const;

export const SIGN_GLYPHS = [
  "♈",
  "♉",
  "♊",
  "♋",
  "♌",
  "♍",
  "♎",
  "♏",
  "♐",
  "♑",
  "♒",
  "♓",
] as const;

export const SIGN_LORDS: Readonly<Record<string, VedicPlanet>> = {
  Aries: "Mars",
  Taurus: "Venus",
  Gemini: "Mercury",
  Cancer: "Moon",
  Leo: "Sun",
  Virgo: "Mercury",
  Libra: "Venus",
  Scorpio: "Mars",
  Sagittarius: "Jupiter",
  Capricorn: "Saturn",
  Aquarius: "Saturn",
  Pisces: "Jupiter",
};

export const PLANET_ABBR: Readonly<Record<string, string>> = {
  Sun: "Su",
  Moon: "Mo",
  Mars: "Ma",
  Mercury: "Me",
  Jupiter: "Ju",
  Venus: "Ve",
  Saturn: "Sa",
  Rahu: "Ra",
  Ketu: "Ke",
  Ascendant: "As",
  Lagna: "As",
};

export const PLANET_SANSKRIT: Readonly<Record<string, string>> = {
  Sun: "Surya",
  Moon: "Chandra",
  Mars: "Mangal",
  Mercury: "Budha",
  Jupiter: "Guru",
  Venus: "Shukra",
  Saturn: "Shani",
  Rahu: "Rahu",
  Ketu: "Ketu",
};

export const PLANET_WEEKDAYS: Readonly<Record<string, string>> = {
  Sun: "Sunday",
  Moon: "Monday",
  Mars: "Tuesday",
  Mercury: "Wednesday",
  Jupiter: "Thursday",
  Venus: "Friday",
  Saturn: "Saturday",
  Rahu: "Saturday",
  Ketu: "Tuesday",
};

// North Indian Diamond Chart House Coordinates [cx, cy] for 360x360 SVG
const HOUSE_POSITIONS: Readonly<Record<number, readonly [number, number]>> = {
  1: [180, 110],
  2: [100, 55],
  3: [55, 100],
  4: [110, 180],
  5: [55, 260],
  6: [100, 305],
  7: [180, 250],
  8: [260, 305],
  9: [305, 260],
  10: [250, 180],
  11: [305, 100],
  12: [260, 55],
};

// ─────────────────────────────────────────────────────────────────────────────
// ESCAPING, LONGITUDE, HOUSE & DIGNITY HELPERS
// ─────────────────────────────────────────────────────────────────────────────

export function escapeHtml(str: unknown): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function getPlanetLon(
  pd?: (Partial<PlanetData> & { longitude?: number }) | null
): number {
  if (!pd) return 0;
  if (typeof pd.lon === "number" && Number.isFinite(pd.lon)) {
    return ((pd.lon % 360) + 360) % 360;
  }
  if (typeof pd.longitude === "number" && Number.isFinite(pd.longitude)) {
    return ((pd.longitude % 360) + 360) % 360;
  }
  let signIdx = 0;
  if (typeof pd.signNum === "number" && Number.isFinite(pd.signNum)) {
    signIdx = ((Math.trunc(pd.signNum) % 12) + 12) % 12;
  } else if (pd.sign) {
    const idx = SIGN_NAMES.findIndex(
      (s) => s.toLowerCase() === String(pd.sign).trim().toLowerCase()
    );
    if (idx !== -1) signIdx = idx;
  }
  const degInSign = (Number(pd.degree) || 0) + (Number(pd.minutes) || 0) / 60;
  return (((signIdx * 30 + degInSign) % 360) + 360) % 360;
}

export function formatDMS(deg: number): string {
  if (typeof deg !== "number" || !Number.isFinite(deg)) {
    return `0° 00' 00"`;
  }
  const degInSign = ((deg % 30) + 30) % 30;
  const clamped = Math.min(107999, Math.max(0, Math.round(degInSign * 3600)));
  const d = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  return `${d}° ${String(m).padStart(2, "0")}' ${String(s).padStart(2, "0")}"`;
}

export function getHouseFromLagna(
  signNameOrIdx: string | number,
  lagnaNumber: number
): number {
  const cleanLagna = Number.isFinite(lagnaNumber)
    ? ((Math.trunc(lagnaNumber) % 12) + 12) % 12
    : 0;
  let signIdx = -1;
  if (typeof signNameOrIdx === "number" && Number.isFinite(signNameOrIdx)) {
    signIdx = ((Math.trunc(signNameOrIdx) % 12) + 12) % 12;
  } else {
    const clean = String(signNameOrIdx ?? "").trim().toLowerCase();
    signIdx = SIGN_NAMES.findIndex((s) => s.toLowerCase() === clean);
  }
  if (signIdx === -1) return 1;
  return ((signIdx - cleanLagna + 12) % 12) + 1;
}

export function getSignFromHouse(lagnaNumber: number, houseNum: number): string {
  const cleanLagna = Number.isFinite(lagnaNumber)
    ? ((Math.trunc(lagnaNumber) % 12) + 12) % 12
    : 0;
  const cleanHouse = Number.isFinite(houseNum) ? Math.trunc(houseNum) : 1;
  return SIGN_NAMES[((cleanLagna + (cleanHouse - 1)) % 12 + 12) % 12];
}

export function getPlanetSanskritName(planet: string): string {
  const key = Object.keys(PLANET_SANSKRIT).find(
    (k) => k.toLowerCase() === String(planet || "").trim().toLowerCase()
  );
  return key ? PLANET_SANSKRIT[key] : String(planet || "Graha");
}

export function getPlanetWeekday(planet: string): string {
  const key = Object.keys(PLANET_WEEKDAYS).find(
    (k) => k.toLowerCase() === String(planet || "").trim().toLowerCase()
  );
  return key ? PLANET_WEEKDAYS[key] : "Thursday";
}

const SIGN_LORDS_PLANETS: readonly string[] = [
  "Sun",
  "Moon",
  "Mars",
  "Mercury",
  "Jupiter",
  "Venus",
  "Saturn",
  "Rahu",
  "Ketu",
];

export function computeClassicalDignity(
  planet: string,
  sign: string,
  lon?: number
): string {
  const pClean =
    SIGN_LORDS_PLANETS.find(
      (p) => p.toLowerCase() === String(planet || "").trim().toLowerCase()
    ) || String(planet || "").trim();
  const sClean =
    SIGN_NAMES.find(
      (s) => s.toLowerCase() === String(sign || "").trim().toLowerCase()
    ) || String(sign || "").trim();

  if (typeof lon === "number" && Number.isFinite(lon)) {
    const deg = ((lon % 30) + 30) % 30;
    if (
      (pClean === "Sun" && sClean === "Aries" && deg <= 10) ||
      (pClean === "Moon" && sClean === "Taurus" && deg <= 3) ||
      (pClean === "Mars" && sClean === "Capricorn" && deg <= 28) ||
      (pClean === "Mercury" && sClean === "Virgo" && deg <= 15) ||
      (pClean === "Jupiter" && sClean === "Cancer" && deg <= 5) ||
      (pClean === "Venus" && sClean === "Pisces" && deg <= 27) ||
      (pClean === "Saturn" && sClean === "Libra" && deg <= 20)
    ) {
      return "Param Uchcha (Deep Exaltation)";
    }
  }

  const base = getPlanetaryDignity(pClean, sClean);
  switch (base) {
    case "Exalted":
      return "Uchcha (Exalted)";
    case "Debilitated":
      return "Neecha (Debilitated)";
    case "Moolatrikona":
      return "Moolatrikona";
    case "Own":
      return "Swakshetra (Own Sign)";
    case "Friendly":
      return "Mitra Kshetra (Friendly)";
    case "Enemy":
      return "Shatru Kshetra (Enemy)";
    default:
      return "Sama Kshetra (Neutral)";
  }
}

export function isDusthanaLord(planet: string, lagnaNum: number): boolean {
  const pNorm = String(planet || "").trim().toLowerCase();
  const dusthanaHouses = [6, 8, 12];
  return dusthanaHouses.some((h) => {
    const sign = getSignFromHouse(lagnaNum, h);
    const lord = SIGN_LORDS[sign];
    return lord && lord.toLowerCase() === pNorm;
  });
}

export function getFunctionalBeneficLords(lagnaNum: number): string[] {
  const result: string[] = [];
  for (const h of [1, 5, 9]) {
    const sign = getSignFromHouse(lagnaNum, h);
    const lord = SIGN_LORDS[sign];
    if (lord && !isDusthanaLord(lord, lagnaNum) && !result.includes(lord)) {
      result.push(lord);
    }
  }
  // Ensure Lagna lord is always included first if all trikona lords somehow overlapped
  const lagnaLord = SIGN_LORDS[getSignFromHouse(lagnaNum, 1)];
  if (lagnaLord && !result.includes(lagnaLord)) {
    result.unshift(lagnaLord);
  }
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// ACTIVE DASHA & AGE RESOLUTION
// ─────────────────────────────────────────────────────────────────────────────

export interface ActiveDashaState {
  activeDasha: string;
  activeAntar: string;
  status: "active" | "mahadasha_only" | "unavailable";
  reason?: string;
  activeMD?: DashaEntry;
  activeAD?: { planet: string; start: string; end: string };
  adSeq: DashaEntry[];
  mdStartYear: number;
  mdEndYear: number;
  adStartLabel: string;
  adEndLabel: string;
}

function toValidDate(val: unknown): Date | null {
  if (val instanceof Date) {
    return Number.isFinite(val.getTime()) ? val : null;
  }
  if (typeof val === "string" || typeof val === "number") {
    const d = new Date(val);
    return Number.isFinite(d.getTime()) ? d : null;
  }
  return null;
}

function formatMonthYear(val: unknown, fallback = "Current Cycle"): string {
  const d = toValidDate(val);
  if (!d) return fallback;
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function getActiveDashaState(
  chart: ChartData,
  refDate: Date = new Date()
): ActiveDashaState {
  const refMs = refDate.getTime();
  const dashas = Array.isArray(chart?.dashas) ? chart.dashas : [];
  const mdResolution = resolveActiveDashaPeriods({ mahadashas: dashas, asOf: refMs });
  const activeMD = mdResolution.mahadasha;
  let adSeq: DashaEntry[] = [];
  if (activeMD) {
    const mdStart = toValidDate(activeMD.start);
    const mdYrs = Number(activeMD.yrs);
    if (mdStart && Number.isFinite(mdYrs) && mdYrs > 0) {
      try {
        adSeq = buildAntarDasha(activeMD.planet, mdStart, mdYrs, getMahadashaFullStart(activeMD), refMs);
      } catch {
        adSeq = [];
      }
    }
  }
  const dashaResolution = activeMD
    ? resolveActiveDashaPeriods({ mahadashas: [activeMD], antardashas: adSeq, asOf: refMs })
    : mdResolution;
  const activeADEntry = dashaResolution.antardasha;
  const status = dashaResolution.status;
  const activeDasha = activeMD?.planet || "Unavailable";
  const activeAntar = activeADEntry?.planet || "Unavailable";
  const mdStartDate = toValidDate(activeMD?.start);
  const mdEndDate = toValidDate(activeMD?.end);
  const mdStartYear = mdStartDate ? mdStartDate.getFullYear() : refDate.getFullYear();
  const mdEndYear = mdEndDate ? mdEndDate.getFullYear() : mdStartYear;

  const adStartDate = toValidDate(activeADEntry?.start);
  const adEndDate = toValidDate(activeADEntry?.end);

  return {
    activeDasha,
    activeAntar,
    status,
    reason: dashaResolution.reason,
    activeMD,
    activeAD:
      activeADEntry && adStartDate && adEndDate
        ? {
            planet: activeADEntry.planet,
            start: adStartDate.toISOString(),
            end: adEndDate.toISOString(),
          }
        : undefined,
    adSeq,
    mdStartYear,
    mdEndYear,
    adStartLabel: formatMonthYear(adStartDate, `${mdStartYear}`),
    adEndLabel: formatMonthYear(adEndDate, `${mdEndYear}`),
  };
}

export function getSeekerAge(
  dob?: string,
  refDate: Date = new Date()
): number | null {
  if (!dob || typeof dob !== "string") return null;
  const trimmed = dob.trim();
  if (!trimmed) return null;

  let birthYear: number;
  let birthMonth: number;
  let birthDay: number;

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    birthYear = Number(isoMatch[1]);
    birthMonth = Number(isoMatch[2]);
    birthDay = Number(isoMatch[3]);
  } else {
    const parsed = new Date(trimmed);
    if (!Number.isFinite(parsed.getTime())) return null;
    birthYear = parsed.getFullYear();
    birthMonth = parsed.getMonth() + 1;
    birthDay = parsed.getDate();
  }

  if (
    !Number.isFinite(birthYear) ||
    !Number.isFinite(birthMonth) ||
    !Number.isFinite(birthDay) ||
    birthMonth < 1 ||
    birthMonth > 12 ||
    birthDay < 1 ||
    birthDay > 31
  ) {
    return null;
  }

  let age = refDate.getFullYear() - birthYear;
  const refMonth = refDate.getMonth() + 1;
  const refDay = refDate.getDate();
  if (refMonth < birthMonth || (refMonth === birthMonth && refDay < birthDay)) {
    age -= 1;
  }
  return age < 0 ? 0 : age;
}

// ─────────────────────────────────────────────────────────────────────────────
// GENDER RESOLUTION & SAFE LATERALIZATION
// ─────────────────────────────────────────────────────────────────────────────

export interface GenderLateralizationSafe extends GenderLateralization {
  resolvedGender: "male" | "female" | "neutral";
}

export function resolveGender(
  options?: Partial<PackageDossierOptions> | { gender?: string | null },
  chart?: (Partial<ChartData> & { gender?: string | null }) | null
): "male" | "female" | undefined {
  const raw = (options?.gender ?? chart?.gender ?? "")
    .toString()
    .toLowerCase()
    .trim();
  if (["female", "f", "woman", "स्त्री"].includes(raw)) return "female";
  if (["male", "m", "man", "पुरुष"].includes(raw)) return "male";
  return undefined;
}

export function getGenderLateralizationSafe(
  gender?: string
): GenderLateralizationSafe {
  const resolved = resolveGender({ gender });
  if (resolved === "female") {
    return {
      ...getGenderLateralization("female"),
      resolvedGender: "female",
    };
  }
  if (resolved === "male") {
    return {
      ...getGenderLateralization("male"),
      resolvedGender: "male",
    };
  }
  return {
    wrist: "Right / Left wrist (Male: Right · Female: Left)",
    side: "Right / Left side (Male: Right · Female: Left)",
    hand: "Right / Left hand (Male: Right · Female: Left)",
    sanskritTerm: "Dakshina / Vama Anga (दक्षिणाङ्ग / वामाङ्ग)",
    channel: "Solar Pingala / Lunar Ida Nadi",
    resolvedGender: "neutral",
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// HOUSE-INDEXED ASHTAKAVARGA SAV ACCESSOR
// ─────────────────────────────────────────────────────────────────────────────

export function getAkvHouseSav(
  akvRes:
    | {
        houses?: Array<{ house?: number; score?: number } | number>;
        sarva?: number[];
      }
    | null
    | undefined,
  lagnaNum: number
): number[] {
  const cleanLagna = Number.isFinite(lagnaNum)
    ? ((Math.trunc(lagnaNum) % 12) + 12) % 12
    : 0;

  if (Array.isArray(akvRes?.houses) && akvRes.houses.length === 12) {
    return Array.from({ length: 12 }, (_, idx) => {
      const targetHouse = idx + 1;
      const byHouse = akvRes.houses!.find(
        (item) => typeof item === "object" && item !== null && item.house === targetHouse
      );
      const entry = byHouse ?? akvRes.houses![idx];
      if (typeof entry === "number" && Number.isFinite(entry)) return entry;
      if (
        typeof entry === "object" &&
        entry !== null &&
        typeof entry.score === "number" &&
        Number.isFinite(entry.score)
      ) {
        return entry.score;
      }
      return 28;
    });
  }

  if (Array.isArray(akvRes?.sarva) && akvRes.sarva.length === 12) {
    return Array.from({ length: 12 }, (_, idx) => {
      const signIdx = ((cleanLagna + idx) % 12 + 12) % 12;
      const val = akvRes.sarva![signIdx];
      return typeof val === "number" && Number.isFinite(val) ? val : 28;
    });
  }

  return Array(12).fill(28);
}

// ─────────────────────────────────────────────────────────────────────────────
// 27-NAKSHATRA METADATA & ASHTAKOOTA COMPATIBILITY
// ─────────────────────────────────────────────────────────────────────────────

export interface NakshatraMetadata {
  name: string;
  gana: "Deva" | "Manushya" | "Rakshasa";
  yoni: string;
  nadi: "Adya" | "Madhya" | "Antya";
  ruler: VedicPlanet;
  compatibleNakshatras: string[];
}

interface BaseNakshatraSpec {
  name: string;
  gana: "Deva" | "Manushya" | "Rakshasa";
  yoni: string;
  nadi: "Adya" | "Madhya" | "Antya";
  ruler: VedicPlanet;
}

const BASE_NAKSHATRAS: readonly BaseNakshatraSpec[] = [
  { name: "Ashwini", gana: "Deva", yoni: "Ashwa", nadi: "Adya", ruler: "Ketu" },
  { name: "Bharani", gana: "Manushya", yoni: "Gaja", nadi: "Madhya", ruler: "Venus" },
  { name: "Krittika", gana: "Rakshasa", yoni: "Mesha", nadi: "Antya", ruler: "Sun" },
  { name: "Rohini", gana: "Manushya", yoni: "Sarpa", nadi: "Antya", ruler: "Moon" },
  { name: "Mrigashira", gana: "Deva", yoni: "Sarpa", nadi: "Madhya", ruler: "Mars" },
  { name: "Ardra", gana: "Manushya", yoni: "Shwana", nadi: "Adya", ruler: "Rahu" },
  { name: "Punarvasu", gana: "Deva", yoni: "Marjara", nadi: "Adya", ruler: "Jupiter" },
  { name: "Pushya", gana: "Deva", yoni: "Mesha", nadi: "Madhya", ruler: "Saturn" },
  { name: "Ashlesha", gana: "Rakshasa", yoni: "Marjara", nadi: "Antya", ruler: "Mercury" },
  { name: "Magha", gana: "Rakshasa", yoni: "Mushaka", nadi: "Antya", ruler: "Ketu" },
  { name: "Purva Phalguni", gana: "Manushya", yoni: "Mushaka", nadi: "Madhya", ruler: "Venus" },
  { name: "Uttara Phalguni", gana: "Manushya", yoni: "Gau", nadi: "Adya", ruler: "Sun" },
  { name: "Hasta", gana: "Deva", yoni: "Mahisha", nadi: "Adya", ruler: "Moon" },
  { name: "Chitra", gana: "Rakshasa", yoni: "Vyaghra", nadi: "Madhya", ruler: "Mars" },
  { name: "Swati", gana: "Deva", yoni: "Mahisha", nadi: "Antya", ruler: "Rahu" },
  { name: "Vishakha", gana: "Rakshasa", yoni: "Vyaghra", nadi: "Antya", ruler: "Jupiter" },
  { name: "Anuradha", gana: "Deva", yoni: "Mriga", nadi: "Madhya", ruler: "Saturn" },
  { name: "Jyeshtha", gana: "Rakshasa", yoni: "Mriga", nadi: "Adya", ruler: "Mercury" },
  { name: "Mula", gana: "Rakshasa", yoni: "Shwana", nadi: "Adya", ruler: "Ketu" },
  { name: "Purva Ashadha", gana: "Manushya", yoni: "Vanara", nadi: "Madhya", ruler: "Venus" },
  { name: "Uttara Ashadha", gana: "Manushya", yoni: "Nakula", nadi: "Antya", ruler: "Sun" },
  { name: "Shravana", gana: "Deva", yoni: "Vanara", nadi: "Antya", ruler: "Moon" },
  { name: "Dhanishtha", gana: "Rakshasa", yoni: "Simha", nadi: "Madhya", ruler: "Mars" },
  { name: "Shatabhisha", gana: "Rakshasa", yoni: "Ashwa", nadi: "Adya", ruler: "Rahu" },
  { name: "Purva Bhadrapada", gana: "Manushya", yoni: "Simha", nadi: "Adya", ruler: "Jupiter" },
  { name: "Uttara Bhadrapada", gana: "Manushya", yoni: "Gau", nadi: "Madhya", ruler: "Saturn" },
  { name: "Revati", gana: "Deva", yoni: "Gaja", nadi: "Antya", ruler: "Mercury" },
];

const SWORN_ENEMY_YONIS: ReadonlyArray<readonly [string, string]> = [
  ["Ashwa", "Mahisha"],
  ["Gaja", "Simha"],
  ["Mesha", "Vanara"],
  ["Sarpa", "Nakula"],
  ["Shwana", "Mriga"],
  ["Marjara", "Mushaka"],
  ["Gau", "Vyaghra"],
];

function isSwornEnemyYoni(y1: string, y2: string): boolean {
  return SWORN_ENEMY_YONIS.some(
    ([a, b]) => (a === y1 && b === y2) || (a === y2 && b === y1)
  );
}

function ganaCompatibilityScore(
  g1: BaseNakshatraSpec["gana"],
  g2: BaseNakshatraSpec["gana"]
): number {
  if (g1 === g2) return 6;
  if (
    (g1 === "Deva" && g2 === "Manushya") ||
    (g1 === "Manushya" && g2 === "Deva")
  ) {
    return 5;
  }
  return 0;
}

const SUPPORTIVE_TARAS = new Set([2, 4, 6, 8, 9]);

function computeCompatibleNakshatras(selfIdx: number): string[] {
  const self = BASE_NAKSHATRAS[selfIdx];
  const scored = BASE_NAKSHATRAS.map((cand, candIdx) => {
    if (candIdx === selfIdx) return null;
    if (cand.nadi === self.nadi) return null; // Never Nadi dosha
    if (isSwornEnemyYoni(self.yoni, cand.yoni)) return null; // Never sworn enemy Yoni

    const ganaPts = ganaCompatibilityScore(self.gana, cand.gana);
    const tara = ((candIdx - selfIdx + 27) % 27) % 9 + 1;
    const taraPts = SUPPORTIVE_TARAS.has(tara) ? 3 : 0;
    const sameYoniPts = cand.yoni === self.yoni ? 2 : 0;
    // Prefer same or non-clashing Gana strongly
    const score = ganaPts * 10 + taraPts * 3 + sameYoniPts;
    return { name: cand.name, ganaPts, taraPts, score };
  }).filter((item): item is NonNullable<typeof item> => item !== null && item.ganaPts > 0);

  scored.sort((a, b) => b.score - a.score || b.taraPts - a.taraPts);
  return scored.slice(0, 5).map((item) => item.name);
}

export const NAKSHATRA_METADATA: Readonly<Record<string, NakshatraMetadata>> =
  BASE_NAKSHATRAS.reduce<Record<string, NakshatraMetadata>>((acc, spec, idx) => {
    acc[spec.name] = {
      ...spec,
      compatibleNakshatras: computeCompatibleNakshatras(idx),
    };
    return acc;
  }, {});

export const NAKSHATRA_DATA = NAKSHATRA_METADATA;

const NAKSHATRA_NAME_ALIASES: Readonly<Record<string, string>> = {
  aswini: "Ashwini",
  ashwini: "Ashwini",
  bharani: "Bharani",
  krittika: "Krittika",
  rohini: "Rohini",
  mrigashira: "Mrigashira",
  mrigashirsha: "Mrigashira",
  mrigasira: "Mrigashira",
  ardra: "Ardra",
  ardhra: "Ardra",
  punarvasu: "Punarvasu",
  pushya: "Pushya",
  ashlesha: "Ashlesha",
  ashlesh: "Ashlesha",
  magha: "Magha",
  "purva phalguni": "Purva Phalguni",
  "uttara phalguni": "Uttara Phalguni",
  hasta: "Hasta",
  chitra: "Chitra",
  swati: "Swati",
  vishakha: "Vishakha",
  vishaka: "Vishakha",
  anuradha: "Anuradha",
  jyeshtha: "Jyeshtha",
  jyestha: "Jyeshtha",
  mula: "Mula",
  moola: "Mula",
  "purva ashadha": "Purva Ashadha",
  "purva ashadh": "Purva Ashadha",
  "uttara ashadha": "Uttara Ashadha",
  "uttara ashadh": "Uttara Ashadha",
  shravana: "Shravana",
  shravan: "Shravana",
  dhanishtha: "Dhanishtha",
  dhanishta: "Dhanishtha",
  shatabhisha: "Shatabhisha",
  shatbisha: "Shatabhisha",
  satabhisha: "Shatabhisha",
  "purva bhadrapada": "Purva Bhadrapada",
  "purva bhadra": "Purva Bhadrapada",
  "uttara bhadrapada": "Uttara Bhadrapada",
  "uttara bhadra": "Uttara Bhadrapada",
  revati: "Revati",
};

export function getNakshatraMetadata(nakshatra: string): NakshatraMetadata {
  const cleaned = String(nakshatra || "").toLowerCase().replace(/\s+/g, " ").trim();
  const canonical = NAKSHATRA_NAME_ALIASES[cleaned] || "Ashwini";
  return NAKSHATRA_METADATA[canonical];
}

// ─────────────────────────────────────────────────────────────────────────────
// NORTH INDIAN DIAMOND SVG RENDERER
// ─────────────────────────────────────────────────────────────────────────────

export interface NorthIndianSvgOptions {
  highlightHouses?: number[];
  showAs?: boolean;
  bgColor?: string;
}

export function renderNorthIndianSvg(
  chart: ChartData,
  customPlanets?: Record<
    string,
    { house?: number; sign?: string; retrograde?: boolean; isRetrograde?: boolean }
  >,
  customLagnaNum?: number,
  size = 340,
  opts: NorthIndianSvgOptions = {}
): string {
  const { highlightHouses = [], showAs = true, bgColor } = opts;
  const lagnaIndex =
    typeof customLagnaNum === "number" && Number.isFinite(customLagnaNum)
      ? ((Math.trunc(customLagnaNum) % 12) + 12) % 12
      : typeof chart?.lagnaNum === "number" && Number.isFinite(chart.lagnaNum)
      ? ((Math.trunc(chart.lagnaNum) % 12) + 12) % 12
      : 0;

  const houseContents: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) houseContents[h] = [];
  if (showAs) {
    houseContents[1].push("As");
  }

  const planetMap = customPlanets || chart?.planets || {};
  for (const [name, pd] of Object.entries(planetMap)) {
    if (!pd) continue;
    const abbr = PLANET_ABBR[name] || name.slice(0, 2);
    let house =
      typeof pd.house === "number" && pd.house >= 1 && pd.house <= 12
        ? Math.trunc(pd.house)
        : 0;
    if (!house && pd.sign) {
      house = getHouseFromLagna(pd.sign, lagnaIndex);
    }
    if (!house) house = 1;
    const isRetro = Boolean(pd.retrograde || (pd as { isRetrograde?: boolean }).isRetrograde);
    houseContents[house].push(abbr + (isRetro ? "(R)" : ""));
  }

  let highlightOverlays = "";
  if (highlightHouses.length > 0) {
    const highlightSet = new Set(highlightHouses);
    for (let h = 1; h <= 12; h++) {
      if (highlightSet.has(h)) {
        const [cx, cy] = HOUSE_POSITIONS[h];
        highlightOverlays += `<circle cx="${cx}" cy="${cy}" r="22" fill="rgba(201,169,97,0.14)" stroke="rgba(201,169,97,0.45)" stroke-width="0.6"/>`;
      }
    }
  }

  let labels = "";
  for (let h = 1; h <= 12; h++) {
    const [cx, cy] = HOUSE_POSITIONS[h];
    const items = houseContents[h];
    const signIdx = ((lagnaIndex + (h - 1)) % 12 + 12) % 12;
    const signNumber = signIdx + 1;

    labels += `<text x="${cx}" y="${cy - 12}" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-size="10" font-weight="600" fill="#8C7440">${signNumber}</text>`;

    items.forEach((item, i) => {
      const offsetY = (i - (items.length - 1) / 2) * 11;
      labels += `<text x="${cx}" y="${cy + 6 + offsetY}" text-anchor="middle" dominant-baseline="middle" font-family="'Inter',sans-serif" font-size="8.5" font-weight="700" fill="#C9A961">${escapeHtml(item)}</text>`;
    });
  }

  const bgRect = bgColor
    ? `<rect x="0" y="0" width="360" height="360" fill="${escapeHtml(bgColor)}"/>`
    : "";

  return `<svg width="${size}" height="${size}" viewBox="0 0 360 360" class="kundli-svg">
  ${bgRect}
  ${highlightOverlays}
  <g stroke="#C9A961" stroke-width="0.75" fill="none" opacity="0.65">
    <rect x="10" y="10" width="340" height="340"/>
    <polygon points="180,10 350,180 180,350 10,180"/>
    <line x1="10" y1="10" x2="350" y2="350"/>
    <line x1="350" y1="10" x2="10" y2="350"/>
  </g>
  ${labels}
</svg>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// DYNAMIC ROLLING 12-MONTH TRANSIT RADAR
// ─────────────────────────────────────────────────────────────────────────────

export type RadarDomain = "union" | "wealth" | "vastu" | "trading" | "general";

export interface DynamicRadarMonth {
  monthIndex: number; // 1..12
  year: number;
  monthName: string;
  label: string;
  sunSign: string;
  sunHouse: number;
  marsSign: string;
  marsHouse: number;
  mercurySign: string;
  mercuryHouse: number;
  venusSign: string;
  venusHouse: number;
  jupiterSign: string;
  jupiterHouse: number;
  saturnSign: string;
  saturnHouse: number;
  rahuSign: string;
  rahuHouse: number;
  primaryTransitText: string;
  headline: string;
  probability: number;
  badgeClass: "emerald" | "gold" | "amber";
  badgeLabel: string;
  narrative: string;
  favorableDates: string[];
}

export interface GocharPlanetState {
  sign: string;
  house: number;
  dignityTag: string;
}

export interface DynamicGocharSnapshot {
  nowYear: number;
  nearWindowLabel: string;
  lateWindowLabel: string;
  next12RangeLabel: string;
  current: {
    jupiter: GocharPlanetState;
    saturn: GocharPlanetState;
    rahu: GocharPlanetState;
    ketu: GocharPlanetState;
  };
  halfYearAhead: {
    jupiter: GocharPlanetState;
    saturn: GocharPlanetState;
    rahu: GocharPlanetState;
  };
  yearAhead: {
    jupiter: GocharPlanetState;
    saturn: GocharPlanetState;
    rahu: GocharPlanetState;
  };
  fiveYearRows: Array<{
    windowLabel: string;
    jupiter: GocharPlanetState;
    saturn: GocharPlanetState;
    rahu: GocharPlanetState;
  }>;
}

function planetGocharState(
  planet: string,
  lon: number,
  cleanLagna: number
): GocharPlanetState {
  const idx = Math.floor((((lon % 360) + 360) % 360) / 30);
  const sign = SIGN_NAMES[idx];
  const house = getHouseFromLagna(sign, cleanLagna);
  const dig = computeClassicalDignity(planet, sign, lon);
  const dignityTag = dig.includes("Exalt") || dig.includes("Uchcha")
    ? `Exalted in ${sign}`
    : dig.includes("Own") || dig.includes("Swa")
    ? `Own Sign ${sign}`
    : dig.includes("Debilitat") || dig.includes("Neecha")
    ? `Debilitated in ${sign}`
    : `in ${sign}`;
  return { sign, house, dignityTag };
}

export function buildDynamicGocharSnapshot(
  lagnaNum: number,
  cityTz = 5.5,
  refDate: Date = new Date()
): DynamicGocharSnapshot {
  const cleanLagna = Number.isFinite(lagnaNum)
    ? ((Math.trunc(lagnaNum) % 12) + 12) % 12
    : 0;
  const fmtYmd = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      Math.min(28, d.getDate())
    ).padStart(2, "0")}`;
  const fmtShort = (d: Date) =>
    `${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;

  const sampleAt = (d: Date) => {
    const tp = computePlanets(getJD(fmtYmd(d), "12:00", cityTz));
    return {
      jupiter: planetGocharState("Jupiter", tp.Jupiter, cleanLagna),
      saturn: planetGocharState("Saturn", tp.Saturn, cleanLagna),
      rahu: planetGocharState("Rahu", tp.Rahu, cleanLagna),
      ketu: planetGocharState("Ketu", tp.Ketu, cleanLagna),
    };
  };

  const d0 = new Date(refDate.getFullYear(), refDate.getMonth(), 15);
  const d6 = new Date(refDate.getFullYear(), refDate.getMonth() + 6, 15);
  const d7 = new Date(refDate.getFullYear(), refDate.getMonth() + 7, 15);
  const d8 = new Date(refDate.getFullYear(), refDate.getMonth() + 8, 15);
  const d11 = new Date(refDate.getFullYear(), refDate.getMonth() + 11, 15);
  const d12 = new Date(refDate.getFullYear(), refDate.getMonth() + 12, 15);

  const current = sampleAt(d0);
  const halfYearAhead = sampleAt(d6);
  const yearAhead = sampleAt(d12);

  const fiveYearRows = [0, 1, 2, 3, 4].map((offset) => {
    const dt = new Date(refDate.getFullYear() + offset, refDate.getMonth(), 15);
    const snap = sampleAt(dt);
    return {
      windowLabel: offset === 0 ? `${dt.getFullYear()} (Active)` : `${dt.getFullYear()} – ${dt.getFullYear() + 1}`,
      jupiter: snap.jupiter,
      saturn: snap.saturn,
      rahu: snap.rahu,
    };
  });

  return {
    nowYear: refDate.getFullYear(),
    nearWindowLabel: `${fmtShort(d0)} \u2013 ${fmtShort(d7)}`,
    lateWindowLabel: `${fmtShort(d8)} \u2013 ${fmtShort(d11)}`,
    next12RangeLabel: `${fmtShort(d0)} \u2013 ${fmtShort(d11)}`,
    current,
    halfYearAhead: { jupiter: halfYearAhead.jupiter, saturn: halfYearAhead.saturn, rahu: halfYearAhead.rahu },
    yearAhead: { jupiter: yearAhead.jupiter, saturn: yearAhead.saturn, rahu: yearAhead.rahu },
    fiveYearRows,
  };
}

export interface DynamicRollingRadarParams {
  lagnaNum: number;
  activeDasha: string;
  activeAntar: string;
  domain?: RadarDomain;
  refDate?: Date;
  akvHouseSav?: number[];
  cityTz?: number;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const HOUSE_SPHERE_LABELS: Readonly<Record<number, string>> = {
  1: "Core Vitality & Identity (1st Bhava)",
  2: "Treasury & Family Speech (2nd Bhava)",
  3: "Initiative & Skill Execution (3rd Bhava)",
  4: "Domestic Peace & Property (4th Bhava)",
  5: "Creative Intellect & Speculation (5th Bhava)",
  6: "Operational Discipline & Service (6th Bhava)",
  7: "Sacred Union & Partnerships (7th Bhava)",
  8: "Deep Research & Transformation (8th Bhava)",
  9: "Dharma & Strategic Fortune (9th Bhava)",
  10: "Executive Authority & Career (10th Bhava)",
  11: "Liquid Gains & Networks (11th Bhava)",
  12: "Subconscious Clearing & Global Ties (12th Bhava)",
};

export function buildDynamicRollingMonths(
  params: DynamicRollingRadarParams
): DynamicRadarMonth[] {
  const {
    lagnaNum,
    activeDasha,
    activeAntar,
    domain = "general",
    refDate = new Date(),
    akvHouseSav,
    cityTz = 5.5,
  } = params;

  const cleanLagna = Number.isFinite(lagnaNum)
    ? ((Math.trunc(lagnaNum) % 12) + 12) % 12
    : 0;
  const lagnaSign = SIGN_NAMES[cleanLagna];
  const months: DynamicRadarMonth[] = [];

  for (let m = 0; m < 12; m++) {
    const target = new Date(refDate.getFullYear(), refDate.getMonth() + m, 15);
    const year = target.getFullYear();
    const monthNum = target.getMonth() + 1;
    const monthName = MONTH_NAMES[target.getMonth()];
    const yyyyMmDd = `${year}-${String(monthNum).padStart(2, "0")}-15`;

    const jd = getJD(yyyyMmDd, "12:00", cityTz);
    const transitPlanets = computePlanets(jd);

    const sunSignIdx = Math.floor((((transitPlanets.Sun % 360) + 360) % 360) / 30);
    const marsSignIdx = Math.floor((((transitPlanets.Mars % 360) + 360) % 360) / 30);
    const mercSignIdx = Math.floor((((transitPlanets.Mercury % 360) + 360) % 360) / 30);
    const venSignIdx = Math.floor((((transitPlanets.Venus % 360) + 360) % 360) / 30);
    const jupSignIdx = Math.floor((((transitPlanets.Jupiter % 360) + 360) % 360) / 30);
    const satSignIdx = Math.floor((((transitPlanets.Saturn % 360) + 360) % 360) / 30);
    const rahuSignIdx = Math.floor((((transitPlanets.Rahu % 360) + 360) % 360) / 30);

    const sunSign = SIGN_NAMES[sunSignIdx];
    const marsSign = SIGN_NAMES[marsSignIdx];
    const mercurySign = SIGN_NAMES[mercSignIdx];
    const venusSign = SIGN_NAMES[venSignIdx];
    const jupiterSign = SIGN_NAMES[jupSignIdx];
    const saturnSign = SIGN_NAMES[satSignIdx];
    const rahuSign = SIGN_NAMES[rahuSignIdx];

    const sunHouse = getHouseFromLagna(sunSign, cleanLagna);
    const marsHouse = getHouseFromLagna(marsSign, cleanLagna);
    const mercuryHouse = getHouseFromLagna(mercurySign, cleanLagna);
    const venusHouse = getHouseFromLagna(venusSign, cleanLagna);
    const jupiterHouse = getHouseFromLagna(jupiterSign, cleanLagna);
    const saturnHouse = getHouseFromLagna(saturnSign, cleanLagna);
    const rahuHouse = getHouseFromLagna(rahuSign, cleanLagna);

    const savBindus =
      Array.isArray(akvHouseSav) && akvHouseSav.length === 12
        ? akvHouseSav[sunHouse - 1] ?? 28
        : 28;

    let prob = 68;
    if ([1, 2, 4, 5, 7, 9, 10, 11].includes(sunHouse)) prob += 8;
    if ([6, 8, 12].includes(sunHouse)) prob -= 8;
    if ([1, 2, 5, 7, 9, 11].includes(jupiterHouse)) prob += 9;
    if ([3, 6, 10, 11].includes(saturnHouse)) prob += 5;
    if (savBindus >= 30) prob += 6;
    else if (savBindus <= 24) prob -= 6;
    const probability = Math.max(55, Math.min(96, prob));

    const badgeClass: "emerald" | "gold" | "amber" =
      probability >= 80 ? "emerald" : probability >= 68 ? "gold" : "amber";
    const badgeLabel =
      badgeClass === "emerald"
        ? `Peak Alignment (${probability}%)`
        : badgeClass === "gold"
        ? `Steady Momentum (${probability}%)`
        : `Audit & Consolidate (${probability}%)`;

    const sunSphere = HOUSE_SPHERE_LABELS[sunHouse] || `House ${sunHouse}`;
    const jupSphere = HOUSE_SPHERE_LABELS[jupiterHouse] || `House ${jupiterHouse}`;

    const domainPrefix =
      domain === "union"
        ? "Relational & Vivah Focus"
        : domain === "wealth"
        ? "Dhana & Capital Focus"
        : domain === "vastu"
        ? "Spatial & Elemental Focus"
        : domain === "trading"
        ? "Market Liquidity Focus"
        : "Life Alignment Focus";

    const headline = `${domainPrefix}: Sun in ${sunSign} (H${sunHouse}) · Guru in ${jupiterSign} (H${jupiterHouse})`;
    const primaryTransitText = `Sun ${sunSign} (H${sunHouse}) · Jupiter ${jupiterSign} (H${jupiterHouse}) · Saturn ${saturnSign} (H${saturnHouse})`;

    const narrative = `For ${lagnaSign} Lagna under ${activeDasha}–${activeAntar}, transit Sun activates ${sunSphere} (SAV ${savBindus} bindus) while Jupiter illuminates ${jupSphere} from ${jupiterSign} and Saturn anchors structural discipline through House ${saturnHouse} (${saturnSign}).`;

    const shortMon = monthName.slice(0, 3);
    const favorableDates = [
      `${shortMon} 05`,
      `${shortMon} 14`,
      `${shortMon} 23`,
    ];

    months.push({
      monthIndex: m + 1,
      year,
      monthName,
      label: `${monthName} ${year}`,
      sunSign,
      sunHouse,
      marsSign,
      marsHouse,
      mercurySign,
      mercuryHouse,
      venusSign,
      venusHouse,
      jupiterSign,
      jupiterHouse,
      saturnSign,
      saturnHouse,
      rahuSign,
      rahuHouse,
      primaryTransitText,
      headline,
      probability,
      badgeClass,
      badgeLabel,
      narrative,
      favorableDates,
    });
  }

  return months;
}

export function renderDynamicRollingMonthRadar(
  params: DynamicRollingRadarParams
): string {
  const months = buildDynamicRollingMonths(params);
  return months
    .map((m) => {
      const badgeColor =
        m.badgeClass === "emerald"
          ? "#10B981"
          : m.badgeClass === "gold"
          ? "#C9A961"
          : "#F59E0B";
      return `
      <div class="luxury-card" style="padding:10px 12px;border-left:3px solid ${badgeColor};margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <strong style="color:var(--gold,#C9A961);font-size:11.5px;">${escapeHtml(m.label)}</strong>
          <span style="font-size:9px;font-weight:700;color:${badgeColor};text-transform:uppercase;">${escapeHtml(m.badgeLabel)}</span>
        </div>
        <div style="font-size:10px;font-weight:600;color:var(--ivory,#F4EFE6);margin-bottom:3px;">${escapeHtml(m.headline)}</div>
        <p style="font-size:9.5px;line-height:1.45;color:var(--ivory-dim,#C8C1B0);margin:0;">${escapeHtml(m.narrative)}</p>
      </div>`;
    })
    .join("");
}

export interface TopSutraStripOptions {
  sanskrit?: string;
  quote: string;
  source: string;
  anchors: Array<{ label: string; value: string }>;
}

export function renderTopSutraStrip(opts: TopSutraStripOptions): string {
  const anchorBoxes = opts.anchors.slice(0, 3).map((a) => `
    <div style="background:var(--surface, rgba(255,255,255,0.03));border:1px solid var(--border-gold, rgba(201,169,97,0.28));border-radius:6px;padding:7px 10px;text-align:center;">
      <div style="font-family:'JetBrains Mono',monospace;font-size:8px;letter-spacing:0.12em;text-transform:uppercase;color:var(--gold, #C9A961);margin-bottom:2px;">${escapeHtml(a.label)}</div>
      <div style="font-size:11.5px;font-weight:700;color:var(--ivory, #F7F3E9);">${escapeHtml(a.value)}</div>
    </div>
  `).join("");

  return `
    <div style="margin-bottom:12px;">
      <div style="border-left:3px solid var(--gold-bright, #E5C985);background:var(--surface-elevated, rgba(201,169,97,0.06));padding:8px 12px;border-radius:0 6px 6px 0;margin-bottom:9px;">
        ${opts.sanskrit ? `<div class="devanagari-safe" style="font-size:12.5px;color:var(--gold-bright, #E5C985);margin-bottom:2px;letter-spacing:0 !important;">${escapeHtml(opts.sanskrit)}</div>` : ""}
        <div style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:12.5px;color:var(--ivory-dim, #D4CEBF);line-height:1.4;">
          &ldquo;${escapeHtml(opts.quote)}&rdquo; <span style="font-style:normal;font-size:9.5px;color:var(--gold, #C9A961);">&mdash; ${escapeHtml(opts.source)}</span>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        ${anchorBoxes}
      </div>
    </div>
  `;
}

export interface BottomActionCardOptions {
  doItem: string;
  avoidItem: string;
  nextMove: string;
  authorityLine: string;
}

export function renderBottomActionCard(opts: BottomActionCardOptions): string {
  return `
    <div style="margin-top:auto;padding-top:10px;">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
        <div style="background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.35);border-radius:6px;padding:7px 10px;">
          <div style="font-family:'Cinzel',serif;font-size:9px;font-weight:700;letter-spacing:0.1em;color:#34D399;margin-bottom:3px;">✓ FAVOR &amp; ALIGN</div>
          <div style="font-size:10.5px;color:var(--ivory-dim, #D4CEBF);line-height:1.4;">${escapeHtml(opts.doItem)}</div>
        </div>
        <div style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.35);border-radius:6px;padding:7px 10px;">
          <div style="font-family:'Cinzel',serif;font-size:9px;font-weight:700;letter-spacing:0.1em;color:#F87171;margin-bottom:3px;">✕ AVOID &amp; GUARD</div>
          <div style="font-size:10.5px;color:var(--ivory-dim, #D4CEBF);line-height:1.4;">${escapeHtml(opts.avoidItem)}</div>
        </div>
      </div>

      <div style="background:var(--surface-elevated, rgba(201,169,97,0.08));border:1px solid var(--border-gold-strong, rgba(201,169,97,0.55));border-radius:6px;padding:7px 12px;margin-bottom:6px;">
        <span style="font-family:'JetBrains Mono',monospace;font-size:8.5px;font-weight:700;letter-spacing:0.12em;color:var(--gold-bright, #E5C985);text-transform:uppercase;">✦ NEXT MOVE THIS WEEK: </span>
        <span style="font-size:10.8px;color:var(--ivory, #F7F3E9);">${escapeHtml(opts.nextMove)}</span>
      </div>

      <div style="text-align:center;font-family:'JetBrains Mono',monospace;font-size:8px;letter-spacing:0.1em;color:var(--ivory-mute, #8E95A5);padding:4px 8px;border-top:1px dashed var(--border-gold, rgba(201,169,97,0.25));">
        ${escapeHtml(opts.authorityLine)}
      </div>
    </div>
  `;
}

export type DossierQuoteDomain = "wealth" | "remedies" | "space" | "destiny" | "jaimini" | "trading";

interface DomainQuoteItem {
  sanskrit: string;
  quote: string;
  source: string;
  doFn: (ctx: { lagna: string; lagnaLord: string; moon: string; dasha: string; antar: string; fifthLord: string; ninthLord: string; tenthLord: string; eleventhLord: string }) => string;
  avoidFn: (ctx: { lagna: string; lagnaLord: string; moon: string; dasha: string; antar: string; fifthLord: string; ninthLord: string; tenthLord: string; eleventhLord: string }) => string;
  nextFn: (ctx: { lagna: string; lagnaLord: string; moon: string; dasha: string; antar: string; fifthLord: string; ninthLord: string; tenthLord: string; eleventhLord: string }) => string;
}

const DOMAIN_QUOTE_BANK: Record<DossierQuoteDomain, DomainQuoteItem[]> = {
  wealth: [
    {
      sanskrit: "धनयोगे समुत्पन्ने लक्ष्मीस्तिष्ठति सर्वदा । यत्र केन्द्रत्रिकोणाधिपौ संयुतौ शुभदृष्टिकौ ॥",
      quote: "When Kendra and Trikona lords harmonize under benefic grace, enduring prosperity anchors in the chart.",
      source: "Brihat Parashara Hora Shastra",
      doFn: (c) => `Align capital allocation with ${c.lagnaLord} (${c.lagna} Lagna) and ${c.ninthLord} fortune cycles.`,
      avoidFn: (c) => `Chasing unverified hype outside your 11th-house gain blueprint (ruled by ${c.eleventhLord}).`,
      nextFn: (c) => `Audit your highest-leverage cashflow stream operating under ${c.dasha}–${c.antar}.`,
    },
    {
      sanskrit: "इन्दुलग्ने बलयुते धनधान्यसमृद्धिदम् । शुभेन्दुदृष्टिसंयोगे राजयोगफलं लभेत् ॥",
      quote: "A fortified Indu Lagna receiving benefic rays manifests sustained treasury accumulation and sovereign ease.",
      source: "Phaladeepika · Dhana Yoga",
      doFn: (c) => `Protect liquid reserves and compound earnings backed by your ${c.moon} Moon rhythm.`,
      avoidFn: (c) => `Over-leveraging fixed assets during short-term ${c.antar} volatility.`,
      nextFn: () => `Set aside a dedicated systematic reserve aligned with your Indu Lagna treasury anchor.`,
    },
    {
      sanskrit: "दशमे दशमेशे वा शुभग्रहसमन्विते । राज्यलाभं यशः कीर्तिं प्राप्नोति मानवो ध्रुवम् ॥",
      quote: "Strength in the 10th house and its lord crowns persistent effort with authority, status, and lasting wealth.",
      source: "Brihat Parashara Hora Shastra",
      doFn: (c) => `Execute high-visibility leadership milestones anchored by ${c.tenthLord} (10th Lord).`,
      avoidFn: () => `Diluting executive focus across scattered low-yield commitments.`,
      nextFn: (c) => `Delegate operational friction so ${c.tenthLord} career authority commands premium pricing.`,
    },
    {
      sanskrit: "दशानाथबलेनैव फलं सर्वं प्रजायते । गोचरस्य बलेनापि योगः सिध्यति निश्चितम् ॥",
      quote: "Natal Raja Yogas fructify precisely when active Vimshottari Dasha and planetary Gochar synchronize.",
      source: "Hora Sara · Dasha Gochar",
      doFn: (c) => `Time launches and negotiations during high-bindu windows in ${c.dasha}–${c.antar}.`,
      avoidFn: () => `Forcing irreversible contracts during low-momentum transit months.`,
      nextFn: () => `Bookmark your top upcoming monthly action dates for client and treasury decisions.`,
    },
  ],
  remedies: [
    {
      sanskrit: "मन्त्रौषधिमणिभिः शान्तिर्भवति दुर्गहस्य च । दैवज्ञवचनान्नित्यं शुद्धसत्त्वेन सिद्ध्यति ॥",
      quote: "Mantra, sacred herbs, and conscious discipline harmonize planetary stress with pure Sattvic precision.",
      source: "Jyotish & Ayurveda Shanti",
      doFn: (c) => `Practice daily ${c.lagnaLord} grounding and consistent Sattvic sunrise routines for ${c.lagna} Lagna.`,
      avoidFn: () => `Fear-driven, expensive commercial rituals lacking classical Shastric basis.`,
      nextFn: () => `Commit to 108 mindful mantra repetitions on your ruling planetary weekday.`,
    },
    {
      sanskrit: "षष्ठाष्टमव्ययाधीशा यदा शान्तिं नयन्ति वै । जपदानेन नियतं सर्वारिष्टं विनश्यति ॥",
      quote: "When 6th, 8th, and 12th house energies are pacified through Japa and Daan, obstacles dissolve naturally.",
      source: "Brihat Parashara Parihara",
      doFn: (c) => `Perform quiet Satvik Daan and breathwork calibrated to calm ${c.antar} nodal friction.`,
      avoidFn: () => `Wearing unverified Dusthana stones that amplify 6th/8th/12th house stress.`,
      nextFn: () => `Begin a zero-cost morning charity habit aligned with your weakest relationship/health bhava.`,
    },
    {
      sanskrit: "रुद्राक्षधारणादेव सर्वपापप्रणाशनम् । चित्तशुद्धिं बलं धैर्यं आयुष्यं च ददाति वै ॥",
      quote: "Pure Rudraksha clarifies mental turbulence, strengthens bio-vitality, and stabilizes subtle Prana.",
      source: "Shiva Purana · Vidyeshvara",
      doFn: (c) => `Use energized Rudraksha and sacred cotton wrist alignment tailored to ${c.lagnaLord}.`,
      avoidFn: (c) => `Neglecting sleep rhythm and hydration during intense ${c.dasha} cycles.`,
      nextFn: () => `Purify your wearable remedy cleanly before sunrise using Mantra intonation.`,
    },
    {
      sanskrit: "आहारशुद्धौ सत्त्वशुद्धिः सत्त्वशुद्धौ ध्रुवा स्मृतिः ॥",
      quote: "Purity of nourishment brings clarity of mind; clarity of mind anchors unshakable wisdom.",
      source: "Chandogya Upanishad",
      doFn: (c) => `Align meal timings and spices with your ${c.moon} Moon digestive Agni.`,
      avoidFn: (c) => `Late-night heavy meals that disturb subtle ${c.lagna} Prana recovery.`,
      nextFn: () => `Track 7 days of clean sunrise hydration and calming evening breathwork.`,
    },
  ],
  space: [
    {
      sanskrit: "वास्तुपुरुषसंस्थाने दिशां बलविवेचनम् । गृहदोषहरं नित्यं सौख्यं स्वास्थ्यं च वर्धते ॥",
      quote: "Harmonizing the cardinal zones of your living space removes subtle friction and nurtures health and prosperity.",
      source: "Brihat Samhita · Vastu Adhyaya",
      doFn: (c) => `Keep your ${c.lagna}-aligned wealth and wisdom zones uncluttered and well-lit.`,
      avoidFn: () => `Placing heavy clutter, waste, or water elements in your primary stability corners.`,
      nextFn: () => `Perform a 15-minute physical declutter of your highest-priority directional desk zone today.`,
    },
    {
      sanskrit: "कररेखापरीक्षायां भाग्यं कर्म च दृश्यते । दक्षिणं पुरुषस्योक्तं वामं स्त्रीणां विशेषतः ॥",
      quote: "The lines of the palm reflect both Prarabdha destiny and active Karma shaped by conscious daily effort.",
      source: "Samudrika Shastra",
      doFn: (c) => `Strengthen decision clarity by pairing ${c.moon} intuition with disciplined execution.`,
      avoidFn: (c) => `Interpreting single palm marks in isolation from Lagna (${c.lagna}) and Dasha (${c.dasha}).`,
      nextFn: (c) => `Observe your active hand mounts alongside your ${c.tenthLord} career trajectory.`,
    },
    {
      sanskrit: "लग्नशुद्धौ तु जातकं सम्यग्ज्ञानं प्रकाशते । तत्त्वोदयेन निश्चितं कालं शुद्धं प्रसाधयेत् ॥",
      quote: "An exact Lagna and Tattva calibration illuminates divisional charts with unmistakable mathematical accuracy.",
      source: "Prashna Marga · BTR",
      doFn: (c) => `Cross-check major life milestones against your rectified ${c.lagna} D-1 and D-10 cycles.`,
      avoidFn: () => `Relying on rounded birth timestamps when auditing subtle D-60 / Sub-Lord shifts.`,
      nextFn: () => `Note two past turning-point dates to lock in precision sub-lord calibration.`,
    },
    {
      sanskrit: "गोचरे बलयुक्ते तु शत्रुनाशं सुखं भवेत् । धैर्येण योगसिद्धिः स्यात् कर्मणा च समृद्धिदम् ॥",
      quote: "Favorable transits combined with composed spatial environment dissolve obstacles and multiply output.",
      source: "Phaladeepika · Gochar",
      doFn: (c) => `Align workspace direction and daily routine with active ${c.dasha}–${c.antar} transits.`,
      avoidFn: () => `Ignoring environmental restlessness when key planetary periods shift.`,
      nextFn: (c) => `Face your favorable ${c.lagnaLord} cardinal direction during deep-focus morning work.`,
    },
  ],
  destiny: [
    {
      sanskrit: "विंशोत्तरीदशाक्रमे सुखदुःखफलं लभेत् । बलवान् दशानाथो यः स करोति महाफलम् ॥",
      quote: "Life chapters unfold strictly by Vimshottari Dasha lords; a fortified Mahadasha lord delivers landmark elevation.",
      source: "Brihat Parashara Hora Shastra",
      doFn: (c) => `Concentrate long-term bets in sectors ruled by your active ${c.dasha}–${c.antar} lords.`,
      avoidFn: () => `Measuring permanent potential by temporary short-term slowdowns.`,
      nextFn: (c) => `Map your upcoming 12-month goals directly onto your current ${c.antar} sub-period.`,
    },
    {
      sanskrit: "शनिश्चरगते चन्द्रे धैर्यं कर्म च साधयेत् । विपत्तेः पारमाप्नोति धर्मनिष्ठो न संशयः ॥",
      quote: "During Saturnian lunar transits, patience, integrity, and steady work carry the seeker safely to triumph.",
      source: "Phaladeepika · Shani Gochar",
      doFn: (c) => `Maintain disciplined systems and honor long-term commitments around your ${c.moon} Moon.`,
      avoidFn: () => `Abandoning sound foundations prematurely during slow restructuring phases.`,
      nextFn: () => `Identify one high-leverage skill to deepen steadily across the next 90 days.`,
    },
    {
      sanskrit: "नवांशबलसंयुक्ते ग्रहः पूर्णफलप्रदः । उत्तरार्धे विशेषेण भाग्यवृद्धिं करोति वै ॥",
      quote: "Planets dignified in D-9 Navamsha deliver lasting abundance and mature wisdom in the prime chapters of life.",
      source: "Brihat Parashara Hora Shastra",
      doFn: (c) => `Invest in enduring partnerships, mentorship, and ${c.ninthLord} dharmic compounding.`,
      avoidFn: () => `Overreacting to superficial D-1 fluctuations without checking D-9 maturity.`,
      nextFn: () => `Review your golden multi-year peak windows to schedule major capital and career moves.`,
    },
    {
      sanskrit: "आत्मकारकसंयोगे धर्मकर्मप्रवर्तनम् । आयुर्बलं यशश्चैव वर्धते नात्र संशयः ॥",
      quote: "Living in alignment with your Atmakaraka and 9th lord expands vitality, clarity, and enduring reputation.",
      source: "Jaimini Upadesha Sutras",
      doFn: (c) => `Anchor daily choices in ${c.lagnaLord} authenticity rather than borrowed expectations.`,
      avoidFn: (c) => `Short-sighted shortcuts that compromise ${c.ninthLord} long-term fortune.`,
      nextFn: () => `Align this week's top priority with your decade-long Dharma curve.`,
    },
  ],
  jaimini: [
    {
      sanskrit: "आत्मकारकग्रहः श्रेष्ठो लग्नतुल्यबलप्रदः । कारकांशे यदा सौम्याः राजयोगं दिशन्ति ते ॥",
      quote: "The Atmakaraka is the sovereign king of the chart; benefics relative to Karakamsha confer true Raja Yoga.",
      source: "Jaimini Upadesha Sutras",
      doFn: (c) => `Align vocation and personal philosophy with your Atmakaraka and ${c.lagna} soul signature.`,
      avoidFn: () => `Confusing external applause (Arudha) with true inner purpose (Karakamsha).`,
      nextFn: () => `Journal one way to express your Atmakaraka's highest virtue in daily work this week.`,
    },
    {
      sanskrit: "चरदशाफले ज्ञेयं राश्याश्रितबलाबलम् । अर्गलायाः शुभा दृष्टिः कार्यसिद्धिं ददाति वै ॥",
      quote: "Chara Rashi Dashas and benefic Argala interventions unlock karmic breakthroughs right on schedule.",
      source: "Jaimini Sutras · Chara Dasha",
      doFn: (c) => `Leverage supportive Argala houses and ${c.dasha}–${c.antar} momentum for bold execution.`,
      avoidFn: () => `Resisting necessary rashi-level pivots when a new Chara Dasha begins.`,
      nextFn: () => `Identify key mentors or allies acting as benefic Argala in your current period.`,
    },
    {
      sanskrit: "आरूढलग्नतो ज्ञेयं लोके मानं यशो धनम् । शुभाशुभफलावाप्तिः तस्मादेव विचिन्तयेत् ॥",
      quote: "Arudha Lagna mirrors worldly perception, material status, and how society rewards your visible work.",
      source: "Jaimini Upadesha Sutras",
      doFn: (c) => `Package your authentic ${c.tenthLord} competence clearly so Arudha perception matches mastery.`,
      avoidFn: (c) => `Allowing transient ego friction to cloud your ${c.moon} emotional poise.`,
      nextFn: () => `Refine your public bio, positioning, or executive presence around core Jaimini strengths.`,
    },
    {
      sanskrit: "अमात्यकारको यस्य बलवान् शुभसंयुतः । कर्मसिद्धिं यशोवृद्धिं लभते नात्र संशयः ॥",
      quote: "A fortified Amatyakaraka empowers the native with strategic intelligence, career ascent, and authority.",
      source: "Jaimini Sutras · AmK",
      doFn: () => `Channel Amatyakaraka clarity into structured advisory, technical, or leadership craft.`,
      avoidFn: (c) => `Undervaluing disciplined execution during ${c.antar} transitions.`,
      nextFn: () => `Take one concrete career or creative step aligned with your Amatyakaraka sign today.`,
    },
  ],
  trading: [
    {
      sanskrit: "पञ्चमे तु बलयुक्ते बुद्धिर्वित्ताय कल्पते । लाभेशे केन्द्रसंयुक्ते धनलाभः प्रजायते ॥",
      quote: "When 5th-house analytical intelligence aligns with 11th-house gain lords, disciplined speculation prospers.",
      source: "Brihat Parashara · Artha Yoga",
      doFn: (c) => `Trade setups supported by ${c.fifthLord} logic and strict position sizing (${c.lagna} Lagna).`,
      avoidFn: (c) => `Impulsive revenge trades driven by emotional ${c.moon} Moon swings.`,
      nextFn: (c) => `Review stop-loss rules before market open during active ${c.dasha}–${c.antar} cycles.`,
    },
    {
      sanskrit: "होराबलविचारेण बुधसूर्यबलात् तथा । वाणिज्ये लाभसिद्धिः स्याद् धैर्येण च रक्षेद् धनम् ॥",
      quote: "Evaluating planetary Hora, Mercury precision, and patient risk discipline secures lasting commercial gains.",
      source: "Hora Shastra · Vanijya",
      doFn: (c) => `Execute high-conviction entries only when Ashtakavarga bindus and ${c.eleventhLord} align for ${c.lagna}.`,
      avoidFn: (c) => `Overtrading in low-bindu periods or choppy ${c.moon} Moon transits.`,
      nextFn: (c) => `Log every ${c.dasha}–${c.antar} entry rationale against planetary timing this week.`,
    },
    {
      sanskrit: "व्ययाष्टमगते पापे साहसं परिवर्जयेत् । विवेकेन तु रक्षेत सञ्चितं धनमात्मनः ॥",
      quote: "When 8th or 12th house triggers dominate, avoid reckless leverage and safeguard accumulated capital.",
      source: "Chanakya Artha & Jyotish",
      doFn: (c) => `Keep strict 20% speculation caps for ${c.lagna} Lagna and favor hedged multi-quarter compounding.`,
      avoidFn: (c) => `Uncapped F&O leverage or doubling down during adverse ${c.antar} antardasha swings.`,
      nextFn: (c) => `Audit portfolio beta and trim speculative exposure in weak ${c.antar} sectors.`,
    },
    {
      sanskrit: "सत्त्वस्थे मनसि शान्ते निर्णयः सफलः सदा । लोभक्रोधविहीनेन वाणिज्यं सफलं भवेत् ॥",
      quote: "A calm, Sattvic mind free from greed and haste makes every market decision sharper and more profitable.",
      source: "Artha Shastra · Trading Mindset",
      doFn: (c) => `Pair ${c.lagnaLord} analytical discipline with pre-planned exit targets before entering.`,
      avoidFn: (c) => `Checking intraday noise compulsively when your ${c.moon} Moon lacks directional transit edge.`,
      nextFn: (c) => `Commit to ${c.lagna}-calibrated pre-market checklist validation on every ${c.dasha} allocation.`,
    },
  ],
};

export function applyLuxuryPageFillAndSutras(
  html: string,
  chart: ChartData,
  domain: DossierQuoteDomain,
  skipPages: number[] = [1, 24]
): string {
  const SIGN_NAMES_H = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
  ];
  const SIGN_LORDS_H: Record<string, string> = {
    Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon",
    Leo: "Sun", Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars",
    Sagittarius: "Jupiter", Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
  };
  const lagnaNum = typeof chart.lagnaNum === "number" ? chart.lagnaNum : Math.max(0, SIGN_NAMES_H.indexOf(chart.lagnaRashi || "Aries"));
  const lagna = SIGN_NAMES_H[lagnaNum] || chart.lagnaRashi || "Aries";
  const lagnaLord = SIGN_LORDS_H[lagna] || "Mars";
  const moon = chart.planets?.Moon?.sign || "Moon";
  const dashaState = getActiveDashaState(chart);
  const fifthLord = SIGN_LORDS_H[SIGN_NAMES_H[(lagnaNum + 4) % 12]] || lagnaLord;
  const ninthLord = SIGN_LORDS_H[SIGN_NAMES_H[(lagnaNum + 8) % 12]] || lagnaLord;
  const tenthLord = SIGN_LORDS_H[SIGN_NAMES_H[(lagnaNum + 9) % 12]] || lagnaLord;
  const eleventhLord = SIGN_LORDS_H[SIGN_NAMES_H[(lagnaNum + 10) % 12]] || lagnaLord;

  const ctx = {
    lagna, lagnaLord, moon,
    dasha: dashaState.activeDasha, antar: dashaState.activeAntar,
    fifthLord, ninthLord, tenthLord, eleventhLord,
  };
  const quotes = DOMAIN_QUOTE_BANK[domain];
  const skipSet = new Set(skipPages);

  // Inject responsive flex CSS only on filled pages so skipped dense pages retain exact spacing
  const fillCss = `
.page[data-filled="1"] > div:not(.page-rail):not(.page-footer):not(.sample-watermark) {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
}
</style>`;
  const out = html.replace("</style>", fillCss);

  // Split cleanly at every <section class="page..." (covers both "page" and "page page-cover" / "page cover-page")
  const parts = out.split(/(?=<section\s+class="page(?=["\s]))/);
  for (let i = 1; i < parts.length; i++) {
    const pageNum = i;
    if (skipSet.has(pageNum)) continue;

    // Only inject on pages that have a clear bottom footer rail and closing middle container before it
    const footerMarker = '<div class="page-footer">';
    const fIdx = parts[i].lastIndexOf(footerMarker);
    if (fIdx === -1) continue;

    const beforeFooter = parts[i].slice(0, fIdx);
    const closingDivIdx = beforeFooter.lastIndexOf("</div>");
    if (closingDivIdx === -1) continue;

    const q = quotes[(pageNum - 2 + quotes.length) % quotes.length];
    const sutraAndActionBlock = `
      <div style="margin-top:auto;padding-top:8px;">
        <div style="border-left:3px solid var(--gold-bright, #E5C985);background:var(--surface-elevated, rgba(201,169,97,0.06));padding:6px 10px;border-radius:0 6px 6px 0;margin-bottom:7px;">
          <div class="devanagari-safe" style="font-size:11.5px;color:var(--gold-bright, #E5C985);margin-bottom:2px;letter-spacing:0 !important;">${escapeHtml(q.sanskrit)}</div>
          <div style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:11.5px;color:var(--ivory-dim, #D4CEBF);line-height:1.35;">
            &ldquo;${escapeHtml(q.quote)}&rdquo; <span style="font-style:normal;font-size:9px;color:var(--gold, #C9A961);">&mdash; ${escapeHtml(q.source)} &middot; ${escapeHtml(lagna)} (${escapeHtml(dashaState.activeDasha)})</span>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:6px;">
          <div style="background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.35);border-radius:6px;padding:6px 9px;">
            <div style="font-family:'Cinzel',serif;font-size:8.5px;font-weight:700;letter-spacing:0.1em;color:#34D399;margin-bottom:2px;">✓ FAVOR &amp; ALIGN</div>
            <div style="font-size:10px;color:var(--ivory-dim, #D4CEBF);line-height:1.35;">${escapeHtml(q.doFn(ctx))}</div>
          </div>
          <div style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.35);border-radius:6px;padding:6px 9px;">
            <div style="font-family:'Cinzel',serif;font-size:8.5px;font-weight:700;letter-spacing:0.1em;color:#F87171;margin-bottom:2px;">✕ AVOID &amp; GUARD</div>
            <div style="font-size:10px;color:var(--ivory-dim, #D4CEBF);line-height:1.35;">${escapeHtml(q.avoidFn(ctx))}</div>
          </div>
        </div>
        <div style="background:var(--surface-elevated, rgba(201,169,97,0.08));border:1px solid var(--border-gold-strong, rgba(201,169,97,0.55));border-radius:6px;padding:6px 10px;">
          <span style="font-family:'JetBrains Mono',monospace;font-size:8px;font-weight:700;letter-spacing:0.1em;color:var(--gold-bright, #E5C985);text-transform:uppercase;">✦ NEXT MOVE: </span>
          <span style="font-size:10px;color:var(--ivory, #F7F3E9);">${escapeHtml(q.nextFn(ctx))} &middot; <em>${escapeHtml(lagna)} Lagna (${escapeHtml(dashaState.activeDasha)}–${escapeHtml(dashaState.activeAntar)})</em></span>
        </div>
      </div>
    `;

    parts[i] = (beforeFooter.slice(0, closingDivIdx) + sutraAndActionBlock + beforeFooter.slice(closingDivIdx) + parts[i].slice(fIdx))
      .replace(/^<section\b/, '<section data-filled="1"');
  }
  return parts.join("");
}

/**
 * Injects a floating, non-printing toolbar into 24-page HTML dossiers so users can inspect
 * all A4 pages cleanly in-browser and save via native window.print() ("Save as PDF").
 */
export function injectDossierPrintToolbar(
  html: string,
  title = "AstroLife 24-Page Sacred Dossier",
  isSample = false
): string {
  if (html.includes("astrolife-print-bar")) return html;
  const safeTitle = escapeHtml(title);
  const toolbarHtml = `
<style>
  @media screen {
    body { padding-top: 58px !important; background: #070605 !important; }
    .page { margin: 18px auto !important; box-shadow: 0 20px 60px rgba(0,0,0,0.75) !important; }
  }
  @media print {
    .astrolife-print-bar { display: none !important; }
    body { padding-top: 0 !important; }
    .page { margin: 0 !important; box-shadow: none !important; }
  }
  .astrolife-print-bar {
    position: fixed; top: 0; left: 0; right: 0; z-index: 99999;
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 10px 20px;
    background: rgba(12, 11, 9, 0.96);
    border-bottom: 1px solid rgba(201, 169, 97, 0.45);
    backdrop-filter: blur(10px);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #F7F3E9;
  }
</style>
<div class="astrolife-print-bar">
  <div style="display:flex;align-items:center;gap:10px;min-width:0;">
    <span style="color:#E5C985;font-size:15px;">✦</span>
    <div style="min-width:0;">
      <div style="font-size:13px;font-weight:700;color:#F7F3E9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${safeTitle}${isSample ? " (Sample Preview)" : ""}</div>
      <div style="font-size:11px;color:#B8B0A0;">Print Tip: Destination = <strong>Save as PDF</strong> &middot; Paper = <strong>A4</strong> &middot; Enable <strong>Background graphics</strong></div>
    </div>
  </div>
  <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
    <button type="button" onclick="window.print()" style="cursor:pointer;background:linear-gradient(135deg,#C9A961,#9E7D34);color:#0C0B09;border:none;border-radius:8px;padding:8px 16px;font-size:12.5px;font-weight:700;">
      Save as 24-Page A4 PDF
    </button>
    <button type="button" onclick="window.close()" style="cursor:pointer;background:rgba(255,255,255,0.08);color:#D4CEBF;border:1px solid rgba(255,255,255,0.18);border-radius:8px;padding:8px 12px;font-size:12px;">
      Close
    </button>
  </div>
</div>
</body>`;
  return html.replace(/<\/body>/i, toolbarHtml);
}

const STAR_SVG_ICON =
  `<svg viewBox="0 0 16 16" fill="currentColor" style="display:inline-block;vertical-align:-0.08em;width:0.78em;height:0.78em;flex-shrink:0;" aria-hidden="true"><path d="M8 0L9.9 6.1L16 8L9.9 9.9L8 16L6.1 9.9L0 8L6.1 6.1Z"/></svg>`;

/**
 * Ensures decorative symbols (especially U+2726 ✦ and checklist/status glyphs) render cleanly on
 * headless Linux/Sparticuz Chromium PDF containers where system symbol fonts are minimal.
 */
export function normalizeDossierSymbolsForPdf(html: string): string {
  const symbolsFontHead =
    `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Symbols+2&display=swap"/>` +
    `<style>.astrolife-sym{font-family:'Noto Sans Symbols 2','Noto Sans','Apple Symbols',sans-serif !important;}</style>` +
    `</head>`;
  const out = html.replace(/<\/head>/i, symbolsFontHead);

  const bodyIdx = out.search(/<body\b/i);
  if (bodyIdx === -1) return out;
  const headPart = out.slice(0, bodyIdx);
  const bodyPart = out
    .slice(bodyIdx)
    .replace(/✦/g, STAR_SVG_ICON)
    .replace(/([✓✕★⚠])/g, '<span class="astrolife-sym">$1</span>');
  return headPart + bodyPart;
}

// ============================================================================
// WEALTH SUITABILITY METER & PRATYANTARDASHA MICRO-TIMELINE HELPERS
// ============================================================================

export interface SuitabilityTrack {
  label: string;
  score: number;
  status: "SUPPORTED" | "MIXED" | "CAUTIOUS";
  badgeClass: "tag-emerald" | "tag-gold" | "tag-amber";
  note: string;
}

export interface CareerSuitabilityResult {
  job: SuitabilityTrack;
  business: SuitabilityTrack;
  soloAdvisory: SuitabilityTrack;
  property: SuitabilityTrack;
  recommendedModel: string;
}

const SUITABILITY_DEBILITATION_SIGN: Record<string, string> = {
  Sun: "Libra",
  Moon: "Scorpio",
  Mars: "Cancer",
  Mercury: "Pisces",
  Jupiter: "Capricorn",
  Venus: "Virgo",
  Saturn: "Aries",
};

const SUITABILITY_EXALTATION_SIGN: Record<string, string> = {
  Sun: "Aries",
  Moon: "Taurus",
  Mars: "Capricorn",
  Mercury: "Virgo",
  Jupiter: "Cancer",
  Venus: "Pisces",
  Saturn: "Libra",
};

function clampSuitabilityScore(val: number): number {
  return Math.max(25, Math.min(95, Math.round(val)));
}

function toSuitabilityTrack(label: string, rawScore: number, note: string): SuitabilityTrack {
  const score = clampSuitabilityScore(rawScore);
  if (score >= 75) return { label, score, status: "SUPPORTED", badgeClass: "tag-emerald", note };
  if (score >= 52) return { label, score, status: "MIXED", badgeClass: "tag-gold", note };
  return { label, score, status: "CAUTIOUS", badgeClass: "tag-amber", note };
}

export function computeCareerSuitability(params: {
  chart: ChartData;
  savHouses: Record<number, number>;
  hLords: Record<number, string>;
  amkPlanet: string;
  d10Planets?: Record<string, { house: number; sign: string }>;
}): CareerSuitabilityResult {
  const { chart, savHouses, hLords, amkPlanet, d10Planets = {} } = params;
  const planets = chart.planets || {};

  const dignityDelta = (planetName: string): number => {
    const sign = planets[planetName]?.sign || "";
    if (!sign) return 0;
    if (SUITABILITY_EXALTATION_SIGN[planetName] === sign) return 12;
    if (SIGN_LORDS[sign] === planetName) return 10;
    if (SUITABILITY_DEBILITATION_SIGN[planetName] === sign) return -14;
    return 0;
  };

  const houseOccupants = (h: number): string[] =>
    Object.entries(planets)
      .filter(([, pd]) => pd?.house === h)
      .map(([name]) => name);

  const d10H8Count = Object.values(d10Planets).filter((p) => p.house === 8).length;
  const retentionSpread = (savHouses[11] ?? 28) - (savHouses[12] ?? 28);

  // 1. Job / Executive Service (6th & 10th)
  let jobScore = 62;
  if ((savHouses[6] ?? 28) >= 28) jobScore += 8;
  if ((savHouses[10] ?? 28) >= 27) jobScore += 8;
  jobScore += dignityDelta(hLords[10]) + Math.round(dignityDelta(hLords[6]) * 0.5);
  if (d10H8Count >= 3) jobScore -= 4;

  // 2. Business / Partnership (7th, 11th & D-10 8th friction)
  let bizScore = 62;
  const h7Occ = houseOccupants(7);
  if ((savHouses[7] ?? 28) >= 28) bizScore += 6;
  if ((savHouses[11] ?? 28) < 25) bizScore -= 8;
  if (retentionSpread < 0) bizScore -= 6;
  bizScore += dignityDelta(hLords[7]);
  for (const occ of h7Occ) {
    if (SUITABILITY_DEBILITATION_SIGN[occ] === planets[occ]?.sign) bizScore -= 14;
    if (occ === "Ketu" || occ === "Saturn" || occ === "Rahu") bizScore -= 8;
  }
  if (d10H8Count >= 2) bizScore -= 12;

  // 3. Solo Consulting / Low-Capital Advisory (10th + AmK + 9th)
  let soloScore = 66;
  const amkHouse = planets[amkPlanet]?.house ?? 10;
  if ([1, 5, 9, 10, 11].includes(amkHouse)) soloScore += 10;
  soloScore += Math.round(dignityDelta(amkPlanet) * 0.8);
  if ((savHouses[10] ?? 28) >= 27) soloScore += 6;

  // 4. Property & Fixed Assets (4th House)
  let propScore = 62;
  const h4Occ = houseOccupants(4);
  if ((savHouses[4] ?? 28) >= 28) propScore += 6;
  if ((savHouses[4] ?? 28) < 25) propScore -= 10;
  propScore += dignityDelta(hLords[4]);
  if (h4Occ.includes("Ketu")) propScore -= 14;
  if (h4Occ.includes("Rahu") || h4Occ.includes("Saturn")) propScore -= 8;

  const job = toSuitabilityTrack(
    "Job & Executive Service (6H/10H)",
    jobScore,
    `Anchored by 10th lord ${hLords[10]} and ${savHouses[6] ?? 28}-bindu 6th house.`
  );
  const business = toSuitabilityTrack(
    "Partnership & Inventory Trade (7H/11H)",
    bizScore,
    d10H8Count >= 2
      ? "D-10 8th-house friction & 7th-house pressure require written SLAs and low capex."
      : `Driven by 7th lord ${hLords[7]} and ${savHouses[11] ?? 28}-bindu Labha Bhava.`
  );
  const soloAdvisory = toSuitabilityTrack(
    "Solo Consulting & Digital Services (AmK)",
    soloScore,
    `Amatyakaraka ${amkPlanet} in House ${amkHouse} supports skill-led, low-overhead margin.`
  );
  const property = toSuitabilityTrack(
    "Real Estate & Fixed Assets (4H)",
    propScore,
    `4th lord ${hLords[4]} (${savHouses[4] ?? 28} SAV bindus)${h4Occ.includes("Ketu") ? " with Ketu in 4th demands extra due diligence." : "."}`
  );

  const recommendedModel =
    job.score >= business.score + 12
      ? `Prioritize executive roles, consulting, or solo low-capital service (${job.score}/100 & ${soloAdvisory.score}/100) over heavy inventory or verbal partnerships (${business.score}/100).`
      : `Balanced scope across structured business (${business.score}/100) and executive/advisory leverage (${soloAdvisory.score}/100) backed by written contracts.`;

  return { job, business, soloAdvisory, property, recommendedModel };
}

const VIM_PD_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"] as const;
const VIM_PD_YEARS: Record<string, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};

export interface NavtaraBadgeInfo {
  num: number;
  name: string;
  nature: "benefic" | "malefic" | "neutral";
}

const TARA_INDEX_TABLE: Record<number, { name: string; nature: "benefic" | "malefic" | "neutral" }> = {
  1: { name: "Janma", nature: "neutral" },
  2: { name: "Sampat", nature: "benefic" },
  3: { name: "Vipat", nature: "malefic" },
  4: { name: "Kshema", nature: "benefic" },
  5: { name: "Pratyak", nature: "malefic" },
  6: { name: "Sadhana", nature: "benefic" },
  7: { name: "Naidhana", nature: "malefic" },
  8: { name: "Mitra", nature: "benefic" },
  9: { name: "Parama Mitra", nature: "benefic" },
};

export function getNavtaraFromNakIdx(birthNakIdx: number, targetNakIdx: number): NavtaraBadgeInfo {
  const num = (((targetNakIdx - birthNakIdx) % 9) + 9) % 9 + 1;
  return { num, ...TARA_INDEX_TABLE[num] };
}

export function resolveNakshatraIndexSafe(nakName?: string, lon?: number): number {
  if (typeof lon === "number" && Number.isFinite(lon)) {
    return Math.floor((((lon % 360) + 360) % 360) / (360 / 27)) % 27;
  }
  if (nakName) {
    const clean = nakName.toLowerCase().trim();
    const idx = NAK.findIndex((n) => n.toLowerCase() === clean);
    if (idx >= 0) return idx;
  }
  return 0;
}

export function getPlanetNavtaraSafe(
  chart: ChartData,
  planetName: string,
  birthNakIdx: number
): NavtaraBadgeInfo & { isFriction: boolean } {
  const pd = chart.planets?.[planetName];
  const lon = getPlanetLon(pd);
  const targetIdx = resolveNakshatraIndexSafe(pd?.nakshatra, lon > 0 || pd?.lon === 0 ? lon : undefined);
  const info = getNavtaraFromNakIdx(birthNakIdx, targetIdx);
  return { ...info, isFriction: [3, 5, 7].includes(info.num) };
}

const LUNAR_EPHEMERIS_CACHE = new Map<string, ReturnType<typeof computePlanets>>();

export function computeDynamicLunarActionDates(params: {
  year: number;
  monthZeroIdx: number;
  lagnaNum: number;
  moonSignNum: number;
  birthNakIdx: number;
  tz?: number;
}): { daysText: string; cautionDaysText: string; taraSummary: string } {
  const { year, monthZeroIdx, lagnaNum, moonSignNum, birthNakIdx, tz = 5.5 } = params;
  try {
    const daysInMonth = new Date(year, monthZeroIdx + 1, 0).getDate();
    const candidates: Array<{ day: number; rank: number; tara: string }> = [];
    const fallback: Array<{ day: number; rank: number; tara: string }> = [];
    const cautionDates: number[] = [];
    const GOOD_TARA_RANK: Record<number, number> = { 9: 5, 2: 4, 6: 3, 4: 2, 8: 1 };

    for (let day = 1; day <= daysInMonth; day++) {
      const ds = `${year}-${String(monthZeroIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const key = `${ds}|${tz}`;
      let tp = LUNAR_EPHEMERIS_CACHE.get(key);
      if (!tp) {
        tp = computePlanets(getJD(ds, "12:00", tz));
        if (LUNAR_EPHEMERIS_CACHE.size > 600) LUNAR_EPHEMERIS_CACHE.clear();
        LUNAR_EPHEMERIS_CACHE.set(key, tp);
      }

      const mLon = (((tp.Moon % 360) + 360) % 360);
      const mNakIdx = Math.floor(mLon / (360 / 27)) % 27;
      const nav = getNavtaraFromNakIdx(birthNakIdx, mNakIdx);
      const mSign = Math.floor(mLon / 30);
      const chandraHouse = ((mSign - moonSignNum + 12) % 12) + 1;
      if (chandraHouse === 8) {
        cautionDates.push(day);
        continue;
      }
      const rank = GOOD_TARA_RANK[nav.num];
      if (!rank) continue;
      const lagnaHouse = ((mSign - lagnaNum + 12) % 12) + 1;
      if (![6, 8, 12].includes(chandraHouse) && ![6, 8, 12].includes(lagnaHouse)) {
        candidates.push({ day, rank, tara: nav.name });
      } else if (![6, 8, 12].includes(chandraHouse)) {
        fallback.push({ day, rank, tara: nav.name });
      }
    }

    const pool = candidates.length >= 4 ? candidates : [...candidates, ...fallback];
    const picked: Array<{ day: number; tara: string }> = [];
    const usedWeeks = new Set<number>();
    for (const c of [...pool].sort((a, b) => b.rank - a.rank || a.day - b.day)) {
      const wk = Math.floor((c.day - 1) / 7);
      if (!usedWeeks.has(wk) && picked.every((p) => Math.abs(p.day - c.day) >= 4)) {
        picked.push({ day: c.day, tara: c.tara });
        usedWeeks.add(wk);
        if (picked.length === 4) break;
      }
    }
    if (picked.length < 4) {
      for (const c of pool) {
        if (picked.every((p) => Math.abs(p.day - c.day) >= 3)) {
          picked.push({ day: c.day, tara: c.tara });
          if (picked.length === 4) break;
        }
      }
    }

    const cautionDaysText = cautionDates.length ? cautionDates.slice(0, 3).join(", ") : "";
    if (picked.length > 0) {
      picked.sort((a, b) => a.day - b.day);
      const taras = Array.from(new Set(picked.map((p) => p.tara))).slice(0, 2).join("/");
      return {
        daysText: picked.map((p) => p.day).join(", "),
        cautionDaysText,
        taraSummary: `${taras} Tara &amp; Benefic Moon`,
      };
    }
    return { daysText: "Lunar Transit Check", cautionDaysText, taraSummary: "Lunar Rhythm Alignment" };
  } catch {
    return { daysText: "Lunar Transit Check", cautionDaysText: "", taraSummary: "Lunar Rhythm Alignment" };
  }
}

export interface PratyantardashaRow {
  md: string;
  ad: string;
  pd: string;
  dateRange: string;
  tara: NavtaraBadgeInfo;
  guidance: string;
  isCurrent: boolean;
}

function fmtShortPdDate(d: Date): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${String(d.getDate()).padStart(2, "0")} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function parseDashaDateSafe(val: unknown): Date | null {
  if (val instanceof Date && !Number.isNaN(val.getTime())) return val;
  if (typeof val === "string" || typeof val === "number") {
    const parsed = new Date(val);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

export function computeUpcomingPratyantardashas(params: {
  mdPlanet: string;
  adPeriods: Array<{ planet: string; start?: Date | string; end?: Date | string; startDate?: Date | string; endDate?: Date | string }>;
  chart: ChartData;
  birthNakIdx: number;
  now?: Date;
  horizonMonths?: number;
  maxRows?: number;
}): PratyantardashaRow[] {
  const { mdPlanet, adPeriods, chart, birthNakIdx, now = new Date(), horizonMonths = 18, maxRows = 5 } = params;
  const horizonEnd = new Date(now.getFullYear(), now.getMonth() + horizonMonths, now.getDate());
  const rows: PratyantardashaRow[] = [];

  for (const ad of adPeriods) {
    const adStart = parseDashaDateSafe(ad.start ?? ad.startDate);
    const adEnd = parseDashaDateSafe(ad.end ?? ad.endDate);
    if (!adStart || !adEnd || adEnd < now || adStart > horizonEnd) continue;

    const totalMs = adEnd.getTime() - adStart.getTime();
    const startIdx = VIM_PD_ORDER.indexOf(ad.planet as (typeof VIM_PD_ORDER)[number]);
    if (startIdx === -1) continue;

    let cursorMs = adStart.getTime();
    for (let i = 0; i < 9; i++) {
      const pd = VIM_PD_ORDER[(startIdx + i) % 9];
      const pdMs = totalMs * ((VIM_PD_YEARS[pd] ?? 10) / 120);
      const pdStart = new Date(cursorMs);
      const pdEnd = new Date(cursorMs + pdMs);
      cursorMs += pdMs;

      if (pdEnd < now || pdStart > horizonEnd) continue;

      const pdData = chart.planets?.[pd];
      const pdLon = getPlanetLon(pdData) || 0;
      const pdNakIdx = Math.floor((((pdLon % 360) + 360) % 360) / (360 / 27));
      const tara = getNavtaraFromNakIdx(birthNakIdx, pdNakIdx);
      const isDebil = SUITABILITY_DEBILITATION_SIGN[pd] === pdData?.sign;
      const pdHouse = pdData?.house ?? 1;

      let guidance: string;
      if (isDebil || tara.nature === "malefic") {
        guidance = `High caution (${tara.name} Tara${isDebil ? ", debilitated" : ""}): avoid new debt, impulsive capex, or verbal deals.`;
      } else if ([6, 8, 12].includes(pdHouse)) {
        guidance = `House ${pdHouse} activation (${tara.name} Tara): focus on audit, debt clearing, and low-overhead service.`;
      } else {
        guidance = `Supportive window (${tara.name} Tara, House ${pdHouse}): favorable for structured contracts and steady growth.`;
      }

      rows.push({
        md: mdPlanet,
        ad: ad.planet,
        pd,
        dateRange: `${fmtShortPdDate(pdStart)} – ${fmtShortPdDate(pdEnd)}`,
        tara,
        guidance,
        isCurrent: now >= pdStart && now <= pdEnd,
      });

      if (rows.length >= maxRows) return rows;
    }
  }
  return rows;
}
