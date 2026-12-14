import { researchRating, reliableBirth, marriageIssues } from "@/lib/astro-bank-quality.mjs";
import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { searchJyotishKnowledge } from "@/lib/astro-engine/jyotishKnowledge";
import { buildAntarDasha, calculateChart, computePlanets, getJD, getMahadashaFullStart, getNak } from "@/lib/astro-engine/calculations";
import { resolveActiveDashaPeriods } from "@/lib/astro-engine/dasha";
import { generateYoginiTimeline } from "@/lib/astro-engine/yogini-dasha";

export type DataConfidence = "Exact" | "Geocoded" | "Approximate" | "Unknown";

interface LifeEvent {
  type: "marriage" | "career" | "award" | "death";
  date: string;
  label: string;
  researchIssues?: string[];
}

interface RawEntry {
  name: string;
  country?: string;
  category?: string;
  birthDate?: string;
  birthTime?: string;
  birthPlace?: string;
  latitude?: number | null;
  longitude?: number | null;
  tz?: number | null;
  roddenRating?: string;
  sourceCitation?: string;
  lifeEvents?: LifeEvent[];
}

interface IndexedChart {
  l: number;
  ms: number;
  mn: string;
  p: [number, number, number][]; // [signNum, houseNum, d9SignNum]
}

export interface EnrichedVisualEntry {
  id: number;
  name: string;
  country: string;
  category: string;
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  latitude: number | null;
  longitude: number | null;
  tz: number | null;
  roddenRating: string;
  sourceCitation?: string;
  confidence: DataConfidence;
  eventCount: number;
  lifeEvents: LifeEvent[];
  birthYear: number | null;
  lagna?: string;
  moonSign?: string;
  moonNakshatra?: string;
}

const RASHIS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const PLANETS = [
  "Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu",
];

let cachedEntries: EnrichedVisualEntry[] | null = null;
let cachedIndex: (IndexedChart | null)[] | null = null;
let cachedBaseline: {
  total: number;
  lagna: number[];
  moonSign: number[];
  nak: Map<string, number>;
  planetHouse: number[][]; // [9][13]
  planetD9: number[][]; // [9][12]
} | null = null;
let cachedWorldRings: [number, number][][] | null = null;

function computeConfidence(e: RawEntry): DataConfidence {
  const hasCoords =
    typeof e.latitude === "number" &&
    Number.isFinite(e.latitude) &&
    typeof e.longitude === "number" &&
    Number.isFinite(e.longitude);

  if (!hasCoords) return "Unknown";

  const rating = researchRating(e);
  if (reliableBirth(e)) return "Exact";
  if (rating === "AA" || rating === "A" || rating === "B") return "Geocoded";
  return "Approximate";
}

function loadIndex(): (IndexedChart | null)[] {
  if (cachedIndex) return cachedIndex;
  try {
    const idxPath = path.resolve(process.cwd(), "src/data/astroBankIndex.json");
    if (!fs.existsSync(idxPath)) {
      cachedIndex = [];
      return cachedIndex;
    }
    cachedIndex = JSON.parse(fs.readFileSync(idxPath, "utf8")) as (IndexedChart | null)[];
  } catch {
    cachedIndex = [];
  }
  return cachedIndex;
}

function getBaseline() {
  if (cachedBaseline) return cachedBaseline;
  const idx = loadIndex();
  const lagna = new Array(12).fill(0);
  const moonSign = new Array(12).fill(0);
  const nak = new Map<string, number>();
  const planetHouse = Array.from({ length: 9 }, () => new Array(13).fill(0));
  const planetD9 = Array.from({ length: 9 }, () => new Array(12).fill(0));
  let total = 0;

  for (const ch of idx) {
    if (!ch) continue;
    total++;
    lagna[ch.l]++;
    moonSign[ch.ms]++;
    nak.set(ch.mn, (nak.get(ch.mn) || 0) + 1);
    for (let p = 0; p < 9; p++) {
      const [, h, d9] = ch.p[p];
      planetHouse[p][h]++;
      planetD9[p][d9]++;
    }
  }

  cachedBaseline = { total: Math.max(1, total), lagna, moonSign, nak, planetHouse, planetD9 };
  return cachedBaseline;
}

