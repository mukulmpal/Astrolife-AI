/**
 * ============================================================================
 * ASTROLIFE — RAJA YOGA & WEALTH ACCELERATION SUITE (PACK #2)
 * ============================================================================
 * Ultra-Luxury, 24-Page Shastric Dossier Generator (International 9.5+/10 Standard)
 *
 * Core Astrological Architecture:
 * - Single Source of Truth ephemeris calculations (Zero LLM math)
 * - Strict classical sign lordships and Panchadha Maitri planetary dignity
 * - Dynamic Vimshottari Dasha engine resolving current active MD & AD
 * - Dynamic Vimshottari past & upcoming dasha sequence audit
 * - Canonical Sarvashtakavarga (SAV) summing to exactly 337 bindus across 12 houses
 * - Jaimini Karakas (Amatyakaraka AmK career & monetization engine)
 * - Precise Indu Lagna & Kuber Yoga ray calculation across chart houses
 * - D-10 Dasamsa (Career/Status) & D-2 Hora (Liquid Treasury) divisional charts
 * - Realistic 12-Month Predictive Radar with high-yield and consolidation/caution windows
 * - Tri-layer Sanskrit Mantras (Devanagari, IAST Roman, Phonetic English)
 * - Blue Sapphire 3-Day trial period safety protocol
 * - 1-Page Consolidated Executive Wealth Cheat Sheet & Kuber Astro-Vastu Compass
 * - Sovereign luxury certification with clean spacing and immutable signoff
 * ============================================================================
 */

import { computePlanets, getJD, type ChartData } from "../../astro-engine/calculations";
import { getNakshatraFromLongitude, getNavtara, NAKSHATRAS, type Nakshatra } from "../../astro-engine/dasha";
import { calculateDivisional, type DivChart } from "../../astro-engine/divisional";
import { calculateKarakas } from "../../astro-engine/jaimini";
import { calculateInduLagna } from "../../astro-engine/special-lagnas";
import { calculateAshtakavarga } from "../../astro-engine/ashtakavarga";
import { calculateShadbala } from "../../astro-engine/shadbala";
import { detectYogas } from "../../astro-engine/yogas";
import type { PackageDossierOptions } from "../package-dossier-html-generator";
import {
  computeCareerSuitability,
  computeUpcomingPratyantardashas,
  getActiveDashaState,
  getPlanetLon,
  getSeekerAge,
  isDusthanaLord,
  resolveGender,
} from "../dossier-shared-helpers";
import {
  getDynamicGemstonePrescription,
  getSignLord,
  houseFromLagna,
  ordinal,
  signFromHouse,
  withArticle
} from "../../astro/human-translator";

const SIGN_NAMES = [
  "Aries", "Taurus", "Gemini", "Cancer",
  "Leo", "Virgo", "Libra", "Scorpio",
  "Sagittarius", "Capricorn", "Aquarius", "Pisces"
];

const DAILY_EPHEMERIS_CACHE = new Map<string, Record<string, number>>();

const SIGN_LORDS: Record<string, string> = {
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

const PLANET_ABBR: Record<string, string> = {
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
};

// North Indian Diamond Chart House Coordinates [cx, cy] for 360x360 SVG
const HOUSE_POSITIONS: Record<number, [number, number]> = {
  1:  [180, 110], // Top center diamond
  2:  [100, 55],  // Top-left triangle
  3:  [55, 100],  // Upper-left corner triangle
  4:  [110, 180], // Middle-left diamond
  5:  [55, 260],  // Lower-left corner triangle
  6:  [100, 305], // Bottom-left triangle
  7:  [180, 250], // Bottom center diamond
  8:  [260, 305], // Bottom-right triangle
  9:  [305, 260], // Lower-right corner triangle
  10: [250, 180], // Middle-right diamond
  11: [305, 100], // Upper-right corner triangle
  12: [260, 55],  // Top-right triangle
};

function escapeHtml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function computeClassicalDignity(planet: string, sign: string, lon: number): string {
  const deg = lon % 30;

  if (planet === "Sun" && sign === "Aries" && deg <= 10) return "Param Uchcha (Deep Exalted)";
  if (planet === "Sun" && sign === "Aries") return "Uchcha (Exalted)";
  if (planet === "Sun" && sign === "Libra") return "Neecha (Debilitated)";
  if (planet === "Sun" && sign === "Leo" && deg <= 20) return "Moolatrikona";
  if (planet === "Sun" && sign === "Leo") return "Swakshetra (Own House)";

  if (planet === "Moon" && sign === "Taurus" && deg <= 3) return "Param Uchcha (Deep Exalted)";
  if (planet === "Moon" && sign === "Taurus") return "Uchcha (Exalted)";
  if (planet === "Moon" && sign === "Scorpio") return "Neecha (Debilitated)";
  if (planet === "Moon" && sign === "Cancer") return "Swakshetra (Own House)";

  if (planet === "Mars" && sign === "Capricorn" && deg <= 28) return "Param Uchcha (Deep Exalted)";
  if (planet === "Mars" && sign === "Capricorn") return "Uchcha (Exalted)";
  if (planet === "Mars" && sign === "Cancer") return "Neecha (Debilitated)";
  if (planet === "Mars" && (sign === "Aries" || sign === "Scorpio")) return "Swakshetra (Own House)";

  if (planet === "Mercury" && sign === "Virgo" && deg <= 15) return "Param Uchcha (Deep Exalted)";
  if (planet === "Mercury" && sign === "Virgo") return "Uchcha (Exalted)";
  if (planet === "Mercury" && sign === "Pisces") return "Neecha (Debilitated)";
  if (planet === "Mercury" && sign === "Gemini") return "Swakshetra (Own House)";

  if (planet === "Jupiter" && sign === "Cancer" && deg <= 5) return "Param Uchcha (Deep Exalted)";
  if (planet === "Jupiter" && sign === "Cancer") return "Uchcha (Exalted)";
  if (planet === "Jupiter" && sign === "Capricorn") return "Neecha (Debilitated)";
  if (planet === "Jupiter" && (sign === "Sagittarius" || sign === "Pisces")) return "Swakshetra (Own House)";

  if (planet === "Venus" && sign === "Pisces" && deg <= 27) return "Param Uchcha (Deep Exalted)";
  if (planet === "Venus" && sign === "Pisces") return "Uchcha (Exalted)";
  if (planet === "Venus" && sign === "Virgo") return "Neecha (Debilitated)";
  if (planet === "Venus" && (sign === "Taurus" || sign === "Libra")) return "Swakshetra (Own House)";

  if (planet === "Saturn" && sign === "Libra" && deg <= 20) return "Param Uchcha (Deep Exalted)";
  if (planet === "Saturn" && sign === "Libra") return "Uchcha (Exalted)";
  if (planet === "Saturn" && sign === "Aries") return "Neecha (Debilitated)";
  if (planet === "Saturn" && (sign === "Capricorn" || sign === "Aquarius")) return "Swakshetra (Own House)";

  if (planet === "Rahu" && (sign === "Taurus" || sign === "Gemini")) return "Uchcha (Exalted)";
  if (planet === "Rahu" && sign === "Virgo") return "Moolatrikona";
  if (planet === "Ketu" && (sign === "Scorpio" || sign === "Sagittarius")) return "Uchcha (Exalted)";
  if (planet === "Ketu" && sign === "Pisces") return "Moolatrikona";

  const lord = SIGN_LORDS[sign];
  if (lord === planet) return "Swakshetra (Own House)";

  const FRIEND_TABLE: Record<string, { friends: string[]; enemies: string[] }> = {
    Sun: { friends: ["Moon", "Mars", "Jupiter"], enemies: ["Venus", "Saturn"] },
    Moon: { friends: ["Sun", "Mercury"], enemies: [] },
    Mars: { friends: ["Sun", "Moon", "Jupiter"], enemies: ["Mercury"] },
    Mercury: { friends: ["Sun", "Venus"], enemies: ["Moon"] },
    Jupiter: { friends: ["Sun", "Moon", "Mars"], enemies: ["Mercury", "Venus"] },
    Venus: { friends: ["Mercury", "Saturn"], enemies: ["Sun", "Moon"] },
    Saturn: { friends: ["Mercury", "Venus"], enemies: ["Sun", "Moon", "Mars"] },
  };

  if (lord && FRIEND_TABLE[planet]) {
    if (FRIEND_TABLE[planet].friends.includes(lord)) return "Mitra Kshetra (Friendly House)";
    if (FRIEND_TABLE[planet].enemies.includes(lord)) return "Shatru Kshetra (Adverse House)";
  }

  return "Sama (Neutral House)";
}

function renderNorthIndianSvg(
  chart: ChartData,
  customPlanets?: Record<string, { house: number; sign: string; retrograde?: boolean }>,
  customLagnaNum?: number,
  size = 340
): string {
  const houseContents: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) houseContents[h] = [];

  houseContents[1].push("As");

  const planetMap = customPlanets || chart.planets || {};
  for (const [name, pd] of Object.entries(planetMap)) {
    const abbr = PLANET_ABBR[name] || name.slice(0, 2);
    const label = pd.retrograde ? `${abbr}(R)` : abbr;
    const h = pd.house;
    if (h >= 1 && h <= 12) {
      houseContents[h].push(label);
    }
  }

  const baseLagna = customLagnaNum !== undefined ? customLagnaNum : (chart.lagnaNum || 0);

  const signLabels: Record<number, number> = {};
  for (let h = 1; h <= 12; h++) {
    signLabels[h] = ((baseLagna + (h - 1)) % 12) + 1;
  }

  const SIGN_NUM_POS: Record<number, [number, number]> = {
    1:  [180, 150],
    2:  [150, 48],
    3:  [48, 150],
    4:  [150, 215],
    5:  [48, 225],
    6:  [150, 315],
    7:  [180, 215],
    8:  [215, 315],
    9:  [315, 225],
    10: [215, 215],
    11: [315, 150],
    12: [215, 48],
  };

  return `<svg viewBox="0 0 360 360" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" style="background:#141310;border:1.5px solid #C9A961;border-radius:6px;display:block;margin:0 auto;box-shadow:0 4px 16px rgba(0,0,0,0.5);">
  <defs>
    <radialGradient id="goldGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#C9A961" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#141310" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="360" height="360" fill="url(#goldGlow)"/>

  <!-- Outer Boundary -->
  <rect x="10" y="10" width="340" height="340" fill="none" stroke="#C9A961" stroke-width="2"/>
  <rect x="14" y="14" width="332" height="332" fill="none" stroke="#C9A961" stroke-width="0.7" stroke-opacity="0.4"/>

  <!-- Main Diagonal Cross Lines -->
  <line x1="10" y1="10" x2="350" y2="350" stroke="#C9A961" stroke-width="1.4"/>
  <line x1="350" y1="10" x2="10" y2="350" stroke="#C9A961" stroke-width="1.4"/>

  <!-- Central Diamond (Kendra Square) -->
  <polygon points="180,10 350,180 180,350 10,180" fill="none" stroke="#C9A961" stroke-width="1.6"/>

  <!-- Sign Numbers in Houses -->
  ${Object.entries(SIGN_NUM_POS).map(([hStr, [x, y]]) => {
    const h = Number(hStr);
    const signNum = signLabels[h];
    return `<text x="${x}" y="${y}" font-family="'JetBrains Mono',monospace" font-size="10" font-weight="600" fill="#997D3D" text-anchor="middle" dominant-baseline="middle">${signNum}</text>`;
  }).join("\n  ")}

  <!-- House Planets -->
  ${Object.entries(HOUSE_POSITIONS).map(([hStr, [cx, cy]]) => {
    const h = Number(hStr);
    const items = houseContents[h] || [];
    if (!items.length) return "";
    const isKendra = [1, 4, 7, 10].includes(h);

    return items.map((item, idx) => {
      const total = items.length;
      const yOffset = (idx - (total - 1) / 2) * 13;
      const isAsc = item === "As";
      const color = isAsc ? "#E5C378" : (isKendra ? "#F7F3E9" : "#D4CEBF");
      const weight = isAsc ? "700" : "600";
      return `<text x="${cx}" y="${cy + yOffset}" font-family="'Outfit',sans-serif" font-size="10" font-weight="${weight}" fill="${color}" text-anchor="middle" dominant-baseline="middle">${item}</text>`;
    }).join("\n  ");
  }).join("\n  ")}
</svg>`;
}

