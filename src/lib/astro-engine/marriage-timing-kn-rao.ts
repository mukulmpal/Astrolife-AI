/**
 * AstroLife — Marriage Timing Engine
 *
 * Based on an 8-parameter research study across 218 charts.
 *
 * Percentages below describe the reference study, not measured model accuracy.
 * 8 Core Parameters (binary √ / ×):
 * P1: Vimshottari MD/AD ↔ marriage axis across D1 and D9, or both lords on the D1 axis
 * P2: Chara Antardasha ↔ DK / DKN / Dara Pada / Upapada         — 96%
 * P3: Transit Jupiter on Vivah Saham (LL_lon + 7L_lon mod 360)   — 77%
 * P4: Double Transit on Lagna/LL, 7H/7L or Vivah Saham       — 85%
 * P5: Piya Milan — transit LL and transit 7L connect             — 98%
 * P6: Transit Jupiter ↔ natal Venus (male) / natal Mars (female) — 68%
 * P7: At least four of nine planets near the 1/7 axis            — 70%
 * P8: Transit LL near 7H  OR  transit 7L near Lagna              — 59%
 *
 * Scoring: timingScore = round(fulfilledCount / 8 × 100)
 * Threshold: 6+/8 fulfilled = strong marriage window
 *
 * Supporting Observations (not core — confidence only):
 * O2: Transit Saturn ↔ Darakaraka by Jaimini rashi drishti
 * O3: Active MD / AD lord in 5th or 11th house of D9
 */

import { navamshaIndex } from "./marriage-inputs";
import { doesSignAspect } from "./jaimini";
import { RASHIS, VEDIC_PLANETS } from "./calculations";

export type Language = "hinglish" | "hindi" | "english";

// ─────────────────────────────────────────────────────────────────────────────
// INPUT
// ─────────────────────────────────────────────────────────────────────────────
export type RecentTransit = Pick<MarriageTimingInput, "transitJupiter" | "transitLagnaLord" | "transitSeventhLord"> & { daysBefore: number };

export interface MarriageTimingInput {
  recentTransits?: RecentTransit[];
  language?: Language;

  // ── D1 natal ──────────────────────────────────────────────────────────────
  d1LagnaSign?: string;
  d1LagnaLord?: string;
  d1Seventh?: string;
  d1SeventhLord?: string;
  d1Venus?: { house: number; sign: string; dignity: string };
  d1Jupiter?: { house: number; sign: string; dignity: string };

  // ── D9 navamsha ───────────────────────────────────────────────────────────
  d9LagnaSign?: string;
  d9Planets?: Record<string, { house: number; sign: string }>;
  d9Seventh?: string;
  d9SeventhLord?: string;
  d9Venus?: { house: number; sign: string; dignity: string };
  d9Jupiter?: { house: number; sign: string; dignity: string };

  // ── Vimshottari Dasha ─────────────────────────────────────────────────────
  currentMahadasha?: string;
  currentAntardasha?: string;
  pratyantardasha?: { lord: string; start: string; end: string; d9House: number };
  delay?: { status: "clear" | "active" | "mitigated"; factors: string[]; mitigations: string[] };

  // ── D9 dasha lord data (P1 D9 check, O3) ─────────────────────────────────
  d9MahadashaLordHouse?: number;
  d9AntardashaLordHouse?: number;
  d9MahadashaLordDignity?: string;
  d9AntardashaLordDignity?: string;
  mahadashaVargottama?: boolean;
  antardashaVargottama?: boolean;

  // ── Transits ──────────────────────────────────────────────────────────────
  transitSaturn?: { sign: string; house: number; retrograde?: boolean; lon?: number };
  transitJupiter?: { sign: string; house: number; retrograde?: boolean; lon?: number };
  transitVenus?: { sign: string; house: number };         // kept for compatibility
  transitLagnaLord?: { sign: string; house: number; retrograde?: boolean; lon?: number };
  transitSeventhLord?: { sign: string; house: number; retrograde?: boolean; lon?: number };
  transitPlanetHouses?: Record<string, number>;           // P7: planet→house from natal lagna
  transitMoon?: { sign: string; house: number; lon?: number };          // O1: wedding day Moon transit

  // ── Natal references ──────────────────────────────────────────────────────
  natalAscendant?: string;
  natalSeventhSign?: string;
  natalVenusSign?: string;
  natalVenusHouse?: number;
  natalMarsSign?: string;          // P6 female
  natalMarsHouse?: number;         // P6 female
  natalJupiterSign?: string;
  natalJupiterHouse?: number;
  natalMoonSign?: string;          // compatibility & O1
  natalMoonHouse?: number;         // compatibility
  natalRahuSign?: string;          // O1 RK axis
  natalKetuSign?: string;          // O1 RK axis
  karakamshaSign?: string;         // O1 Karakamsha Lagna

  // ── D1 dasha helpers (P1) ─────────────────────────────────────────────────
  d1SecondLord?: string;
  d1EleventhLord?: string;
  planetsInSeventh?: string[];
  natalPlanets?: Record<string, { house: number; sign: string; nakshatraLord: string }>;

  // ── Jaimini (P2, O2) ─────────────────────────────────────────────────────
  charaAntardashaSign?: string;    // Chara Antardasha sign — core P2 (96%)
  charaDashaSign?: string;         // Chara MD sign — fallback only
  darakarakaSign?: string;         // DK sign in D1
  darakarakaNavamsha?: string;     // DK sign in D9 (DKN)
  daraPadaSign?: string;           // Dara Pada A7
  upapadaSign?: string;            // Upapada A12 / UL
  upapadaLord?: string;            // kept for compatibility
  seventhLordNakshatraLord?: string; // kept for compatibility

  // ── Vivah Saham (P3) — MUST be (LL_lon + 7L_lon) % 360 → sign ───────────
  vivahSahamSign?: string;

  // ── Gender (P6) ───────────────────────────────────────────────────────────
  gender?: "male" | "female";      // Leave P6 unavailable when unspecified.
}

// ─────────────────────────────────────────────────────────────────────────────
// OUTPUT
// ─────────────────────────────────────────────────────────────────────────────
export interface TimingParameter {
  specificity?: number;
  priorHitDaysBefore?: number;
  id: string;
  name: string;
  description: string;
  status: "fulfilled" | "partial" | "not_met" | "unavailable";
  fulfilled: boolean;    // Classical binary √ = true, × = false
  score: number;         // 100 = fulfilled √ | 55 = partial ~ | 0 = not met ×
  isActive: boolean;     // score >= 50 (used for UI highlighting)
  evidence: string[];
}

export interface BonusLayer {
  id: string;
  name: string;
  rule: string;
  points: number;
  maxBonus: number;
  isActive: boolean;
  evidence: string[];
}