function getEntries(): EnrichedVisualEntry[] {
  if (cachedEntries) return cachedEntries;
  const filePath = path.resolve(process.cwd(), "src/data/astroBank.json");
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as RawEntry[];
  const idx = loadIndex();

  cachedEntries = raw.map((e, i) => {
    const yearMatch = String(e.birthDate || "").match(/^(\d{4})/);
    const birthYear = yearMatch ? parseInt(yearMatch[1], 10) : null;
    const lifeEvents = (e.lifeEvents ?? []).map(ev => ev.type === "marriage"
      ? { ...ev, researchIssues: marriageIssues(e, ev) } : ev);
    const ch = idx[i];
    return {
      id: i,
      name: e.name,
      country: e.country || "Unknown",
      category: e.category || "General",
      birthDate: e.birthDate || "",
      birthTime: e.birthTime || "12:00:00",
      birthPlace: e.birthPlace || "",
      latitude: typeof e.latitude === "number" ? e.latitude : null,
      longitude: typeof e.longitude === "number" ? e.longitude : null,
      tz: typeof e.tz === "number" ? e.tz : null,
      roddenRating: researchRating(e),
      sourceCitation: e.sourceCitation,
      confidence: computeConfidence(e),
      eventCount: lifeEvents.length,
      lifeEvents,
      birthYear,
      lagna: ch ? RASHIS[ch.l] : undefined,
      moonSign: ch ? RASHIS[ch.ms] : undefined,
      moonNakshatra: ch ? ch.mn : undefined,
    };
  });

  return cachedEntries;
}

function getWorldRings(): [number, number][][] {
  if (cachedWorldRings) return cachedWorldRings;
  try {
    const geoPath = path.resolve(process.cwd(), "src/data/worldCountries.geo.json");
    if (!fs.existsSync(geoPath)) return [];
    const geo = JSON.parse(fs.readFileSync(geoPath, "utf8"));
    const rings: [number, number][][] = [];

    const decimateRing = (ring: number[][], isIndia = false): [number, number][] => {
      if (ring.length < 4) return [];
      const step = isIndia ? 1 : ring.length > 80 ? 3 : ring.length > 25 ? 2 : 1;
      const prec = isIndia ? 2 : 1;
      const out: [number, number][] = [];
      for (let i = 0; i < ring.length; i += step) {
        out.push([+ring[i][0].toFixed(prec), +ring[i][1].toFixed(prec)]);
      }
      const last = ring[ring.length - 1];
      out.push([+last[0].toFixed(prec), +last[1].toFixed(prec)]);
      return out;
    };

    for (const feat of geo.features || []) {
      if (feat.id === "ATA") continue; // Skip Antarctica clutter for cleaner Earth silhouette
      const isIndia = feat.id === "IND";
      const geom = feat.geometry;
      if (!geom) continue;
      if (geom.type === "Polygon") {
        const outer = decimateRing(geom.coordinates[0] || [], isIndia);
        if (outer.length >= 3) rings.push(outer);
      } else if (geom.type === "MultiPolygon") {
        for (const poly of geom.coordinates || []) {
          const outer = decimateRing(poly[0] || [], isIndia);
          if (outer.length >= 3) rings.push(outer);
        }
      }
    }
    cachedWorldRings = rings;
    return rings;
  } catch {
    return [];
  }
}

export interface SearchCondition {
  type: "lagna_sign" | "planet_house" | "planet_sign" | "moon_nakshatra" | "conjunction" | "vargottama" | "aspect";
  planet?: number;
  planetB?: number;
  house?: number;
  sign?: number;
  nakshatra?: string;
  ref?: "Lagna" | "Moon";
  varga?: "D1" | "D9";
}

function getAspectOffsets(planetIdx: number): number[] {
  // 0 Sun, 1 Moon, 2 Mer, 3 Ven, 4 Mars, 5 Jup, 6 Sat, 7 Rahu, 8 Ketu
  if (planetIdx === 4) return [4, 7, 8];
  if (planetIdx === 5 || planetIdx === 7 || planetIdx === 8) return [5, 7, 9];
  if (planetIdx === 6) return [3, 7, 10];
  return [7];
}

