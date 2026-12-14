import { monthDay, rankMarriageMonths, type MonthDay } from "./marriage-months";
import {
  computePlanets, getJD, getMahadashaFullStart, RASHIS, retrogradeFromPositions, type ChartData,
} from "./calculations";
import { detectPunarbuYoga } from "./marriage-intelligence";
import { runKPEngine } from "./kp";
import { navamshaIndex, resolveMarriageGender } from "./marriage-inputs";
import {
  getAntardashas, getPratyantardashas, resolveUniqueDashaPeriod,
  VIMSHOTTARI_ORDER, type DashaPeriod,
} from "./dasha";
import { analyzeMarriageTimingKNRao, type MarriageTimingInput, type TimingParameter, type BonusLayer } from "./marriage-timing-kn-rao";
import { buildJaiminiChart, calculateCharaDashaAD, type CharaDashaPeriod } from "./jaimini";

// ── Constants ─────────────────────────────────────────────────
const SIGNS: readonly string[] = RASHIS;
const SIGN_LORDS: Record<string, string> = {
  Aries:"Mars", Taurus:"Venus", Gemini:"Mercury", Cancer:"Moon",
  Leo:"Sun",   Virgo:"Mercury", Libra:"Venus",   Scorpio:"Mars",
  Sagittarius:"Jupiter", Capricorn:"Saturn", Aquarius:"Saturn", Pisces:"Jupiter",
};

// ── Helpers ────────────────────────────────────────────────────
function houseFrom(baseSign: string, targetSign: string): number {
  const b = SIGNS.indexOf(baseSign), t = SIGNS.indexOf(targetSign);
  if (b < 0 || t < 0) return 0;
  return ((t - b + 12) % 12) + 1;
}

// Cache only geocentric ephemeris values, never natal data. Adjacent noons
// share midnight observations for the retrograde calculation.
const positions = new Map<number, Record<string, number>>();
function positionsAt(jd: number) {
  const cached = positions.get(jd);
  if (cached) return cached;
  const value = computePlanets(jd);
  if (positions.size >= 1024) positions.delete(positions.keys().next().value!);
  positions.set(jd, value);
  return value;
}

function transitSign(lon: number) {
  return SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)] ?? "";
}

export function vivahSahamSignFor(lagnaLord?: number, seventhLord?: number): string | undefined {
  if (typeof lagnaLord !== "number" || typeof seventhLord !== "number" ||
      !Number.isFinite(lagnaLord) || !Number.isFinite(seventhLord)) return undefined;
  return transitSign(lagnaLord + seventhLord) || undefined;
}

function localTime(instant: Date, offset: number) {
  if (!Number.isFinite(offset) || offset < -12 || offset > 14) throw new RangeError("Invalid chart time zone");
  return new Date(instant.getTime() + offset * 3600000);
}

export function resolveMarriageDashas(chart: ChartData, targetDate: Date) {
  const at = targetDate.getTime();
  const entry = resolveUniqueDashaPeriod(chart.dashas ?? [], at);
  const lord = VIMSHOTTARI_ORDER.find(name => name === entry?.planet);
  if (!entry || !lord) return { mahadasha: "Unavailable", antardasha: "Unavailable" };
  // Preserve both the visible birth balance and the original MD start for nested divisions.
  const startDate = new Date(entry.start);
  const endDate = new Date(entry.end);
  const md: DashaPeriod = {
    lord, level: "mahadasha", startDate, endDate, isActive: true,
    fullStartMs: getMahadashaFullStart(entry), fullEndMs: endDate.getTime(),
    durationDays: (endDate.getTime() - startDate.getTime()) / 86400000,
    progressPercent: 100 * (at - startDate.getTime()) / (endDate.getTime() - startDate.getTime()),
    daysRemaining: Math.ceil((endDate.getTime() - at) / 86400000),
  };
  const ad = resolveUniqueDashaPeriod(getAntardashas(md, at), at);
  const pd = ad && resolveUniqueDashaPeriod(getPratyantardashas(ad, md, at), at);
  return {
    mahadasha: lord, antardasha: ad?.lord ?? "Unavailable",
    pratyantardasha: pd && {
      lord: pd.lord, start: pd.startDate.toISOString(), end: pd.endDate.toISOString(),
    },
  };
}