export interface MarriageTimingResult {
  system: string;
  language: Language;
  timingScore: number;
  pdSupport: boolean;
  activeParameterCount: number;     // count of fulfilled (√) params only
  totalParameterCount: number;
  strengthLabel: string;
  parameters: Record<string, TimingParameter>;
  strongestEvidence: string[];
  missingInputs: string[];
  bonusLayers: BonusLayer[];
  bonusScore: number;
  bonusActiveCount: number;
  bonusTotalCount: number;
  adjustedScore: number;
  backendJson: {
    timingScore: number;
    activeParameterCount: number;
    totalParameterCount: number;
    strengthLabel: string;
    missingInputs: string[];
    pdSupport: boolean;
    delay?: MarriageTimingInput["delay"];
    pratyantardasha?: MarriageTimingInput["pratyantardasha"];
    headline: string;
    narrative: string;
    strongestEvidence: string[];
    parameters: Record<string, TimingParameter>;
    bonusLayers: BonusLayer[];
    bonusScore: number;
    bonusActiveCount: number;
    bonusTotalCount: number;
    adjustedScore: number;
  };
  userFacingNarrative: string;
  dashboardCard: {
    emoji: string;
    title: string;
    score: number;
    strength: string;
    activeParameters: string;
    brief: string;
    link: string;
  };
  pdfSection: {
    title: string;
    score: number;
    strength: string;
    activeParameters: string;
    narrative: string;
    parameters: Array<{ name: string; status: TimingParameter["status"]; score: number; explanation: string; evidence: string[] }>;
    interpretation: string;
  };
  chatContext: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS & HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const SIGNS: readonly string[] = RASHIS;
const SIGN_IDX: Record<string, number> = Object.fromEntries(SIGNS.map((s, i) => [s, i]));
const SIGN_LORDS_MAP: Record<string, string> = {
  Aries:"Mars", Taurus:"Venus", Gemini:"Mercury", Cancer:"Moon",
  Leo:"Sun",   Virgo:"Mercury", Libra:"Venus",   Scorpio:"Mars",
  Sagittarius:"Jupiter", Capricorn:"Saturn", Aquarius:"Saturn", Pisces:"Jupiter",
};

function isHouse(house: unknown): boolean {
  return typeof house === "number" && Number.isInteger(house) && house >= 1 && house <= 12;
}

function validTransit(p?: { sign: string; house: number }): boolean {
  return !!p && SIGNS.includes(p.sign) && isHouse(p.house);
}

function validLord(value?: string): boolean {
  return VEDIC_PLANETS.some(planet => planet === value);
}

/** Two signs "connect" if same sign, 1-7 axis, or Jaimini rashi drishti. */
function signsConnect(a: string, b: string): { ok: boolean; how: string } {
  const x = SIGN_IDX[a], y = SIGN_IDX[b];
  if (!Number.isInteger(x) || !Number.isInteger(y)) return { ok: false, how: "" };
  if (x === y) return { ok: true, how: "same sign" };
  if (((y - x + 12) % 12) === 6) return { ok: true, how: "1-7 axis" };
  if (doesSignAspect(x, y))
    return { ok: true, how: "Jaimini rashi drishti" };
  return { ok: false, how: "" };
}

/** Map planet name to its special-aspect type. */
function aspType(p?: string): "Jupiter" | "Saturn" | "Mars" | "any" {
  return p === "Jupiter" ? "Jupiter" : p === "Saturn" ? "Saturn" : p === "Mars" ? "Mars" : "any";
}

/** Returns true if `planet` at `fromHouse` casts a special or 7th aspect to `targetHouse`. */
function aspects(
  planet: "Jupiter" | "Saturn" | "Mars" | "any",
  fromHouse: number,
  targetHouse: number
): boolean {
  if (fromHouse === targetHouse) return true; // conjunction
  const special: number[] =
    planet === "Jupiter" ? [5, 9] :
    planet === "Saturn"  ? [3, 10] :
    planet === "Mars"    ? [4, 8] : [];
  return [7, ...special].some(a => ((fromHouse + a - 2) % 12) + 1 === targetHouse);
}

/**
 * Classical Retrograde & Sandhi Transit Rule:
 * When a transiting planet is retrograde (Vakri) or at sign sandhi (0°-2°),
 * it casts its aspects and effects not only from its occupied sign/house,
 * but ALSO from the preceding sign/house (Validated across classical research cases).
 */
function getTransitPositions(p?: { sign: string; house: number; retrograde?: boolean; lon?: number }): Array<{ sign: string; house: number; isSandhiOrRetro: boolean; sandhiDirection?: "preceding" | "next" }> {
  if (!p || !validTransit(p)) return [];
  const res: Array<{ sign: string; house: number; isSandhiOrRetro: boolean; sandhiDirection?: "preceding" | "next" }> = [
    { sign: p.sign, house: p.house, isSandhiOrRetro: false }
  ];
  const sIdx = SIGN_IDX[p.sign];
  const degInSign = Number.isFinite(p.lon) ? ((p.lon! % 30) + 30) % 30 : NaN;
  const isRetro = p.retrograde === true;
  const isEntrySandhi = degInSign < 2.0;

  if ((isRetro || isEntrySandhi) && sIdx !== undefined && p.house > 0) {
    const precSign = SIGNS[(sIdx - 1 + 12) % 12];
    const precHouse = ((p.house - 2 + 12) % 12) + 1;
    res.push({ sign: precSign, house: precHouse, isSandhiOrRetro: true, sandhiDirection: "preceding" });
  }
  return res;
}

function clamp(n: number): number { return Math.max(0, Math.min(100, n)); }

function langText(lang: Language | undefined, hi: string, hn: string, en: string): string {
  if (lang === "hindi")   return hn;
  if (lang === "english") return en;
  return hi;
}

// ─────────────────────────────────────────────────────────────────────────────
// STRENGTH LABEL — calibrated to binary 8-parameter count
// 6/8 = 75 → "very_strong_activation"  (Classical rule: 86% of real marriages had this)
// 5/8 = 63 → "strong_window"
// 4/8 = 50 → "moderate_window"
// 3/8 = 38 → "possible_window"
// <3  = 0-25 → "weak_timing"
// ─────────────────────────────────────────────────────────────────────────────
function mkStrengthLabel(score: number): string {
  if (score >= 75) return "very_strong_activation";
  if (score >= 63) return "strong_window";
  if (score >= 50) return "moderate_window";
  if (score >= 38) return "possible_window";
  return "weak_timing";
}

function strengthText(lang: Language | undefined, score: number): string {
  const lbl = mkStrengthLabel(score);
  const map: Record<string, [string, string, string]> = {
    very_strong_activation: ["Very Strong Activation", "बहुत मजबूत सक्रियण", "Very Strong Activation"],
    strong_window:          ["Strong Window",          "मजबूत विंडो",          "Strong Window"],
    moderate_window:        ["Moderate Window",        "मध्यम विंडो",           "Moderate Window"],
    possible_window:        ["Possible Window",        "संभव विंडो",             "Possible Window"],
    weak_timing:            ["Weak Timing",            "कमजोर टाइमिंग",          "Weak Timing"],
  };
  const [hi, hn, en] = map[lbl] ?? ["—","—","—"];
  return langText(lang, hi, hn, en);
}

// ─────────────────────────────────────────────────────────────────────────────
// P1 — VIMSHOTTARI DASHA PAC WITH MARRIAGE AXIS (D1 + D9)
// Only MD and AD may combine their D1 and D9 evidence. PD is support only.
function dashaLinks(i: MarriageTimingInput) {
  const d1 = i.natalPlanets ?? {};
  const d9 = i.d9Planets ?? {};
  const opposite = (asc: string) => SIGNS[(SIGN_IDX[asc] + 6) % 12];
  const asc1 = i.d1LagnaSign ?? i.natalAscendant ?? "";
  const asc9 = i.d9LagnaSign ?? "";
  const ll1 = i.d1LagnaLord ?? SIGN_LORDS_MAP[asc1];
  const seventh1 = i.d1SeventhLord ?? SIGN_LORDS_MAP[i.d1Seventh ?? opposite(asc1)];
  const ll9 = SIGN_LORDS_MAP[asc9];
  const seventh9 = i.d9SeventhLord ?? SIGN_LORDS_MAP[i.d9Seventh ?? opposite(asc9)];

  function pac(lord: string, placements: NonNullable<MarriageTimingInput["d9Planets"]>,
               ll?: string, seventh?: string, fallbackHouse?: number) {
    const targets = new Set([ll, seventh, "Venus"]);
    function direct(name: string, house = placements[name]?.house) {
      const reasons: string[] = [];
      if (name === ll) reasons.push("Lagna lord");
      if (name === seventh) reasons.push("7th lord");
      if (!isHouse(house)) return { reasons, axisPac: reasons.length > 0 };
      for (const axis of [1, 7]) {
        if (house === axis) reasons.push("H" + axis + " occupant");
        else if (aspects(aspType(name), house, axis)) reasons.push("aspects H" + axis);
      }
      let axisPac = reasons.length > 0;
      for (const target of targets) {
        if (!target || target === name || !validLord(target)) continue;
        const other = placements[target]?.house;
        if (!isHouse(other)) continue;
        if (house === other) reasons.push("conjunct " + target);
        else if (aspects(aspType(name), house, other)) reasons.push("aspects " + target);
        else if (aspects(aspType(target), other, house)) reasons.push("aspected by " + target);
        else continue;
        if (target === ll || target === seventh) axisPac = true;
      }
      return { reasons, axisPac };
    }

    const placement = placements[lord];
    const { reasons, axisPac } = direct(lord, placement?.house ?? fallbackHouse);
    if (lord === "Rahu" || lord === "Ketu") {
      const dispositor = SIGN_LORDS_MAP[placement?.sign];
      if (dispositor === "Venus") reasons.push("Venus sign " + placement.sign);
      else if (dispositor && validTransit(placements[dispositor])) {
        // One hop only. A node's name or dignity is never evidence by itself.
        const via = direct(dispositor).reasons;
        if (via.length) reasons.push("dispositor " + dispositor + " (" + via.join(", ") + ")");
      }
    }
    return { reasons, axisPac };
  }

  function check(level: string, lord = "", house?: number, dignity?: string, vargottama?: boolean) {
    const h9 = d9[lord]?.house ?? house;
    const usable = validLord(lord) && isHouse(h9);
    const d1Link = usable ? pac(lord, d1, ll1, seventh1,
      i.planetsInSeventh?.includes(lord) ? 7 : undefined) : undefined;
    const natal = d1Link?.reasons ?? [];
    const actualNatalPac = natal.length > 0;
    const nav = usable ? pac(lord, d9, ll9, seventh9, h9).reasons : [];
    if (usable && lord === "Venus") natal.push("Venus");
    const secondary = usable && [i.d1SecondLord, i.d1EleventhLord].includes(lord);
    // Older saved inputs supplied only the dasha houses, without the D9 planet map.
    const legacy = usable && !i.d9Planets && lord !== "Rahu" && lord !== "Ketu";
    if (legacy && lord === "Jupiter") natal.push("karaka");
    const legacySupport = legacy && (vargottama === true || dignity === "Own" || dignity === "Exalted" || h9 === 9);
    const legacy511 = legacy && (h9 === 5 || h9 === 11);
    const primary = natal.some(reason => reason !== "aspects H7");
    const independent = (natal.length > 0 && nav.length > 0) || (primary && legacySupport);
    const confirmed = independent || (primary && legacy511);
    const reasons = [...natal, ...(secondary ? ["H2/H11 lord (secondary)"] : [])];
    const evidence = usable ? level + " " + lord + " · D1 " + (reasons.join(", ") || "no axis link") +
      " · D9 H" + h9 + " " + (nav.join(", ") || (legacySupport || legacy511 ? "legacy support" : "no axis link"))
      : level + " unavailable";
    return { lord, confirmed, linked: reasons.length > 0, independent, evidence,
      natalPac: natal.length > 0, navPac: nav.length > 0, actualNatalPac };
  }
  const md = check("MD", i.currentMahadasha, i.d9MahadashaLordHouse, i.d9MahadashaLordDignity, i.mahadashaVargottama);
  const ad = check("AD", i.currentAntardasha, i.d9AntardashaLordHouse, i.d9AntardashaLordDignity, i.antardashaVargottama);
  const pd = check("PD", i.pratyantardasha?.lord, i.pratyantardasha?.d9House);
  const acrossCharts = (md.natalPac && ad.navPac) || (ad.natalPac && md.navPac);
  // Require distinct lords with placement evidence before adding generic karaka labels.
  const bothOnD1Axis = md.lord !== ad.lord && md.actualNatalPac && ad.actualNatalPac;
  if (!md.confirmed && !ad.confirmed && (acrossCharts || bothOnD1Axis)) {
    for (const link of [md, ad]) {
      link.confirmed = link.independent = true;
      link.evidence += acrossCharts ? " · paired MD/AD" : " · paired MD/AD on D1 axis";
    }
  }
  for (const link of [md, ad, pd]) link.evidence += link.confirmed ? " · confirmed" : " · unconfirmed";
  return [md, ad, pd];
}

function evalP1([md, ad, pd]: ReturnType<typeof dashaLinks>) {
  const fulfilled = md.confirmed || ad.confirmed;
  const evidence = [md, ad].sort((a, b) => Number(b.confirmed) - Number(a.confirmed)).map(l => l.evidence);
  evidence.push(pd.evidence + " · supporting only");
  return { fulfilled, score: fulfilled ? 100 : md.linked || ad.linked ? 55 : 0, evidence };
}

function p2Targets(i: MarriageTimingInput) {
  const targets = new Map<string, string[]>();
  for (const [label, sign] of [
    ["Darakaraka", i.darakarakaSign], ["DK Navamsha", i.darakarakaNavamsha],
    ["Dara Pada A7", i.daraPadaSign], ["Upapada UL", i.upapadaSign],
    ["D1 7L", i.natalPlanets?.[i.d1SeventhLord ?? SIGN_LORDS_MAP[i.d1Seventh ?? ""]]?.sign],
    ["D9 7L", i.d9Planets?.[i.d9SeventhLord ?? SIGN_LORDS_MAP[i.d9Seventh ?? ""]]?.sign],
  ] as const) {
    if (sign && SIGNS.includes(sign)) targets.set(sign, [...(targets.get(sign) ?? []), label]);
  }
  return targets;
}

function evalP2(input: MarriageTimingInput): { fulfilled: boolean; score: number; evidence: string[] } {
  const ev: string[] = [];
  // Use charaAntardashaSign first; fall back to charaDashaSign (MD sign)
  const charaAD = input.charaAntardashaSign ?? "";

  if (!charaAD) {
    ev.push("Chara Antardasha sign not available — Jaimini data required for P2");
    return { fulfilled: false, score: 0, evidence: ev };
  }

  const targets = p2Targets(input);
  let fulfilled = false;
  for (const [sign, labels] of targets) {
    const c = signsConnect(charaAD, sign);
    const detail = "Chara AD " + charaAD + " ↔ " + labels.join(" / ") + " " + sign + " · " + (c.how || "no connection");
    if (c.ok) ev.unshift(detail);
    else ev.push(detail);
    fulfilled ||= c.ok;
  }
  return { fulfilled, score: fulfilled ? 100 : 0, evidence: ev };
}

// ─────────────────────────────────────────────────────────────────────────────
// P3 — TRANSIT JUPITER ON VIVAH SAHAM
// Vivah Saham = (Lagna Lord longitude + 7th Lord longitude) mod 360 → sign
// Hit rate: 77%
// ─────────────────────────────────────────────────────────────────────────────
function transitLabel(pos: ReturnType<typeof getTransitPositions>[number]) {
  const source = pos.sandhiDirection === "next" ? " via exit sandhi" :
    pos.isSandhiOrRetro ? " via preceding sign (retro/sandhi)" : "";
  return pos.sign + " H" + pos.house + source;
}

// P3 and P6 use the same sign-based aspects, including alternate transit positions.
function jupiterContact(input: MarriageTimingInput, sign: string, target: string, allowJaimini: boolean) {
  const positions = getTransitPositions(input.transitJupiter);
  const hit = positions.find(p => p.sign === sign) ??
    positions.find(p => aspects("Jupiter", SIGN_IDX[p.sign] + 1, SIGN_IDX[sign] + 1));
  if (hit) {
    const distance = (SIGN_IDX[sign] - SIGN_IDX[hit.sign] + 12) % 12 + 1;
    const how = distance === 1 ? "conjunct" : distance + "th aspect on";
    return { fulfilled: true, score: 100, specificity: distance === 1 ? 3 : 1, evidence: ["Transit Jupiter in " + transitLabel(hit) + " · " + how + " " + target + " in " + sign] };
  }
  const soft = allowJaimini && positions.find(p => signsConnect(p.sign, sign).ok);
  return { fulfilled: false, score: soft ? 55 : 0, evidence: [
    "Transit Jupiter " + (soft ? transitLabel(soft) + " · Jaimini connection only to " : "does not activate ") + target + " in " + sign,
  ] };
}

function evalP3(input: MarriageTimingInput) {
  return jupiterContact(input, input.vivahSahamSign!, "Vivah Saham", true);
}

// ─────────────────────────────────────────────────────────────────────────────
// P4 — DOUBLE TRANSIT: JUPITER + SATURN ON LAGNA/LL  OR  7H/7L
// Classical rule: Both outer planets must simultaneously activate the marriage axis
// Each may reach a different target, including Vivah Saham.
// Hit rate: 85%
// ─────────────────────────────────────────────────────────────────────────────
function evalP4(input: MarriageTimingInput) {
  const ev: string[] = [];
  const jPositions = getTransitPositions(input.transitJupiter);
  const sPositions = getTransitPositions(input.transitSaturn);
  const np  = input.natalPlanets ?? {};
  const LL  = input.d1LagnaLord    ?? "";
  const d17L = input.d1SeventhLord ?? "";

  if (jPositions.length === 0 || sPositions.length === 0) {
    ev.push("Jupiter or Saturn transit data missing — P4 cannot be evaluated");
    return { fulfilled: false, score: 0, evidence: ev };
  }

  const targets = new Map<number, string[]>([[1, ["Lagna"]], [7, ["7th"]]]);
  for (const lord of new Set([LL, d17L])) {
    const h = np[lord]?.house;
    if (validLord(lord) && isHouse(h)) targets.set(h, [...(targets.get(h) ?? []), lord]);
  }
  const asc = SIGN_IDX[input.d1LagnaSign ?? input.natalAscendant ?? ""] ??
    (SIGN_IDX[jPositions[0].sign] - jPositions[0].house + 13) % 12;
  const vs = SIGN_IDX[input.vivahSahamSign ?? ""];
  if (Number.isInteger(vs)) {
    const h = (vs - asc + 12) % 12 + 1;
    targets.set(h, [...(targets.get(h) ?? []), "Vivah Saham"]);
  }
  const describe = (h: number) => "H" + h + " (" + targets.get(h)?.join(", ") + ")";
  function hits(planet: "Jupiter" | "Saturn", positions: ReturnType<typeof getTransitPositions>) {
    const result = new Map<number, string>();
    for (const pos of positions) {
      for (const h of targets.keys()) {
        if (result.has(h) || !aspects(planet, pos.house, h)) continue;
        const source = "H" + pos.house + (pos.isSandhiOrRetro ? " via retro/sandhi" : "");
        result.set(h, source + " → " + describe(h));
      }
    }
    ev.push(planet + " · " + ([...result.values()].join(", ") || "no axis contact"));
    return result;
  }
  const j = hits("Jupiter", jPositions);
  const s = hits("Saturn", sPositions);
  const common = [...j.keys()].filter(h => s.has(h));
  const fulfilled = j.size > 0 && s.size > 0;
  if (common.length) ev.unshift("Double transit on " + common.map(describe).join(", "));
  else if (fulfilled) ev.unshift("Double transit on separate marriage targets");
  const sharedDirect = common.some(h => aspects("Jupiter", jPositions[0].house, h) &&
    aspects("Saturn", sPositions[0].house, h));
  return { fulfilled, specificity: sharedDirect ? 2 : common.length ? 1 : 0, score: fulfilled ? 100 : j.size || s.size ? 55 : 0, evidence: ev };
}

// P5 measures a relationship between two lords. P8 owns individual house visits.
function evalP5(input: MarriageTimingInput) {
  const first = getTransitPositions(input.transitLagnaLord);
  const seventh = getTransitPositions(input.transitSeventhLord);
  let jaimini = "";
  for (const ll of first) {
    for (const sl of seventh) {
      const pair = "LL " + transitLabel(ll) + " · 7L " + transitLabel(sl);
      const forward = aspects(aspType(input.d1LagnaLord), ll.house, sl.house);
      const reverse = aspects(aspType(input.d1SeventhLord), sl.house, ll.house);
      if (forward || reverse) {
        const how = ll.house === sl.house ? "conjunction" : forward && reverse ? "mutual aspect" :
          forward ? "LL aspects 7L" : "7L aspects LL";
        return { fulfilled: true, score: 100, evidence: [pair + " · " + how] };
      }
      if (!jaimini && signsConnect(ll.sign, sl.sign).ok) jaimini = pair + " · Jaimini rashi drishti";
    }
  }
  return { fulfilled: !!jaimini, score: jaimini ? 100 : 0, evidence: [jaimini || "Transit LL and 7L do not connect"] };
}

// ─────────────────────────────────────────────────────────────────────────────
// P6 — TRANSIT JUPITER ↔ NATAL VENUS (MALE) / NATAL MARS (FEMALE)
function evalP6(input: MarriageTimingInput) {
  return input.gender === "female"
    ? jupiterContact(input, input.natalMarsSign!, "natal Mars", false)
    : jupiterContact(input, input.natalVenusSign!, "natal Venus", false);
}

// P7 — Count each planet once across the combined Lagna and seventh-house zones.
function evalP7(input: MarriageTimingInput) {
  const zone = [12, 1, 2, 6, 7, 8];
  const cluster = VEDIC_PLANETS.filter(name => zone.includes(input.transitPlanetHouses![name]));
  const fulfilled = cluster.length >= 4;
  return {
    fulfilled, specificity: cluster.length >= 5 ? 1 : 0, score: fulfilled ? 100 : cluster.length === 3 ? 55 : 0,
    evidence: [cluster.length + "/9 planets in H" + zone.join("/") + " · " + cluster.join(", ")],
  };
}

// P8 — TRANSIT LL NEAR 7H  OR  TRANSIT 7L NEAR LAGNA
// Classical rule: Lagna lord transiting near the 7th house, or 7th lord transiting
// near the Lagna — the two axis lords cross-visit each other's domain.
// Hit rate: 59%
// ─────────────────────────────────────────────────────────────────────────────
function evalP8(input: MarriageTimingInput): { fulfilled: boolean; score: number; evidence: string[] } {
  const ev: string[] = [];
  const tLL = input.transitLagnaLord;
  const t7L = input.transitSeventhLord;

  if (!tLL && !t7L) {
    ev.push("Transit lagna lord / 7th lord positions not available — P8 cannot be evaluated");
    return { fulfilled: false, score: 0, evidence: ev };
  }

  const llH = tLL?.house ?? 0;
  const l7H = t7L?.house ?? 0;

  // Exact: LL in 7th house OR 7L in 1st house
  const llIn7H     = llH === 7;
  const l7InLagna  = l7H === 1;

  // Near: LL in H6 or H8 (adjacent to 7H) OR 7L in H12 or H2 (adjacent to lagna)
  const llNear7H    = [6, 8].includes(llH);
  const l7NearLagna = [12, 2].includes(l7H);

  if (llIn7H)     ev.push(`Transit Lagna lord in natal 7th house — LL crosses into partner's domain`);
  if (l7InLagna)  ev.push(`Transit 7th lord in natal Lagna — 7L crosses into self's domain`);
  if (llNear7H && !llIn7H)    ev.push(`Transit Lagna lord in H${llH} — adjacent to 7th house`);
  if (l7NearLagna && !l7InLagna) ev.push(`Transit 7th lord in H${l7H} — adjacent to Lagna`);

  if (!llH && !l7H) ev.push("Transit data unavailable");
  else if (!llIn7H && !l7InLagna && !llNear7H && !l7NearLagna)
    ev.push(`Transit LL H${llH||"?"}  7L H${l7H||"?"} — not in each other's axis zone this period`);

  const fulfilled = llIn7H || l7InLagna;
  const score = fulfilled ? 100 : (llNear7H || l7NearLagna) ? 55 : 0;
  return { fulfilled, score, evidence: ev };
}

// ─────────────────────────────────────────────────────────────────────────────
// O1 — ROLE OF MOON ON MARRIAGE DAY
// Classical rule: Transiting Moon on marriage day connects to H1, H7, natal Moon
// (Janma Rashi), RK axis, Karakamsha (KL), Darakaraka Navamsha (DKN), or transit LL/7L.
// ─────────────────────────────────────────────────────────────────────────────
function evalO1(input: MarriageTimingInput): { points: number; evidence: string[] } {
  const ev: string[] = [];
  const tMoon = input.transitMoon;

  if (!tMoon || !validTransit(tMoon)) {
    ev.push("Transit Moon data not provided (evaluated for exact wedding muhurat day)");
    return { points: 0, evidence: ev };
  }

  const tmS = tMoon.sign;
  const natalMoon = input.natalMoonSign ?? "";
  const rkSigns = [input.natalRahuSign, input.natalKetuSign].filter(Boolean) as string[];
  const kl = input.karakamshaSign ?? "";
  const dkn = input.darakarakaNavamsha ?? "";
  const tLLSign = input.transitLagnaLord?.sign ?? "";
  const t7LSign = input.transitSeventhLord?.sign ?? "";

  let hits = 0;
  if (tMoon.house === 1 || tMoon.house === 7) {
    hits++;
    ev.push("Transit Moon on the marriage axis in H" + tMoon.house);
  }
  if (natalMoon && tmS === natalMoon) {
    hits++;
    ev.push(`Transit Moon in ${tmS} over Janma Rashi (natal Moon) — supreme classical wedding trigger`);
  }
  if (rkSigns.includes(tmS)) {
    hits++;
    ev.push(`Transit Moon in ${tmS} aligns with natal Rahu-Ketu karmic axis`);
  }
  if (kl && tmS === kl) {
    hits++;
    ev.push(`Transit Moon in ${tmS} over Karakamsha Lagna (${kl})`);
  }
  if (dkn && tmS === dkn) {
    hits++;
    ev.push(`Transit Moon in ${tmS} over Darakaraka Navamsha sign (${dkn})`);
  }
  if ((tLLSign && tmS === tLLSign) || (t7LSign && tmS === t7LSign)) {
    hits++;
    const which = tmS === tLLSign ? "transit Lagna Lord" : "transit 7th Lord";
    ev.push(`Transit Moon in ${tmS} conjoined with ${which}`);
  }

  if (hits === 0) {
    ev.push(`Transit Moon in ${tmS} — not activating primary Janma/RK/KL/DKN/LL-7L wedding triggers`);
  }

  return { points: hits > 0 ? 1 : 0, evidence: ev };
}

// ─────────────────────────────────────────────────────────────────────────────
// O2 — SATURN ↔ DARAKARAKA (Jaimini rashi drishti)
// ─────────────────────────────────────────────────────────────────────────────
function evalO2(input: MarriageTimingInput): { points: number; evidence: string[] } {
  const ev: string[] = [];
  const dk = input.darakarakaSign ?? "";
  const positions = getTransitPositions(input.transitSaturn);
  if (!positions.length || !SIGNS.includes(dk)) return { points: 0, evidence: ["Saturn or Darakaraka unavailable"] };
  for (const pos of positions) {
    const c = signsConnect(pos.sign, dk);
    if (c.ok) {
      ev.push("Transit Saturn " + transitLabel(pos) + " ↔ Darakaraka " + dk + " · " + c.how);
      return { points: 1, evidence: ev };
    }
  }
  return { points: 0, evidence: ["Transit Saturn does not connect to Darakaraka " + dk] };
}

// ─────────────────────────────────────────────────────────────────────────────
// O3 — MD / AD LORD IN 5TH OR 11TH HOUSE OF D9
// ─────────────────────────────────────────────────────────────────────────────
function evalO3(input: MarriageTimingInput, links: ReturnType<typeof dashaLinks>): { points: number; evidence: string[] } {
  const ev: string[] = [];
  const md    = input.currentMahadasha  ?? "";
  const ad    = input.currentAntardasha ?? "";
  const mdD9H = input.d9Planets?.[md]?.house ?? input.d9MahadashaLordHouse ?? 0;
  const adD9H = input.d9Planets?.[ad]?.house ?? input.d9AntardashaLordHouse ?? 0;

  const asc = SIGNS.indexOf(input.d9LagnaSign ?? "");
  const pd = input.pratyantardasha?.lord ?? "";
  const houses = [mdD9H, adD9H, input.d9Planets?.[pd]?.house ?? input.pratyantardasha?.d9House ?? 0];
  const hits = [md, ad, pd].map((lord, index) => {
    if (!validLord(lord)) return false;
    const from = houses[index];
    const reasons: string[] = [];
    for (const h of [5, 11]) {
      if (asc >= 0 && SIGN_LORDS_MAP[SIGNS[(asc + h - 1) % 12]] === lord) reasons.push("rules H" + h);
      if (isHouse(from) && aspects(aspType(lord), from, h)) reasons.push((from === h ? "in H" : "aspects H") + h);
    }
    if (reasons.length) ev.push(["MD", "AD", "PD"][index] + " " + lord + " D9 " + reasons.join(", "));
    return reasons.length > 0;
  });
  if (!hits.some(Boolean)) return { points: 0, evidence: ["No supported D9 5/11 link"] };
  const core = links.slice(0, 2);
  const usedByP1 = !core.some(l => l.independent) && core.some(l => l.confirmed);
  const separate = hits.some((hit, index) => hit && !core.some(l => l.confirmed && l.lord === links[index].lord));
  if (usedByP1 && !separate) {
    ev.push("D9 placement already counted in P1");
    return { points: 0, evidence: ev };
  }
  return { points: 1, evidence: ev };
}

// ─────────────────────────────────────────────────────────────────────────────
// PARAMETER & OBSERVATION METADATA
// ─────────────────────────────────────────────────────────────────────────────
const PARAM_META: Record<string, { name: string; description: string }> = {
  P1_vimshottari: {
    name: "P1 — Vimshottari Dasha PAC (D1+D9)",
    description: "MD or AD connects across D1 and D9, individually or together, or two distinct MD and AD lords directly link to the D1 marriage axis. PD is supporting evidence.",
  },
  P2_chara_antardasha: {
    name: "P2 — Chara Antardasha (Jaimini)",
    description: "Current Chara Antardasha sign connects with Darakaraka (DK), DK-navamsha, Dara Pada (A7), Upapada (UL), or the sign occupied by the corresponding D1 or D9 seventh lord.",
  },
  P3_vivah_saham: {
    name: "P3 — Jupiter on Vivah Saham",
    description: "Transit Jupiter occupies or aspects Vivah Saham [= (LL_longitude + 7L_longitude) mod 360].",
  },
  P4_double_transit: {
    name: "P4 — Double Transit (Jupiter + Saturn)",
    description: "Jupiter and Saturn each reach H1, H7, a natal axis lord or Vivah Saham. Their targets can differ.",
  },
  P5_piya_milan: {
    name: "P5 — Piya Milan (Transit LL ↔ 7L)",
    description: "Transit Lagna lord and transit 7th lord meet — by conjunction, one-way or mutual aspect, or Jaimini connection.",
  },
  P6_jupiter_karaka: {
    name: "P6 — Jupiter on Venus/Mars (Karaka)",
    description: "Transit Jupiter occupies or aspects natal Venus (male) or natal Mars (female) — the gender-specific romance karaka.",
  },
  P7_sun_cluster: {
    name: "P7 — Nine-planet cluster (Lagna/7H axis)",
    description: "Four or more of nine transiting planets occupy H12, H1, H2, H6, H7 or H8 combined.",
  },
  P8_ll_near_7h: {
    name: "P8 — LL near 7H or 7L near Lagna",
    description: "LL in H7 or 7L in H1 on the selected date counts fully. Adjacent houses provide partial support only.",
  },
};

const OBS_META: Record<string, { name: string; rule: string; maxBonus: number }> = {
  O1_moon_day: {
    name: "O1 — Wedding Day Moon Transit",
    rule: "Transiting Moon on marriage day connects to H1, H7, natal Moon (Janma Rashi), RK axis, Karakamsha (KL), Darakaraka Navamsha (DKN), or transit LL/7L.",
    maxBonus: 1,
  },
  O2_saturn_dk: {
    name: "O2 — Saturn ↔ Darakaraka",
    rule: "Transit Saturn connects to Darakaraka sign by Jaimini rashi drishti — Saturn formalises spouse karaka.",
    maxBonus: 1,
  },
  O3_d9_511: {
    name: "O3 — MD/AD/PD links to D9 H5 or H11",
    rule: "MD, AD or PD lord occupies, rules or aspects D9 H5 or H11. Count at most one point.",
    maxBonus: 1,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// MAIN FUNCTION
// ─────────────────────────────────────────────────────────────────────────────
// Exploratory horizons supplied for the 150-chart review. Never promote a prior hit.
const priorLimits: Record<string, number> = {
  P3_vivah_saham: 365, P5_piya_milan: 180, P6_jupiter_karaka: 180, P8_ll_near_7h: 60,
};

export function analyzeMarriageTimingKNRao(input: MarriageTimingInput): MarriageTimingResult {
  const language = input.language ?? "hinglish";

  // ── Evaluate all 8 parameters ────────────────────────────────────────────
  const links = dashaLinks(input);
  const pdSupport = links[2].confirmed && !links.slice(0, 2).some(l => l.lord === links[2].lord);
  const evaluators: Record<string, (i: MarriageTimingInput) => { fulfilled: boolean; score: number; evidence: string[]; specificity?: number }> = {
    P1_vimshottari:     () => evalP1(links),
    P2_chara_antardasha: evalP2,
    P3_vivah_saham:     evalP3,
    P4_double_transit:  evalP4,
    P5_piya_milan:      evalP5,
    P6_jupiter_karaka:  evalP6,
    P7_sun_cluster:     evalP7,
    P8_ll_near_7h:      evalP8,
  };

  // Missing evidence stays out of the fulfilled count. Never scale a sparse
  // result up to 100 by shrinking the eight-rule denominator.
  const blockers: Record<string, string[]> = {};
  function requireInput(id: string, available: boolean, label: string) {
    if (!available) (blockers[id] ??= []).push(label);
  }
  requireInput("P1_vimshottari", validLord(input.currentMahadasha) && validLord(input.currentAntardasha), "Vimshottari MD and AD");
  requireInput("P1_vimshottari", isHouse(input.d9Planets?.[links[0].lord]?.house ?? input.d9MahadashaLordHouse) &&
    isHouse(input.d9Planets?.[links[1].lord]?.house ?? input.d9AntardashaLordHouse), "D9 dasha placements");
  requireInput("P2_chara_antardasha", SIGNS.includes(input.charaAntardashaSign ?? ""), "Chara Antardasha");
  requireInput("P2_chara_antardasha", p2Targets(input).size > 0, "Jaimini marriage axis");
  requireInput("P3_vivah_saham", SIGNS.includes(input.vivahSahamSign ?? ""), "Vivah Saham");
  for (const id of ["P3_vivah_saham", "P4_double_transit", "P6_jupiter_karaka"]) {
    requireInput(id, validTransit(input.transitJupiter), "Jupiter transit");
  }
  requireInput("P4_double_transit", validTransit(input.transitSaturn), "Saturn transit");
  for (const id of ["P5_piya_milan", "P8_ll_near_7h"]) {
    requireInput(id, validTransit(input.transitLagnaLord), "Lagna lord transit");
    requireInput(id, validTransit(input.transitSeventhLord), "7th lord transit");
  }
  if (input.gender === "male" || input.gender === "female") {
    const female = input.gender === "female";
    const sign = female ? input.natalMarsSign : input.natalVenusSign;
    requireInput("P6_jupiter_karaka", SIGNS.includes(sign ?? ""), female ? "Natal Mars" : "Natal Venus");
  } else {
    requireInput("P6_jupiter_karaka", false, "P6 gender setting");
  }
  requireInput("P7_sun_cluster", VEDIC_PLANETS.every(p => isHouse(input.transitPlanetHouses?.[p])), "Nine transit houses");
  const missingInputs = [...new Set(Object.values(blockers).flat())];
  const parameters: Record<string, TimingParameter> = {};
  for (const [id, fn] of Object.entries(evaluators)) {
    const missing = blockers[id];
    const { fulfilled, score, evidence, specificity } = missing
      ? { fulfilled: false, score: 0, evidence: missing.map(label => label + " unavailable") }
      : fn(input);
    const meta = PARAM_META[id]!;
    const limit = priorLimits[id];
    let priorHitDaysBefore: number | undefined;
    if (limit && !missing && input.recentTransits) {
      for (const t of input.recentTransits) {
        const n = t.daysBefore;
        if (!Number.isInteger(n) || n < 1 || n > limit || n >= (priorHitDaysBefore ?? Infinity)) continue;
        if (id.startsWith("P3") || id.startsWith("P6")) {
          if (!validTransit(t.transitJupiter)) continue;
        } else if (!validTransit(t.transitLagnaLord) || !validTransit(t.transitSeventhLord)) continue;
        if (fn({ ...input, transitJupiter: t.transitJupiter, transitLagnaLord: t.transitLagnaLord,
          transitSeventhLord: t.transitSeventhLord }).fulfilled) priorHitDaysBefore = n;
        if (priorHitDaysBefore === 1) break;
      }
    }
    // Heuristic tie-break for daily diagnostics only. Prior contacts earn nothing.
    const fixed = id === "P6_jupiter_karaka" ? 3 : id === "P8_ll_near_7h" ? 2 : id === "P5_piya_milan" ? 1 : undefined;
    parameters[id] = {
      specificity: fulfilled ? fixed ?? specificity ?? 0 : 0,
      ...(priorHitDaysBefore ? { priorHitDaysBefore } : {}),
      id,
      name: meta.name,
      status: missing ? "unavailable" : fulfilled ? "fulfilled" : score > 0 ? "partial" : "not_met",
      description: meta.description,
      fulfilled,
      score,
      isActive: score >= 50,   // visual: both 100 and 55 show as "active"
      evidence,
    };
  }

  // ── Binary scoring ───────────────────────────────────────────────────────
  const paramArray     = Object.values(parameters);
  const fulfilledParams = paramArray.filter(p => p.fulfilled);
  const fulfilledCount  = fulfilledParams.length;
  const timingScore     = Math.round(fulfilledCount / 8 * 100);
  const sLabel          = mkStrengthLabel(timingScore);
  const sText           = strengthText(language, timingScore);

  // ── Observations ─────────────────────────────────────────────────────────
  const o1 = evalO1(input);
  const o2 = evalO2(input);
  const o3 = evalO3(input, links);
  const bonusLayers: BonusLayer[] = [
    {
      id: "O1_moon_day",
      name: OBS_META.O1_moon_day.name,
      rule: OBS_META.O1_moon_day.rule,
      points: o1.points,
      maxBonus: OBS_META.O1_moon_day.maxBonus,
      isActive: o1.points > 0,
      evidence: o1.evidence,
    },
    {
      id: "O2_saturn_dk",
      name: OBS_META.O2_saturn_dk.name,
      rule: OBS_META.O2_saturn_dk.rule,
      points: o2.points,
      maxBonus: OBS_META.O2_saturn_dk.maxBonus,
      isActive: o2.points > 0,
      evidence: o2.evidence,
    },
    {
      id: "O3_d9_511",
      name: OBS_META.O3_d9_511.name,
      rule: OBS_META.O3_d9_511.rule,
      points: o3.points,
      maxBonus: OBS_META.O3_d9_511.maxBonus,
      isActive: o3.points > 0,
      evidence: o3.evidence,
    },
  ];
  const bonusRaw         = o1.points + o2.points + o3.points;
  const bonusScore       = Math.min(5, bonusRaw);   // max +5 nudge
  const bonusActiveCount = bonusLayers.filter(b => b.isActive).length;
  const bonusTotalCount  = bonusLayers.length;
  const adjustedScore    = clamp(Math.round(timingScore + bonusScore));

  // ── Evidence summary ─────────────────────────────────────────────────────
  const strongestEvidence = fulfilledParams
    .flatMap(p => p.evidence.slice(0, 2));

  // ── Headline ─────────────────────────────────────────────────────────────
  const headline = langText(language,
    `Marriage Timing: ${fulfilledCount}/8 √ fulfilled · ${sText} · Marriage Research Engine`,
    `विवाह टाइमिंग: ${fulfilledCount}/8 √ पूर्ण · ${sText}`,
    `Marriage Timing: ${fulfilledCount}/8 parameters fulfilled · ${sText}`,
  );

  // ── Backend narrative ─────────────────────────────────────────────────────
  const topActive = fulfilledParams.slice(0, 3).map(p => p.name).join(", ") || "none currently";
  const backendNarrative = langText(language,
    `${sText} window. ${fulfilledCount}/8 parameters fulfilled. Strongest: ${topActive}.${missingInputs.length ? " Data gap: " + missingInputs[0] + "." : ""}`,
    `${sText} विंडो। ${fulfilledCount}/8 पैरामीटर सक्रिय।`,
    `${sText} window. ${fulfilledCount}/8 parameters fulfilled. Strongest: ${topActive}.`,
  );

  // ── User narrative ────────────────────────────────────────────────────────
  const p1 = parameters.P1_vimshottari;
  const p4 = parameters.P4_double_transit;
  const p5 = parameters.P5_piya_milan;
  const userNarrative = langText(language,
    `${sText} window — ${fulfilledCount}/8 timing parameters √ fulfilled.

${p1.fulfilled ? `✦ P1 Dasha (√): ${p1.evidence[0] ?? "Active"}` : `○ P1 Dasha (×): ${p1.evidence[0] ?? "Not connected"}`}
${p4.fulfilled ? `✦ P4 Double Transit (√): ${p4.evidence[0] ?? "Active"}` : `○ P4 Double Transit (×): ${p4.evidence[0] ?? "Not met"}`}
${p5.fulfilled ? `✦ P5 Piya Milan (√): ${p5.evidence[0] ?? "Active"}` : `○ P5 Piya Milan (×): ${p5.evidence[0] ?? "Not triggered"}`}

${fulfilledCount >= 6 ? "6+ parameters fulfilled — timing threshold met. Several timing indicators overlap." : fulfilledCount >= 5 ? "5 parameters fulfilled — strong support. Watch for P4/P5 activation to cross threshold." : fulfilledCount >= 4 ? "4 parameters active — moderate support. Use monthly scan to find a stronger window." : "Fewer than 4 parameters — patience needed. Review the daily scan for changes."}

Note: This engine gives timing confidence, not fixed destiny. Combine with D1 promise, D9 quality, and practical readiness.`,
    `${sText} विंडो — ${fulfilledCount}/8 पैरामीटर पूर्ण।`,
    `${sText} window — ${fulfilledCount}/8 parameters fulfilled. ${fulfilledCount >= 6 ? "timing threshold met (6+/8)." : "Use monthly scan for stronger window."}`,
  );

  // ── Dashboard card ────────────────────────────────────────────────────────
  const context = [
    links[2].evidence,
    "Punarbu · " + (input.delay?.status ?? "unavailable"),
    ...(input.delay?.factors ?? []),
    ...(input.delay?.mitigations ?? []).map(f => "Mitigation · " + f),
  ].join("\n");
  const dashboardCard = {
    emoji: "💍",
    title: langText(language, "Marriage Window", "विवाह विंडो", "Marriage Window"),
    score: timingScore,
    strength: sText,
    activeParameters: `${fulfilledCount}/8`,
    brief: langText(language,
      `${fulfilledCount}/8 parameters √. ${fulfilledParams[0]?.name ?? "Check full analysis"}. ${sText}.`,
      `${fulfilledCount}/8 √ · ${sText}`,
      `${fulfilledCount}/8 fulfilled. ${sText}.`,
    ),
    link: "View Full Marriage Timing Analysis →",
  };

  // ── PDF section ───────────────────────────────────────────────────────────
  const pdfSection = {
    title: "💍 Marriage Timing Validator — Marriage Research Engine",
    score: timingScore,
    strength: sText,
    activeParameters: `${fulfilledCount}/8`,
    narrative: backendNarrative + "\n" + context,
    parameters: paramArray.map(p => ({
      name: p.name,
      score: p.score,
      explanation: p.description,
      status: p.status,
      evidence: p.evidence,
    })),
    interpretation: langText(language,
      `${fulfilledCount}/8 parameters fulfilled — ${sText} (${timingScore}/100). ${fulfilledCount >= 6 ? "timing threshold (6+/8) met — rule overlap." : fulfilledCount >= 4 ? "Moderate support — confirm with D1 promise and compatibility." : "Weak timing — use monthly scanner."}`,
      `${fulfilledCount}/8 पूर्ण — ${sText} (${timingScore}/100)।`,
      `${fulfilledCount}/8 fulfilled — ${sText} (${timingScore}/100). ${fulfilledCount >= 6 ? "timing threshold met." : "Use monthly scanner for stronger period."}`,
    ),
  };

  // ── Chat context ──────────────────────────────────────────────────────────
  const chatContext = `AstroLife — Marriage Timing Engine
Score: ${timingScore}/100 (${fulfilledCount}/8 fulfilled) | Strength: ${sText}
Fulfilled: ${fulfilledParams.map(p => p.id).join(", ") || "none"}
Partial: ${paramArray.filter(p => p.score === 55).map(p => p.id).join(", ") || "none"}
Missing inputs: ${missingInputs.join(", ") || "none"}
${context}
Language: ${language}
Rules: No fixed destiny. Combine with D1 promise, D9 quality, Ashtakoot, KP 2-7-11, life readiness.`;

  return {
    system: "AstroLife Marriage Timing Validator — Marriage Timing Engine v3",
    language,
    timingScore,
    pdSupport,
    activeParameterCount: fulfilledCount,
    totalParameterCount: 8,
    strengthLabel: sLabel,
    parameters,
    strongestEvidence,
    missingInputs,
    bonusLayers,
    bonusScore,
    bonusActiveCount,
    bonusTotalCount,
    adjustedScore,
    backendJson: {
      timingScore,
      activeParameterCount: fulfilledCount,
      totalParameterCount: 8,
      strengthLabel: sLabel,
      headline,
      pdSupport,
      delay: input.delay,
      pratyantardasha: input.pratyantardasha,
      missingInputs,
      narrative: backendNarrative,
      strongestEvidence,
      parameters,
      bonusLayers,
      bonusScore,
      bonusActiveCount,
      bonusTotalCount,
      adjustedScore,
    },
    userFacingNarrative: userNarrative + "\n\n" + context,
    dashboardCard,
    pdfSection,
    chatContext,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// CONDITIONAL DASHAS (Classical Research)
// Conditional Dashas apply when specific astrological conditions are met in
// the birth chart, often providing razor-sharp event timing.
// ─────────────────────────────────────────────────────────────────────────────
export interface ConditionalDashaDetection {
  dashaName: string;
  cycleYears: number;
  isApplicable: boolean;
  conditionDescription: string;
  researchRule: string;
}

export function detectConditionalDashas(chart: {
  lagnaRashi: string;
  lagnaLon?: number;
  planets: Record<string, { house: number; sign: string; lon?: number }>;
  d9LagnaSign?: string;
}): ConditionalDashaDetection[] {
  const lSign = chart.lagnaRashi;
  const lIdx = SIGNS.indexOf(lSign);
  const validLagna = lIdx >= 0;
  const lordAt = (offset: number) => validLagna ? SIGN_LORDS_MAP[SIGNS[(lIdx + offset) % 12]] : "";
  const ll = lordAt(0);
  const l7 = lordAt(6);
  const l10 = lordAt(9);

  const llHouse = chart.planets[ll]?.house ?? 0;
  const l7House = chart.planets[l7]?.house ?? 0;
  const l10House = chart.planets[l10]?.house ?? 0;
  const sunHouse = chart.planets.Sun?.house ?? 0;

  // Prefer a computed D9. Only the Hora/Paksha rule also needs both luminaries.
  const lagnaLon = chart.lagnaLon;
  const sunLon = chart.planets.Sun?.lon;
  const moonLon = chart.planets.Moon?.lon;
  const hasLagnaLon = validLagna && Number.isFinite(lagnaLon);
  const d9Lagna = hasLagnaLon ? SIGNS[navamshaIndex(lagnaLon!)]
    : validLagna && SIGNS.includes(chart.d9LagnaSign ?? "") ? chart.d9LagnaSign : undefined;
  const hasShod = hasLagnaLon && Number.isFinite(sunLon) && Number.isFinite(moonLon);
  const firstHalf = hasShod && ((lagnaLon! % 30) + 30) % 30 < 15;
  const horaLord = firstHalf === (lIdx % 2 === 0) ? "Sun" : "Moon";
  const isKrishnaPaksha = hasShod && ((moonLon! - sunLon!) % 360 + 360) % 360 >= 180;

  // 1. Dwisaptati Sama (72 years)
  // LL in 7H OR 7L in Lagna OR (LL in Lagna && 7L in 7H)
  const dwisaptatiMet = (llHouse === 7) || (l7House === 1) || (llHouse === 1 && l7House === 7);

  // 2. Chatursheeti Sama (84 years)
  // 10th Lord in 10th House
  const chatursheetiMet = (l10House === 10);

  // 3. Dwadashottari (112 years)
  // D9 Lagna = Taurus or Libra
  const dwadashottariMet = (d9Lagna === "Taurus" || d9Lagna === "Libra");

  // 4. Shodashottari (116 years)
  // Moon hora in Krishna Paksha OR Sun hora in Shukla Paksha
  const shodashottariMet = hasShod && ((horaLord === "Moon") === isKrishnaPaksha);

  // 5. Shasti Hayani (60 years)
  // Sun in Lagna (1st house)
  const shastiHayaniMet = (sunHouse === 1);

  // 6. Shatabdika (100 years)
  // Vargottama Lagna
  const shatabdikaMet = (lSign === d9Lagna);

  const conditions = [
    {
      dashaName: "Dwisaptati Sama Dasha (72 yrs)",
      cycleYears: 72,
      isApplicable: dwisaptatiMet,
      conditionDescription: `Lagna Lord (${ll} in H${llHouse}) in 7H or 7th Lord (${l7} in H${l7House}) in Lagna`,
      researchRule: "Classical Research: Applied to charts where LL is in 7H or 7L in 1H. Check 2H/2L, 7H/7L in D1 & D9.",
    },
    {
      dashaName: "Chatursheeti Sama Dasha (84 yrs)",
      cycleYears: 84,
      isApplicable: chatursheetiMet,
      conditionDescription: `10th Lord (${l10} in H${l10House}) placed in 10th House`,
      researchRule: "Classical Research: Applied when 10L sits in 10H. Marriage timing triggers through 4H/4L & 7H/7L in D1, and 1H/7H/5H/11H in D9.",
    },
    {
      dashaName: "Dwadashottari Dasha (112 yrs)",
      cycleYears: 112,
      isApplicable: dwadashottariMet,
      conditionDescription: !d9Lagna ? "D9 Lagna unavailable" : `Navamsha (D9) Lagna is Taurus or Libra (${d9Lagna})`,
      researchRule: "Applicable when Navamsha Lagna is ruled by Venus (Taurus or Libra).",
    },
    {
      dashaName: "Shodashottari Dasha (116 yrs)",
      cycleYears: 116,
      isApplicable: shodashottariMet,
      conditionDescription: !hasShod ? "Longitude data unavailable for Lagna, Sun or Moon" : `Lagna in ${horaLord} Hora during ${isKrishnaPaksha ? "Krishna" : "Shukla"} Paksha`,
      researchRule: "Applicable in Moon hora (dark fortnight) or Sun hora (bright fortnight). Tested across ~50% of eligible charts.",
    },
    {
      dashaName: "Shasti Hayani Dasha (60 yrs)",
      cycleYears: 60,
      isApplicable: shastiHayaniMet,
      conditionDescription: `Sun placed in 1st House (Lagna in H${sunHouse})`,
      researchRule: "Applicable when Sun occupies the natal ascendant. 2H and 10H of divisional charts produce the marriage event.",
    },
    {
      dashaName: "Shatabdika Dasha (100 yrs)",
      cycleYears: 100,
      isApplicable: shatabdikaMet,
      conditionDescription: !d9Lagna ? "D9 Lagna unavailable" : `Vargottama Lagna (D1 ${lSign} === D9 ${d9Lagna})`,
      researchRule: "Applicable when natal Lagna is Vargottama.",
    },
  ];
  return validLagna ? conditions : conditions.map(condition => ({
    ...condition, isApplicable: false, conditionDescription: "Lagna sign unavailable",
  }));
}

// Recheck only the expandable transit rules at the actual occupied signs.
export function directTransitCount(input: MarriageTimingInput, params: Record<string, TimingParameter>) {
  const actual = <T extends { lon?: number; retrograde?: boolean }>(p?: T) =>
    p && { ...p, lon: undefined, retrograde: false };
  const i = { ...input, recentTransits: undefined, transitJupiter:actual(input.transitJupiter),
    transitSaturn:actual(input.transitSaturn), transitLagnaLord:actual(input.transitLagnaLord),
    transitSeventhLord:actual(input.transitSeventhLord) };
  const checks: Record<string,(input:MarriageTimingInput) => { fulfilled:boolean }> = {
    P3_vivah_saham:evalP3, P4_double_transit:evalP4, P5_piya_milan:evalP5, P6_jupiter_karaka:evalP6,
  };
  return Object.values(params).filter(p => p.fulfilled && (checks[p.id]?.(i).fulfilled ?? true)).length;
}