function evaluateCondition(ch: IndexedChart | null | undefined, c: SearchCondition): boolean {
  if (!ch) return false;
  switch (c.type) {
    case "lagna_sign":
      return typeof c.sign === "number" && ch.l === c.sign;
    case "planet_house": {
      if (typeof c.planet !== "number" || typeof c.house !== "number") return false;
      const p = ch.p[c.planet];
      if (!p) return false;
      const baseSign = c.ref === "Moon" ? ch.ms : ch.l;
      const h = ((p[0] - baseSign + 12) % 12) + 1;
      return h === c.house;
    }
    case "planet_sign": {
      if (typeof c.planet !== "number" || typeof c.sign !== "number") return false;
      const p = ch.p[c.planet];
      if (!p) return false;
      return c.varga === "D9" ? p[2] === c.sign : p[0] === c.sign;
    }
    case "moon_nakshatra":
      return Boolean(c.nakshatra && ch.mn === c.nakshatra);
    case "conjunction": {
      if (typeof c.planet !== "number" || typeof c.planetB !== "number") return false;
      const a = ch.p[c.planet];
      const b = ch.p[c.planetB];
      if (!a || !b) return false;
      return c.varga === "D9" ? a[2] === b[2] : a[0] === b[0];
    }
    case "vargottama": {
      if (typeof c.planet !== "number") return false;
      const p = ch.p[c.planet];
      return Boolean(p && p[0] === p[2]);
    }
    case "aspect": {
      if (typeof c.planet !== "number" || typeof c.house !== "number") return false;
      const p = ch.p[c.planet];
      if (!p) return false;
      const baseSign = c.ref === "Moon" ? ch.ms : ch.l;
      const pHouse = ((p[0] - baseSign + 12) % 12) + 1;
      return getAspectOffsets(c.planet).some((off) => ((pHouse + off - 2) % 12) + 1 === c.house);
    }
    default:
      return true;
  }
}

function matchesConditions(
  ch: IndexedChart | null | undefined,
  conditions: SearchCondition[],
  matchMode: "all" | "any",
): boolean {
  if (!conditions.length) return true;
  if (!ch) return false;
  return matchMode === "any"
    ? conditions.some((c) => evaluateCondition(ch, c))
    : conditions.every((c) => evaluateCondition(ch, c));
}

const YOGA_ARCS: Record<string, { from: string; to: string; label: string }[]> = {
  gajakesari: [{ from: "g:Jupiter", to: "g:Moon", label: "Kendra from Moon" }],
  budhaditya: [{ from: "g:Sun", to: "g:Mercury", label: "Same Rashi Conjunction" }],
  ruchaka: [{ from: "g:Mars", to: "h:1", label: "Mars in Kendra (Own/Exalted)" }],
  bhadra: [{ from: "g:Mercury", to: "h:1", label: "Mercury in Kendra (Own/Exalted)" }],
  hamsa: [{ from: "g:Jupiter", to: "h:1", label: "Jupiter in Kendra (Own/Exalted)" }],
  malavya: [{ from: "g:Venus", to: "h:1", label: "Venus in Kendra (Own/Exalted)" }],
  shasha: [{ from: "g:Saturn", to: "h:1", label: "Saturn in Kendra (Own/Exalted)" }],
  viparita_raj: [
    { from: "h:6", to: "h:8", label: "Dusthana Lord Exchange" },
    { from: "h:8", to: "h:12", label: "Dusthana Placement" },
  ],
  kemadruma: [
    { from: "g:Moon", to: "h:2", label: "Empty 2nd from Moon" },
    { from: "g:Moon", to: "h:12", label: "Empty 12th from Moon" },
  ],
};

const SIGN_LORDS = [4, 3, 2, 1, 0, 2, 3, 4, 5, 6, 6, 5]; // planet indices in PLANETS: 0 Sun,1 Moon,2 Mer,3 Ven,4 Mars,5 Jup,6 Sat