function delayIndicators(chart: ChartData): MarriageTimingInput["delay"] {
  if (["Moon", "Saturn", "Jupiter", "Venus"].some(name => {
    const p = chart.planets[name];
    return !Number.isFinite(p?.lon) || !Number.isInteger(p.house) || p.house < 1 || p.house > 12;
  })) return undefined;
  try {
    const yoga = detectPunarbuYoga(chart, runKPEngine(chart));
    return {
      status: !yoga.detected ? "clear" : yoga.isCancelled ? "mitigated" : "active",
      factors: [...new Set(yoga.conditions)],
      mitigations: yoga.detected ? [...new Set(yoga.cancellationFactors)] : [],
    };
  } catch {
    return undefined;
  }
}

// ── Output Type ───────────────────────────────────────────────
export interface MonthlyMarriageWindow {
  month: string;            // "June 2026"
  date: string;             // Local calendar day of the selected sample
  sampledAt: string;        // Exact UTC instant for replay
  monthIndex: number;       // 0–8
  mahadasha: string;
  antardasha: string;
  pratyantardasha?: MarriageTimingInput["pratyantardasha"];
  pdSupport: boolean;
  transitSaturnSign: string;
  transitSaturnHouse: number;
  transitJupiterSign: string;
  transitJupiterHouse: number;
  score: number;            // 0–100 (core)
  adjustedScore: number;    // core + bonus nudge (capped 100)
  bonusActiveCount: number;
  strengthLabel: string;    // "strong_window" etc.
  activeParameterCount: number;
  activeParams: string[];
  missingInputs: string[];
  partialParameterCount: number;
  parameters: TimingParameter[];   // full P1–P8 breakdown for this sample
  bonusLayers: BonusLayer[];       // full bonus layers for this sample
  bonusScore: number;
  keyFactor: string;
  verdict: "weak" | "possible" | "moderate" | "strong" | "very_strong";
  isBest: boolean;
  canRank: boolean;
  scoreTrend: "up" | "down" | "stable";
  antardashaChanged: boolean;
  jupiterSignChanged: boolean;
}

export interface MarriageDateRange {
  start: string;
  end: string; // inclusive, chart-local
  peak: MonthlyMarriageWindow;
}

export interface MarriageTransition {
  date: string;
  kind: "Mahadasha" | "Antardasha" | "Pratyantardasha" | "Jupiter" | "Saturn" | "Venus" | "Mars";
  from: string;
  to: string;
}

export function formatMarriageRange(range: MarriageDateRange): string {
  return range.start === range.end ? range.start : range.start + " – " + range.end;
}

export interface MarriageWindowScanResult {
  monthSamples: MonthDay[];
  monthly: ReturnType<typeof rankMarriageMonths>;
  startDate: string;
  endDate: string;
  daysScanned: number;
  daysRanked: number;
  ranges: MarriageDateRange[];
  bestRange: MarriageDateRange | null;
  transitions: MarriageTransition[];
  // Best eligible daily sample per calendar month. Keep a gap visible if none qualify.
  windows: MonthlyMarriageWindow[];
  bestWindow: MonthlyMarriageWindow | null;
  peakScore: number;
  lowestScore: number;
  averageScore: number;
  // Summary signals
  jupiterSignChangeMonths: string[];
  antardashaChangeMonths: string[];
  dailyDiagnostic: string;
  strongestMonth: string;
  overallOutlook: string;
}