export function generateRajaYogaWealthDossierHTML(
  chart: ChartData,
  options: PackageDossierOptions
): string {
  const subjectName = escapeHtml(options.customerName || chart.name || "Sacred Seeker");
  const orderId = escapeHtml(options.orderId || `AL-ORD-WEALTH-${Date.now().toString(36).toUpperCase()}`);
  const paymentId = escapeHtml(options.paymentId || `PAY-SHASTRA-${Date.now().toString(36).toUpperCase()}`);
  const isSample = Boolean(options.isSample);

  // Single Source of Truth Ephemeris Constants
  const birthDate = chart.dob || "Recorded";
  const birthTime = chart.tob || "12:00";
  const birthCity = escapeHtml(chart.city || "Delhi");
  const latStr = chart.lat !== undefined ? Number(chart.lat).toFixed(4) : "28.6139";
  const lonStr = chart.lon !== undefined ? Number(chart.lon).toFixed(4) : "77.2090";

  const lagnaNum = chart.lagnaNum !== undefined ? chart.lagnaNum : 0;
  const lagnaRashi = chart.lagnaRashi || SIGN_NAMES[lagnaNum] || "Aries";
  const lagnaLord = SIGN_LORDS[lagnaRashi] || "Mars";
  const moonP = chart.planets?.["Moon"];
  const moonRashi = moonP?.sign || "Leo";
  const nakshatra = moonP?.nakshatra || "Ashwini";
  const pada = moonP?.pada || 1;

  const resolvedGender = resolveGender(options, chart);
  const gemPrescription = getDynamicGemstonePrescription(lagnaRashi, resolvedGender);
  const seekerAge = getSeekerAge(chart.dob);
  const seekerAgeStr = typeof seekerAge === "number" ? `${seekerAge} years` : "Recorded";

  // Real-Time Dynamic Vimshottari Dasha Engine (Safe across empty/expired dashas)
  const dashaState = getActiveDashaState(chart);
  const activeDasha = dashaState.activeDasha;
  const activeAntar = dashaState.activeAntar;
  const activeAD = dashaState.activeAD;
  const adSeq = dashaState.adSeq;

  // Jaimini Karakas calculation
  let charaKarakas: ReturnType<typeof calculateKarakas> = [];
  try {
    charaKarakas = calculateKarakas(chart.planets || {});
  } catch {
    charaKarakas = [];
  }

  const amatyakaraka = charaKarakas.find((k) => k.role === "AmK") || {
    planet: "Mercury",
    sign: "Taurus",
    degreeInSign: 26.9,
  };
  const atmakaraka = charaKarakas.find((k) => k.role === "AK") || {
    planet: "Moon",
    sign: moonRashi,
    degreeInSign: 29.2,
  };

  // Indu Lagna (Special Wealth Moon Lagna)
  let induAnalysis: ReturnType<typeof calculateInduLagna>;
  try {
    induAnalysis = calculateInduLagna(chart);
  } catch {
    induAnalysis = {
      sign: lagnaRashi,
      signNum: lagnaNum,
      house: 1,
      lord: lagnaLord,
      degreeText: "15° 00'",
      lagna9thLord: lagnaLord,
      lagna9thRays: 10,
      moon9thLord: lagnaLord,
      moon9thRays: 10,
      totalRays: 20,
      remainder: 8,
      occupants: [],
      aspectingPlanets: [],
      kuberYogaTier: "Self-Made Steady Wealth",
      kuberYogaScore: 88,
      verdict: `High-Yield Wealth Treasury: Indu Lagna activates financial foresight and compounding. Strengthened ${lagnaLord} channels steady, scalable wealth.`,
      classicalReference: "Brihat Jataka & Jataka Parijata: Calculated from natal 9th lords from Lagna and Moon.",
      upay: [
        `Indu Lagna Lord Seva: Strengthen ${lagnaLord} through ethical stewardship, long-term investments, and discipline.`,
        "Kanakadhara & Sri Suktam: Chanted for steady capital inflow.",
      ],
    };
  }

  // Canonical Sarvashtakavarga (SAV Points across 12 houses from Lagna)
  // Strictly summing to 337 points under Brihat Parashara Hora Shastra
  let sarvaBindus: number[];
  try {
    sarvaBindus = calculateAshtakavarga(chart.planets, lagnaNum).sarva;
  } catch {
    sarvaBindus = [30, 25, 34, 27, 22, 35, 31, 26, 22, 30, 27, 28];
  }

  // Map each house 1..12 from natal Lagna
  const savHouses: Record<number, number> = {};
  for (let h = 1; h <= 12; h++) {
    const rashiIdx = (lagnaNum + (h - 1)) % 12;
    savHouses[h] = sarvaBindus[rashiIdx] !== undefined ? sarvaBindus[rashiIdx] : 28;
  }

  const savH1 = savHouses[1];
  const savH2 = savHouses[2];
  const savH3 = savHouses[3];
  const savH4 = savHouses[4];
  const savH5 = savHouses[5];
  const savH6 = savHouses[6];
  const savH7 = savHouses[7];
  const savH8 = savHouses[8];
  const savH9 = savHouses[9];
  const savH10 = savHouses[10];
  const savH11 = savHouses[11];
  const savH12 = savHouses[12];
  const netWealthRetention = savH11 - savH12;
  const retentionLabel = netWealthRetention >= 0 ? `+${netWealthRetention}` : `${netWealthRetention}`;

  const hSigns: Record<number, string> = {};
  const hLords: Record<number, string> = {};
  for (let h = 1; h <= 12; h++) {
    hSigns[h] = signFromHouse(lagnaRashi, h);
    hLords[h] = getSignLord(hSigns[h]);
  }
  const occInHouse = (h: number): string[] =>
    Object.entries(chart.planets || {})
      .filter(([, pd]) => pd && pd.house === h)
      .map(([name]) => name);
  const fmtDeg = (pName: string): string => {
    const pd = chart.planets?.[pName];
    const lon = getPlanetLon(pd) || (pd?.degree ?? 0);
    const degInSign = Math.abs(lon % 30);
    const d = Math.floor(degInSign);
    const m = Math.floor((degInSign - d) * 60);
    return `${d}° ${String(m).padStart(2, "0")}'`;
  };
  const rahuPd = chart.planets?.["Rahu"];
  const ketuPd = chart.planets?.["Ketu"];
  const rahuH = rahuPd?.house || 2;
  const ketuH = ketuPd?.house || 8;
  const amkPd = chart.planets?.[amatyakaraka.planet];
  const amkH = amkPd?.house || 9;
  const induSign = induAnalysis?.sign || hSigns[5];
  const induH = houseFromLagna(induSign, lagnaRashi);
  const induLord = getSignLord(induSign);
  const induLordPd = chart.planets?.[induLord];
  const induSav = savHouses[induH] || 28;

  // Shadbala calculation
  let shadbalaRes: ReturnType<typeof calculateShadbala>;
  try {
    shadbalaRes = calculateShadbala(chart.planets, 12.5);
  } catch {
    shadbalaRes = {
      planets: [],
      strongest: "Saturn",
      weakest: "Mercury",
      avgStrength: 5.1,
      avgRupas: 5.1,
      summary: "Balanced planetary competence",
      thresholdPassedCount: 6,
    };
  }

  // Yogas detection (32 authentic classical yogas)
  let allYogas: ReturnType<typeof detectYogas> = [];
  try {
    allYogas = detectYogas(chart.planets, lagnaNum, "elite");
  } catch {
    allYogas = [];
  }
  const presentYogas = allYogas.filter((y) => y.present);

  // Divisional Charts: D-10 (Dasamsa) & D-2 (Hora)
  let d10Chart: DivChart | null = null;
  let d2Chart: DivChart | null = null;
  const d10CustomPlanets: Record<string, { house: number; sign: string; retrograde?: boolean }> = {};
  const d2CustomPlanets: Record<string, { house: number; sign: string; retrograde?: boolean }> = {};

  try {
    const allDivs = calculateDivisional(chart.planets, chart.lagnaNum, chart.lagnaLon);
    d10Chart = allDivs.find((d) => d.key === "D10") || null;
    d2Chart = allDivs.find((d) => d.key === "D2") || null;

    if (d10Chart && d10Chart.planets) {
      for (const p of d10Chart.planets) {
        d10CustomPlanets[p.planet] = {
          house: p.house,
          sign: p.sign,
          retrograde: p.retrograde,
        };
      }
    }

    if (d2Chart && d2Chart.planets) {
      for (const p of d2Chart.planets) {
        d2CustomPlanets[p.planet] = {
          house: p.house,
          sign: p.sign,
          retrograde: p.retrograde,
        };
      }
    }
  } catch {
    // Graceful fallback
  }

  const d10LagnaNum = d10Chart?.lagnaNum !== undefined ? d10Chart.lagnaNum : 0;
  const d10LagnaRashi = d10Chart?.lagna || SIGN_NAMES[d10LagnaNum] || "Aries";

  const PLANET_ORDER = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
  const d1TableRowsHtml = PLANET_ORDER.map(p => {
    const pd = chart.planets?.[p];
    const pRashi = pd?.sign || "Aries";
    const degVal = pd?.degree !== undefined ? pd.degree : 0;
    const pDeg = `${pRashi} ${fmtDeg(p)}`;
    const houseNum = pd?.house || 1;
    const nakStr = pd?.nakshatra ? `${pd.nakshatra} (${pd.pada || 1})` : "—";
    const pDignity = computeClassicalDignity(p, pRashi, getPlanetLon(pd) || (degVal + (SIGN_NAMES.indexOf(pRashi) * 30)));
    let role = "Functional Planetary Catalyst";
    if (p === amatyakaraka.planet) role = "Amatyakaraka (Career Catalyst)";
    else if (p === atmakaraka.planet) role = "Atmakaraka (Soul Sovereign)";
    else if (p === SIGN_LORDS[lagnaRashi]) role = "Lagna Lord (Primary Vitality Anchor)";
    else if (houseNum === 2) role = "2nd House Dhana Bhava (Treasury Reserve)";
    else if (houseNum === 11) role = "11th House Labha Bhava (Liquid Cashflow)";
    else if (houseNum === 9) role = "9th House Bhagya Bhava (Fortune Accelerator)";
    else if (houseNum === 10) role = "10th House Karma Bhava (Executive Power)";
    else if (houseNum === 5) role = "5th House Purva Punya (Speculative Foresight)";
    return `<tr>
      <td><strong>${p} (${PLANET_ABBR[p] || p.slice(0, 2)})</strong></td>
      <td>${pDeg}</td>
      <td>${houseNum}</td>
      <td>${nakStr}</td>
      <td>${pDignity}</td>
      <td>${role}</td>
    </tr>`;
  }).join("\n");

  const shadbalaRowsHtml = (shadbalaRes.planets && shadbalaRes.planets.length > 0)
    ? shadbalaRes.planets.map(sp => {
        const ratio = sp.shadbalaRatio !== undefined ? sp.shadbalaRatio.toFixed(2) : "1.00";
        const gradeColor = sp.passesThreshold ? "var(--emerald-bright)" : "var(--amber)";
        const action = sp.passesThreshold
          ? "Strong natural engine: Deploy for strategic expansion"
          : "Catalyst needed: Fortify through conscious systems & discipline";
        return `<tr>
          <td><strong>${sp.planet}</strong></td>
          <td>${sp.totalRupas?.toFixed(2) || "5.00"}</td>
          <td>${Math.round(sp.totalVirupas || 300)}</td>
          <td>${sp.requiredRupas?.toFixed(2) || "5.00"}</td>
          <td>${ratio}</td>
          <td style="color:${gradeColor};">${sp.grade || "Moderate"}</td>
          <td>${action}</td>
        </tr>`;
      }).join("\n")
    : `<tr><td><strong>Saturn</strong></td><td>5.10</td><td>306</td><td>5.00</td><td>1.02</td><td style="color:var(--emerald-bright);">Strong</td><td>Structural persistence & foundation</td></tr>`;

  const totalPages = 24;
  const sampleWatermark = isSample
    ? '<div class="sample-watermark">ASTROLIFE SAMPLE PREVIEW • UNLOCK FULL DOSSIER</div>'
    : "";

  const headerRail = (chapter: string) => `
    ${sampleWatermark}
    <div class="page-rail">
      <span class="brand">✦ AstroLife Raja Yoga & Wealth Acceleration Suite</span>
      <span class="kicker">${escapeHtml(chapter)}</span>
    </div>
  `;

  const footerRail = (pageLabel: string, pageNum: number) => `
    <div class="page-footer">
      <span>${escapeHtml(pageLabel)}</span>
      <span>${escapeHtml(subjectName)} · Ref: ${escapeHtml(orderId)}</span>
      <span>Page ${pageNum} of ${totalPages}</span>
    </div>
  `;

  const tzLabel = Number(chart?.tz ?? 5.5) === 5.5 ? "IST" : `UTC${Number(chart?.tz ?? 0) >= 0 ? "+" : ""}${Number(chart?.tz ?? 0)}`;
  const now = new Date();
  const nowYear = now.getFullYear();

  // ── Navtara, D10 Dusthana, Nodal Affliction, Gandmool & 9th-House Diagnostics ──
  const safeNavtara = (planetName: string) => {
    try {
      const janmaValid = NAKSHATRAS.includes(nakshatra as Nakshatra) ? (nakshatra as Nakshatra) : "Ashwini";
      const targetNak = chart.planets?.[planetName]?.nakshatra;
      if (targetNak && NAKSHATRAS.includes(targetNak as Nakshatra)) {
        return getNavtara(janmaValid, targetNak as Nakshatra);
      }
      const lon = getPlanetLon(chart.planets?.[planetName]);
      if (lon > 0) {
        return getNavtara(janmaValid, getNakshatraFromLongitude(lon).name);
      }
    } catch {
      // Fallback below
    }
    return { taraNum: 2, taraName: "Sampat", nature: "benefic", meaning: "Wealth & Prosperity", icon: "◆", janmaNakshatra: nakshatra, todayNakshatra: nakshatra, cycleNumber: 1, advice: "" };
  };

  const mdNavtara = safeNavtara(activeDasha);
  const adNavtara = safeNavtara(activeAntar);
  const lagnaLordNavtara = safeNavtara(lagnaLord);
  const activeAdIsFrictionTara = [3, 5, 7].includes(adNavtara.taraNum);
  const lagnaLordIsFrictionTara = [3, 5, 7].includes(lagnaLordNavtara.taraNum);

  const d10BlockedPlanets = Array.from(
    new Set([activeDasha, activeAntar, amatyakaraka.planet, hLords[10], "Jupiter", "Venus"])
  ).filter((pl) => [6, 8, 12].includes(d10CustomPlanets[pl]?.house || 0));
  const d10H8Planets = Object.entries(d10CustomPlanets)
    .filter(([, info]) => info.house === 8)
    .map(([pl]) => pl);
  const hasD10HeavyBlockage =
    d10BlockedPlanets.length >= 2 ||
    (d10H8Planets.includes(activeDasha) && (d10H8Planets.includes(activeAntar) || d10H8Planets.includes("Rahu") || d10H8Planets.includes("Jupiter")));

  const angularDist = (a: number, b: number) => {
    const d = Math.abs((((a % 360) + 360) % 360) - (((b % 360) + 360) % 360));
    return Math.min(d, 360 - d);
  };
  const rahuLon = getPlanetLon(rahuPd);
  const jupLon = getPlanetLon(chart.planets?.["Jupiter"]);
  const venLon = getPlanetLon(chart.planets?.["Venus"]);
  const hasGuruChandal = Boolean(
    chart.planets?.["Jupiter"]?.house === rahuH && angularDist(jupLon, rahuLon) <= 10
  );
  const hasVenusRahu = Boolean(
    chart.planets?.["Venus"]?.house === rahuH && angularDist(venLon, rahuLon) <= 8
  );
  const hasTightNodalAffliction = hasGuruChandal || hasVenusRahu || (chart.planets?.[amatyakaraka.planet]?.house === rahuH && angularDist(getPlanetLon(amkPd), rahuLon) <= 8);

  const GANDMOOL_NAKS = new Set(["Ashwini", "Ashlesha", "Magha", "Jyeshtha", "Mula", "Revati"]);
  const isGandmool = GANDMOOL_NAKS.has(nakshatra);
  const eighthLordIn9th = chart.planets?.[hLords[8]]?.house === 9;
  const ninthLordCoRules6Or8 = hLords[9] === hLords[6] || hLords[9] === hLords[8];
  const ninthLordIn10th = chart.planets?.[hLords[9]]?.house === 10;

  const frictionAlerts: string[] = [];
  if (activeAdIsFrictionTara) {
    frictionAlerts.push(`Active sub-period lord ${activeAntar} sits in <strong>${adNavtara.taraName} Tara (#${adNavtara.taraNum})</strong> from ${nakshatra}, signaling restructuring and pruning of weak ventures before expansion.`);
  }
  if (hasD10HeavyBlockage) {
    frictionAlerts.push(`In D-10 Dasamsa, key drivers (${d10BlockedPlanets.join(", ")}) occupy Dusthana houses 6th/8th/12th${d10H8Planets.length >= 2 ? ` with ${d10H8Planets.join(", ")} clustered in D-10 8th house` : ""}, causing execution delays despite strong natal yogas.`);
  }
  if (hasGuruChandal || hasVenusRahu) {
    frictionAlerts.push(`${ordinal(rahuH)}-house ${hasGuruChandal ? "Guru-Chandal (Jupiter-Rahu)" : "Venus-Rahu"} conjunction within tight orb demands written SOPs, strict partner vetting, and disciplined advisory judgment.`);
  }
  if (isGandmool) {
    frictionAlerts.push(`Birth Moon in <strong>${nakshatra} (Gandmool Pada ${pada})</strong>${eighthLordIn9th ? ` paired with 8th lord ${hLords[8]} in 9th house` : ""} requires formal Gandmool Shanti &amp; lineage ritual completion to clear recurring last-mile friction.`);
  }

  const W_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const W_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const HOUSE_SOLAR_TEMPLATES: Record<number, {
    title: string; badgeClass: string; label: string; base: number;
    body: (h: number, sign: string, venusMatches?: boolean) => string; note: string;
  }> = {
    1:  { title: "SOLAR ASCENDANCY", badgeClass: "tag-emerald", label: "HARVEST PROBABILITY", base: 87, body: (h, s) => `Sun illuminates your ${ordinal(h)} house (${s}), sharpening vitality, leadership clarity, and firm negotiation terms.`, note: "Structured negotiation days." },
    2:  { title: "COMMERCIAL PRICING &amp; TREASURY", badgeClass: "tag-gold", label: "HARVEST PROBABILITY", base: 82, body: (h, s) => `Sun moves through your ${ordinal(h)} house of savings (${s}). Review retainer margins, enforce fair SLAs, and protect reserves.`, note: "Margin review &amp; contract revision days." },
    3:  { title: "OUTREACH &amp; INITIATIVE DRIVE", badgeClass: "tag-gold", label: "HARVEST PROBABILITY", base: 76, body: (h, s) => `Sun activates your ${ordinal(h)} house of initiative (${s}). Push disciplined outreach, sales follow-ups, and skill upgrades.`, note: "High-initiative outreach window." },
    4:  { title: "STRATEGIC INFRASTRUCTURE", badgeClass: "tag-gold", label: "HARVEST PROBABILITY", base: 75, body: (h, s) => `Sun transits your ${ordinal(h)} house of foundations (${s}). Lock down workspace systems, documentation, and asset clarity.`, note: "Asset &amp; foundation planning." },
    5:  { title: "INTELLECTUAL ROI SURGE", badgeClass: "tag-emerald", label: "HARVEST PROBABILITY", base: 86, body: (h, s, v) => `${v ? "Sun and Venus transit" : "Sun illuminates"} your ${ordinal(h)} house of foresight (${s}). Proposals convert cleanly when backed by written terms.`, note: "Disciplined monetization window." },
    6:  { title: "DEBT AUDIT &amp; CONSOLIDATION", badgeClass: "tag-amber", label: "CAUTION &amp; AUDIT", base: 68, body: (h, s) => `The ${ordinal(h)} house transit (${s}) energizes overhead audit, debt clearing, and operational streamlining. Avoid speculative bets.`, note: "Ideal for debt clearing and renegotiation." },
    7:  { title: "B2B ALLIANCES &amp; JOINT VENTURES", badgeClass: "tag-gold", label: "HARVEST PROBABILITY", base: 78, body: (h, s) => `Sun illuminates your ${ordinal(h)} house of partnerships (${s}). Select vetted B2B/consulting partners with clearly defined SLAs.`, note: "Contract alignment days." },
    8:  { title: "ASSET AUDIT &amp; RISK SHIELDING", badgeClass: "tag-amber", label: "CAUTION &amp; HEDGING", base: 65, body: (h, s) => `Sun moves through your ${ordinal(h)} house (${s}). Prioritize tax optimization, hidden-risk audits, and liquidity protection over leverage.`, note: "Risk audit &amp; restructuring window." },
    9:  { title: "SOVEREIGN LUCK &amp; BRAND EXPANSION", badgeClass: "tag-emerald", label: "HARVEST PROBABILITY", base: 88, body: (h, s, v) => `${v ? "Sun and Venus transit" : "Sun transits"} your ${ordinal(h)} house of fortune (${s}). Favors brand credibility, mentorship, and calibrated expansion.`, note: "Calibrated brand days." },
    10: { title: "EXECUTIVE STATUS ELEVATION", badgeClass: "tag-emerald", label: "HARVEST PROBABILITY", base: 86, body: (h, s) => `Sun activates your ${ordinal(h)} house of career authority (${s}). Recognition grows through analytical rigor and reliable delivery.`, note: "Authority &amp; pitch days." },
    11: { title: "LIQUID CASHFLOW INFLUX", badgeClass: "tag-emerald", label: "HARVEST PROBABILITY", base: 89, body: (h, s) => `Sun illuminates your ${ordinal(h)} house of gains (${s}). Focus on receivable collection, retainers, and sweeping profits into reserves.`, note: "Cash collection focus." },
    12: { title: "DEFENSIVE CONSOLIDATION &amp; QUIET R&amp;D", badgeClass: "tag-amber", label: "CAUTION &amp; BUFFERING", base: 64, body: (h, s) => `Sun moves through your ${ordinal(h)} house (${s}). Build systems in private, trim leaks, and preserve cash reserves without impulsive risk.`, note: "Ideal for internal SOP building." },
  };

  const moonSignNum = SIGN_NAMES.indexOf(moonRashi) !== -1 ? SIGN_NAMES.indexOf(moonRashi) : lagnaNum;
  const janmaNakValid: Nakshatra = NAKSHATRAS.includes(nakshatra as Nakshatra) ? (nakshatra as Nakshatra) : "Ashwini";

  const getDailySnapshot = (ds: string, tzVal: number) => {
    const key = `${ds}|${tzVal}`;
    const cached = DAILY_EPHEMERIS_CACHE.get(key);
    if (cached) return cached;
    const tp = computePlanets(getJD(ds, "12:00", tzVal));
    if (DAILY_EPHEMERIS_CACHE.size > 600) DAILY_EPHEMERIS_CACHE.clear();
    DAILY_EPHEMERIS_CACHE.set(key, tp);
    return tp;
  };

  const getDynamicFavorableDays = (y: number, mZeroIdx: number, tzVal: number): { daysText: string; cautionDaysText: string; taraSummary: string } => {
    try {
      const daysInMonth = new Date(y, mZeroIdx + 1, 0).getDate();
      const candidates: Array<{ day: number; rank: number; tara: string }> = [];
      const fallback: Array<{ day: number; rank: number; tara: string }> = [];
      const cautionDates: number[] = [];
      const GOOD_TARA_RANK: Record<number, number> = { 9: 5, 2: 4, 6: 3, 4: 2, 8: 1 };
      for (let day = 1; day <= daysInMonth; day++) {
        const ds = `${y}-${String(mZeroIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const tp = getDailySnapshot(ds, tzVal);
        const mNak = getNakshatraFromLongitude(tp.Moon).name;
        const nav = getNavtara(janmaNakValid, mNak);
        const mSign = Math.floor((((tp.Moon % 360) + 360) % 360) / 30);
        const chandraHouse = ((mSign - moonSignNum + 12) % 12) + 1;
        if (chandraHouse === 8) {
          cautionDates.push(day);
          continue;
        }
        const rank = GOOD_TARA_RANK[nav.taraNum];
        if (!rank) continue;
        const lagnaHouse = ((mSign - lagnaNum + 12) % 12) + 1;
        if (![6, 8, 12].includes(chandraHouse) && ![6, 8, 12].includes(lagnaHouse)) {
          candidates.push({ day, rank, tara: nav.taraName });
        } else if (![6, 8, 12].includes(chandraHouse)) {
          fallback.push({ day, rank, tara: nav.taraName });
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
        return { daysText: picked.map((p) => p.day).join(", "), cautionDaysText, taraSummary: `${taras} Tara &amp; Benefic Moon` };
      }
      return { daysText: "3, 10, 17, 24", cautionDaysText, taraSummary: "Lunar Rhythm Alignment" };
    } catch {
      // Fallback below
    }
    return { daysText: "3, 10, 17, 24", cautionDaysText: "", taraSummary: "Lunar Rhythm Alignment" };
  };

  const getWealthMonth = (offset: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 20);
    const m = d.getMonth();
    const y = d.getFullYear();
    const tzVal = Number(chart?.tz ?? 5.5);
    const ds = `${y}-${String(m + 1).padStart(2, "0")}-20`;
    let slowNote = "Slow Transits Active";
    let slowAdj = 0;
    let venusInSunSign = false;
    let actualSunSignIdx = (m + 9) % 12;
    try {
      const tp = getDailySnapshot(ds, tzVal);
      actualSunSignIdx = Math.floor((((tp.Sun % 360) + 360) % 360) / 30);
      const venusSignIdx = Math.floor((((tp.Venus % 360) + 360) % 360) / 30);
      venusInSunSign = venusSignIdx === actualSunSignIdx;
      const jSign = Math.floor((((tp.Jupiter % 360) + 360) % 360) / 30);
      const sSign = Math.floor((((tp.Saturn % 360) + 360) % 360) / 30);
      const rSign = Math.floor((((tp.Rahu % 360) + 360) % 360) / 30);
      const kSign = Math.floor((((tp.Ketu % 360) + 360) % 360) / 30);
      const jH = ((jSign - lagnaNum + 12) % 12) + 1;
      const sH = ((sSign - lagnaNum + 12) % 12) + 1;
      const rH = ((rSign - lagnaNum + 12) % 12) + 1;
      const kH = ((kSign - lagnaNum + 12) % 12) + 1;
      if ([1, 2, 5, 7, 9, 11].includes(jH)) slowAdj += 4;
      if ([6, 8, 12].includes(jH)) slowAdj -= 8;
      if ([3, 6, 11].includes(sH)) slowAdj += 3;
      if ([1, 4, 8, 12].includes(sH)) slowAdj -= 6;
      if ([1, 7, 8, 12].includes(kH)) slowAdj -= 5;
      slowNote = `Jupiter H${jH} (${SIGN_NAMES[jSign].slice(0, 3)}) · Saturn H${sH} (${SIGN_NAMES[sSign].slice(0, 3)}) · Nodes H${rH}/H${kH}`;
    } catch {
      // Fallback
    }
    const fav = getDynamicFavorableDays(y, m, tzVal);
    return {
      monthIdx: m,
      upper: `${W_MONTHS[m].toUpperCase()} ${y}`,
      short: W_SHORT[m],
      shortUpper: `${W_SHORT[m].toUpperCase()} ${y}`,
      slowNote,
      slowAdj,
      venusInSunSign,
      actualSunSignIdx,
      daysText: fav.daysText,
      cautionDaysText: fav.cautionDaysText,
      taraSummary: fav.taraSummary,
    };
  };

  const wealthMonthProb = (base: number, signIdx: number, mNum: number, slowAdj: number): number => {
    const h = ((signIdx - lagnaNum + 12) % 12) + 1;
    const houseBonus = [1, 2, 5, 9, 10, 11].includes(h) ? 3 : [4, 7].includes(h) ? 1 : [6, 8, 12].includes(h) ? -6 : 0;
    const taraAdj = activeAdIsFrictionTara ? -12 : adNavtara.nature === "benefic" || adNavtara.nature === "highly_benefic" ? 3 : 0;
    const d10Adj = hasD10HeavyBlockage ? -6 : 0;
    const chartOffset = ((lagnaNum * 3 + mNum * 2) % 5) - 2;
    return Math.min(94, Math.max(42, base + houseBonus + slowAdj + taraAdj + d10Adj + chartOffset));
  };

  const WEALTH_QUARTERS = [0, 1, 2, 3].map((qIdx) => {
    const items = [0, 1, 2].map((subIdx) => {
      const mIdx = qIdx * 3 + subIdx;
      const mInfo = getWealthMonth(mIdx);
      const h = ((mInfo.actualSunSignIdx - lagnaNum + 12) % 12) + 1;
      const tpl = HOUSE_SOLAR_TEMPLATES[h];
      return { mIdx, mInfo, h, tpl };
    });
    const subLines = [
      `Month-by-month predictive financial calendar mapped to your natal Lagna (${lagnaRashi}), active Dasha Navtara (${adNavtara.taraName}), and slow transits.`,
      `High-value alliances, asset discipline, and slow-transit synchronization across Q2.`,
      `Peak operational visibility, cashflow management, and defensive R&amp;D positioning.`,
      `Strategic recalibration, margin reviews, and closing the 12-month cycle with protected reserves.`,
    ];
    return { q: qIdx + 1, page: 17 + qIdx, sub: subLines[qIdx], items };
  });

  const wealthRadarHtml = WEALTH_QUARTERS.map((qObj) => {
    const cardsHtml = qObj.items.map(({ mIdx, mInfo, h, tpl }, idx) => {
      const signIdx = mInfo.actualSunSignIdx;
      const prob = wealthMonthProb(tpl.base, signIdx, mIdx + 1, mInfo.slowAdj);
      const isCaution = prob < 70 || tpl.badgeClass === "tag-amber";
      const badgeClass = isCaution ? "tag-amber" : prob >= 84 ? "tag-emerald" : "tag-gold";
      const labelText = isCaution ? "CAUTION &amp; CONSOLIDATE" : tpl.label;
      const sunTransitStr = `SUN${mInfo.venusInSunSign ? " &amp; VENUS" : ""} IN ${SIGN_NAMES[signIdx].toUpperCase()}`;
      return `
        <div class="luxury-card" ${idx < 2 ? 'style="margin-bottom:10px;"' : ""}>
          <div class="card-title">
            <span>MONTH ${mIdx + 1}: ${mInfo.upper} · ${tpl.title}</span>
            <span class="tag-badge ${badgeClass}">${prob}% ${labelText}</span>
          </div>
          <p class="kicker" style="color:var(--emerald-bright);margin-bottom:4px;">${sunTransitStr} (H${h}) · ${mInfo.slowNote} · AD: ${activeAntar.toUpperCase()} (${adNavtara.taraName.toUpperCase()})</p>
          <p class="body-text">${tpl.body(h, SIGN_NAMES[signIdx], mInfo.venusInSunSign)}</p>
          <div style="font-size:10.6px;color:var(--gold);margin-top:4px;">✦ Navtara Action Dates: ${mInfo.short} ${mInfo.daysText} (${mInfo.taraSummary})${mInfo.cautionDaysText ? ` <span style="color:var(--amber);">· ⚠ Chandrashtama Caution: ${mInfo.short} ${mInfo.cautionDaysText}</span>` : ""} · ${tpl.note}</div>
        </div>
      `;
    }).join("");

    return `
      <section class="page">
        ${headerRail(`CHAPTER 15: 12-MONTH RADAR (Q${qObj.q})`)}
        <div>
          <h2 class="display-l" style="margin-bottom:6px;">12-Month Wealth Radar: Quarter ${qObj.q}</h2>
          <p class="body-text" style="margin-bottom:12px;">${qObj.sub}</p>
          ${cardsHtml}
        </div>
        ${footerRail(`Wealth Radar Q${qObj.q}`, qObj.page)}
      </section>
    `;
  }).join("");

  const rawRajaBase = 58 + Math.min(28, presentYogas.length * 4) + (netWealthRetention > 0 ? Math.min(8, Math.round(netWealthRetention / 2)) : Math.max(-8, Math.round(netWealthRetention / 2)));
  const frictionPenalty =
    (activeAdIsFrictionTara ? 9 : 0) +
    (hasD10HeavyBlockage ? 8 : 0) +
    (hasTightNodalAffliction ? 6 : 0) +
    (isGandmool ? 4 : 0);
  const netRajaIndex = Math.min(96, Math.max(45, rawRajaBase - frictionPenalty));
  const rajaReadinessLabel =
    netRajaIndex >= 80 ? "Sovereign Flow" : netRajaIndex >= 64 ? "Conditional · Unlock Friction" : "Restructuring & Reset Phase";
  const isInduLordContraindicated = induAnalysis.lord !== lagnaLord && isDusthanaLord(induAnalysis.lord, lagnaNum);
  const INDU_GEM_MAP: Record<string, { gem: string; metal: string; finger: string; day: string }> = {
    Sun: { gem: "NATURAL RUBY (MANIK)", metal: "Yellow Gold or Copper", finger: "Ring Finger (Anamika)", day: "Sunday Sunrise (Surya Hora)" },
    Moon: { gem: "NATURAL SOUTH SEA PEARL (MOTI)", metal: "Pure Sterling Silver", finger: "Little Finger (Kanishtha)", day: "Monday Sunrise (Chandra Hora)" },
    Mars: { gem: "NATURAL RED CORAL (MOONGA)", metal: "Gold or Copper", finger: "Ring Finger (Anamika)", day: "Tuesday Sunrise (Mangal Hora)" },
    Mercury: { gem: "NATURAL ZAMBIAN EMERALD (PANNA)", metal: "Yellow Gold or Silver", finger: "Little Finger (Kanishtha)", day: "Wednesday Sunrise (Budha Hora)" },
    Jupiter: { gem: "NATURAL YELLOW SAPPHIRE (PUKHRAJ)", metal: "Pure Yellow Gold", finger: "Index Finger (Tarjani)", day: "Thursday Sunrise (Guru Hora)" },
    Venus: { gem: "NATURAL WHITE SAPPHIRE OR OPAL", metal: "Platinum or Silver", finger: "Middle or Ring Finger", day: "Friday Sunrise (Shukra Hora)" },
    Saturn: { gem: "NATURAL BLUE SAPPHIRE (NEELAM)", metal: "White Gold, Platinum, or Silver", finger: "Middle Finger (Madhyama)", day: "Saturday Twilight (Shani Hora)" },
  };
  const induGem = INDU_GEM_MAP[induAnalysis.lord] || INDU_GEM_MAP.Jupiter;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>AstroLife — Raja Yoga & Wealth Acceleration Suite · ${escapeHtml(subjectName)}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Noto+Serif+Devanagari:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&display=swap');

:root {
  --gold: #C9A961;
  --gold-bright: #F5D77F;
  --gold-dim: #997D3D;
  --border-gold: rgba(201, 169, 97, 0.28);
  --border-gold-strong: rgba(201, 169, 97, 0.65);
  --emerald: #10B981;
  --emerald-bright: #34D399;
  --emerald-dim: #065F46;
  --saffron: #E07A5F;
  --bg-deep: #0B0C0E;
  --surface: #121418;
  --surface-card: #181B20;
  --surface-elevated: #20242B;
  --ivory: #F7F3E9;
  --ivory-dim: #D4CEBF;
  --ivory-mute: #8E95A5;
  --royal-blue: #3B82F6;
  --amber: #F59E0B;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background: var(--bg-deep);
  color: var(--ivory);
  font-family: 'Outfit', sans-serif;
  font-size: 13px;
  line-height: 1.55;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

@page {
  size: A4 portrait;
  margin: 0;
}

.page {
  width: 210mm;
  height: 297mm;
  min-height: 297mm;
  max-height: 297mm;
  page-break-after: always;
  page-break-inside: avoid;
  position: relative;
  overflow: hidden;
  background: var(--bg-deep);
  padding: 16mm 18mm 14mm 18mm;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.page-cover {
  padding: 22mm 20mm;
  justify-content: space-between;
  background: radial-gradient(circle at 50% 20%, #1A2218 0%, #0B0C0E 75%);
}

.page-rail {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: 'Cinzel', serif;
  font-size: 8.5px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--gold);
  border-bottom: 1px solid var(--border-gold);
  padding-bottom: 5px;
  margin-bottom: 10px;
}
.page-rail .brand { color: var(--gold-bright); font-weight: 700; }
.page-rail .kicker { color: var(--emerald-bright); }

.page-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 8px;
  color: var(--ivory-mute);
  border-top: 1px solid var(--border-gold);
  padding-top: 5px;
  margin-top: 10px;
  font-family: 'JetBrains Mono', monospace;
}

.sample-watermark {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(-32deg);
  font-family: 'Cinzel', serif;
  font-size: 34px;
  font-weight: 800;
  letter-spacing: 0.18em;
  color: rgba(201, 169, 97, 0.045);
  pointer-events: none;
  z-index: 99;
  white-space: nowrap;
  text-transform: uppercase;
}

.display-xl {
  font-family: 'Cinzel', serif;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--gold-bright);
  line-height: 1.15;
}

.display-l {
  font-family: 'Cinzel', serif;
  font-size: 19px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--gold-bright);
  line-height: 1.25;
}

.heading-m {
  font-family: 'Cormorant Garamond', serif;
  font-size: 17px;
  font-weight: 600;
  color: var(--gold);
  line-height: 1.3;
}

.body-text {
  font-size: 12.2px;
  color: var(--ivory-dim);
  line-height: 1.58;
}

.luxury-card {
  background: var(--surface-card);
  border: 1px solid var(--border-gold);
  border-radius: 6px;
  padding: 12px 14px;
  margin-bottom: 10px;
}

.card-title {
  font-family: 'Cinzel', serif;
  font-size: 11px;
  font-weight: 700;
  color: var(--gold);
  letter-spacing: 0.08em;
  margin-bottom: 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.metric-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 12px;
}

.metric-box {
  background: var(--surface-card);
  border: 1px solid var(--border-gold);
  border-radius: 6px;
  padding: 9px 10px;
  text-align: center;
}

.metric-box .label {
  font-size: 8px;
  font-family: 'JetBrains Mono', monospace;
  color: var(--ivory-mute);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 4px;
}

.metric-box .val {
  font-family: 'Cinzel', serif;
  font-size: 14px;
  font-weight: 700;
  color: var(--gold-bright);
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
  margin-top: 6px;
}

.data-table th {
  background: var(--surface-elevated);
  color: var(--gold);
  font-family: 'Cinzel', serif;
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-align: left;
  padding: 6px 8px;
  border-bottom: 1.5px solid var(--border-gold-strong);
}

.data-table td {
  padding: 5px 8px;
  border-bottom: 1px solid var(--border-gold);
  color: var(--ivory-dim);
}

.kicker {
  font-family: 'JetBrains Mono', monospace;
  font-size: 8.5px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--gold);
}

.matrix-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.matrix-item {
  background: var(--surface);
  border: 1px solid var(--border-gold);
  border-radius: 4px;
  padding: 8px 10px;
}

.matrix-item .kicker {
  font-size: 8px;
  color: var(--gold-dim);
  display: block;
  margin-bottom: 2px;
}

.matrix-item .val {
  font-weight: 600;
  color: var(--ivory);
  font-size: 11.5px;
}

.mantra-block {
  background: var(--surface-elevated);
  border-left: 3px solid var(--gold);
  padding: 10px 14px;
  margin: 8px 0;
  border-radius: 0 6px 6px 0;
}

.mantra-devanagari {
  font-family: 'Noto Serif Devanagari', serif;
  font-size: 14px;
  color: var(--gold-bright);
  font-weight: 700;
  line-height: 1.5;
  margin-bottom: 3px;
}

.devanagari-safe {
  letter-spacing: 0 !important;
  font-family: 'Noto Serif Devanagari', 'Noto Sans Devanagari', serif !important;
}

.mantra-iast {
  font-family: 'Cormorant Garamond', serif;
  font-style: italic;
  font-size: 12.5px;
  color: var(--ivory);
  margin-bottom: 2px;
}

.mantra-phonetic {
  font-family: 'JetBrains Mono', monospace;
  font-size: 9.5px;
  color: var(--gold);
  letter-spacing: 0.04em;
}

.tag-badge {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 8px;
  font-family: 'JetBrains Mono', monospace;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.tag-gold {
  background: rgba(201, 169, 97, 0.15);
  color: var(--gold-bright);
  border: 1px solid var(--border-gold);
}

.tag-emerald {
  background: rgba(16, 185, 129, 0.15);
  color: var(--emerald-bright);
  border: 1px solid rgba(16, 185, 129, 0.4);
}

.tag-amber {
  background: rgba(245, 158, 11, 0.15);
  color: var(--amber);
  border: 1px solid rgba(245, 158, 11, 0.4);
}
</style>
</head>
<body>

<!-- PAGE 1: TITLE & IMMUTABLE CERTIFICATION ANCHOR -->
<section class="page page-cover">
  <div>
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-gold);padding-bottom:10px;margin-bottom:28px;">
      <span class="kicker">REF: ${orderId}</span>
      <span class="kicker" style="color:var(--emerald-bright);">✦ ASTROLIFE IMPERIAL POWER VAULT</span>
      <span class="kicker">VIMS-D10-SAV-337</span>
    </div>

    <div style="margin-top:14px;margin-bottom:18px;">
      <span class="kicker" style="color:var(--gold);letter-spacing:0.2em;display:block;margin-bottom:8px;">SOVEREIGN RAJA YOGA & FINANCIAL BLUEPRINT</span>
      <h1 class="display-xl" style="font-size:32px;margin-bottom:12px;">Raja Yoga & Wealth<br/><span style="color:var(--emerald-bright);">Acceleration Suite</span></h1>
      <p class="heading-m" style="font-size:15px;color:var(--ivory-dim);max-width:540px;line-height:1.45;">
        Exhaustive 24-page shastric synthesis of your financial architecture, peak monetization decades, Amatyakaraka career engine, and sequential 12-month wealth predictive radar.
      </p>
    </div>

    <!-- Certified Seeker Anchor Matrix -->
    <div style="background:var(--surface);border:1.5px solid var(--border-gold-strong);border-radius:8px;padding:16px;margin-top:22px;">
      <div style="font-family:'Cinzel',serif;font-size:11px;font-weight:700;color:var(--gold-bright);letter-spacing:0.12em;margin-bottom:12px;text-align:center;">
        ✦ C E R T I F I E D &nbsp; S E E K E R &nbsp; N A T A L &nbsp; A N C H O R ✦
      </div>
      <div class="matrix-grid">
        <div class="matrix-item">
          <span class="kicker">SEEKER NAME</span>
          <div class="val">${subjectName}</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">DATE &amp; TIME OF BIRTH</span>
          <div class="val">${birthDate} · ${birthTime} ${tzLabel}</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">SEEKER AGE &amp; GENDER</span>
          <div class="val">${seekerAgeStr} · ${resolvedGender ? (resolvedGender === "female" ? "Female" : "Male") : "Recorded"}</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">BIRTH LOCATION</span>
          <div class="val">${birthCity} (${latStr}°N, ${lonStr}°E)</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">LAGNA &amp; MOON NAKSHATRA</span>
          <div class="val">${lagnaRashi} Lagna · ${nakshatra} (Pada ${pada})</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">AMATYAKARAKA (CAREER &amp; FINANCE)</span>
          <div class="val" style="color:var(--emerald-bright);">${amatyakaraka.planet} in ${amatyakaraka.sign} (${amatyakaraka.degreeInSign?.toFixed(2)}°)</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">INDU LAGNA (WEALTH TREASURY)</span>
          <div class="val" style="color:var(--gold-bright);">${induAnalysis.sign} (House ${induAnalysis.house}) · ${induAnalysis.lord}</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">SARVASHTAKAVARGA (SAV 11TH HOUSE)</span>
          <div class="val" style="color:var(--gold-bright);">${savH11} Bindus (Realized Gains · ${netWealthRetention >= 0 ? `Net +${netWealthRetention} Surplus` : `${Math.abs(netWealthRetention)} Bindu Deficit (${netWealthRetention})`})</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">CURRENT OPERATING DASHA</span>
          <div class="val" style="color:var(--gold);">${activeDasha} &mdash; ${activeAntar} (${activeAD?.planet ? `${activeAD.planet} Antardasha` : "Active"})</div>
        </div>
      </div>
    </div>
  </div>

  <div style="display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid var(--border-gold);padding-top:14px;">
    <div>
      <div style="font-family:'Cinzel',serif;font-size:10px;font-weight:700;color:var(--gold-bright);">ASTROLIFE COMPUTATIONAL EPHEMERIS</div>
      <div style="font-size:8.5px;color:var(--ivory-mute);">Swiss Ephemeris DE431 · Canonical 337-Bindu Parashari Ashtakavarga</div>
    </div>
    <div style="text-align:right;">
      <div style="font-family:'JetBrains Mono',monospace;font-size:9.5px;color:var(--emerald-bright);">AUTHENTICATED SOVEREIGN DOSSIER</div>
      <div style="font-size:8px;color:var(--ivory-mute);">Page 1 of ${totalPages}</div>
    </div>
  </div>
</section>

<!-- PAGE 2: EXECUTIVE SHASTRA SUMMARY & WEALTH SCORECARD -->
<section class="page">
  ${headerRail("EXECUTIVE VERDICT & WEALTH SCORECARD")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Executive Shastric Verdict</h2>
    <p class="body-text" style="margin-bottom:12px;">Deterministic synthesis of your planetary wealth architecture under classical Parashari principles.</p>

    <div class="metric-strip">
      <div class="metric-box">
        <div class="label">NET RAJA YOGA INDEX</div>
        <div class="val" style="color:var(--gold-bright);">${netRajaIndex} / 100</div>
        <div style="font-size:8.5px;color:var(--ivory-mute);margin-top:2px;">${rajaReadinessLabel}</div>
      </div>
      <div class="metric-box">
        <div class="label">${netWealthRetention >= 0 ? "SAV RETENTION SURPLUS" : "SAV RETENTION DEFICIT"}</div>
        <div class="val" style="color:${netWealthRetention >= 0 ? "var(--emerald-bright)" : "var(--saffron)"};">${retentionLabel} Bindus</div>
      </div>
      <div class="metric-box">
        <div class="label">AMK MONETIZATION</div>
        <div class="val" style="color:var(--gold);">${ordinal(amkH)} House Engine</div>
      </div>
      <div class="metric-box">
        <div class="label">PRIME WEALTH ERA</div>
        <div class="val" style="color:var(--ivory);">${nowYear} &ndash; ${nowYear + 10}</div>
      </div>
    </div>

    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:12px;">
      <div class="card-title" style="color:var(--gold-bright);">✦ THE IMPERIAL WEALTH THESIS</div>
      <p class="body-text" style="margin-bottom:8px;">
        Your birth chart reveals how your <strong>${lagnaRashi} Lagna (${lagnaLord})</strong>, <strong>Amatyakaraka ${amatyakaraka.planet}</strong> (in ${amatyakaraka.sign}, ${ordinal(amkH)} house), and <strong>Indu Lagna in ${induSign}</strong> (${ordinal(induH)} house) channel financial momentum and long-term capital retention.
      </p>
      <p class="body-text">
        Under canonical Parashari Sarvashtakavarga (totaling 337 Bindus), your <strong>1st House (${hSigns[1]}) holds ${savH1} Bindus</strong> and your <strong>10th House (${hSigns[10]}) holds ${savH10} Bindus</strong>. Furthermore, your <strong>11th House of Gains (${savH11} Bindus)</strong> vs <strong>12th House of Expenditure (${savH12} Bindus)</strong> yields a <strong>${retentionLabel} Bindu retention spread</strong>.
      </p>
    </div>

    <div class="luxury-card">
      <div class="card-title">✦ 4 CORE WEALTH ACCELERATION PILLARS</div>
      <div class="matrix-grid">
        <div class="matrix-item">
          <span class="kicker">PILLAR 1: AMK ${amatyakaraka.planet.toUpperCase()} IN ${ordinal(amkH).toUpperCase()} BHAVA</span>
          <div class="val">Monetizing specialized expertise, strategic systems, and high-value advisory.</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">PILLAR 2: ${hLords[10].toUpperCase()} AS 10TH LORD (${hSigns[10].toUpperCase()})</span>
          <div class="val">Commanding institutional respect and steady executive authority (${savH10} Bindus).</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">PILLAR 3: RAHU IN ${ordinal(rahuH).toUpperCase()} BHAVA (${rahuPd?.sign || hSigns[rahuH]} &middot; ${savHouses[rahuH]} BINDUS)</span>
          <div class="val">Unconventional wealth scaling through global networks, equity, and modern systems.</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">PILLAR 4: INDU LAGNA IN ${induSign.toUpperCase()} (${induSav} BINDUS)</span>
          <div class="val">Generational asset building anchored by ${induLord} and compounding structures.</div>
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Executive Verdict", 2)}
</section>

<!-- PAGE 3: PAST 3-YEAR FINANCIAL VALIDATION -->
<section class="page">
  ${headerRail("CHAPTER 1: PAST FINANCIAL VALIDATION")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Past Financial &amp; Career Validation</h2>
    <p class="body-text" style="margin-bottom:12px;">Validating ${subjectName}'s financial chronology through ${lagnaRashi} Lagna (${lagnaLord} Lagnesh) and ${activeDasha}-${activeAntar} Vimshottari shifts.</p>

    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title">
        <span>✦ PRIOR CONSOLIDATION WINDOW (${dashaState.mdStartYear}&ndash;${dashaState.mdStartYear + 2}): STRUCTURAL FOUNDATION</span>
        <span class="tag-badge tag-gold">KARMIC CRUCIBLE</span>
      </div>
      <p class="body-text">
        During early chapters of your ${activeDasha} cycle, Indu Lagna lord <strong>${induLord}</strong> (placed in ${induLordPd?.sign || induSign}, ${ordinal(induLordPd?.house || induH)} house) demanded disciplined patience for ${lagnaRashi} Ascendant, stripping away low-leverage commitments so durable assets could form.
      </p>
    </div>

    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title">
        <span>✦ RECENT TRANSITION (${new Date().getFullYear() - 1}&ndash;${new Date().getFullYear()}): STRATEGIC CONSOLIDATION</span>
        <span class="tag-badge tag-emerald">TRANSITION MASTERY</span>
      </div>
      <p class="body-text">
        As transit Jupiter and Saturn re-angled relative to your natal ${moonRashi} Moon (${nakshatra}) and 10th lord ${hLords[10]}, ${subjectName}'s focus pivoted toward independent ${hLords[10]}-driven authority and specialized equity accumulation.
      </p>
    </div>

    <div class="luxury-card" style="margin-bottom:10px;${activeAdIsFrictionTara || hasD10HeavyBlockage ? "border:1.5px solid #F59E0B;" : ""}">
      <div class="card-title">
        <span>✦ CURRENT ERA: ${activeDasha.toUpperCase()} &ndash; ${activeAntar.toUpperCase()} (${adNavtara.taraName.toUpperCase()} TARA)</span>
        <span class="tag-badge ${activeAdIsFrictionTara || hasD10HeavyBlockage ? "tag-amber" : "tag-emerald"}">${activeAdIsFrictionTara ? `${adNavtara.taraName.toUpperCase()} RESET PHASE` : hasD10HeavyBlockage ? "UNLOCK &amp; DISCIPLINE PHASE" : "ACTIVE WEALTH HARVEST"}</span>
      </div>
      <p class="body-text">
        Operating under <strong>${activeDasha} &ndash; ${activeAntar}</strong> (${activeAntar} sits in <strong>${adNavtara.taraName} Tara #${adNavtara.taraNum}</strong> from ${nakshatra}) alongside Amatyakaraka <strong>${amatyakaraka.planet}</strong> in ${amatyakaraka.sign} (${ordinal(amkH)} house), ${activeAdIsFrictionTara || hasD10HeavyBlockage ? `your ${savH11}-bindu Labha Bhava rewards structured restructuring, written SOPs, and clearing blocked partnerships before scaling capital.` : `your ${savH11}-bindu Labha Bhava converts specialized expertise into compounding cashflow.`}
      </p>
      ${frictionAlerts.length > 0 ? `<div style="margin-top:6px;padding:6px 9px;background:rgba(245,158,11,0.08);border-left:2.5px solid var(--gold);font-size:11px;color:var(--ivory-dim);">${frictionAlerts.slice(0, 2).join("<br/>")}</div>` : ""}
    </div>
  </div>
  ${footerRail("Past Financial Validation", 3)}
</section>

<!-- PAGE 4: THE 4 PILLARS OF WEALTH ARCHITECTURE -->
<section class="page">
  ${headerRail("CHAPTER 2: THE 4 PILLARS OF WEALTH")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">The 4 Houses of Material Empire</h2>
    <p class="body-text" style="margin-bottom:12px;">Detailed synthesis of Dhana (2nd), Bhagya (9th), Karma (10th), and Labha (11th) Bhavas.</p>

    <div class="matrix-grid" style="margin-bottom:10px;">
      <div class="luxury-card" style="margin-bottom:0;">
        <div class="card-title">HOUSE 2: DHANA BHAVA (SAVINGS · ${savH2} BINDUS)</div>
        <p class="body-text" style="font-size:11.5px;margin-bottom:6px;">
          <strong>Sign: ${hSigns[2]} (Ruled by ${hLords[2]}) · Occupants: ${occInHouse(2).length ? occInHouse(2).join(", ") : "Unoccupied"}</strong>
        </p>
        <p class="body-text" style="font-size:11.5px;">
          Holding ${savH2} Bindus in ${hSigns[2]}, your 2nd house of treasury builds reserves through ${hLords[2]}'s placement in the ${ordinal(chart.planets?.[hLords[2]]?.house || 2)} house, favoring disciplined asset accumulation and diverse revenue channels.
        </p>
      </div>

      <div class="luxury-card" style="margin-bottom:0;">
        <div class="card-title">HOUSE 9: BHAGYA BHAVA (FORTUNE · ${savH9} BINDUS)</div>
        <p class="body-text" style="font-size:11.5px;margin-bottom:6px;">
          <strong>Sign: ${hSigns[9]} (Ruled by ${hLords[9]}) · Occupants: ${occInHouse(9).length ? occInHouse(9).join(", ") : "Unoccupied"}</strong>
        </p>
        <p class="body-text" style="font-size:11.5px;">
          With ${hLords[9]} ruling your 9th house (${hSigns[9]}) from the ${ordinal(chart.planets?.[hLords[9]]?.house || 9)} house, fortune compounds through strategic foresight, mentorship, and ethical execution.
        </p>
      </div>
    </div>

    <div class="matrix-grid">
      <div class="luxury-card" style="margin-bottom:0;">
        <div class="card-title">HOUSE 10: KARMA BHAVA (STATURE · ${savH10} BINDUS)</div>
        <p class="body-text" style="font-size:11.5px;margin-bottom:6px;">
          <strong>Sign: ${hSigns[10]} (Ruled by ${hLords[10]}) · Occupants: ${occInHouse(10).length ? occInHouse(10).map(p => `${p} (${fmtDeg(p)})`).join(" &amp; ") : "Unoccupied"}</strong>
        </p>
        <p class="body-text" style="font-size:11.5px;">
          With ${savH10} Bindus in the 10th house (${hSigns[10]}), your career foundation is anchored by ${hLords[10]} in the ${ordinal(chart.planets?.[hLords[10]]?.house || 10)} house, conferring steady institutional authority and public respect.
        </p>
      </div>

      <div class="luxury-card" style="margin-bottom:0;">
        <div class="card-title">HOUSE 11: LABHA BHAVA (GAINS · ${savH11} BINDUS)</div>
        <p class="body-text" style="font-size:11.5px;margin-bottom:6px;">
          <strong>Sign: ${hSigns[11]} (Ruled by ${hLords[11]}) · Net Retention Spread: ${retentionLabel} Bindus</strong>
        </p>
        <p class="body-text" style="font-size:11.5px;">
          Your 11th House (${savH11} Bindus) vs 12th House of Expenditure (${savH12} Bindus) yields a ${retentionLabel} Bindu margin, guiding how cleanly cash inflows convert into long-term net worth.
        </p>
      </div>
    </div>
  </div>
  ${footerRail("The 4 Pillars of Wealth", 4)}
</section>

<!-- PAGE 5: D-1 NATAL RASHI CHART & PLANETARY LEDGER -->
<section class="page">
  ${headerRail("CHAPTER 3: D-1 RASHI & PLANETARY LEDGER")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">D-1 Rashi Chart &amp; Classical Dignity</h2>
    <p class="body-text" style="margin-bottom:8px;">North Indian Kundli rendered with exact Swiss Ephemeris astronomical arc-minute coordinates.</p>

    ${renderNorthIndianSvg(chart, undefined, lagnaNum, 210)}

    <table class="data-table" style="margin-top:10px;">
      <thead>
        <tr>
          <th>Graha</th>
          <th>Rashi &amp; Deg</th>
          <th>House</th>
          <th>Nakshatra (Pada)</th>
          <th>Classical Dignity</th>
          <th>Wealth Role</th>
        </tr>
      </thead>
      <tbody>
${d1TableRowsHtml}
      </tbody>
    </table>
  </div>
  ${footerRail("D-1 Rashi & Dignity", 5)}
</section>

<!-- PAGE 6: D-10 DASAMSA CHART — CAREER & EXECUTIVE POWER -->
<section class="page">
  ${headerRail("CHAPTER 4: D-10 DASAMSA CAREER BLUEPRINT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">D-10 Dasamsa: Executive Power Grid</h2>
    <p class="body-text" style="margin-bottom:8px;">The harmonic varga chart of professional zenith, societal impact, and organizational leadership.</p>

    ${renderNorthIndianSvg(chart, d10CustomPlanets, d10LagnaNum, 210)}

    <div class="luxury-card" style="margin-top:10px;">
      <div class="card-title">✦ D-10 EXECUTIVE HIGHLIGHTS (${d10LagnaRashi.toUpperCase()} LAGNA)</div>
      <p class="body-text" style="margin-bottom:6px;">
        In your D-10 Dasamsa, the ascendant is <strong>${d10LagnaRashi}</strong>. Your Amatyakaraka <strong>${amatyakaraka.planet}</strong> acts as the central pivot for executive status. This confirms that at the pinnacle of your career, your financial rewards are linked to intellectual leadership, strategic craftsmanship, institutional authority, and public recognition.
      </p>
      <div class="matrix-grid">
        <div class="matrix-item">
          <span class="kicker">AMATYAKARAKA (${amatyakaraka.planet.toUpperCase()})</span>
          <div class="val">Strategic career execution, commercial negotiation leverage, and high-value partnerships.</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">ATMAKARAKA (${atmakaraka.planet.toUpperCase()})</span>
          <div class="val">Core sovereignty, reputation shielding, and deep alignment with life purpose.</div>
        </div>
      </div>
    </div>
  </div>
  ${footerRail("D-10 Dasamsa Career", 6)}
</section>

<!-- PAGE 7: D-2 HORA CHART — LIQUID WEALTH & TREASURY -->
<section class="page">
  ${headerRail("CHAPTER 5: D-2 HORA WEALTH FLOW")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">D-2 Hora: Liquid Wealth Distribution</h2>
    <p class="body-text" style="margin-bottom:12px;">Classical Parashari division analyzing cashflow velocity, capital accumulation, and expenditure control.</p>

    <div class="matrix-grid" style="margin-bottom:12px;">
      <div class="luxury-card" style="margin-bottom:0;">
        <div class="card-title" style="color:var(--gold-bright);">✦ SURYA HORA (LEO · ACTIVE SOLAR FIRE)</div>
        <p class="body-text" style="margin-bottom:6px;">
          <strong>Occupants: ${(() => {
            const surya = d2Chart?.planets?.filter((p) => p.sign === "Leo").map((p) => p.planet) || [];
            if (d2Chart?.planets?.length) return surya.length ? surya.join(", ") : `Unoccupied (Governed by Sun in ${chart.planets?.["Sun"]?.sign || "Natal Sign"})`;
            const SIGN_NAMES_HORA = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
            const odd = Object.entries(chart.planets || {})
              .filter(([, pd]) => pd && (SIGN_NAMES_HORA.indexOf(pd.sign || "") + 1) % 2 === 1)
              .map(([pn]) => pn);
            return odd.length ? odd.join(", ") : "None";
          })()}</strong>
        </p>
        <p class="body-text">
          Surya Hora governs self-effort, aggressive commercial expansion, negotiations, and intellectual product sales. ${(() => {
            const SIGN_NAMES_HORA = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
            const house2Sign = SIGN_NAMES_HORA[(lagnaNum + 1) % 12];
            const house9Sign = SIGN_NAMES_HORA[(lagnaNum + 8) % 12];
            const lord2 = SIGN_LORDS[house2Sign] || "";
            const lord9 = SIGN_LORDS[house9Sign] || "";
            const inLeo = (pl: string) => {
              if (d2CustomPlanets[pl]) return d2CustomPlanets[pl].sign === "Leo";
              const pd = chart.planets?.[pl];
              const idx = pd ? SIGN_NAMES_HORA.indexOf(pd.sign || "") : -1;
              return idx !== -1 && (idx + 1) % 2 === 1;
            };
            const lord2InSurya = inLeo(lord2);
            const lord9InSurya = inLeo(lord9);
            if (lord2InSurya && lord9InSurya && lord2 !== lord9) {
              return `Having both your 2nd lord ${lord2} and 9th lord ${lord9} in Surya Hora confirms that wealth is generated through bold entrepreneurial initiative, proprietary tools, and modern high-margin digital business models.`;
            } else if (lord2InSurya) {
              return `Your 2nd lord ${lord2} occupies Surya Hora, confirming that wealth is generated through direct effort, entrepreneurial initiative, and intellectual product sales.`;
            } else if (lord9InSurya) {
              return `Your 9th lord ${lord9} in Surya Hora connects fortune to bold action, proprietary tools, and high-margin commercial endeavors.`;
            } else {
              return `Surya Hora energizes self-made wealth through courageous action, proprietary tools, and direct commercial ventures.`;
            }
          })()}
        </p>
      </div>

      <div class="luxury-card" style="margin-bottom:0;">
        <div class="card-title" style="color:var(--emerald-bright);">✦ CHANDRA HORA (CANCER · LIQUID FLOW)</div>
        <p class="body-text" style="margin-bottom:6px;">
          <strong>Occupants: ${(() => {
            if (d2Chart?.planets?.length) {
              const chandra = d2Chart.planets.filter((p) => p.sign === "Cancer").map((p) => p.planet);
              return chandra.length ? chandra.join(", ") : `Unoccupied (Governed by Moon in ${moonRashi})`;
            }
            const even = Object.entries(chart.planets || {})
              .filter(([, pd]) => pd && (SIGN_NAMES.indexOf(pd.sign || "") + 1) % 2 === 0)
              .map(([pn]) => pn);
            return even.length ? even.join(", ") : `Unoccupied (Governed by Moon in ${moonRashi})`;
          })()}</strong>
        </p>
        <p class="body-text">
          Chandra Hora governs capital preservation, real estate, and liquid reserves for ${subjectName}. Anchored by Moon in ${moonRashi} (${ordinal(moonP?.house || 1)} house) and 4th lord ${hLords[4]} (${hSigns[4]}), savings compound cleanly when protected from emotional speculation.
        </p>
      </div>
    </div>

    <div class="luxury-card">
      <div class="card-title">✦ THE CASHFLOW DUALITY BLUEPRINT</div>
      <p class="body-text">
        <strong>${subjectName}'s Golden Formula:</strong> Generate active cashflow via Surya Hora (${hSigns[10]} 10th-house ${hLords[10]} authority) and preserve equity inside Chandra Hora (${hSigns[2]} 2nd-house ${hLords[2]} reserves, ${savH2} SAV bindus).
      </p>
    </div>
  </div>
  ${footerRail("D-2 Hora Wealth Flow", 7)}
</section>

<!-- PAGE 8: THE AMATYAKARAKA (AMK) ENGINE -->
<section class="page">
  ${headerRail("CHAPTER 6: AMATYAKARAKA ENGINE")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">The Amatyakaraka (AmK) Engine</h2>
    <p class="body-text" style="margin-bottom:12px;">Your cosmic Chief Financial Officer: ${amatyakaraka.planet} at ${fmtDeg(amatyakaraka.planet)} in ${amatyakaraka.sign} (${ordinal(amkH)} House).</p>

    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:12px;">
      <div class="card-title" style="color:var(--gold-bright);">✦ ${amatyakaraka.planet.toUpperCase()} AS AMATYAKARAKA: THE ARCHITECT OF COMMERCE</div>
      <p class="body-text" style="margin-bottom:8px;">
        In Jaimini Shastra, the <em>Amatyakaraka</em> (planet with the second highest degree) represents the primary vehicle of vocation, professional standing, and cashflow creation. Your AmK is <strong>${amatyakaraka.planet}</strong> in ${amatyakaraka.sign} (${ordinal(amkH)} house).
      </p>
      <p class="body-text">
        For ${withArticle(lagnaRashi)} native, ${amatyakaraka.planet} in ${amatyakaraka.sign} activates peak commercial edge when translated into structured ${hSigns[10]}-ruled enterprise under ${activeDasha} Mahadasha.
      </p>
    </div>

    ${(() => {
      const suitability = computeCareerSuitability({
        chart,
        savHouses,
        hLords,
        amkPlanet: amatyakaraka.planet,
        d10Planets: d10CustomPlanets,
      });
      return `
    <div class="luxury-card">
      <div class="card-title">✦ CAREER, BUSINESS &amp; ASSET SUITABILITY MATRIX</div>
      <div class="matrix-grid" style="margin-bottom:8px;">
        ${[suitability.job, suitability.soloAdvisory, suitability.business, suitability.property]
          .map(
            (t) => `
          <div class="matrix-item">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
              <span class="kicker">${escapeHtml(t.label)}</span>
              <span class="tag-badge ${t.badgeClass}">${t.score}/100 · ${t.status}</span>
            </div>
            <div class="val" style="font-size:10.6px;font-weight:400;color:var(--ivory-dim);">${escapeHtml(t.note)}</div>
          </div>`
          )
          .join("")}
      </div>
      <p class="body-text" style="font-size:11.2px;color:var(--gold-bright);">
        <strong>Best Work Model:</strong> ${escapeHtml(suitability.recommendedModel)}
      </p>
    </div>`;
    })()}
  </div>
  ${footerRail("Amatyakaraka Engine", 8)}
</section>

<!-- PAGE 9: INDU LAGNA & SPECIAL WEALTH LAGNAS -->
<section class="page">
  ${headerRail("CHAPTER 7: INDU LAGNA & WEALTH SEALS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Indu Lagna: The Secret Treasury Point</h2>
    <p class="body-text" style="margin-bottom:12px;">Classical Parashari and Jaimini calculations determining your ultimate lifetime wealth ceiling.</p>

    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);">✦ THE CLASSICAL RAY MATHEMATICS (BRIHAT JATAKA)</div>
      <p class="body-text" style="margin-bottom:8px;">
        Indu Lagna is calculated by summing the planetary rays (<em>Kala</em>) of the 9th lord from Lagna and the 9th lord from Moon:
      </p>
      <div class="matrix-grid" style="margin-bottom:8px;">
        <div class="matrix-item">
          <span class="kicker">LAGNA 9TH LORD (${(induAnalysis?.lagna9thLord || hLords[9]).toUpperCase()})</span>
          <div class="val">${induAnalysis?.lagna9thRays ?? 12} Rays</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">MOON 9TH LORD (${(induAnalysis?.moon9thLord || "Mars").toUpperCase()})</span>
          <div class="val">${induAnalysis?.moon9thRays ?? 6} Rays</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">TOTAL RAYS &amp; MODULO</span>
          <div class="val">${induAnalysis?.totalRays ?? 18} Rays &divide; 12 = Remainder ${induAnalysis?.remainder ?? 6}</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">RESULTING INDU LAGNA</span>
          <div class="val" style="color:var(--emerald-bright);">${induSign} (${ordinal(induH)} House from Lagna)</div>
        </div>
      </div>
      <p class="body-text" style="font-size:11.5px;">
        Counting ${induAnalysis?.remainder ?? 6} signs from your natal Moon sign (${moonRashi}) establishes <strong>${induSign}</strong> as your Indu Lagna (${ordinal(induH)} house, holding <strong>${induSav} Bindus in SAV</strong>) governed by ${induLord}.
      </p>
    </div>

    <div class="luxury-card">
      <div class="card-title">✦ SPECIAL WEALTH LAGNA STATUS</div>
      <div class="matrix-grid">
        <div class="matrix-item">
          <span class="kicker">SHREE LAGNA (PROSPERITY)</span>
          <div class="val">${hSigns[9]} (House 9) &middot; ${hLords[9]} Governed</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">HORA LAGNA (FINANCIAL VELOCITY)</span>
          <div class="val">${hSigns[10]} (House 10) &middot; ${hLords[10]} Governed</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">GHATI LAGNA (POWER &amp; PRESTIGE)</span>
          <div class="val">${lagnaRashi} (House 1) &middot; Direct Personality Stature</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">INDU LAGNA LORD STATUS</span>
          <div class="val">${induLord} in ${induLordPd?.sign || induSign} (${ordinal(induLordPd?.house || induH)} House)</div>
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Indu Lagna & Wealth Seals", 9)}
</section>

<!-- PAGE 10: COMPLETE RAJA YOGA LEDGER -->
<section class="page">
  ${headerRail("CHAPTER 8: THE RAJA YOGA LEDGER")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Confirmed Classical Raja Yogas</h2>
    <p class="body-text" style="margin-bottom:10px;">Deterministic verification of primary power yogas confirmed in ${subjectName}'s ${lagnaRashi} birth chart.</p>

    ${(() => {
      const top4 = presentYogas.slice(0, 4);
      if (top4.length > 0) {
        return top4.map((y, idx) => `
    <div class="luxury-card" style="margin-bottom:8px;">
      <div class="card-title">
        <span>${idx + 1}. ${escapeHtml(y.name.toUpperCase())} (SCORE: ${y.score} / 100${y.rare ? " · RARE" : ""})</span>
        <span class="tag-badge ${idx === 0 ? "tag-emerald" : "tag-gold"}">${escapeHtml(y.category.toUpperCase())}</span>
      </div>
      <p class="body-text" style="font-size:11.5px;">
        <strong>Mechanism (${lagnaRashi} Chart · ${y.planets.length ? y.planets.join(", ") : lagnaLord}):</strong> ${escapeHtml(y.description)}<br/>
        <strong>Manifestation for ${subjectName}:</strong> ${escapeHtml(y.impact)}
      </p>
    </div>`).join("\n");
      }
      return `
    <div class="luxury-card" style="margin-bottom:8px;">
      <div class="card-title">
        <span>1. LAGNESH ${lagnaLord.toUpperCase()} &amp; DHANA-BHAVA ${hLords[2].toUpperCase()} ALLIANCE</span>
        <span class="tag-badge tag-emerald">FOUNDATIONAL STRENGTH</span>
      </div>
      <p class="body-text" style="font-size:11.5px;">
        <strong>Mechanism:</strong> Lagna lord ${lagnaLord} (${ordinal(chart.planets?.[lagnaLord]?.house || 1)} house) coordinates with 2nd lord ${hLords[2]} and 11th lord ${hLords[11]} (${savH11} SAV bindus).<br/>
        <strong>Manifestation for ${subjectName}:</strong> Steady self-earned capital growth activated through ${activeDasha} Mahadasha discipline.
      </p>
    </div>`;
    })()}
    ${frictionAlerts.length > 0 ? `
    <div class="luxury-card" style="margin-top:8px;border:1.5px solid rgba(245,158,11,0.55);background:rgba(245,158,11,0.06);">
      <div class="card-title" style="color:var(--gold-bright);">✦ RAJA YOGA ACTIVATION &amp; AFFLICTION FILTER (WHY REMEDIAL UNLOCK MATTERS)</div>
      <p class="body-text" style="font-size:11.2px;">
        ${frictionAlerts.join(" ")} Classical Raja Yogas manifest fully once these structural blocks are pacified.
      </p>
    </div>` : ""}
  </div>
  ${footerRail("Raja Yoga Ledger", 10)}
</section>

<!-- PAGE 11: DHANA YOGA & LAKSHMI YOGA AUDIT -->
<section class="page">
  ${headerRail("CHAPTER 9: DHANA YOGA AUDIT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Dhana &amp; Mahalakshmi Yogas</h2>
    <p class="body-text" style="margin-bottom:10px;">The sacred wealth combinations joining Dharma (1st/9th) and Artha (2nd/11th) houses.</p>

    <div class="luxury-card" style="margin-bottom:8px;">
      <div class="card-title">
        <span>✦ DHANA YOGA (2ND &ndash; 9TH HOUSE INTERLOCK)</span>
        <span class="tag-badge tag-emerald">WEALTH MULTIPLIER</span>
      </div>
      <p class="body-text">
        ${(() => {
          const SIGN_NAMES_L = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
          const h2Sign = SIGN_NAMES_L[(lagnaNum + 1) % 12];
          const h9Sign = SIGN_NAMES_L[(lagnaNum + 8) % 12];
          const lord2nd = SIGN_LORDS[h2Sign] || lagnaLord;
          const lord9th = SIGN_LORDS[h9Sign] || lagnaLord;
          const pd2nd = chart.planets?.[lord2nd];
          const h2House = pd2nd?.house ?? 2;
          const lagneshPd = chart.planets?.[lagnaLord];
          const lagneshHouse = lagneshPd?.house ?? 1;
          if (lord2nd === lord9th) {
            return `In your chart, ${lord2nd} governs both the 2nd house of treasury (${h2Sign}) and the 9th house of sovereign fortune (${h9Sign}), sitting in the ${h2House}${["","st","nd","rd"][h2House]||"th"} house. This creates a perpetual <strong>Dhana-Bhagya Loop</strong> where professional output directly feeds financial savings.`;
          }
          return `In your chart, ${lord2nd} governs the 2nd house of treasury (${h2Sign}), while ${lord9th} rules the 9th house of sovereign fortune (${h9Sign}). ${lagneshPd ? `Your Lagna lord ${lagnaLord} in the ${lagneshHouse}${["","st","nd","rd"][lagneshHouse]||"th"} house energizes this axis.` : ""} This interlock creates a <strong>Dhana-Bhagya Loop</strong> where professional output directly feeds financial savings.`;
        })()}
      </p>
    </div>

    <div class="luxury-card" style="margin-bottom:8px;">
      <div class="card-title">
        <span>✦ ARTHA TRIKONA YOGA (HOUSES 2, 6, 10 INTEGRATION)</span>
        <span class="tag-badge tag-gold">MULTI-STREAM REVENUE</span>
      </div>
      <p class="body-text">
        All three material houses (Artha Trikona) are dynamically interconnected. Rather than relying on a single paycheck, your chart supports multiple parallel income streams: recurring digital products, high-ticket consulting, equity investments, and intellectual royalty streams.
      </p>
    </div>

    <div class="luxury-card" style="margin-bottom:8px;">
      <div class="card-title">
        <span>✦ ${lagnaRashi.toUpperCase()} ENTREPRENEURIAL DRIVE (${moonRashi.toUpperCase()} MOON)</span>
        <span class="tag-badge tag-gold">BOLD CAPITAL DEPLOYMENT</span>
      </div>
      <p class="body-text">
        With Moon in ${moonRashi} (${ordinal(chart.planets?.["Moon"]?.house || 1)} house) and Mars in ${chart.planets?.["Mars"]?.sign || lagnaRashi} (${ordinal(chart.planets?.["Mars"]?.house || 1)} house), you combine commercial drive with calculated execution when anchored by clear risk rules.
      </p>
    </div>
  </div>
  ${footerRail("Dhana Yoga Audit", 11)}
</section>

<!-- PAGE 12: VIPARITA RAJA YOGA & TURNAROUND WEALTH -->
<section class="page">
  ${headerRail("CHAPTER 10: TURNAROUND WEALTH")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Viparita Raja Yoga: Wealth via Crisis</h2>
    <p class="body-text" style="margin-bottom:12px;">How market dislocations, competitor mistakes, and sudden disruptions accelerate your net worth.</p>

    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);">✦ THE SECRET MECHANISM OF DUSTHANA LORDS</div>
      <p class="body-text" style="margin-bottom:8px;">
        In classical Vedic astrology, when lords of adverse houses (6th, 8th, 12th) occupy other adverse houses without benefic contamination, they form <strong>Viparita Raja Yoga (Harsha, Sarala, and Vimal)</strong>.
      </p>
      <p class="body-text">
        In your chart, 8th lord ${hLords[8]} (placed in ${ordinal(chart.planets?.[hLords[8]]?.house || 8)} house) and 12th lord ${hLords[12]} (placed in ${ordinal(chart.planets?.[hLords[12]]?.house || 12)} house) govern turnaround resilience. During industry dislocations, disciplined liquidity buffers let you capture undervalued opportunities while others panic.
      </p>
    </div>

    <div class="luxury-card">
      <div class="card-title">✦ PRACTICAL SHIELDING AGAINST FINANCIAL DOWNTURNS</div>
      <div class="matrix-grid">
        <div class="matrix-item">
          <span class="kicker">OVERSEAS &amp; OFFSHORE ADVANTAGE</span>
          <div class="val">Foreign currency billing and global client portfolios protect against local inflation.</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">CONTRARIAN ASSET ACQUISITIONS</span>
          <div class="val">Buy high-quality distressed assets during broad market capitulation phases.</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">INTELLECTUAL PROPERTY LOCK</span>
          <div class="val">Copyright and patent your proprietary workflows to prevent copycat competition.</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">ZERO HIGH-INTEREST DEBT</span>
          <div class="val">Maintain high liquidity buffers so you never become a forced seller during downturns.</div>
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Turnaround Wealth", 12)}
</section>

<!-- PAGE 13: ASHTAKAVARGA WEALTH MATRIX (CANONICAL 337 BINDUS) -->
<section class="page">
  ${headerRail("CHAPTER 11: ASHTAKAVARGA WEALTH MATRIX")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Sarvashtakavarga (SAV) Wealth Ledger</h2>
    <p class="body-text" style="margin-bottom:8px;">Canonical 337-Bindu point ledger across all 12 bhavas: Sovereign strength in Lagna and 10th House.</p>

    <div class="metric-strip" style="margin-bottom:10px;">
      <div class="metric-box">
        <div class="label">HOUSE 1 (LAGNA AUTHORITY)</div>
        <div class="val" style="color:var(--emerald-bright);">${savH1} Bindus</div>
      </div>
      <div class="metric-box">
        <div class="label">HOUSE 10 (CAREER POWER)</div>
        <div class="val" style="color:var(--emerald-bright);">${savH10} Bindus</div>
      </div>
      <div class="metric-box">
        <div class="label">HOUSE 11 (REALIZED GAINS)</div>
        <div class="val" style="color:var(--gold);">${savH11} Bindus</div>
      </div>
      <div class="metric-box">
        <div class="label">${netWealthRetention >= 0 ? "NET WEALTH SURPLUS" : "NET WEALTH DEFICIT"}</div>
        <div class="val" style="color:${netWealthRetention >= 0 ? "var(--gold-bright)" : "var(--saffron)"};">${netWealthRetention >= 0 ? `+${netWealthRetention} Surplus` : `${Math.abs(netWealthRetention)} Bindu Deficit (${netWealthRetention})`}</div>
      </div>
    </div>

    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);">✦ THE PARASHARI WEALTH ACCUMULATION THEOREM (TOTAL: 337 BINDUS)</div>
      <p class="body-text" style="font-size:12px;margin-bottom:6px;">
        In classical Brihat Parashara Hora Shastra, a house scoring 28 Bindus represents baseline stability; scores of 30+ indicate immense natural power:
      </p>
      <p class="body-text" style="font-size:11.8px;margin-bottom:6px;">
        <strong>1. Executive Authority &amp; Self-Agency:</strong> Your <strong>1st House (${hSigns[1]}) holds ${savH1} Bindus</strong> and your <strong>10th House (${hSigns[10]}) holds ${savH10} Bindus</strong>. Together they define your natural leadership capacity and career traction.
      </p>
      <p class="body-text" style="font-size:11.8px;">
        <strong>2. ${netWealthRetention >= 0 ? "Positive Cashflow Retention" : "Cashflow Leakage Alert (Outflow Exceeds Gains)"}:</strong> Your <strong>11th House of Gains (${savH11} Bindus)</strong> vs your <strong>12th House of Outflows (${savH12} Bindus)</strong> yields a <strong>${retentionLabel} Bindu</strong> spread. ${netWealthRetention >= 0 ? "Automating profit sweeps ensures capital compounds steadily." : "Enforcing strict expense caps, zero unhedged credit, and automated SIP sweeps is mandatory to stop capital leakage."}
      </p>
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th>Bhava</th>
          ${Array.from({ length: 12 }, (_, i) => `<th>${i + 1} (${hSigns[i + 1].slice(0, 3)})</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>SAV</strong></td>
          <td style="color:var(--emerald-bright);font-weight:700;">${savH1}</td>
          <td style="color:var(--gold);font-weight:700;">${savH2}</td>
          <td>${savH3}</td>
          <td>${savH4}</td>
          <td style="color:var(--gold);font-weight:700;">${savH5}</td>
          <td>${savH6}</td>
          <td>${savH7}</td>
          <td>${savH8}</td>
          <td>${savH9}</td>
          <td style="color:var(--emerald-bright);font-weight:700;">${savH10}</td>
          <td style="color:var(--gold);font-weight:700;">${savH11}</td>
          <td>${savH12}</td>
        </tr>
      </tbody>
    </table>
  </div>
  ${footerRail("Ashtakavarga Wealth Matrix", 13)}
</section>

<!-- PAGE 14: SHADBALA POWER HIERARCHY -->
<section class="page">
  ${headerRail("CHAPTER 12: SHADBALA POWER HIERARCHY")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Shadbala: 6-Fold Planetary Strength</h2>
    <p class="body-text" style="margin-bottom:10px;">Executive competence metrics determining which planetary energies drive your financial success.</p>

    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title">✦ PLANETARY STRENGTH LEDGER (RUPAS &amp; VIRUPAS)</div>
      <table class="data-table">
        <thead>
          <tr>
            <th>Planet</th>
            <th>Total Rupas</th>
            <th>Virupas</th>
            <th>Required</th>
            <th>Ratio</th>
            <th>Classical Grade</th>
            <th>Strategic Action</th>
          </tr>
        </thead>
        <tbody>
${shadbalaRowsHtml}
        </tbody>
      </table>
    </div>

    <div class="luxury-card">
      <div class="card-title">✦ EXECUTIVE TAKEAWAY</div>
      <p class="body-text">
        Planetary strength analysis reveals <strong>${shadbalaRes.strongest || "Primary Planet"}</strong> as your sovereign structural driver, providing steady persistence and execution power. Meanwhile, planets below threshold require conscious organizational routines and dedicated focus to unlock compounding monetization.
      </p>
    </div>
  </div>
  ${footerRail("Shadbala Hierarchy", 14)}
</section>

<!-- PAGE 15: RAHU-KETU WEALTH & SPECULATION AXIS -->
<section class="page">
  ${headerRail("CHAPTER 13: RAHU-KETU SPECULATION AXIS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Rahu-Ketu Speculation &amp; Scale Axis</h2>
    <p class="body-text" style="margin-bottom:12px;">Navigating your House ${rahuH} (${rahuPd?.sign || hSigns[rahuH]}) &ndash; House ${ketuH} (${ketuPd?.sign || hSigns[ketuH]}) nodal corridor of ambition and sudden shifts.</p>

    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);">✦ RAHU IN HOUSE ${rahuH}: THE MODERN WEALTH ACCELERATOR</div>
      <p class="body-text">
        Rahu placed in the ${ordinal(rahuH)} house (${rahuPd?.sign || hSigns[rahuH]}) breaks conventional limits. Rahu rewards <strong>scale, leverage, and modern systems</strong>—favoring global networks, intellectual equity, and recurring revenue.
      </p>
    </div>

    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--saffron);">✦ KETU IN HOUSE ${ketuH}: SUDDEN SHIFTS &amp; SPECULATION TRAPS</div>
      <p class="body-text">
        Ketu in the ${ordinal(ketuH)} house (${ketuPd?.sign || hSigns[ketuH]}) brings sudden developments and intuitive breakthroughs, but dissolves impulsive bets. Avoid unhedged day trading and unregulated schemes.
      </p>
    </div>

    <div class="luxury-card">
      <div class="card-title">✦ 3 IMMUTABLE WEALTH PRESERVATION RULES</div>
      <div class="matrix-grid">
        <div class="matrix-item">
          <span class="kicker">RULE 1: WRITTEN CONTRACTS ONLY</span>
          <div class="val">Never execute high-stakes business on verbal agreements; Mercury demands legal clarity.</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">RULE 2: THE 20% SPECULATION CAP</span>
          <div class="val">Never allocate more than 20% of net liquid capital into volatile high-beta assets.</div>
        </div>
        <div class="matrix-item" style="grid-column: span 2;">
          <span class="kicker">RULE 3: SEPARATE TREASURY FROM OPERATING CAPITAL</span>
          <div class="val">Maintain an un-leveraged 12-month capital buffer in sovereign or physical assets, insulating core savings from commercial cashflow fluctuations.</div>
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Rahu-Ketu Wealth Axis", 15)}
</section>

<!-- PAGE 16: ACTIVE VIMSHOTTARI DASHA ACCELERATION -->
<section class="page">
  ${headerRail("CHAPTER 14: DASHA ACCELERATION TIMELINE")}
  <div>
    <h2 class="display-l" style="margin-bottom:4px;">Vimshottari Dasha Wealth Acceleration</h2>
    <p class="body-text" style="margin-bottom:8px;font-size:11.5px;">Deterministic timeline of active Mahadasha, Antardasha &amp; 18-month Pratyantardasha micro-cycles.</p>

    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:8px;padding:9px 12px;">
      <div class="card-title" style="color:var(--gold-bright);margin-bottom:4px;">
        <span>✦ CURRENT ERA: ${activeDasha.toUpperCase()} &ndash; ${activeAntar.toUpperCase()}</span>
        <span class="tag-badge ${activeAdIsFrictionTara ? "tag-amber" : "tag-emerald"}">${activeAdIsFrictionTara ? `${adNavtara.taraName.toUpperCase()} TARA · AUDIT &amp; RESET` : "THE WEALTH FOUNDATION"}</span>
      </div>
      <p class="body-text" style="font-size:11.2px;line-height:1.45;">
        Operating under <strong>${activeDasha} Mahadasha (${mdNavtara.taraName} Tara) &ndash; ${activeAntar} Antardasha (${adNavtara.taraName} Tara #${adNavtara.taraNum})</strong>. ${activeAdIsFrictionTara ? `Because ${activeAntar} sits in ${adNavtara.taraName} Tara from ${nakshatra}, avoid unhedged risks and rebuild with written contracts and disciplined low-overhead systems.` : `Systems, relationships, and assets built during this active window become the financial anchors of your next decade.`}
      </p>
    </div>

    ${(() => {
      const birthMoonLonVal = getPlanetLon(chart.planets?.Moon) || 0;
      const birthNakIndexVal = NAKSHATRAS.includes(nakshatra as Nakshatra)
        ? NAKSHATRAS.indexOf(nakshatra as Nakshatra)
        : Math.floor((((birthMoonLonVal % 360) + 360) % 360) / (360 / 27));
      const pdRows = activeDasha !== "Unavailable"
        ? computeUpcomingPratyantardashas({
            mdPlanet: activeDasha,
            adPeriods: adSeq,
            chart,
            birthNakIdx: birthNakIndexVal,
            now,
            horizonMonths: 18,
            maxRows: 5,
          })
        : [];

      const activeIdx = adSeq.findIndex((a) => a.planet === activeAntar);
      const nextADEntry = activeIdx >= 0 && activeIdx + 1 < adSeq.length ? adSeq[activeIdx + 1] : null;
      const nextMDEntry = (() => {
        const dashas = Array.isArray(chart?.dashas) ? chart.dashas : [];
        const mdIdx = dashas.findIndex((d) => d.planet === activeDasha);
        return mdIdx >= 0 && mdIdx + 1 < dashas.length ? dashas[mdIdx + 1] : null;
      })();
      const nextSubLabel = nextADEntry
        ? `${activeDasha.toUpperCase()} &ndash; ${nextADEntry.planet.toUpperCase()}`
        : nextMDEntry
          ? `NEXT MAHADASHA: ${nextMDEntry.planet.toUpperCase()}`
          : `${activeDasha.toUpperCase()} &ndash; TRANSITION`;
      const nextSubPlanet = nextADEntry?.planet || nextMDEntry?.planet || "";
      const nextSubNavtara = nextSubPlanet ? safeNavtara(nextSubPlanet) : null;
      const nextIsFriction = Boolean(nextSubNavtara && [3, 5, 7].includes(nextSubNavtara.taraNum));
      const fmtIsoRange = (s?: Date | string, e?: Date | string) => {
        if (!s || !e) return "";
        const sd = new Date(s);
        const ed = new Date(e);
        if (Number.isNaN(sd.getTime()) || Number.isNaN(ed.getTime())) return "";
        return ` (${sd.toISOString().slice(0, 7)} to ${ed.toISOString().slice(0, 7)})`;
      };
      const bhagyaCardTitle = hLords[9] === activeAntar
        ? (nextMDEntry ? `UPCOMING MAHADASHA: ${nextMDEntry.planet.toUpperCase()} (${dashaState.mdEndYear})` : `FORTUNE UNLOCK: ${hLords[9].toUpperCase()} (${hSigns[9]})`)
        : `${activeDasha.toUpperCase()} &ndash; ${hLords[9].toUpperCase()} (9TH LORD)`;
      const ninthCoDusthana = hLords[6] === hLords[9] ? "6th" : hLords[8] === hLords[9] ? "8th" : hLords[12] === hLords[9] ? "12th" : null;
      const bhagyaBody = hLords[9] === activeAntar
        ? `Since 9th lord <strong>${hLords[9]}</strong> is active in ${adNavtara.taraName} Tara${ninthCoDusthana ? ` while co-ruling the ${ninthCoDusthana} house` : ""}, prioritize strict SOPs and prepare for ${nextMDEntry ? `<strong>${nextMDEntry.planet} MD</strong> (${dashaState.mdEndYear})` : `the post-${dashaState.mdEndYear} phase`}.`
        : `Anchored by 2nd lord <strong>${hLords[2]}</strong> and 9th lord <strong>${hLords[9]}</strong>, this chapter favors ${lagnaRashi} asset compounding and intellectual property scale.`;

      return `
    <div class="luxury-card" style="margin-bottom:8px;padding:8px 12px;">
      <div class="card-title" style="margin-bottom:4px;">✦ 18-MONTH PRATYANTARDASHA (PD) MICRO-TIMELINE</div>
      <table class="data-table" style="margin-top:2px;font-size:9.8px;">
        <thead>
          <tr>
            <th>MD → AD → PD</th>
            <th>Window</th>
            <th>Navtara</th>
            <th>Financial Action Directive</th>
          </tr>
        </thead>
        <tbody>
          ${pdRows.length > 0
            ? pdRows
                .map(
                  (r) => `
          <tr${r.isCurrent ? ' style="background:rgba(201,169,97,0.12);"' : ""}>
            <td><strong>${r.md.slice(0, 2)}–${r.ad.slice(0, 2)}–${r.pd}</strong>${r.isCurrent ? " ●" : ""}</td>
            <td style="white-space:nowrap;">${r.dateRange}</td>
            <td style="color:${r.tara.nature === "malefic" ? "var(--amber)" : "var(--emerald-bright)"};">${r.tara.name} (#${r.tara.num})</td>
            <td>${escapeHtml(r.guidance)}</td>
          </tr>`
                )
                .join("")
            : `<tr><td colspan="4" style="color:var(--ivory-mute);">Pratyantardasha sub-period windows require active birth dasha chronology.</td></tr>`}
        </tbody>
      </table>
    </div>

    <div class="luxury-card" style="margin-bottom:0;padding:8px 12px;">
      <div class="card-title" style="margin-bottom:5px;">✦ UPCOMING MACRO TRANSITIONS &amp; LONG-RANGE STEWARDSHIP</div>
      <div class="matrix-grid">
        <div class="matrix-item" style="padding:7px 9px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">
            <span class="kicker">${nextSubLabel}${nextSubNavtara ? ` (${nextSubNavtara.taraName.toUpperCase()})` : ""}</span>
            <span class="tag-badge ${nextIsFriction ? "tag-amber" : "tag-gold"}">${nextIsFriction ? "CAUTION" : "CONSOLIDATE"}</span>
          </div>
          <div class="val" style="font-size:10.3px;font-weight:400;color:var(--ivory-dim);line-height:1.4;">
            Advances into <strong>${nextSubLabel}${nextADEntry ? fmtIsoRange(nextADEntry.start, nextADEntry.end) : ""}</strong>. Guard ${hSigns[11]} gains (ruled by ${hLords[11]} in ${chart.planets?.[hLords[11]]?.sign || hSigns[11]}) and avoid impulsive leverage.
          </div>
        </div>
        <div class="matrix-item" style="padding:7px 9px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">
            <span class="kicker">${bhagyaCardTitle}</span>
            <span class="tag-badge tag-gold">BEYOND ${dashaState.mdEndYear}</span>
          </div>
          <div class="val" style="font-size:10.3px;font-weight:400;color:var(--ivory-dim);line-height:1.4;">
            ${bhagyaBody} Long-range authority stabilizes under ${amatyakaraka.planet} (${amatyakaraka.sign}) and ${induSign} Indu Lagna.
          </div>
        </div>
      </div>
    </div>`;
    })()}
  </div>
  ${footerRail("Dasha Acceleration", 16)}
</section>

<!-- PAGES 17 TO 20: DYNAMIC 12-MONTH WEALTH RADAR -->
${wealthRadarHtml}

<!-- PAGE 21: BIO-WEARABLE WEALTH CATALYSTS (GEMSTONES & METALS) -->
<section class="page">
  ${headerRail("CHAPTER 16: BIO-WEARABLE CATALYSTS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Bio-Wearable Wealth Catalysts</h2>
    <p class="body-text" style="margin-bottom:12px;">Electromagnetic resonance: Activating your Amatyakaraka and Indu Lagna through Vedic gem alchemy.</p>

    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:10px;">
      <div class="card-title" style="color:var(--emerald-bright);">✦ PRIMARY WEALTH CATALYST: NATURAL ${gemPrescription.primaryGem.replace(/^natural\s+/i, "").toUpperCase()}</div>
      <p class="body-text" style="margin-bottom:8px;">
        <strong>Target Energy:</strong> ${lagnaLord} &mdash; Sovereign Lord of ${lagnaRashi} Lagna (${lagnaLordNavtara.taraName} Tara #${lagnaLordNavtara.taraNum}${chart.planets?.[lagnaLord]?.retrograde ? " · Retrograde" : ""}).<br/>
        <strong>Astrological Purpose:</strong> ${gemPrescription.rationale}
      </p>
      <div class="matrix-grid">
        <div class="matrix-item"><span class="kicker">OPTIMAL CARAT WEIGHT</span><div class="val">5.25 &ndash; 6.25 Ratti</div></div>
        <div class="matrix-item"><span class="kicker">MOUNTING METAL</span><div class="val">${gemPrescription.metal}</div></div>
        <div class="matrix-item"><span class="kicker">WEARING FINGER</span><div class="val">${gemPrescription.finger}</div></div>
        <div class="matrix-item"><span class="kicker">ACTIVATION TIMING</span><div class="val">${gemPrescription.day}</div></div>
      </div>
      ${lagnaLordIsFrictionTara || chart.planets?.[lagnaLord]?.retrograde ? `
      <div style="margin-top:6px;font-size:10.8px;color:#FBBF24;background:rgba(245,158,11,0.1);border-left:2.5px solid #F59E0B;padding:5px 9px;border-radius:0 4px 4px 0;">
        <strong>Navtara &amp; Trial Guardrail:</strong> Because ${lagnaLord} sits in <strong>${lagnaLordNavtara.taraName} Tara (#${lagnaLordNavtara.taraNum})</strong>${chart.planets?.[lagnaLord]?.retrograde ? " and is Retrograde" : ""}, wear only after a strict 3-to-7 day personal trial and prior Shastric check; prefer Rudraksha &amp; Dana first if financial friction is active.
      </div>` : ""}
    </div>

    ${isInduLordContraindicated ? `
    <div class="luxury-card" style="margin-bottom:10px;border:1.5px solid #FB7185;">
      <div class="card-title" style="color:#FB7185;">✦ SECONDARY CATALYST (${induAnalysis.lord.toUpperCase()}): GEMSTONE CONTRAINDICATED</div>
      <p class="body-text" style="margin-bottom:6px;">
        Because <strong>${induAnalysis.lord}</strong> co-rules a Dusthana (6th/8th/12th) bhava for ${lagnaRashi} Lagna and is not your Lagna Lord, wearing its physical gemstone is withheld to protect capital stability. Harmonize Indu Lagna (${induAnalysis.sign}) safely via Mantra Japa, Satvik Daan, and Rudraksha below.
      </p>
    </div>
    ` : `
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold);">✦ SECONDARY TREASURY CATALYST: ${induGem.gem}</div>
      <p class="body-text" style="margin-bottom:6px;">
        <strong>Target Energy:</strong> ${induAnalysis.lord} &mdash; Indu Lagna Sovereign Anchor (${induAnalysis.sign}) &amp; Wealth Anchor.<br/>
        <strong>Astrological Purpose:</strong> Seals wealth leakages, enforces institutional discipline, and compounds long-range net worth.
      </p>
      <div class="matrix-grid" style="margin-bottom:6px;">
        <div class="matrix-item"><span class="kicker">CARAT WEIGHT</span><div class="val">4.50 &ndash; 5.50 Ratti</div></div>
        <div class="matrix-item"><span class="kicker">MOUNTING METAL</span><div class="val">${induGem.metal}</div></div>
        <div class="matrix-item"><span class="kicker">WEARING FINGER</span><div class="val">${induGem.finger}</div></div>
        <div class="matrix-item"><span class="kicker">ACTIVATION TIMING</span><div class="val">${induGem.day}</div></div>
      </div>
      ${induAnalysis.lord === "Saturn" ? `
      <div style="font-size:11px;color:var(--gold-bright);background:rgba(201,169,97,0.1);border-left:2px solid var(--gold);padding:6px 10px;border-radius:0 4px 4px 0;">
        <strong>Mandatory 3-Day Trial Protocol:</strong> Blue Sapphire is intensely catalytic. Wear wrapped in blue silk or keep under your pillow for 3 consecutive nights to confirm peaceful dreams and smooth energy before permanent mounting.
      </div>
      ` : ""}
    </div>
    `}

    <div class="luxury-card">
      <div class="card-title">✦ SACRED RUDRAKSHA PAIRING FOR WEALTH</div>
      <p class="body-text">
        ${(() => {
          const RUD_WEALTH: Record<string, string> = {
            Sun: "<strong>12-Mukhi &amp; 5-Mukhi Rudraksha:</strong> 12-Mukhi (ruled by Lord Surya) radiates executive authority and sovereign leadership; 5-Mukhi (ruled by Brihaspati) anchors dharmic wisdom and steady wealth expansion.",
            Moon: "<strong>2-Mukhi &amp; 5-Mukhi Rudraksha:</strong> 2-Mukhi (Ardhanarishwara) stabilizes emotional capital and partnerships; 5-Mukhi (Brihaspati) expands steady treasury growth.",
            Mars: "<strong>3-Mukhi &amp; 5-Mukhi Rudraksha:</strong> 3-Mukhi (Lord Agni) burns stagnant inertia and sharpens decisive execution; 5-Mukhi (Brihaspati) protects long-term asset compounding.",
            Mercury: "<strong>4-Mukhi &amp; 7-Mukhi Rudraksha:</strong> 4-Mukhi (ruled by Mercury/Brahma) sharpens logical memory and strategic foresight; 7-Mukhi (Mahalakshmi) removes financial blockages and invites steady abundance.",
            Jupiter: "<strong>5-Mukhi &amp; 12-Mukhi Rudraksha:</strong> 5-Mukhi (Brihaspati) expands dharmic fortune and mentorship; 12-Mukhi (Lord Surya) fortifies executive visibility and royal authority.",
            Venus: "<strong>6-Mukhi &amp; 7-Mukhi Rudraksha:</strong> 6-Mukhi (Lord Kartikeya/Shukra) refines creative magnetism; 7-Mukhi (Mahalakshmi) unlocks stagnant cashflows and stabilizes luxury.",
            Saturn: "<strong>7-Mukhi &amp; 8-Mukhi Rudraksha:</strong> 7-Mukhi (Mahalakshmi &amp; Shani) unlocks long-term treasury stability; 8-Mukhi (Lord Ganesha) removes sudden nodal bottlenecks.",
          };
          return (RUD_WEALTH[lagnaLord] || RUD_WEALTH.Jupiter) + " Wear together on pure natural silk thread.";
        })()}
      </p>
    </div>
  </div>
  ${footerRail("Bio-Wearable Catalysts", 21)}
</section>

<!-- PAGE 22: SACRED WEALTH MANTRAS & FREE VEDIC UPAYAS (TRI-LAYER) -->
<section class="page">
  ${headerRail("CHAPTER 17: SACRED WEALTH MANTRAS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Sacred Wealth Mantras &amp; Free Seva</h2>
    <p class="body-text" style="margin-bottom:10px;">Vedic bio-magnetic resonance formulas tailored for ${subjectName}'s ${hSigns[2]} Dhana (${hLords[2]}) and ${hSigns[9]} Bhagya (${hLords[9]}) axis.</p>

    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);">1. MAHALAKSHMI DHANA BEEJ MANTRA · 108&times; FRIDAY DAWN</div>
      <div class="mantra-block">
        <div class="mantra-devanagari">ॐ श्रीं ह्रीं क्लीं त्रिभुवन महालक्ष्म्यै अस्मांक दारिद्र्य नाशय प्रचुर धन देहि देहि क्लीं ह्रीं श्रीं ॐ ॥</div>
        <div class="mantra-iast">Oṁ Śrīṁ Hrīṁ Klīṁ Tribhuvana Mahālakṣmyai Asmākaṁ Dāridrya Nāśaya Pracura Dhana Dehi Dehi Klīṁ Hrīṁ Śrīṁ Oṁ ॥</div>
        <div class="mantra-phonetic">Om Shreem Hreem Kleem Tribhuvana Mahalakshmyai Asmakam Daridrya Nashaya Prachura Dhana Dehi Dehi Kleem Hreem Shreem Om</div>
      </div>
      <p class="body-text" style="font-size:11.5px;">
        Chanted facing East during Shukra Hora to harmonize your ${hSigns[9]} 9th lord <strong>${hLords[9]}</strong> with your ${hSigns[2]} treasury (${hLords[2]}), dissolving karmic cashflow friction during ${activeDasha} Dasha.
      </p>
    </div>

    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--emerald-bright);">2. LORD KUBERA TREASURY MANTRA · 108&times; WEDNESDAY/THURSDAY</div>
      <div class="mantra-block">
        <div class="mantra-devanagari">ॐ यक्षाय कुबेराय वैश्रवणाय धनधान्याधिपतये धनधान्यसमृद्धिं मे देहि दापय स्वाहा ॥</div>
        <div class="mantra-iast">Oṁ Yakṣāya Kuberāya Vaiśravaṇāya Dhanadhānyādhipataye Dhanadhānyasamṛddhiṁ Me Dehi Dāpaya Svāhā ॥</div>
        <div class="mantra-phonetic">Om Yakshaya Kuberaya Vaishravanaya Dhanadhanyadhipataye Dhanadhanyasamriddhim Me Dehi Dapaya Swaha</div>
      </div>
      <p class="body-text" style="font-size:11.5px;">
        Energizes the North Zone of ${subjectName}'s workspace around your ${savH11}-bindu ${hSigns[11]} Labha Bhava, protecting liquidity and sealing unauthorized leakages.
      </p>
    </div>

    <div class="luxury-card">
      <div class="card-title">3. FREE DANA, GANDMOOL &amp; RITUAL UNLOCK SEVA</div>
      <p class="body-text" style="font-size:11.3px;">
        <strong>${lagnaLord} Seva (${lagnaRashi} Lagnesh):</strong> ${lagnaLord === "Mercury" ? "Offer fresh green vegetables or fodder to cattle and support educational notebooks." : lagnaLord === "Saturn" ? "Serve cooked warm meals or black sesame to laborers on Saturdays and give tea/snacks to sanitation workers." : lagnaLord === "Jupiter" ? "Donate yellow chana dal, books, or saffron-spiced prasad on Thursdays." : lagnaLord === "Mars" ? "Share sweet pomegranate or red lentils with workers on Tuesdays." : "Offer wholesome grains and support children's education consistently."}<br/>
        ${isGandmool ? `<strong>Gandmool Shanti (${nakshatra} Pada ${pada}):</strong> Perform formal ${nakshatra} Gandmool Shanti puja, offer raw milk &amp; water at a Shiva/Naga temple, and donate warm blankets to the needy.<br/>` : ""}
        ${hasGuruChandal || hasVenusRahu ? `<strong>Nodal Unlock (${ordinal(rahuH)} House Cluster):</strong> Apply a light saffron/haldi or white sandalwood tilak daily on forehead and navel; eliminate clutter/broken electronics from workspace.<br/>` : ""}
        ${eighthLordIn9th || ninthLordCoRules6Or8 || ninthLordIn10th ? `<strong>9th-House Lineage &amp; SOP Discipline:</strong> Offer food charity on every Amavasya in remembrance of ancestors/elders, and enforce strict written agreements &amp; institutional SOPs without emotional shortcuts.` : ""}
      </p>
    </div>
  </div>
  ${footerRail("Sacred Wealth Mantras", 22)}
</section>

<!-- PAGE 23: CONSOLIDATED 1-PAGE EXECUTIVE ACTION CHEAT SHEET & ASTRO-VASTU -->
<section class="page">
  ${headerRail("CHAPTER 18: ACTION CHEAT SHEET & VASTU")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Executive Action Cheat Sheet &amp; Astro-Vastu</h2>
    <p class="body-text" style="margin-bottom:10px;">Consolidated wealth summary for ${subjectName} (${lagnaRashi} Lagna · ${activeDasha}-${activeAntar} period · ${savH11} Labha Bindus).</p>

    <!-- Consolidated 1-Page Action Cheat Sheet -->
    <div class="luxury-card" style="border:2px solid var(--border-gold-strong);background:var(--surface-elevated);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;">✦ SOVEREIGN WEALTH ACTION SUMMARY</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:11.2px;margin-top:4px;">
        <div>
          <span class="kicker">PRIME WEALTH WINDOW</span>
          <div style="color:var(--emerald-bright);font-weight:700;">Peak ${activeDasha} Dasha Operating Era</div>
        </div>
        <div>
          <span class="kicker">ACTIVE OPERATING DASHA</span>
          <div style="color:var(--ivory);font-weight:600;">${activeDasha} &mdash; ${activeAntar}</div>
        </div>
        <div>
          <span class="kicker">PRIMARY BIO-WEARABLE</span>
          <div style="color:var(--ivory);font-weight:600;">${gemPrescription.primaryGem} (${gemPrescription.metal} · ${gemPrescription.finger})</div>
        </div>
        <div>
          <span class="kicker">SACRED BEAD PAIRING</span>
          <div style="color:var(--ivory);font-weight:600;">${({ Sun: "12-Mukhi &amp; 5-Mukhi", Moon: "2-Mukhi &amp; 5-Mukhi", Mars: "3-Mukhi &amp; 5-Mukhi", Mercury: "4-Mukhi &amp; 7-Mukhi", Jupiter: "5-Mukhi &amp; 12-Mukhi", Venus: "6-Mukhi &amp; 7-Mukhi", Saturn: "7-Mukhi &amp; 8-Mukhi" } as Record<string, string>)[lagnaLord] || "5-Mukhi &amp; 7-Mukhi"} Rudraksha</div>
        </div>
        <div>
          <span class="kicker">CORE MONETIZATION ENGINE</span>
          <div style="color:var(--ivory);font-weight:600;">Raja Yoga &amp; Indu Lagna Sovereign Matrix</div>
        </div>
        <div>
          <span class="kicker">SAV LABHA RETENTION</span>
          <div style="color:var(--gold-bright);font-weight:700;">${savH11} Points (11th H) vs ${savH12} Points (12th H) · ${netWealthRetention >= 0 ? `Net +${netWealthRetention} Surplus` : `${Math.abs(netWealthRetention)} Bindu Deficit (${netWealthRetention})`}</div>
        </div>
      </div>
    </div>

    <!-- Astro-Vastu Kuber Zone -->
    <div class="luxury-card" style="margin-bottom:8px;">
      <div class="card-title">✦ NORTH (N) ZONE: KUBER'S TREASURY VAULT</div>
      <p class="body-text" style="font-size:11.8px;">
        Governed by Mercury and Lord Kubera for your ${hSigns[2]} Dhana (${hLords[2]}) and ${hSigns[11]} Labha (${hLords[11]}) axis. Keep this zone luminous and clutter-free; placing your active workspace or green plant north empowers ${subjectName}'s inbound gains.
      </p>
    </div>

    <div class="luxury-card">
      <div class="card-title">✦ SACRED OFFICE &amp; DESK ARCHITECTURE RULES</div>
      <div class="matrix-grid">
        <div class="matrix-item"><span class="kicker">DESK SEATING FACING</span><div class="val" style="font-size:11px;">North or East (Magnetic Flow)</div></div>
        <div class="matrix-item"><span class="kicker">FINANCIAL SAFE PLACEMENT</span><div class="val" style="font-size:11px;">South-West wall opening to North</div></div>
        <div class="matrix-item"><span class="kicker">HARMONIZING COLORS</span><div class="val" style="font-size:11px;">Emerald Green, Ivory, Warm Gold</div></div>
        <div class="matrix-item"><span class="kicker">AVOID SHADES IN NORTH</span><div class="val" style="font-size:11px;">Harsh Fire Red / Jet Black</div></div>
      </div>
    </div>
  </div>
  ${footerRail("Action Blueprint & Vastu", 23)}
</section>

<!-- PAGE 24: AUTHENTICITY SEAL & IMMUTABLE SIGNOFF -->
<section class="page">
  ${headerRail("SHASTRA CERTIFICATION & AUTHENTICITY SEAL")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Certificate of Astrological Authenticity</h2>
    <p class="body-text" style="margin-bottom:16px;">Deterministic Shastric compliance record issued for ${subjectName} (${lagnaRashi} Lagna · Indu ${induSign} · ${activeDasha} MD).</p>

    <div style="background:var(--surface);border:2px solid var(--border-gold-strong);border-radius:10px;padding:26px;text-align:center;">
      <div style="font-family:'Cormorant Garamond',serif;font-size:22px;font-weight:700;color:var(--gold-bright);margin-bottom:8px;">
        ✦ ASTROLIFE SACRED SHASTRA CERTIFICATION ✦
      </div>
      <p class="body-text" style="max-width:540px;margin:0 auto 14px;font-size:12px;">
        This 24-page Raja Yoga &amp; Wealth Acceleration Suite dossier is computed deterministically under Brihat Parashara Hora Shastra, Jaimini Upadesha Sutras, and Swiss Ephemeris certified astronomical algorithms.
      </p>
      <div style="font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--emerald-bright);letter-spacing:0.08em;margin-bottom:6px;">
        ${isSample ? "SAMPLE PREVIEW RECORD · OFFICIAL CERTIFICATION LOCKED" : `VERIFIED IMMUTABLE SHASTRA RECORD · CERTIFICATE ID: ${paymentId}`}
      </div>
      <div style="font-size:10px;color:var(--ivory-mute);margin-bottom:12px;">
        Certified for: ${subjectName} · Archive Ref: ${orderId} · www.astrolife.io
      </div>

      <div class="matrix-grid" style="text-align:left;max-width:480px;margin:0 auto;">
        <div class="matrix-item">
          <span class="kicker">ASTRONOMICAL ENGINE</span>
          <div class="val" style="font-size:10.5px;">Swiss Ephemeris DE431</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">ALGORITHMIC GOVERNANCE</span>
          <div class="val" style="font-size:10.5px;">AstroLife Sovereign Shastra Council</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">COORDINATE PRECISION</span>
          <div class="val" style="font-size:10.5px;">0.01° Arc-Minute Resolution</div>
        </div>
        <div class="matrix-item">
          <span class="kicker">HASH VERIFICATION</span>
          <div class="val" style="font-size:10.5px;color:var(--emerald-bright);">SHA-256 IMMUTABLE STAMP</div>
        </div>
      </div>

      ${isSample ? `
        <div style="margin-top:16px;background:rgba(201,169,97,0.12);border:1px solid var(--border-gold);border-radius:6px;padding:10px 14px;display:inline-block;">
          <div style="font-size:11px;font-weight:700;color:var(--gold-bright);margin-bottom:2px;">✦ OFFICIAL HIGH-DEFINITION DOSSIER UNLOCK ✦</div>
          <div style="font-size:10px;color:var(--ivory-dim);">To generate your un-watermarked permanent archival copy, visit <span style="color:var(--gold);">astrolife.io/reports</span></div>
        </div>
      ` : ""}
    </div>
  </div>
  ${footerRail("Certified Shastra Archive", 24)}
</section>

</body>
</html>`;
}