function hasYoga(ch: IndexedChart | null | undefined, yoga: string): boolean {
  if (!ch || !yoga) return true;
  // PLANETS order: 0 Sun, 1 Moon, 2 Mercury, 3 Venus, 4 Mars, 5 Jupiter, 6 Saturn, 7 Rahu, 8 Ketu
  const signOf = (pIdx: number) => ch.p[pIdx]?.[0] ?? -1;
  const houseOf = (pIdx: number) => ch.p[pIdx]?.[1] ?? -1;
  const offset = (from: number, to: number) => (to - from + 12) % 12;

  switch (yoga) {
    case "gajakesari": {
      const m = signOf(1), j = signOf(5);
      return m >= 0 && j >= 0 && [0, 3, 6, 9].includes(offset(m, j));
    }
    case "budhaditya":
      return signOf(0) >= 0 && signOf(0) === signOf(2);
    case "kemadruma": {
      const m = signOf(1);
      if (m < 0) return false;
      const s2 = (m + 1) % 12, s12 = (m + 11) % 12;
      return ![2, 3, 4, 5, 6].some((p) => signOf(p) === s2 || signOf(p) === s12);
    }
    case "ruchaka":
      return [0, 7, 9].includes(signOf(4)) && [1, 4, 7, 10].includes(houseOf(4));
    case "bhadra":
      return [2, 5].includes(signOf(2)) && [1, 4, 7, 10].includes(houseOf(2));
    case "hamsa":
      return [3, 8, 11].includes(signOf(5)) && [1, 4, 7, 10].includes(houseOf(5));
    case "malavya":
      return [1, 6, 11].includes(signOf(3)) && [1, 4, 7, 10].includes(houseOf(3));
    case "shasha":
      return [6, 9, 10].includes(signOf(6)) && [1, 4, 7, 10].includes(houseOf(6));
    case "viparita_raj":
      return [5, 7, 11].some((off) => {
        const lordIdx = SIGN_LORDS[(ch.l + off) % 12];
        return [6, 8, 12].includes(houseOf(lordIdx));
      });
    default:
      return true;
  }
}