// ── Dignity helper ─────────────────────────────────────────────
const EXALT_S: Record<string,string> = { Sun:"Aries",Moon:"Taurus",Mars:"Capricorn",Mercury:"Virgo",Jupiter:"Cancer",Venus:"Pisces",Saturn:"Libra",Rahu:"Taurus",Ketu:"Scorpio" };
const DEBIT_S: Record<string,string> = { Sun:"Libra",Moon:"Scorpio",Mars:"Cancer",Mercury:"Pisces",Jupiter:"Capricorn",Venus:"Virgo",Saturn:"Aries" };
const OWN_S:   Record<string,string[]> = { Sun:["Leo"],Moon:["Cancer"],Mars:["Aries","Scorpio"],Mercury:["Gemini","Virgo"],Jupiter:["Sagittarius","Pisces"],Venus:["Taurus","Libra"],Saturn:["Capricorn","Aquarius"] };
function dignityOf(p: string, sign: string): string {
  if (EXALT_S[p]===sign) return "Exalted";
  if (DEBIT_S[p]===sign) return "Debilitated";
  if (OWN_S[p]?.includes(sign)) return "Own";
  return "—";
}

// Compute natal values once. Both the dashboard and the scan resolve all time-sensitive
// inputs for the same instant, using the chart's UTC offset rather than the host zone.
export function createMarriageTimingBuilder(
  chart: ChartData,
  gender: MarriageTimingInput["gender"] | null = resolveMarriageGender(chart.gender),
) {
  // ── Static natal data (computed once) ─────────────────────
  const d1LagnaSign = chart.lagnaRashi;
  if (!SIGNS.includes(d1LagnaSign) || SIGNS[chart.lagnaNum] !== d1LagnaSign || !Number.isFinite(chart.lagnaLon)) {
    throw new RangeError("Marriage timing requires a valid ascendant and longitude.");
  }
  const signAtHouse = (house: number) => SIGNS[(SIGNS.indexOf(d1LagnaSign) + house - 1) % 12];
  const lagnaLord = SIGN_LORDS[d1LagnaSign];
  const h7Sign = signAtHouse(7);
  const d1SeventhLord = SIGN_LORDS[h7Sign];
  const d9LagnaNum = navamshaIndex(chart.lagnaLon);
  const d9LagnaSign = SIGNS[d9LagnaNum];
  const d9SeventhSign = SIGNS[(d9LagnaNum + 6) % 12];
  const d9SeventhLord = SIGN_LORDS[d9SeventhSign];

  // Use the same pada boundaries as the natal engine, including for older saved charts.
  const navamshaOf = (name: string) => {
    const lon = chart.planets[name]?.lon;
    return Number.isFinite(lon) ? SIGNS[navamshaIndex(lon)] : "";
  };

  // D9 Venus & Jupiter (static)
  const venusD9Sign   = navamshaOf("Venus");
  const jupiterD9Sign = navamshaOf("Jupiter");
  const venusD9House   = venusD9Sign   ? houseFrom(d9LagnaSign, venusD9Sign)   : 0;
  const jupiterD9House = jupiterD9Sign ? houseFrom(d9LagnaSign, jupiterD9Sign) : 0;
  const d9Venus   = { house: venusD9House,   sign: venusD9Sign,   dignity: venusD9Sign   ? dignityOf("Venus",   venusD9Sign)   : "—" };
  const d9Jupiter = { house: jupiterD9House, sign: jupiterD9Sign, dignity: jupiterD9Sign ? dignityOf("Jupiter", jupiterD9Sign) : "—" };

  // Natal Venus / Jupiter reference (static)
  const natalVenusSign    = chart.planets.Venus?.sign    ?? "";
  const natalVenusHouse   = chart.planets.Venus?.house   ?? 0;
  const natalJupiterSign  = chart.planets.Jupiter?.sign  ?? "";
  const natalJupiterHouse = chart.planets.Jupiter?.house ?? 0;

  // D1 Venus/Jupiter dignity (natal)
  const d1Venus   = chart.planets.Venus   ? { house: chart.planets.Venus.house,   sign: chart.planets.Venus.sign,   dignity: chart.planets.Venus.dignity }   : undefined;
  const d1Jupiter = chart.planets.Jupiter ? { house: chart.planets.Jupiter.house, sign: chart.planets.Jupiter.sign, dignity: chart.planets.Jupiter.dignity } : undefined;

  // Natal Moon (Chandra Lagna rules)
  const natalMoonSign  = chart.planets.Moon?.sign  ?? "";
  const natalMoonHouse = chart.planets.Moon?.house ?? 0;

  // D1 dasha-link helpers (for P1)
  const d1SecondLord = SIGN_LORDS[signAtHouse(2)];
  const d1EleventhLord = SIGN_LORDS[signAtHouse(11)];
  const planetsInSeventh = Object.entries(chart.planets)
    .filter(([, p]) => p?.house === 7)
    .map(([name]) => name);

  // Full natal placements (for P1 connection web: aspect/conjunction/nakshatra)
  const d9Planets: NonNullable<MarriageTimingInput["d9Planets"]> = {};
  const natalPlanets: Record<string, { house: number; sign: string; nakshatraLord: string }> = {};
  for (const [name, p] of Object.entries(chart.planets)) {
    const sign = navamshaOf(name);
    if (sign) d9Planets[name] = { sign, house: houseFrom(d9LagnaSign, sign) };
    if (p) natalPlanets[name] = { house: p.house, sign: p.sign, nakshatraLord: p.nakshatraLord };
  }

  // ── Jaimini / bonus layer inputs — static natal points + full Chara Dasha timeline ──
  let darakarakaSign = "", darakarakaNavamsha = "";
  let daraPadaSign = "", upapadaSign = "", upapadaLord = "", karakamshaSign = "";
  let charaPeriods: CharaDashaPeriod[] = [];
  try {
    const jai = buildJaiminiChart(chart);
    charaPeriods = jai.charaDasha ?? [];
    const dk = jai.karakas.find(k => k.role === "DK");
    if (dk) {
      darakarakaSign     = dk.sign;
      darakarakaNavamsha = navamshaOf(dk.planet);
    }
    const ak = jai.karakas.find(k => k.role === "AK");
    if (ak) {
      karakamshaSign = navamshaOf(ak.planet);
    }
    daraPadaSign = jai.arudhas.find(a => a.house === 7)?.sign  ?? "";
    upapadaSign  = jai.arudhas.find(a => a.house === 12)?.sign ?? "";
    upapadaLord  = upapadaSign ? (SIGN_LORDS[upapadaSign] ?? "") : "";
  } catch { /* jaimini inputs stay empty → engine marks them unavailable */ }

  // 7th lord nakshatra dispositor
  const seventhLordNakshatraLord = chart.planets[d1SeventhLord]?.nakshatraLord ?? "";

  // Natal Mars (for P6 female)
  const natalMarsSign  = chart.planets.Mars?.sign  ?? "";
  const natalMarsHouse = chart.planets.Mars?.house ?? 0;

  // A zero longitude is valid. Both operands must be present.
  const ll = chart.planets[lagnaLord]?.lon;
  const sl = chart.planets[d1SeventhLord]?.lon;
  const vivahSahamSign = vivahSahamSignFor(ll, sl);

  const delay = delayIndicators(chart);
  return (targetDate: Date): MarriageTimingInput => {
    const local = localTime(targetDate, chart.tz).toISOString();
    const date = local.slice(0, 10);
    const time = local.slice(11, 19);
    const { mahadasha, antardasha, pratyantardasha } = resolveMarriageDashas(chart, targetDate);
    let charaDashaSign = "", charaAntardashaSign = "";
    if (charaPeriods.length > 0) {
      const targetMs = targetDate.getTime();
      const charaMD = charaPeriods.find(
        (p) => targetMs >= new Date(p.startDate).getTime() && targetMs < new Date(p.endDate).getTime()
      );
      if (charaMD) {
        charaDashaSign = charaMD.sign;
        const adList = calculateCharaDashaAD(charaMD);
        const charaAD = adList.find(
          (a) => targetMs >= new Date(a.startDate).getTime() && targetMs < new Date(a.endDate).getTime()
        );
        charaAntardashaSign = charaAD?.adSign ?? "";
      }
    }

    // Planetary transits need no new natal chart, houses, KP cusps or dasha tree.
    let transits: Partial<MarriageTimingInput> = {};
    try {
      const jd = getJD(date, time, chart.tz);
      const planets = positionsAt(jd);
      const retro = retrogradeFromPositions(positionsAt(jd - 0.5), positionsAt(jd + 0.5));
      const placement = (name: string) => {
        const lon = planets[name];
        const sign = transitSign(lon);
        if (!sign) return undefined;
        return { sign, house: houseFrom(d1LagnaSign, sign), lon, retrograde: retro[name] };
      };
      const houses: Record<string, number> = {};
      for (const name of Object.keys(planets)) {
        const pos = placement(name);
        if (pos) houses[name] = pos.house;
      }
      transits = {
        transitSaturn: placement("Saturn"), transitJupiter: placement("Jupiter"),
        transitVenus: placement("Venus"), transitMoon: placement("Moon"),
        transitLagnaLord: placement(lagnaLord), transitSeventhLord: placement(d1SeventhLord),
        transitPlanetHouses: houses,
      };
    } catch { /* Timing rules report unavailable transit inputs. */ }

    // D9 positions of current dasha lords (static — navamsha doesn't change)
    const pdHouse = pratyantardasha && d9Planets[pratyantardasha.lord]?.house;
    const mdLordD9Sign = d9Planets[mahadasha]?.sign ?? "";
    const adLordD9Sign = d9Planets[antardasha]?.sign ?? "";
    const mdLordD9House = d9Planets[mahadasha]?.house;
    const adLordD9House = d9Planets[antardasha]?.house;
    const mdVargottama = mdLordD9Sign !== "" && (chart.planets[mahadasha]?.sign === mdLordD9Sign);
    const adVargottama = adLordD9Sign !== "" && (chart.planets[antardasha]?.sign === adLordD9Sign);

    // Build full timing input
    return {
      language: "hinglish",
      d1LagnaSign,
      d1LagnaLord: lagnaLord,
      d1Seventh: h7Sign,
      d1SeventhLord,
      d1Venus,
      d1Jupiter,
      d9LagnaSign,
      d9Seventh: d9SeventhSign,
      d9SeventhLord,
      d9Venus,
      d9Jupiter,
      d9MahadashaLordHouse:    mdLordD9House,
      d9AntardashaLordHouse:   adLordD9House,
      d9MahadashaLordDignity:  mdLordD9Sign ? dignityOf(mahadasha,  mdLordD9Sign) : "—",
      d9AntardashaLordDignity: adLordD9Sign ? dignityOf(antardasha, adLordD9Sign) : "—",
      mahadashaVargottama:  mdVargottama,
      antardashaVargottama: adVargottama,
      delay,
      pratyantardasha: pratyantardasha && pdHouse ? { ...pratyantardasha, d9House: pdHouse } : undefined,
      currentMahadasha:  mahadasha,
      currentAntardasha: antardasha,
      ...transits,
      natalAscendant:    d1LagnaSign,
      natalSeventhSign:  h7Sign,
      natalVenusSign,
      natalVenusHouse,
      natalMarsSign,
      natalMarsHouse,
      natalJupiterSign,
      natalJupiterHouse,
      natalMoonSign,
      natalMoonHouse,
      natalRahuSign:     chart.planets.Rahu?.sign,
      natalKetuSign:     chart.planets.Ketu?.sign,
      karakamshaSign,
      d1SecondLord,
      d1EleventhLord,
      planetsInSeventh,
      natalPlanets,
      d9Planets,
      // Jaimini inputs (P2, O2)
      charaAntardashaSign,
      charaDashaSign,
      darakarakaSign,
      darakarakaNavamsha,
      daraPadaSign,
      upapadaSign,
      upapadaLord,
      vivahSahamSign,
      seventhLordNakshatraLord,
      gender: gender ?? undefined,
    };
  };
}