function matchesPattern(ch: IndexedChart | null | undefined, pattern: string): boolean {
  if (!pattern) return true;
  if (!ch) return false;
  const parts = pattern.split(":");
  if (parts[0] === "lagna") return ch.l === parseInt(parts[1], 10);
  if (parts[0] === "moon") return ch.ms === parseInt(parts[1], 10);
  if (parts[0] === "nak") return ch.mn === parts.slice(1).join(":");
  if (parts[0] === "ph") {
    const pIdx = parseInt(parts[1], 10);
    const house = parseInt(parts[2], 10);
    return ch.p[pIdx]?.[1] === house;
  }
  if (parts[0] === "d9") {
    const pIdx = parseInt(parts[1], 10);
    const sign = parseInt(parts[2], 10);
    return ch.p[pIdx]?.[2] === sign;
  }
  return true;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const country = searchParams.get("country")?.trim() || "";
    const category = searchParams.get("category")?.trim() || "";
    const confidence = searchParams.get("confidence")?.trim() || "";
    const search = searchParams.get("search")?.trim().toLowerCase() || "";
    const hasEvents = searchParams.get("hasEvents") === "true";
    const eventType = searchParams.get("eventType")?.trim() || "";
    const yearFrom = parseInt(searchParams.get("yearFrom") || "", 10);
    const yearTo = parseInt(searchParams.get("yearTo") || "", 10);
    const inspectIdParam = searchParams.get("inspectId")?.trim() || "";
    const pattern = searchParams.get("pattern")?.trim() || "";
    const yoga = searchParams.get("yoga")?.trim() || "";
    const conditionsRaw = searchParams.get("conditions")?.trim() || "";
    const matchMode = searchParams.get("matchMode") === "any" ? "any" : "all";
    let conditions: SearchCondition[] = [];
    if (conditionsRaw) {
      try {
        const parsed = JSON.parse(conditionsRaw);
        if (Array.isArray(parsed)) conditions = parsed;
      } catch {
        conditions = [];
      }
    }
    const includeGeo = searchParams.get("includeGeo") === "1";
    const kbQuery = searchParams.get("kbQuery")?.trim() || "";
    const requestedLimit = Number(searchParams.get("limit") || 100);
    const peopleLimit = Number.isFinite(requestedLimit) ? Math.max(1, Math.min(800, Math.floor(requestedLimit))) : 100;

    if (kbQuery) {
      const kbAnswers = searchJyotishKnowledge(kbQuery, 4);
      return NextResponse.json({ kbAnswers });
    }

    if (searchParams.get("liveTransits") === "1") {
      const now = new Date();
      const dob = now.toISOString().slice(0, 10);
      const tob = now.toISOString().slice(11, 19);
      const jd = getJD(dob, tob, 0);
      const raw = computePlanets(jd);
      const transits = PLANETS.map((name) => {
        const lon = raw[name];
        const signNum = Math.floor((((lon % 360) + 360) % 360) / 30);
        const nak = getNak(lon);
        return {
          planet: name,
          signNum,
          sign: RASHIS[signNum],
          nakshatra: nak.name,
          pada: nak.pada,
        };
      });
      return NextResponse.json({ date: dob, transits });
    }

    const all = getEntries();

    // Detailed Chart + Dasha-at-Event Inspector
    if (inspectIdParam !== "") {
      const idNum = parseInt(inspectIdParam, 10);
      const person = all[idNum];
      if (!person || !person.birthDate) {
        return NextResponse.json({ error: "Chart not found" }, { status: 404 });
      }
      const chart = calculateChart(
        person.name,
        person.birthDate,
        person.birthTime || "12:00:00",
        person.birthPlace || person.country || "Delhi",
        person.latitude ?? undefined,
        person.longitude ?? undefined,
        person.tz ?? undefined,
      );
      const yoginiTimeline = generateYoginiTimeline(chart, 108);

      const enrichedEvents = person.lifeEvents.map((ev) => {
        if (ev.researchIssues?.some(issue => issue === "birth" || issue === "event")) return ev;
        const ms = Date.parse(`${ev.date}T12:00:00Z`);
        let vimshottari = "—";
        let yogini = "—";

        if (Number.isFinite(ms)) {
          const resolvedMD = resolveActiveDashaPeriods({
            mahadashas: chart.dashas,
            asOf: ms,
          });
          if (resolvedMD.status !== "unavailable" && resolvedMD.mahadasha) {
            const md = resolvedMD.mahadasha;
            const ads = buildAntarDasha(md.planet, md.start, md.yrs, getMahadashaFullStart(md), ms);
            const activeAD = ads.find((a) => ms >= a.start.getTime() && ms < a.end.getTime());
            vimshottari = activeAD ? `${md.planet} / ${activeAD.planet}` : md.planet;
          }
          const activeYog = yoginiTimeline.find(
            (y) => ms >= y.startDate.getTime() && ms < y.endDate.getTime(),
          );
          if (activeYog) {
            yogini = `${activeYog.yogini} (${activeYog.lord})`;
          }
        }

        return { ...ev, vimshottari, yogini };
      });

      return NextResponse.json({
        id: person.id,
        lagnaNum: chart.lagnaNum,
        lagnaLon: chart.lagnaLon,
        lagnaRashi: chart.lagnaRashi,
        planets: chart.planets,
        enrichedEvents,
      });
    }

    const index = loadIndex();
    const baseline = getBaseline();

    const tierFilter = (e: EnrichedVisualEntry) => {
      if (!confidence || confidence === "ALL") return true;
      if (confidence === "AA") return e.roddenRating === "AA";
      if (confidence === "AA_A") return e.roddenRating === "AA" || e.roddenRating === "A";
      if (confidence === "AA_A_B") return e.roddenRating === "AA" || e.roddenRating === "A" || e.roddenRating === "B";
      return e.confidence === confidence;
    };

    const baseTierEntries = all.filter(tierFilter);
    const datasetTotal = baseTierEntries.length;

    const filtered = baseTierEntries.filter((e) => {
      if (country && e.country !== country) return false;
      if (category && e.category !== category) return false;
      if (hasEvents && e.eventCount === 0) return false;
      if (eventType && !e.lifeEvents.some((ev) => ev.type === eventType)) return false;
      if (Number.isFinite(yearFrom) && (e.birthYear === null || e.birthYear < yearFrom)) return false;
      if (Number.isFinite(yearTo) && (e.birthYear === null || e.birthYear > yearTo)) return false;
      if (pattern && !matchesPattern(index[e.id], pattern)) return false;
      if (yoga && !hasYoga(index[e.id], yoga)) return false;
      if (conditions.length > 0 && !matchesConditions(index[e.id], conditions, matchMode)) return false;
      if (
        search &&
        !e.name.toLowerCase().includes(search) &&
        !e.birthPlace.toLowerCase().includes(search) &&
        !e.category.toLowerCase().includes(search)
      ) {
        return false;
      }
      return true;
    });

    const clusterMap = new Map<
      string,
      {
        key: string;
        lat: number;
        lon: number;
        city: string;
        country: string;
        count: number;
        exactCount: number;
        eventCount: number;
        confidence: DataConfidence;
      }
    >();

    const stats = {
      total: filtered.length,
      exact: 0,
      geocoded: 0,
      approximate: 0,
      unknown: 0,
      withEvents: 0,
    };

    const eventTypeCounts: Record<LifeEvent["type"], number> = {
      marriage: 0,
      career: 0,
      award: 0,
      death: 0,
    };

    const categoryMap = new Map<
      string,
      { category: string; count: number; exactCount: number; eventCount: number }
    >();

    const decadeMap = new Map<number, number>();

    // Pattern accumulators across filtered indexed charts
    let indexedGroupCount = 0;
    const grpLagna = new Array(12).fill(0);
    const grpMoon = new Array(12).fill(0);
    const grpNak = new Map<string, number>();
    const grpPlanetHouse = Array.from({ length: 9 }, () => new Array(13).fill(0));
    const grpPlanetD9 = Array.from({ length: 9 }, () => new Array(12).fill(0));

    for (const e of filtered) {
      if (e.confidence === "Exact") stats.exact++;
      else if (e.confidence === "Geocoded") stats.geocoded++;
      else if (e.confidence === "Approximate") stats.approximate++;
      else stats.unknown++;

      if (e.birthYear && e.birthYear >= 1800 && e.birthYear <= 2030) {
        const dec = Math.floor(e.birthYear / 10) * 10;
        decadeMap.set(dec, (decadeMap.get(dec) || 0) + 1);
      }

      if (e.eventCount > 0) {
        stats.withEvents++;
        for (const ev of e.lifeEvents) {
          eventTypeCounts[ev.type]++;
        }
      }

      const catEntry = categoryMap.get(e.category);
      if (catEntry) {
        catEntry.count++;
        if (e.confidence === "Exact") catEntry.exactCount++;
        catEntry.eventCount += e.eventCount;
      } else {
        categoryMap.set(e.category, {
          category: e.category,
          count: 1,
          exactCount: e.confidence === "Exact" ? 1 : 0,
          eventCount: e.eventCount,
        });
      }

      const ch = index[e.id];
      if (ch) {
        indexedGroupCount++;
        grpLagna[ch.l]++;
        grpMoon[ch.ms]++;
        grpNak.set(ch.mn, (grpNak.get(ch.mn) || 0) + 1);
        for (let p = 0; p < 9; p++) {
          const [, h, d9] = ch.p[p];
          grpPlanetHouse[p][h]++;
          grpPlanetD9[p][d9]++;
        }
      }

      if (e.latitude === null || e.longitude === null) continue;
      const rLat = Math.round(e.latitude * 4) / 4;
      const rLon = Math.round(e.longitude * 4) / 4;
      const key = `${rLat},${rLon}`;
      const existing = clusterMap.get(key);
      if (existing) {
        existing.count++;
        if (e.confidence === "Exact") existing.exactCount++;
        existing.eventCount += e.eventCount;
      } else {
        clusterMap.set(key, {
          key,
          lat: rLat,
          lon: rLon,
          city: e.birthPlace || e.country,
          country: e.country,
          count: 1,
          exactCount: e.confidence === "Exact" ? 1 : 0,
          eventCount: e.eventCount,
          confidence: e.confidence,
        });
      }
    }

    // Build top statistical signatures (Observed vs Baseline)
    interface PatternSig {
      key: string;
      kind: "Lagna" | "Moon Rashi" | "Nakshatra" | "D1 Planet" | "D9 Navamsha";
      label: string;
      count: number;
      pct: number;
      baselinePct: number;
      lift: number;
    }

    const signatures: PatternSig[] = [];
    const gTotal = Math.max(1, indexedGroupCount);
    const bTotal = baseline.total;

    for (let s = 0; s < 12; s++) {
      if (grpLagna[s] >= 2) {
        const pct = (grpLagna[s] / gTotal) * 100;
        const bPct = (baseline.lagna[s] / bTotal) * 100;
        signatures.push({
          key: `lagna:${s}`,
          kind: "Lagna",
          label: `${RASHIS[s]} Lagna`,
          count: grpLagna[s],
          pct: +pct.toFixed(1),
          baselinePct: +bPct.toFixed(1),
          lift: +(pct / Math.max(0.1, bPct)).toFixed(2),
        });
      }
      if (grpMoon[s] >= 2) {
        const pct = (grpMoon[s] / gTotal) * 100;
        const bPct = (baseline.moonSign[s] / bTotal) * 100;
        signatures.push({
          key: `moon:${s}`,
          kind: "Moon Rashi",
          label: `Moon in ${RASHIS[s]}`,
          count: grpMoon[s],
          pct: +pct.toFixed(1),
          baselinePct: +bPct.toFixed(1),
          lift: +(pct / Math.max(0.1, bPct)).toFixed(2),
        });
      }
    }

    for (const [nakName, cnt] of grpNak.entries()) {
      if (cnt >= 2) {
        const pct = (cnt / gTotal) * 100;
        const bPct = ((baseline.nak.get(nakName) || 1) / bTotal) * 100;
        signatures.push({
          key: `nak:${nakName}`,
          kind: "Nakshatra",
          label: `${nakName} Nakshatra`,
          count: cnt,
          pct: +pct.toFixed(1),
          baselinePct: +bPct.toFixed(1),
          lift: +(pct / Math.max(0.1, bPct)).toFixed(2),
        });
      }
    }

    for (let p = 0; p < 9; p++) {
      for (let h = 1; h <= 12; h++) {
        const cnt = grpPlanetHouse[p][h];
        if (cnt >= 3) {
          const pct = (cnt / gTotal) * 100;
          const bPct = (baseline.planetHouse[p][h] / bTotal) * 100;
          signatures.push({
            key: `ph:${p}:${h}`,
            kind: "D1 Planet",
            label: `${PLANETS[p]} in ${h}th House`,
            count: cnt,
            pct: +pct.toFixed(1),
            baselinePct: +bPct.toFixed(1),
            lift: +(pct / Math.max(0.1, bPct)).toFixed(2),
          });
        }
      }
      for (let s = 0; s < 12; s++) {
        const cnt = grpPlanetD9[p][s];
        if (cnt >= 3) {
          const pct = (cnt / gTotal) * 100;
          const bPct = (baseline.planetD9[p][s] / bTotal) * 100;
          signatures.push({
            key: `d9:${p}:${s}`,
            kind: "D9 Navamsha",
            label: `${PLANETS[p]} in D9 ${RASHIS[s]}`,
            count: cnt,
            pct: +pct.toFixed(1),
            baselinePct: +bPct.toFixed(1),
            lift: +(pct / Math.max(0.1, bPct)).toFixed(2),
          });
        }
      }
    }

    const topSignatures = {
      lagnas: signatures.filter((s) => s.kind === "Lagna").sort((a, b) => b.lift - a.lift).slice(0, 6),
      moonRashis: signatures.filter((s) => s.kind === "Moon Rashi").sort((a, b) => b.lift - a.lift).slice(0, 6),
      nakshatras: signatures.filter((s) => s.kind === "Nakshatra").sort((a, b) => b.lift - a.lift).slice(0, 6),
      planets: signatures
        .filter((s) => s.kind === "D1 Planet" || s.kind === "D9 Navamsha")
        .sort((a, b) => b.lift - a.lift)
        .slice(0, 12),
    };

    const clusters = Array.from(clusterMap.values()).sort((a, b) => b.count - a.count);
    const categories = Array.from(categoryMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 32);
    const decades = Array.from(decadeMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([decade, count]) => ({ decade, count }));

    const prevalencePct = datasetTotal > 0 ? Number(((filtered.length / datasetTotal) * 100).toFixed(1)) : 0;

    // Profession lift against baseTierEntries
    const baseCatCounts = new Map<string, number>();
    for (const b of baseTierEntries) {
      if (b.category && b.category !== "General") {
        baseCatCounts.set(b.category, (baseCatCounts.get(b.category) || 0) + 1);
      }
    }
    const topProfessions = categories
      .filter((c) => c.category !== "General" && c.count >= 5)
      .map((c) => {
        const filtShare = c.count / Math.max(1, filtered.length);
        const baseShare = (baseCatCounts.get(c.category) || 1) / Math.max(1, datasetTotal);
        return {
          name: c.category,
          count: c.count,
          lift: Number((filtShare / Math.max(0.0001, baseShare)).toFixed(2)),
        };
      })
      .sort((a, b) => b.lift - a.lift)
      .slice(0, 5);

    return NextResponse.json({
      stats: {
        ...stats,
        datasetTotal,
        prevalencePct,
        topProfessions,
      },
      highlightArcs: yoga ? YOGA_ARCS[yoga] ?? [] : [],
      indexedGroupCount,
      baselineIndexedCount: baseline.total,
      eventTypeCounts,
      topSignatures,
      categories,
      decades,
      clusters: clusters.slice(0, 2200),
      totalClusters: clusters.length,
      people: filtered.slice(0, peopleLimit),
      ...(includeGeo ? { worldRings: getWorldRings() } : {}),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load visualization data" },
      { status: 500 },
    );
  }
}