// Helper to safely extract raw evidence lines whether evidence is string[] or a wrapped scanner object
function specificityScore(w: MonthlyMarriageWindow): number {
  return w.parameters.reduce((sum, p) => sum + (p.fulfilled ? p.specificity ?? 0 : 0), 0);
}

// Numeric comparator (safe for both Array.sort and pairwise comparisons)
function compareWindowsDesc(a: MonthlyMarriageWindow, b: MonthlyMarriageWindow): number {
  return (
    b.score - a.score ||
    specificityScore(b) - specificityScore(a) ||
    b.adjustedScore - a.adjustedScore ||
    Number(b.pdSupport) - Number(a.pdSupport)
  );
}

// Prefer core evidence, then Layer 2 specificity, bonus, and PD support. Keep the earliest exact tie.
function stronger(a: MonthlyMarriageWindow, b: MonthlyMarriageWindow): boolean {
  return compareWindowsDesc(a, b) < 0;
}

const trackedPlanets = ["Jupiter", "Saturn", "Venus", "Mars"] as const;
type Signals = Partial<Record<MarriageTransition["kind"], string>>;
function signals(input: MarriageTimingInput, lagna: number): Signals {
  const values: Signals = {
    Mahadasha: input.currentMahadasha, Antardasha: input.currentAntardasha,
    Pratyantardasha: input.pratyantardasha?.lord,
  };
  for (const name of trackedPlanets) {
    const house = input.transitPlanetHouses?.[name];
    if (house) values[name] = SIGNS[(lagna + house - 1) % 12];
  }
  return values;
}

// Boundary checks need only signs and lords, without retrograde or scoring inputs.
function boundarySignals(chart: ChartData, at: Date): Signals {
  const dasha = resolveMarriageDashas(chart, at);
  const result: Signals = {
    Mahadasha: dasha.mahadasha, Antardasha: dasha.antardasha,
    Pratyantardasha: dasha.pratyantardasha?.lord,
  };
  const local = localTime(at, chart.tz).toISOString();
  try {
    const planets = positionsAt(getJD(local.slice(0, 10), local.slice(11, 19), chart.tz));
    for (const name of trackedPlanets) result[name] = transitSign(planets[name]);
  } catch { /* An unavailable sign is not a transition. */ }
  return result;
}

const DAY = 86400000;
function* scanDays(
  chart: ChartData, gender: MarriageTimingInput["gender"] | null, asOf: Date, monthsToScan: number,
): Generator<void, MarriageWindowScanResult, void> {
  if (!Number.isInteger(monthsToScan) || monthsToScan < 1 || monthsToScan > 36) throw new RangeError("Expected 1–36 months");
  const buildInput = createMarriageTimingBuilder(chart, gender);
  const now = localTime(asOf, chart.tz);
  const startDate = now.toISOString().slice(0, 10);
  const offset = chart.tz * 3600000;
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const stop = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + monthsToScan, 1);
  const endDate = new Date(stop - DAY).toISOString().slice(0, 10);
  const month = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
  const windows: MonthlyMarriageWindow[] = [];
  const monthSamples: MonthDay[] = [];
  const ranges: MarriageDateRange[] = [];
  const transitions: MarriageTransition[] = [];
  let daysRanked = 0, total = 0, lowest = Infinity;
  let lastKey = "";
  let previous = boundarySignals(chart, asOf);

  // A change between consecutive noons can belong to either calendar date.
  // Resolve only changed intervals at the intervening local day boundary.
  function observe(current: Signals, day: number) {
    let boundary: Signals | undefined;
    for (const kind of Object.keys(current) as MarriageTransition["kind"][]) {
      const from = previous[kind], to = current[kind];
      if (!from || !to || from === "Unavailable" || to === "Unavailable" || from === to) continue;
      let eventDay = day;
      if (day > start) {
        boundary ??= boundarySignals(chart, new Date(day - offset - 1));
        if (boundary[kind] === to) eventDay -= DAY;
        else if (boundary[kind] !== from) continue;
      }
      transitions.push({ kind, date: new Date(eventDay).toISOString().slice(0, 10), from, to });
    }
    previous = current;
  }

  // Retain only the latest exact contact per rule. Targets and P6 setting
  // are fixed for this chart. Warm-up days never enter rankings or ranges.
  const lastHits = new Map<string, { day: number; snapshot: Pick<MarriageTimingInput,
    "transitJupiter" | "transitLagnaLord" | "transitSeventhLord"> }>();
  function remember(day: number, input: MarriageTimingInput, params: Record<string, TimingParameter>) {
    const { transitJupiter, transitLagnaLord, transitSeventhLord } = input;
    for (const rule of Object.values(params)) {
      if (rule.fulfilled && /^P[3568]_/.test(rule.id)) {
        lastHits.set(rule.id, { day, snapshot: { transitJupiter, transitLagnaLord, transitSeventhLord } });
      }
    }
  }
  for (let day = start - 180 * DAY; day < start; day += DAY) {
    const input = buildInput(new Date(day + DAY / 2 - offset));
    remember(day, input, analyzeMarriageTimingKNRao(input).parameters);
    yield;
  }
  for (let day = start; day < stop; day += DAY) {
    const local = new Date(day);
    const date = local.toISOString().slice(0, 10);
    const targetDate = new Date(Math.max(asOf.getTime(), day + DAY / 2 - offset));
    const i = (local.getUTCFullYear() - now.getUTCFullYear()) * 12 + local.getUTCMonth() - now.getUTCMonth();
    const monthName = windows[i]?.month ?? month.format(local);
    const input = buildInput(targetDate);
    const current = signals(input, chart.lagnaNum);
    observe(current, day);
    const mahadasha = input.currentMahadasha ?? "Unavailable";
    const antardasha = input.currentAntardasha ?? "Unavailable";
    const saturnSign = input.transitSaturn?.sign ?? "";
    const jupiterSign = input.transitJupiter?.sign ?? "";
    const saturnHouse = input.transitSaturn?.house ?? 0;
    const jupiterHouse = input.transitJupiter?.house ?? 0;
    input.recentTransits = Array.from(lastHits.values(), ({day: prior, snapshot}) =>
      ({ ...snapshot, daysBefore: (day - prior) / DAY }));
    const result = analyzeMarriageTimingKNRao(input);
    remember(day, input, result.parameters);
    const activeParam = Object.values(result.parameters).filter(p => p.fulfilled);

    // Thresholds calibrated to binary count/8 × 100 scoring
    // 6/8=75, 5/8=63, 4/8=50, 3/8=38 → align with classical research
    let verdict: MonthlyMarriageWindow["verdict"] = "weak";
    if      (result.timingScore >= 75) verdict = "very_strong";
    else if (result.timingScore >= 63) verdict = "strong";
    else if (result.timingScore >= 50) verdict = "moderate";
    else if (result.timingScore >= 38) verdict = "possible";

    const sample: MonthlyMarriageWindow = {
      sampledAt: targetDate.toISOString(),
      month: monthName,
      date,
      monthIndex: i,
      pratyantardasha: input.pratyantardasha,
      pdSupport: result.pdSupport,
      mahadasha,
      antardasha,
      transitSaturnSign:  saturnSign,
      transitSaturnHouse: saturnHouse,
      transitJupiterSign:  jupiterSign,
      transitJupiterHouse: jupiterHouse,
      score: result.timingScore,
      adjustedScore: result.adjustedScore,
      bonusActiveCount: result.bonusActiveCount,
      strengthLabel: result.strengthLabel,
      activeParameterCount: result.activeParameterCount,
      partialParameterCount: Object.values(result.parameters).filter(p => !p.fulfilled && p.isActive).length,
      missingInputs: result.missingInputs,
      activeParams: activeParam.map(p => p.name),
      parameters: Object.values(result.parameters),
      bonusLayers: result.bonusLayers,
      bonusScore: result.bonusScore,
      keyFactor: activeParam[0]?.name ?? [mahadasha, antardasha].join(" / "),
      verdict,
      isBest: false,
      canRank: result.parameters.P1_vimshottari.status !== "unavailable" &&
        result.parameters.P4_double_transit.status !== "unavailable" &&
        result.parameters.P5_piya_milan.status !== "unavailable" &&
        result.parameters.P7_sun_cluster.status !== "unavailable",
      scoreTrend: "stable",
      antardashaChanged: false,
      jupiterSignChanged: false,
    };
    const prior = windows[i];
    if (!prior || (sample.canRank && (!prior.canRank || stronger(sample, prior)))) windows[i] = sample;
    if (sample.canRank) {
      monthSamples.push(monthDay(date,chart,input,result));
      daysRanked++;
      total += sample.score;
      lowest = Math.min(lowest, sample.score);
      // Keep the same core evidence and dasha/transit regime together, even across month ends.
      const key = JSON.stringify([current, sample.score, activeParam.map(p => p.id)]);
      const range = ranges[ranges.length - 1];
      if (range && lastKey === key) {
        range.end = date;
        if (stronger(sample, range.peak)) range.peak = sample;
      } else {
        ranges.push({ start: date, end: date, peak: sample });
      }
      lastKey = key;
    } else {
      lastKey = "";
    }
    yield;
  }
  observe(boundarySignals(chart, new Date(stop - offset - 1)), stop - DAY);
  transitions.sort((a, b) => a.date.localeCompare(b.date));
  for (const w of windows) {
    const prior = windows[w.monthIndex - 1];
    if (prior?.canRank && w.canRank && w.score !== prior.score) {
      w.scoreTrend = w.score > prior.score ? "up" : "down";
    }
  }
  // The month flags are also read from range peaks in the readiness planner.
  for (const w of new Set([...windows, ...ranges.map(r => r.peak)])) {
    const events = transitions.filter(t => t.date.slice(0, 7) === w.date.slice(0, 7));
    w.antardashaChanged = events.some(t => t.kind === "Antardasha");
    w.jupiterSignChanged = events.some(t => t.kind === "Jupiter");
  }
  const bestRange = ranges.reduce<MarriageDateRange | null>((best, r) =>
    !best || stronger(r.peak, best.peak) ? r : best, null);
  const bestWindow = bestRange?.peak ?? null;
  if (bestWindow) bestWindow.isBest = true;
  const peakScore = bestWindow?.score ?? 0;
  const monthly = rankMarriageMonths(monthSamples);
  const dailyDiagnostic = bestRange
    ? "Highest core score " + peakScore + "/100 · " + formatMarriageRange(bestRange) + "."
    : "Insufficient transit or dasha data to rank dates.";
  return {
    monthSamples, monthly, dailyDiagnostic,
    startDate, endDate, daysScanned: (stop - start) / DAY, daysRanked,
    ranges, bestRange, transitions, windows, bestWindow, peakScore,
    lowestScore: daysRanked ? lowest : 0,
    averageScore: daysRanked ? Math.round(total / daysRanked) : 0,
    jupiterSignChangeMonths: windows.filter(w => w.jupiterSignChanged).map(w => w.month),
    antardashaChangeMonths: windows.filter(w => w.antardashaChanged).map(w => w.month),
    strongestMonth: monthly.ranked[0]?.month ?? "",
    overallOutlook: monthly.ranked[0] ? "Leading month · " + monthly.ranked[0].month : "No qualifying full month.",
  };
}

export function scanMarriageWindows(
  chart: ChartData,
  gender: MarriageTimingInput["gender"] | null = resolveMarriageGender(chart.gender),
  asOf = new Date(), monthsToScan = 9,
): MarriageWindowScanResult {
  const iterator = scanDays(chart, gender, asOf, monthsToScan);
  let step = iterator.next();
  while (!step.done) step = iterator.next();
  return step.value;
}

// Yield between batches on the dashboard so chart changes can cancel stale scans.
export async function scanMarriageWindowsAsync(
  chart: ChartData,
  gender: MarriageTimingInput["gender"] | null = resolveMarriageGender(chart.gender),
  asOf = new Date(), signal?: AbortSignal, monthsToScan = 9,
): Promise<MarriageWindowScanResult> {
  const iterator = scanDays(chart, gender, asOf, monthsToScan);
  let deadline = performance.now() + 10;
  for (;;) {
    signal?.throwIfAborted();
    const step = iterator.next();
    if (step.done) return step.value;
    if (performance.now() >= deadline) {
      await new Promise<void>(resolve => setTimeout(resolve, 0));
      deadline = performance.now() + 10;
    }
  }
}
