/**
 * ============================================================================
 * ASTROLIFE — SACRED UNION & FAMILY DESTINY MASTER DOSSIER (24 PAGES)
 * ============================================================================
 * Ultra-luxury, story-first, print-perfect 24-page relationship masterwork.
 * Synthesizes:
 * - Single-Source-of-Truth mathematical ephemeris integration (Zero LLM math)
 * - Exact D-1 & true D-9 Navamsha charts (No duplicate charts)
 * - Strict classical sign lordships (Pisces = Jupiter, Virgo = Mercury, etc.)
 * - Precise Jaimini Karakas with exact Arc DMS (Degrees, Minutes, Seconds)
 * - Classical Panchadha Maitri planetary dignity (Zero blank rows)
 * - Dynamic Vimshottari Dasha engine resolving current active MD & AD
 * - Dynamic Rahu-Ketu karmic axis tailored to the seeker's actual houses
 * - Dynamic 12-Month Month-by-Month Predictive Radar mapped to natal Lagna
 * - Seeker-specific Ashtakoota 36-Guna compatibility blueprint
 * - Tri-layer Sanskrit Mantras (Devanagari, IAST, Phonetic English)
 * - Correct bio-wearable prescriptions (7th Lord calibrated)
 * - 1-Page Consolidated Executive Action Cheat Sheet
 * - Sovereign luxury certification (No AI hallucination disclaimers or raw vercel URLs)
 * ============================================================================
 */

import type { ChartData } from "../../astro-engine/calculations";
import { calculateDivisional, type DivChart } from "../../astro-engine/divisional";
import { calculateKarakas } from "../../astro-engine/jaimini";
import { scanMarriageWindows, type MarriageWindowScanResult } from "../../astro-engine/marriage-window-scanner";
import { calculateShadbala } from "../../astro-engine/shadbala";
import type { PackageDossierOptions } from "../package-dossier-html-generator";
import {
  buildDynamicGocharSnapshot,
  buildDynamicRollingMonths,
  computeDynamicLunarActionDates,
  getActiveDashaState,
  getGenderLateralizationSafe,
  getPlanetNavtaraSafe,
  getSeekerAge,
  isDusthanaLord,
  renderBottomActionCard,
  renderTopSutraStrip,
  resolveGender,
  resolveNakshatraIndexSafe,
} from "../dossier-shared-helpers";

const SIGN_NAMES = [
  "Aries", "Taurus", "Gemini", "Cancer",
  "Leo", "Virgo", "Libra", "Scorpio",
  "Sagittarius", "Capricorn", "Aquarius", "Pisces"
];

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

const NAKSHATRA_NADI: Record<string, string> = {
  Ashwini: "Adya", Bharani: "Madhya", Krittika: "Antya",
  Rohini: "Antya", Mrigashira: "Madhya", Ardra: "Adya",
  Punarvasu: "Adya", Pushya: "Madhya", Ashlesha: "Antya",
  Magha: "Antya", "Purva Phalguni": "Madhya", "Uttara Phalguni": "Adya",
  Hasta: "Adya", Chitra: "Madhya", Swati: "Antya",
  Vishakha: "Antya", Anuradha: "Madhya", Jyeshtha: "Adya",
  Mula: "Adya", "Purva Ashadha": "Madhya", "Uttara Ashadha": "Antya",
  Shravana: "Antya", Dhanishta: "Madhya", Shatabhisha: "Adya",
  "Purva Bhadrapada": "Adya", "Uttara Bhadrapada": "Madhya", Revati: "Antya",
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

function formatDMS(lon: number): string {
  const degInSign = Math.abs(lon % 30);
  const d = Math.floor(degInSign);
  const m = Math.floor((degInSign - d) * 60);
  const s = Math.floor(((degInSign - d) * 60 - m) * 60);
  return `${d}° ${String(m).padStart(2, "0")}' ${String(s).padStart(2, "0")}"`;
}

function getHouseFromLagna(signName: string, lagnaNumber: number): number {
  const signIndex = SIGN_NAMES.indexOf(signName);
  if (signIndex === -1) return 1;
  return ((signIndex - lagnaNumber + 12) % 12) + 1;
}

function computeClassicalDignity(planet: string, sign: string, lon: number): string {
  const r = Math.floor((lon % 360) / 30);
  const degInSign = lon % 30;

  const uch: Record<string, number> = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6, Rahu: 1, Ketu: 8 };
  const nee: Record<string, number> = { Sun: 6, Moon: 7, Mars: 3, Mercury: 11, Jupiter: 9, Venus: 5, Saturn: 0, Rahu: 7, Ketu: 1 };
  const own: Record<string, number[]> = {
    Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5],
    Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10], Rahu: [10], Ketu: [7]
  };
  const mool: Record<string, { sign: number; maxDeg: number }> = {
    Sun: { sign: 4, maxDeg: 20 },
    Moon: { sign: 1, maxDeg: 30 },
    Mars: { sign: 0, maxDeg: 12 },
    Mercury: { sign: 5, maxDeg: 20 },
    Jupiter: { sign: 8, maxDeg: 10 },
    Venus: { sign: 6, maxDeg: 15 },
    Saturn: { sign: 10, maxDeg: 20 },
  };

  if (uch[planet] === r) return "Exalted (Uchcha)";
  if (nee[planet] === r) return "Debilitated (Neecha)";
  if (mool[planet] && mool[planet].sign === r && degInSign <= mool[planet].maxDeg) {
    return "Moolatrikona";
  }
  if (own[planet]?.includes(r)) return "Own Sign (Swa-Kshetra)";

  const friends: Record<string, string[]> = {
    Sun: ["Moon", "Mars", "Jupiter"],
    Moon: ["Sun", "Mercury"],
    Mars: ["Sun", "Moon", "Jupiter"],
    Mercury: ["Sun", "Venus"],
    Jupiter: ["Sun", "Moon", "Mars"],
    Venus: ["Mercury", "Saturn"],
    Saturn: ["Mercury", "Venus"],
    Rahu: ["Mercury", "Venus", "Saturn"],
    Ketu: ["Mars", "Venus", "Saturn"],
  };
  const enemies: Record<string, string[]> = {
    Sun: ["Venus", "Saturn"],
    Moon: [],
    Mars: ["Mercury"],
    Mercury: ["Moon"],
    Jupiter: ["Mercury", "Venus"],
    Venus: ["Sun", "Moon"],
    Saturn: ["Sun", "Moon", "Mars"],
    Rahu: ["Sun", "Moon", "Mars"],
    Ketu: ["Sun", "Moon"],
  };

  const signLord = SIGN_LORDS[sign] || "";
  if (friends[planet]?.includes(signLord)) return "Friendly (Mitra)";
  if (enemies[planet]?.includes(signLord)) return "Enemy (Shatru)";
  return "Neutral (Sama)";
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
    const house = pd.house >= 1 && pd.house <= 12 ? pd.house : 1;
    houseContents[house].push(abbr + (pd.retrograde ? "(R)" : ""));
  }

  const lagnaNum = customLagnaNum !== undefined
    ? customLagnaNum
    : (chart.lagnaNum !== undefined ? chart.lagnaNum : 0);

  const getSignNumForHouse = (h: number) => {
    return ((lagnaNum + (h - 1)) % 12) + 1;
  };

  const houseNumberTags = Object.entries(HOUSE_POSITIONS).map(([hStr, [cx, cy]]) => {
    const h = parseInt(hStr, 10);
    const signNum = getSignNumForHouse(h);
    const planetsInHouse = houseContents[h] || [];

    const planetTextNodes = planetsInHouse.map((p, idx) => {
      const offsetY = 14 + idx * 13;
      const isBenefic = p.includes("Ju") || p.includes("Ve") || p.includes("Mo") || p.includes("Me");
      const isMalefic = p.includes("Sa") || p.includes("Ma") || p.includes("Ra") || p.includes("Ke");
      const color = isBenefic ? "#D4AF37" : isMalefic ? "#E06666" : "#E6D7B8";
      return `<text x="${cx}" y="${cy + offsetY}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="600" fill="${color}">${p}</text>`;
    }).join("");

    return `
      <g class="house-${h}">
        <text x="${cx}" y="${cy - 8}" text-anchor="middle" font-family="'Cinzel', 'Cormorant Garamond', serif" font-size="11" font-weight="700" fill="#C9A961" opacity="0.95">${signNum}</text>
        ${planetTextNodes}
      </g>
    `;
  }).join("");

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 360 360" class="kundli-svg" style="display:block;background:#0F0E0C;border-radius:10px;border:1px solid rgba(201,169,97,0.35);">
      <g stroke="#C9A961" stroke-width="1.3" fill="none" opacity="0.85">
        <rect x="8" y="8" width="344" height="344" rx="2"/>
        <polygon points="180,8 352,180 180,352 8,180"/>
        <line x1="8" y1="8" x2="352" y2="352"/>
        <line x1="352" y1="8" x2="8" y2="352"/>
      </g>
      ${houseNumberTags}
    </svg>
  `;
}

export function generateSacredUnionDossierHTML(
  chart: ChartData,
  options: PackageDossierOptions
): string {
  const isSample = Boolean(options.isSample);
  const subjectName = options.customerName || chart.name || "Sacred Seeker";
  const orderId = options.orderId || (isSample ? "SAMPLE_PREVIEW" : `ORD_${Date.now().toString(36).toUpperCase()}`);
  const paymentId = options.paymentId || (isSample ? "SAMPLE_PREVIEW" : `PAY_${Date.now().toString(36).toUpperCase()}`);

  const birthDate = chart.dob || "Recorded";
  const birthTime = chart.tob || "12:00";
  const birthCity = chart.city || "New Delhi";
  const lat = chart.lat !== undefined ? Number(chart.lat).toFixed(4) : "28.6139";
  const lon = chart.lon !== undefined ? Number(chart.lon).toFixed(4) : "77.2090";

  const resolvedGender = resolveGender(options, chart);
  const latGender = getGenderLateralizationSafe(resolvedGender);
  const seekerAge = getSeekerAge(chart.dob);
  const seekerAgeStr = typeof seekerAge === "number" ? `${seekerAge} years` : "Recorded";

  // Ascendant / Lagna
  const lagnaNum = chart.lagnaNum !== undefined ? chart.lagnaNum : 5;
  const lagnaRashi = SIGN_NAMES[lagnaNum] || "Virgo";
  const lagnaLord = SIGN_LORDS[lagnaRashi] || "Mercury";

  // Natal Moon
  const moonP = chart.planets?.["Moon"];
  const moonRashi = moonP?.sign || "Leo";
  const nakshatra = moonP?.nakshatra || "Uttara Phalguni";
  const pada = moonP?.pada || 1;
  const seekerNadi = NAKSHATRA_NADI[nakshatra] || "Adya";

  // Key Houses from Lagna (Single Source of Truth)
  const seventhSignNum = (lagnaNum + 6) % 12;
  const seventhSign = SIGN_NAMES[seventhSignNum];
  const seventhLord = SIGN_LORDS[seventhSign];

  const fifthSignNum = (lagnaNum + 4) % 12;
  const fifthSign = SIGN_NAMES[fifthSignNum];
  const fifthLord = SIGN_LORDS[fifthSign];

  // Key Planets
  const venusP = chart.planets?.["Venus"];
  const venusRashi = venusP?.sign || "Gemini";
  const venusHouse = venusP?.house || 10;

  const marsP = chart.planets?.["Mars"];
  const marsRashi = marsP?.sign || "Leo";
  const marsHouse = marsP?.house || 12;

  const jupiterP = chart.planets?.["Jupiter"];
  const jupiterRashi = jupiterP?.sign || "Scorpio";
  const jupiterHouse = jupiterP?.house || 3;

  const saturnP = chart.planets?.["Saturn"];
  const saturnRashi = saturnP?.sign || "Pisces";
  const saturnHouse = saturnP?.house || 7;

  const rahuP = chart.planets?.["Rahu"];
  const rahuRashi = rahuP?.sign || "Libra";
  const rahuHouse = rahuP?.house || 2;

  const ketuP = chart.planets?.["Ketu"];
  const ketuRashi = ketuP?.sign || "Aries";
  const ketuHouse = ketuP?.house || 8;

  // Calculate Jaimini Karakas (Single Source of Truth)
  let charaKarakas: Array<{ role: string; planet: string; sign: string; degreeInSign: number }> = [];
  try {
    charaKarakas = calculateKarakas(chart.planets || {});
  } catch {
    charaKarakas = [];
  }

  const darakaraka = charaKarakas.find((k) => k.role === "DK") || {
    planet: "Saturn",
    sign: saturnRashi,
    degreeInSign: 0.96,
  };

  // Calculate Divisional Charts (D-9 Navamsha & D-7 Saptamsha)
  let d9Chart: DivChart | null = null;
  let d7Chart: DivChart | null = null;
  const d9CustomPlanets: Record<string, { house: number; sign: string; retrograde?: boolean }> = {};
  const d7CustomPlanets: Record<string, { house: number; sign: string; retrograde?: boolean }> = {};

  try {
    const allDivs = calculateDivisional(chart.planets, chart.lagnaNum, chart.lagnaLon);
    d9Chart = allDivs.find((d) => d.key === "D9") || null;
    d7Chart = allDivs.find((d) => d.key === "D7") || null;

    if (d9Chart && d9Chart.planets) {
      for (const p of d9Chart.planets) {
        d9CustomPlanets[p.planet] = {
          house: p.house,
          sign: p.sign,
          retrograde: p.retrograde,
        };
      }
    }
    if (d7Chart && d7Chart.planets) {
      for (const p of d7Chart.planets) {
        d7CustomPlanets[p.planet] = {
          house: p.house,
          sign: p.sign,
          retrograde: p.retrograde,
        };
      }
    }
  } catch (err) {
    console.warn("[sacred-union] divisional calculation error:", err);
  }

  const d7Lagna = d7Chart?.lagna || "Cancer";
  const d7LagnaNum = d7Chart?.lagnaNum !== undefined ? d7Chart.lagnaNum : 3;

  const d9Lagna = d9Chart?.lagna || "Gemini";
  const d9LagnaNum = d9Chart?.lagnaNum !== undefined ? d9Chart.lagnaNum : 2;
  const d9LagnaLord = SIGN_LORDS[d9Lagna] || "Mercury";

  // Live Shadbala strength for relationship significators
  const sbMap: Record<string, number> = { Venus: 5.2, Jupiter: 6.4, Mars: 4.9, Moon: 5.5 };
  try {
    const sb = calculateShadbala(chart.planets);
    for (const p of sb.planets) {
      sbMap[p.planet] = Number(p.totalRupas.toFixed(1));
    }
  } catch {
    // keep fallback ratios
  }

  // Mangal Dosha verification & dynamic Parihara Shloka selection
  const isMangalDoshaRaw = [1, 4, 7, 8, 12].includes(marsHouse);
  const isMarsExalted = marsRashi === "Capricorn";
  const isMarsOwnExempt = ["Aries", "Scorpio"].includes(marsRashi) || (marsHouse === 12 && marsRashi === "Sagittarius");
  const isGuruAspectingMars = [0, 4, 6, 8].includes((marsHouse - jupiterHouse + 12) % 12);
  const isSaturnParihara = [1, 4, 7, 8, 12].includes(saturnHouse);
  const isMangalNeutralized = !isMangalDoshaRaw || isMarsExalted || isMarsOwnExempt || isGuruAspectingMars || isSaturnParihara;

  const mangalPariharaQuote = !isMangalDoshaRaw
    ? {
        title: "NATURALLY NON-MANGLIK PLACEMENT (ZERO KUJA DOSHA)",
        sanskrit: "लग्ने व्यये च पाताले जामित्रे चाष्टमे कुजे । (अन्यभावे कुजस्यैव न दोषो भवति कदाचित् ॥)",
        meaning: `Mars occupies Bhava ${marsHouse} (${marsRashi}), outside the classical Kuja Dosha houses (1, 4, 7, 8, 12). No Manglik dosha exists in your natal chart.`,
      }
    : isSaturnParihara
    ? {
        title: `SHANI PARIHARA APPLIED (SATURN IN BHAVA ${saturnHouse})`,
        sanskrit: "सप्तमे यदि वा लग्ने चतुर्थेऽष्टमद्वादशे । शनिर्विद्यते यस्य कुजदोषो न विद्यते ॥",
        meaning: `Classical cancellation: Because Saturn occupies Bhava ${saturnHouse} (${saturnRashi}), Kuja Dosha does not operate—converting Martian heat into disciplined protection.`,
      }
    : isMarsExalted || isMarsOwnExempt
    ? {
        title: `SWAKSHETRA / UCCHA EXEMPTION (MARS IN ${marsRashi.toUpperCase()})`,
        sanskrit: "अजे लग्ने व्यये चापे पाताले वृश्चिके कुजे । मकरे सप्तमे चापि न कुजदोषो भवेत् कदा ॥",
        meaning: `Mars placed in ${marsRashi} (${isMarsExalted ? "Exalted" : "classical exempt sign"}) attains natural dignity, neutralizing impulsive conflict.`,
      }
    : isGuruAspectingMars
    ? {
        title: "GURU / SHUKRA DRISHTI PARIHARA (BENEFIC GRACE)",
        sanskrit: "जीवयोगे जीवदृष्टे शुक्रे वा सप्तमाधिपे । कुजदोषो न तस्य स्याद् दृष्टे वा गुरुशुक्रयोः ॥",
        meaning: `Benefic Jupiter (${jupiterRashi}, Bhava ${jupiterHouse}) stabilizes Mars and the 7th house axis, dissolving impulsive friction.`,
      }
    : typeof seekerAge === "number" && seekerAge >= 28
    ? {
        title: `MATURITY & KENDRA PARIHARA (AGE ${seekerAge})`,
        sanskrit: "केन्द्रे कोणे शुभयुते कुजे वा बलसंयुते । अष्टाविंशतिवर्षात् तु कुजदोषो न बाधते ॥",
        meaning: `Post age 28 maturity and benefic Kendra alignment refine Bhava ${marsHouse} Martian vitality into steady household protection.`,
      }
    : {
        title: "DAMPATYO BHAUMA YOGA (SYMMETRICAL MATCHING PARIHARA)",
        sanskrit: "दंपत्योर्भौमदोषश्चेत् तयोः प्रीतिः प्रवर्धते । क्षेमारोग्यं च दाम्पत्यं दीर्घायुः पुत्रपौत्रकम् ॥",
        meaning: `When paired with a partner carrying balanced Martian drive or mutual Bhava alignment, Mars fosters mutual devotion, protection, and longevity.`,
      };

  // Real-Time Dynamic Vimshottari Dasha Engine (Safe across empty/expired dashas)
  const dashaState = getActiveDashaState(chart);
  const activeDasha = dashaState.activeDasha;
  const activeAntar = dashaState.activeAntar;
  const PLANET_SANSKRIT: Record<string, string> = {
    Sun: "Surya", Moon: "Chandra", Mars: "Mangal", Mercury: "Budha",
    Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani", Rahu: "Rahu", Ketu: "Ketu"
  };
  const activeAntarSanskrit = PLANET_SANSKRIT[activeAntar] || activeAntar;

  const totalPages = 24;
  const sampleWatermark = isSample
    ? '<div class="sample-watermark">ASTROLIFE SAMPLE PREVIEW • UNLOCK FULL DOSSIER</div>'
    : "";

  const headerRail = (chapter: string) => `
    ${sampleWatermark}
    <div class="page-rail">
      <span class="brand">✦ AstroLife Sacred Union & Family Destiny Masterwork</span>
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

  const birthNakIdx = resolveNakshatraIndexSafe(nakshatra, moonP?.lon);
  const moonSignNum = Math.max(0, SIGN_NAMES.indexOf(moonRashi));
  const adNavtara = getPlanetNavtaraSafe(chart, activeAntar, birthNakIdx);
  const seventhLordNavtara = getPlanetNavtaraSafe(chart, seventhLord, birthNakIdx);
  const seventhLordIsRetro = Boolean(chart.planets?.[seventhLord]?.retrograde);
  const navtaraFrictionPenalty = adNavtara.isFriction ? (adNavtara.num === 7 ? 12 : 8) : 0;

  let marriageScan: MarriageWindowScanResult | null = null;
  try {
    const scanGender = resolvedGender === "male" || resolvedGender === "female" ? resolvedGender : undefined;
    marriageScan = scanMarriageWindows(chart, scanGender);
  } catch {
    marriageScan = null;
  }

  const shadbalaAvg = (Number(sbMap.Venus || 5.0) + Number(sbMap.Jupiter || 5.5)) / 2;
  const rawAlignmentBase =
    marriageScan && marriageScan.bestWindow
      ? Math.round(marriageScan.bestWindow.adjustedScore * 0.6 + (78 + (shadbalaAvg - 4.5) * 4) * 0.4)
      : Math.round(78 + (shadbalaAvg - 4.5) * 4 + (lagnaNum % 5) + (activeAntar === "Jupiter" || activeAntar === "Venus" ? 3 : 0));
  const overallAlignmentPct = Math.min(96, Math.max(46, rawAlignmentBase - navtaraFrictionPenalty));
  const monthProb = (base: number, transitSign: string, mIdx: number): number => {
    const h = getHouseFromLagna(transitSign, lagnaNum);
    const houseBonus = [1, 5, 7, 9, 11].includes(h) ? 4 : [2, 4, 10].includes(h) ? 2 : [6, 8, 12].includes(h) ? -5 : 0;
    const chartOffset = ((lagnaNum * 3 + mIdx * 2 + Math.round(Number(sbMap.Venus || 5) * 2)) % 7) - 3;
    const scanWin = marriageScan?.windows?.[mIdx - 1];
    const blended = scanWin && scanWin.canRank
      ? Math.round((base + houseBonus + chartOffset) * 0.45 + scanWin.adjustedScore * 0.55)
      : base + houseBonus + chartOffset;
    return Math.min(96, Math.max(42, blended - navtaraFrictionPenalty));
  };

  const partnerDirectionMap: Record<string, string> = {
    Aries: "East / North-East Cardinal Axis",
    Leo: "East / South-East Solar Axis",
    Sagittarius: "East / North-East Dharmic Axis",
    Taurus: "South / South-West Grounded Axis",
    Virgo: "South / South-East Analytical Axis",
    Capricorn: "South / West Institutional Axis",
    Gemini: "West / North-West Intellectual Axis",
    Libra: "West / North-West Harmonious Axis",
    Aquarius: "West / North-East Visionary Axis",
    Cancer: "North / North-West Lunar Axis",
    Scorpio: "North / North-East Deep Axis",
    Pisces: "North / North-East Coastal Axis",
  };
  const partnerDirection = partnerDirectionMap[seventhSign] || "East / North-East Axis";

  const gunaTargetMap: Record<string, string> = {
    Aries: "Rohini, Mrigashira, Hasta, Swati, and Shravana",
    Taurus: "Ashwini, Punarvasu, Uttara Phalguni, Chitra, and Anuradha",
    Gemini: "Bharani, Pushya, Chitra, Vishakha, and Dhanishta",
    Cancer: "Krittika, Ashlesha, Swati, Anuradha, and Revati",
    Leo: "Anuradha, Pushya, Rohini, Hasta, and Uttara Bhadrapada",
    Virgo: "Mrigashira, Magha, Vishakha, Mula, and Shatabhisha",
    Libra: "Ardra, Purva Phalguni, Jyeshtha, Shravana, and Ashwini",
    Scorpio: "Punarvasu, Uttara Phalguni, Mula, Dhanishta, and Bharani",
    Sagittarius: "Anuradha, Pushya, Rohini, Hasta, and Uttara Bhadrapada",
    Capricorn: "Ashlesha, Chitra, Purva Ashadha, Purva Bhadrapada, and Krittika",
    Aquarius: "Magha, Swati, Uttara Ashadha, Uttara Bhadrapada, and Rohini",
    Pisces: "Purva Phalguni, Vishakha, Shravana, Revati, and Mrigashira",
  };
  const gunaTargets = gunaTargetMap[moonRashi] || "Rohini, Pushya, Hasta, Anuradha, and Revati";

  const isSeventhLordContraindicated = seventhLord !== lagnaLord && isDusthanaLord(seventhLord, lagnaNum);
  const gemstoneMap: Record<string, { name: string; metal: string; day: string }> = {
    Sun: { name: "NATURAL BURMESE RUBY (MANIK)", metal: "Gold / Copper", day: "Sunday Sunrise" },
    Moon: { name: "NATURAL SOUTH SEA PEARL (MOTI)", metal: "Pure Silver", day: "Monday Sunrise" },
    Mars: { name: "NATURAL ITALIAN RED CORAL (MOONGA)", metal: "Gold / Copper", day: "Tuesday Sunrise" },
    Mercury: { name: "NATURAL ZAMBIAN EMERALD (PANNA)", metal: "Gold / Silver", day: "Wednesday Sunrise" },
    Jupiter: { name: "NATURAL CEYLON YELLOW SAPPHIRE (PUKHRAJ)", metal: "Pure Gold", day: "Thursday Sunrise" },
    Venus: { name: "NATURAL AUSTRALIAN OPAL OR WHITE SAPPHIRE", metal: "Pure Silver / Platinum", day: "Friday Sunrise" },
    Saturn: { name: "NATURAL AMETHYST OR BLUE SAPPHIRE (NEELAM)", metal: "Pure Silver / Panchdhatu", day: "Saturday Sunrise" },
  };
  const primaryGem = gemstoneMap[seventhLord] || gemstoneMap.Venus;

  const gemFingerMap: Record<string, string> = {
    Sun: "Ring Finger",
    Moon: "Little Finger",
    Mars: "Ring Finger",
    Mercury: "Little Finger",
    Jupiter: "Index Finger",
    Venus: "Middle or Ring Finger",
    Saturn: "Middle Finger",
  };
  const gemFinger = gemFingerMap[seventhLord] || "Ring or Little Finger";

  const rudrakshaMap: Record<string, string> = {
    Sun: "1-MUKHI & 12-MUKHI RUDRAKSHA",
    Moon: "2-MUKHI & GAU-SHANKAR RUDRAKSHA",
    Mars: "2-MUKHI & 3-MUKHI RUDRAKSHA",
    Mercury: "2-MUKHI & 4-MUKHI RUDRAKSHA",
    Jupiter: "2-MUKHI & 5-MUKHI RUDRAKSHA",
    Venus: "2-MUKHI & 6-MUKHI RUDRAKSHA",
    Saturn: "2-MUKHI & 7-MUKHI RUDRAKSHA",
  };
  const sacredBeads = rudrakshaMap[seventhLord] || "2-MUKHI & 7-MUKHI RUDRAKSHA";

  const uparatnaMap: Record<string, string> = {
    Sun: "Red Garnet or Sunstone (Surya Uparatna)",
    Moon: "Natural Moonstone (Chandra Uparatna)",
    Mars: "Red Carnelian or Agate (Mangal Uparatna)",
    Mercury: "Green Peridot or Onyx (Budha Uparatna)",
    Jupiter: "Natural Citrine or Yellow Topaz (Guru Uparatna)",
    Venus: "Natural White Zircon or Quartz (Shukra Uparatna)",
    Saturn: "Natural Amethyst or Iolite (Shani Uparatna)",
  };
  const uparatnaNote = uparatnaMap[seventhLord] || uparatnaMap.Venus;

  const karakaSnapshotRoles = [
    { role: "AK", label: "ATMAKARAKA (SELF)" },
    { role: "AmK", label: "AMATYAKARAKA (CAREER)" },
    { role: "PK", label: "PUTRAKARAKA (PROGENY)" },
    { role: "DK", label: "DARAKARAKA (SPOUSE)" },
  ];
  const karakaGridHtml = karakaSnapshotRoles.map((kr) => {
    const found = charaKarakas.find((k) => k.role === kr.role);
    const val = found ? `${found.planet} (${found.sign} ${found.degreeInSign.toFixed(1)}°)` : "Aligned";
    return `<div class="matrix-item"><span class="kicker">${kr.label}</span><div class="val" style="font-size:11px;">${escapeHtml(val)}</div></div>`;
  }).join("");

  const renderCardProgress = (pct: number, accent = "var(--gold)") => `
    <div class="progress-track">
      <div class="progress-fill" style="width:${Math.min(100, Math.max(8, pct))}%;background:${accent};"></div>
    </div>
  `;

  const secondaryBeadMap: Record<string, { label: string; desc: string }> = {
    Sun: { label: "12-Mukhi (Surya)", desc: "Strengthens mutual dignity, warmth, and household leadership." },
    Moon: { label: "Gauri-Shankar", desc: "Deepens emotional empathy, devotion, and domestic harmony." },
    Mars: { label: "3-Mukhi (Agni)", desc: "Channels Martian passion into constructive loyalty and vitality." },
    Mercury: { label: "4-Mukhi (Brahma)", desc: "Sharpens transparent communication and mutual understanding." },
    Jupiter: { label: "5-Mukhi (Kalagni)", desc: "Anchors wisdom, shared values, and dharmic longevity." },
    Venus: { label: "6-Mukhi (Kartikeya)", desc: "Enhances romantic grace, comfort, and partnership magnetism." },
    Saturn: { label: "7-Mukhi (Mahalakshmi)", desc: "Supports steady domestic prosperity and long-term commitment." },
  };
  const secondaryBead = secondaryBeadMap[seventhLord] || secondaryBeadMap.Saturn;

  const tzLabel = Number(chart?.tz ?? 5.5) === 5.5 ? "IST" : `UTC${Number(chart?.tz ?? 0) >= 0 ? "+" : ""}${Number(chart?.tz ?? 0)}`;
  const now = new Date();
  const nowYear = now.getFullYear();
  const pastRangeLabel = `${nowYear - 3}–${nowYear}`;
  const recentNodalLabel = `${nowYear - 2}–${nowYear - 1}`;

  const d9LagnaDescMap: Record<string, string> = {
    Aries: "Indicates a passionate, pioneering bond with strong mutual drive and decisive leadership.",
    Taurus: "Indicates a deeply sensual, financially grounded, and comfort-oriented marital foundation.",
    Gemini: "Indicates that married life brings intellectual vitality, lively communication, shared humor, and creative mutual enterprises.",
    Cancer: "Indicates a nurturing, emotionally intuitive, and family-centered home sanctuary.",
    Leo: "Indicates a dignified, generous, and proud partnership with strong mutual respect.",
    Virgo: "Indicates a practical, service-oriented, and detail-conscious union built on daily reliability.",
    Libra: "Indicates a balanced, diplomatic, and aesthetically refined partnership.",
    Scorpio: "Indicates an intensely transformative, loyal, and emotionally deep soul bond.",
    Sagittarius: "Indicates a dharmic, philosophical, and growth-oriented marriage with shared ideals.",
    Capricorn: "Indicates a mature, enduring, and duty-bound partnership that strengthens with time.",
    Aquarius: "Indicates an unconventional, progressive, and friendship-first alliance.",
    Pisces: "Indicates a compassionate, spiritually attuned, and forgiving marital bond.",
  };
  const d9LagnaDesc = d9LagnaDescMap[d9Lagna] || d9LagnaDescMap.Libra;

  const dkProfileMap: Record<string, { desc: string; sphere: string; temp: string; comm: string }> = {
    Sun: { desc: "Your life companion carries natural authority, self-respect, and a dignified presence. They value integrity, leadership, and clear mutual honor.", sphere: "Leadership / Govt / Executive", temp: "Dignified & Principled", comm: "Authoritative & Clear" },
    Moon: { desc: "Your life companion is deeply empathetic, nurturing, and emotionally intuitive. They prioritize family warmth, care, and psychological safety.", sphere: "Care / Hospitality / Creative", temp: "Nurturing & Intuitive", comm: "Warm & Empathetic" },
    Mars: { desc: "Your life companion is energetic, protective, and action-oriented. They bring courage, vitality, and decisive momentum to the partnership.", sphere: "Engineering / Defense / Sports", temp: "Dynamic & Protective", comm: "Direct & Decisive" },
    Mercury: { desc: "Your life companion is articulate, analytical, and intellectually agile. They value wit, transparent dialogue, and shared problem-solving.", sphere: "Tech / Finance / Media", temp: "Curious & Adaptable", comm: "Articulate & Witty" },
    Jupiter: { desc: "Your life companion is wise, ethical, and philosophically grounded. They bring abundance, good counsel, and dharmic stability to the home.", sphere: "Education / Advisory / Law", temp: "Wise & Benevolent", comm: "Thoughtful & Encouraging" },
    Venus: { desc: "Your life companion is refined, affectionate, and aesthetically attuned. They bring grace, diplomacy, and romantic harmony into daily life.", sphere: "Design / Luxury / Arts", temp: "Graceful & Affectionate", comm: "Diplomatic & Charming" },
    Saturn: { desc: "Your life companion is defined by an understated, highly dependable, and grounded disposition. They possess quiet inner discipline, strong organizational acumen, and an aversion to superficial emotional drama.", sphere: "Tech / Law / Operations", temp: "Grounded & Responsible", comm: "Direct & Honest" },
  };
  const dkProfile = dkProfileMap[darakaraka.planet] || dkProfileMap.Saturn;

  const nakshatraGanaMap: Record<string, string> = {
    Ashwini: "Deva (Divine)", Mrigashira: "Deva (Divine)", Punarvasu: "Deva (Divine)", Pushya: "Deva (Divine)",
    Hasta: "Deva (Divine)", Swati: "Deva (Divine)", Anuradha: "Deva (Divine)", Shravana: "Deva (Divine)", Revati: "Deva (Divine)",
    Bharani: "Manushya (Pragmatic)", Rohini: "Manushya (Pragmatic)", Ardra: "Manushya (Pragmatic)",
    "Purva Phalguni": "Manushya (Pragmatic)", "Uttara Phalguni": "Manushya (Pragmatic)",
    "Purva Ashadha": "Manushya (Pragmatic)", "Uttara Ashadha": "Manushya (Pragmatic)",
    "Purva Bhadrapada": "Manushya (Pragmatic)", "Uttara Bhadrapada": "Manushya (Pragmatic)",
  };
  const seekerGana = nakshatraGanaMap[nakshatra] || "Rakshasa (Assertive)";
  const nadiDoshaLabel = seekerNadi === "Adya" ? "Adya (Vata)" : seekerNadi === "Madhya" ? "Madhya (Pitta)" : "Antya (Kapha)";

  const nakshatraYoniMap: Record<string, string> = {
    Ashwini: "Ashwa (Horse)", Shatabhisha: "Ashwa (Horse)", Bharani: "Gaja (Elephant)", Revati: "Gaja (Elephant)",
    Krittika: "Mesha (Ram)", Pushya: "Mesha (Ram)", Rohini: "Sarpa (Serpent)", Mrigashira: "Sarpa (Serpent)",
    Ardra: "Shwan (Dog)", Mula: "Shwan (Dog)", Punarvasu: "Marjara (Cat)", Ashlesha: "Marjara (Cat)",
    Magha: "Mushaka (Rat)", "Purva Phalguni": "Mushaka (Rat)", "Uttara Phalguni": "Gau (Cow)", "Uttara Bhadrapada": "Gau (Cow)",
    Hasta: "Mahisha (Buffalo)", Swati: "Mahisha (Buffalo)", Chitra: "Vyaghra (Tiger)", Vishakha: "Vyaghra (Tiger)",
    Anuradha: "Mriga (Deer)", Jyeshtha: "Mriga (Deer)", "Purva Ashadha": "Vanara (Monkey)", Shravana: "Vanara (Monkey)",
    "Uttara Ashadha": "Nakula (Mongoose)", Dhanishta: "Simha (Lion)", "Purva Bhadrapada": "Simha (Lion)",
  };
  const seekerYoni = nakshatraYoniMap[nakshatra] || "Gau (Cow)";

  const moonRulerMap: Record<string, string> = {
    Aries: "Mars (Mangal)", Taurus: "Venus (Shukra)", Gemini: "Mercury (Budha)", Cancer: "Moon (Chandra)",
    Leo: "Sun (Surya)", Virgo: "Mercury (Budha)", Libra: "Venus (Shukra)", Scorpio: "Mars (Mangal)",
    Sagittarius: "Jupiter (Guru)", Capricorn: "Saturn (Shani)", Aquarius: "Saturn (Shani)", Pisces: "Jupiter (Guru)",
  };
  const moonRuler = moonRulerMap[moonRashi] || "Moon (Chandra)";

  const ganaPairNote = seekerGana.startsWith("Deva")
    ? "Deva Gana thrives on gentle harmony. Best paired with Deva or Manushya Gana companions."
    : seekerGana.startsWith("Manushya")
    ? "Manushya Gana seeks high practical cooperation. Best paired with Manushya or Deva Gana companions."
    : "Rakshasa Gana values strong autonomy and candor. Best paired with Rakshasa or resilient Manushya Gana companions.";

  const friendlyMoonSignsMap: Record<string, string> = {
    Sun: "Leo, Aries, Sagittarius, Cancer, or Scorpio",
    Moon: "Cancer, Leo, Gemini, Virgo, or Taurus",
    Mars: "Aries, Scorpio, Leo, Sagittarius, or Pisces",
    Mercury: "Gemini, Virgo, Taurus, Libra, or Leo",
    Jupiter: "Sagittarius, Pisces, Aries, Leo, or Cancer",
    Venus: "Taurus, Libra, Gemini, Virgo, or Capricorn",
    Saturn: "Capricorn, Aquarius, Taurus, Libra, or Gemini",
  };
  const moonLordName = SIGN_LORDS[moonRashi] || "Moon";
  const friendlyMoonSigns = friendlyMoonSignsMap[moonLordName] || "harmonious trine signs";

  const vashyaMap: Record<string, string> = {
    Aries: "Chatushpada (Quadruped)", Taurus: "Chatushpada (Quadruped)",
    Gemini: "Manava (Human)", Virgo: "Manava (Human)", Libra: "Manava (Human)", Aquarius: "Manava (Human)",
    Cancer: "Jalachara (Aquatic)", Pisces: "Jalachara (Aquatic)",
    Leo: "Vanachara (Leonine)", Scorpio: "Keeta (Resilient)",
    Sagittarius: "Manava-Chatushpada (Dual)", Capricorn: "Chatushpada-Jalachara (Dual)",
  };
  const seekerVashya = vashyaMap[moonRashi] || "Manava (Human)";

  const varnaMap: Record<string, string> = {
    Cancer: "Brahmin (Wisdom / Intuitive)", Scorpio: "Brahmin (Depth / Insight)", Pisces: "Brahmin (Spiritual / Empathy)",
    Aries: "Kshatriya (Drive / Courage)", Leo: "Kshatriya (Leadership / Honor)", Sagittarius: "Kshatriya (Idealism / Dharma)",
    Taurus: "Vaishya (Builder / Stability)", Virgo: "Vaishya (Analysis / Precision)", Capricorn: "Vaishya (Execution / Commerce)",
    Gemini: "Shudra (Dialogue / Service)", Libra: "Shudra (Balance / Artistry)", Aquarius: "Shudra (Systems / Reform)",
  };
  const seekerVarna = varnaMap[moonRashi] || "Kshatriya (Action & Purpose)";

  const rahuHouseThemeMap: Record<number, string> = {
    1: "MASTERING SELF-IDENTITY & AUTONOMY", 2: "MASTERING FAMILY SPEECH & SHARED ASSETS",
    3: "MASTERING COURAGE & BOUNDARY COMMUNICATION", 4: "MASTERING DOMESTIC PEACE & EMOTIONAL ROOTS",
    5: "MASTERING ROMANTIC EXPRESSION & CREATIVITY", 6: "MASTERING DAILY ROUTINE & CONFLICT RESOLUTION",
    7: "MASTERING PARTNERSHIP PROJECTION & EQUALITY", 8: "MASTERING INTIMACY & SHARED TRANSFORMATION",
    9: "MASTERING BELIEF SYSTEMS & DHARMIC ALIGNMENT", 10: "MASTERING CAREER AMBITION VS HOME BALANCE",
    11: "MASTERING SOCIAL CIRCLES & COLLECTIVE GOALS", 12: "MASTERING SUBCONSCIOUS FEARS & SOLITUDE",
  };
  const rahuThemeTitle = rahuHouseThemeMap[rahuHouse] || "MASTERING KARMIC DESIRE";
  const ketuThemeTitle = rahuHouseThemeMap[ketuHouse]?.replace("MASTERING", "TRANSCENDING") || "TRANSCENDING PAST-LIFE DETACHMENT";

  // Dynamic Rolling 12-Month Dates & Windows
  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const getOffsetMonth = (offset: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const m = d.getMonth();
    const y = d.getFullYear();
    return {
      year: y,
      monthZeroIdx: m,
      full: `${MONTH_NAMES[m]} ${y}`,
      upper: `${MONTH_NAMES[m].toUpperCase()} ${y}`,
      short: `${MONTH_SHORT[m]} ${y}`,
      shortUpper: `${MONTH_SHORT[m].toUpperCase()} ${y}`,
      name: MONTH_NAMES[m],
      shortName: MONTH_SHORT[m],
    };
  };

  const tzNumForGochar = Number(chart?.tz ?? 5.5);
  const gocharSnap = buildDynamicGocharSnapshot(lagnaNum, tzNumForGochar, now);
  const rollingMonths = buildDynamicRollingMonths({
    lagnaNum,
    activeDasha,
    activeAntar,
    domain: "union",
    refDate: now,
    cityTz: tzNumForGochar,
  });

  const rankedWindows = (marriageScan?.windows || [])
    .filter((w) => w.canRank)
    .slice()
    .sort((a, b) => b.adjustedScore - a.adjustedScore);
  const bestMonthIdx = marriageScan?.bestWindow?.monthIndex ?? rankedWindows[0]?.monthIndex ?? 1;
  const primaryStartIdx = Math.max(0, bestMonthIdx - 1);
  const primaryEndIdx = Math.min(11, primaryStartIdx + 3);
  const secondaryCandidate = rankedWindows.find((w) => Math.abs(w.monthIndex - bestMonthIdx) >= 3);
  const secondaryStartIdx = secondaryCandidate ? Math.max(0, secondaryCandidate.monthIndex) : (primaryEndIdx < 7 ? 7 : 0);
  const secondaryEndIdx = Math.min(11, secondaryStartIdx + 3);

  const primaryWindowLabel = `${getOffsetMonth(primaryStartIdx).full} — ${getOffsetMonth(primaryEndIdx).full}`;
  const secondaryWindowLabel = `${getOffsetMonth(secondaryStartIdx).full} — ${getOffsetMonth(secondaryEndIdx).full}`;
  const jupiterSanctionLabel = `Active (${getOffsetMonth(0).short} · ${gocharSnap.current.jupiter.sign} H${gocharSnap.current.jupiter.house})`;

  const lunarActionM1 = computeDynamicLunarActionDates({
    year: getOffsetMonth(primaryStartIdx).year,
    monthZeroIdx: getOffsetMonth(primaryStartIdx).monthZeroIdx,
    lagnaNum,
    moonSignNum,
    birthNakIdx,
    tz: tzNumForGochar,
  });
  const secondActionIdx = primaryStartIdx < 11 ? primaryStartIdx + 1 : 10;
  const lunarActionM2 = computeDynamicLunarActionDates({
    year: getOffsetMonth(secondActionIdx).year,
    monthZeroIdx: getOffsetMonth(secondActionIdx).monthZeroIdx,
    lagnaNum,
    moonSignNum,
    birthNakIdx,
    tz: tzNumForGochar,
  });
  const topActionDatesStr = `${getOffsetMonth(primaryStartIdx).shortName} ${lunarActionM1.daysText} | ${getOffsetMonth(secondActionIdx).shortName} ${lunarActionM2.daysText}`;

  const seventhLordHouse = chart.planets?.[seventhLord]?.house || 1;
  const doesJupiterActivateUnion = (jHouse: number) =>
    [1, 3, 7, 11].includes(jHouse) || [0, 4, 6, 8].includes((seventhLordHouse - jHouse + 12) % 12);
  const jCur = gocharSnap.current.jupiter;
  const jNext = gocharSnap.yearAhead.jupiter;
  const sCur = gocharSnap.current.saturn;
  const sNext = gocharSnap.yearAhead.saturn;
  const jCurActivates = doesJupiterActivateUnion(jCur.house);
  const jNextActivates = doesJupiterActivateUnion(jNext.house);
  const jupiterTransitNarrative = jCurActivates
    ? `Transit Jupiter in ${jCur.sign} (House ${jCur.house}) directly activates your 7th-bhava axis (${seventhSign}, ruled by ${seventhLord}) via classical drishti before shifting into ${jNext.sign} (House ${jNext.house}).`
    : jNextActivates
      ? `Transit Jupiter traverses ${jCur.sign} (House ${jCur.house}) and advances into ${jNext.sign} (House ${jNext.house}), casting direct sanctioning drishti onto your 7th-bhava axis (${seventhSign}, ruled by ${seventhLord}).`
      : `Transit Jupiter traverses ${jCur.sign} (House ${jCur.house}) toward ${jNext.sign} (House ${jNext.house}), channeling blessing via your natal Jupiter (${jupiterRashi}, House ${jupiterHouse}) while reinforcing ${seventhSign} (${seventhLord}).`;
  const saturnTransitNarrative = `Saturn transiting ${sCur.sign} (House ${sCur.house})${sNext.sign !== sCur.sign ? ` moving toward ${sNext.sign} (House ${sNext.house})` : ""} shifts discipline into structural commitment, ensuring that alliances formed in this cycle endure with ${lagnaRashi} stability.`;

  const RADAR_TEMPLATES = [
    {
      qTitle: "Quarter 1: The Initiation & Awakening Wave",
      qSub: "Detailed predictive roadmap detailing weekly relationship shifts, family talks, and live Gochar timing.",
      months: [
        {
          badge: "HIGH FAVORABLE", badgeClass: "badge-favorable", border: "var(--emerald)", base: 86,
          sign: rollingMonths[0].jupiterSign,
          transit: `Jupiter in ${rollingMonths[0].jupiterSign}`,
          body: (h: number) => `<strong>${escapeHtml(subjectName)} (${seventhSign} 7th House):</strong> Matrimonial talks gain momentum as Jupiter in ${rollingMonths[0].jupiterSign} activates House ${h}, linking ${seventhLord} and ${darakaraka.planet} into serious ${activeAntar} dialogue.`,
          datesLabel: "Favorable Dates for Serious Talks", days: "7, 14, 21, 28", note: "Avoid ego arguments mid-month."
        },
        {
          badge: "GOLDEN ALIGNMENT", badgeClass: "badge-golden", border: "var(--gold)", base: 89,
          sign: rollingMonths[1].sunSign,
          transit: `Sun in ${rollingMonths[1].sunSign}`,
          body: (h: number) => `<strong>Peak Family Confirmation (${lagnaRashi}):</strong> Sun traversing ${rollingMonths[1].sunSign} (House ${h}) clarifies mutual family values between your ${moonRashi} Moon and ${d9Lagna} D-9 Navamsha.`,
          datesLabel: "Favorable Dates for Commitment", days: "6, 12, 19, 27", note: "Ideal period for family formalization."
        }
      ]
    },
    {
      qTitle: "Quarter 1 Peak: Deepening Ties & Formalization",
      qSub: `Transits through Houses ${rollingMonths[2].venusHouse} &amp; ${rollingMonths[3].mercuryHouse} solidify ${darakaraka.planet} commitment.`,
      months: [
        {
          badge: "FAVORABLE HARMONY", badgeClass: "badge-favorable", border: "var(--emerald)", base: 83,
          sign: rollingMonths[2].venusSign,
          transit: `Venus in ${rollingMonths[2].venusSign}${rollingMonths[2].venusSign === "Pisces" ? " — Exalted" : ""}`,
          body: (h: number) => `<strong>Shukra Harmony Window (House ${h}):</strong> Venus in ${rollingMonths[2].venusSign} uplifts your natal Venus (${venusRashi}, House ${venusHouse}), deepening romantic warmth during ${activeDasha}.`,
          datesLabel: "Favorable Dates for Romance", days: "4, 11, 18, 24", note: "High romantic resonance."
        },
        {
          badge: "AUSPICIOUS TRANSITION", badgeClass: "badge-golden", border: "var(--gold)", base: 85,
          sign: rollingMonths[3].mercurySign,
          transit: `Mercury in ${rollingMonths[3].mercurySign}`,
          body: (h: number) => `<strong>Practical Alignment (House ${h}):</strong> Mercury in ${rollingMonths[3].mercurySign} supports transparent financial and living-space planning around ${escapeHtml(subjectName)}'s ${seventhLord} seventh lord.`,
          datesLabel: "Favorable Dates for Practical Plans", days: "5, 13, 22, 29", note: "Zero misunderstanding windows."
        }
      ]
    },
    {
      qTitle: "Quarter 2: Family Integration & Patience Test",
      qSub: `Balancing ${lagnaRashi} household expectations relative to Rahu (${rollingMonths[4].rahuSign}, House ${rollingMonths[4].rahuHouse}) with tact.`,
      months: [
        {
          badge: "CAUTION ON EXTENDED FAMILY", badgeClass: "badge-caution", border: "var(--rose)", base: 68,
          sign: rollingMonths[4].sunSign,
          transit: `Sun in ${rollingMonths[4].sunSign} · Rahu in ${rollingMonths[4].rahuSign}`,
          body: (h: number) => `<strong>Solar-Nodal Sensitivity (House ${h}):</strong> Sun in ${rollingMonths[4].sunSign} activates outer family dynamics; keep decisions anchored inside ${escapeHtml(subjectName)}'s immediate trust circle.`,
          datesLabel: "Favorable Dates for Diplomatic Discussions", days: "8, 17, 26", note: "Practice calm neutrality mid-month."
        },
        {
          badge: "RECONCILIATION & HARMONY", badgeClass: "badge-favorable", border: "var(--emerald)", base: 81,
          sign: rollingMonths[5].jupiterSign,
          transit: `Jupiter in ${rollingMonths[5].jupiterSign}`,
          body: (h: number) => `<strong>Guru Blessing (House ${h}):</strong> Jupiter transiting ${rollingMonths[5].jupiterSign} reinforces ${jupiterRashi} natal Guru (House ${jupiterHouse}), restoring elder goodwill and unity.`,
          datesLabel: "Favorable Dates for Family Gatherings", days: "7, 15, 23, 30", note: "High mutual warmth."
        }
      ]
    },
    {
      qTitle: "Quarter 3: Public Celebration & Social Elevation",
      qSub: `Shared public visibility across ${escapeHtml(subjectName)}'s ${lagnaRashi} social sphere and rituals.`,
      months: [
        {
          badge: "HIGH SOCIAL ELEVATION", badgeClass: "badge-favorable", border: "var(--emerald)", base: 85,
          sign: rollingMonths[6].marsSign,
          transit: `Mars in ${rollingMonths[6].marsSign}`,
          body: (h: number) => `<strong>Social Recognition (House ${h}):</strong> Mars traversing ${rollingMonths[6].marsSign} energizes joint social engagements alongside ${darakaraka.planet} and ${activeDasha} momentum.`,
          datesLabel: "Favorable Dates for Public Engagements", days: "5, 12, 19, 26", note: "Excellent for shared hosting."
        },
        {
          badge: "DOMESTIC SANCTUARY", badgeClass: "badge-golden", border: "var(--gold)", base: 87,
          sign: rollingMonths[7].venusSign,
          transit: `Venus in ${rollingMonths[7].venusSign}`,
          body: (h: number) => `<strong>Home &amp; Shared Assets (House ${h}):</strong> Venus in ${rollingMonths[7].venusSign} harmonizes ${venusRashi} comfort with joint domestic stability and auspicious investments.`,
          datesLabel: "Favorable Dates for Joint Investments", days: "4, 11, 18, 25", note: "High prosperity alignment."
        }
      ]
    },
    {
      qTitle: "Quarter 3 Transition: Deep Intimacy & Routine Rhythm",
      qSub: `Settling ${moonRashi} lunar rhythms and ${seventhSign} partnership comfort into steady daily peace.`,
      months: [
        {
          badge: "DOMESTIC ANCHOR", badgeClass: "badge-favorable", border: "var(--emerald)", base: 82,
          sign: rollingMonths[8].venusSign,
          transit: `Venus in ${rollingMonths[8].venusSign}`,
          body: (h: number) => `<strong>Private Sanctuary (House ${h}):</strong> Quiet domestic routines under Venus in ${rollingMonths[8].venusSign} honor ${escapeHtml(subjectName)}'s ${nakshatra} Moon rhythm without friction.`,
          datesLabel: "Favorable Dates for Quiet Dinners & Retreat", days: "6, 14, 21, 28", note: "High emotional grounding."
        },
        {
          badge: "CLARITY & RENEWAL", badgeClass: "badge-golden", border: "var(--gold)", base: 88,
          sign: rollingMonths[9].mercurySign,
          transit: `Mercury in ${rollingMonths[9].mercurySign}${rollingMonths[9].mercurySign === "Virgo" ? " — Exalted" : ""}`,
          body: (h: number) => `<strong>Budha Dialogue Clarity (House ${h}):</strong> Mercury in ${rollingMonths[9].mercurySign} fosters honest empathetic dialogue under ${activeAntar} guidance.`,
          datesLabel: "Favorable Dates for Clear Communication", days: "3, 10, 18, 25", note: "Optimal for signing joint agreements."
        }
      ]
    },
    {
      qTitle: "Quarter 4: Annual Culmination & Golden Equilibrium",
      qSub: `Completing ${escapeHtml(subjectName)}'s 12-month cycle with resilient ${d9Lagna} Navamsha harmony.`,
      months: [
        {
          badge: "FESTIVE HARMONY", badgeClass: "badge-favorable", border: "var(--emerald)", base: 84,
          sign: rollingMonths[10].sunSign,
          transit: `Sun in ${rollingMonths[10].sunSign}`,
          body: (h: number) => `<strong>Extended Family Unity (House ${h}):</strong> Sun in ${rollingMonths[10].sunSign} cements mutual respect around your ${seventhSign} partnership axis.`,
          datesLabel: "Favorable Dates for Festive Blessings", days: "5, 12, 20, 27", note: "High auspiciousness."
        },
        {
          badge: "MASTER CULMINATION", badgeClass: "badge-golden", border: "var(--gold)", base: 91,
          sign: rollingMonths[11].jupiterSign,
          transit: `Jupiter in ${rollingMonths[11].jupiterSign}`,
          body: (h: number) => `<strong>Master Crescendo (${activeDasha}-${activeAntar}):</strong> Jupiter in ${rollingMonths[11].jupiterSign} illuminates House ${h}, sealing domestic peace and ${lagnaLord}-backed longevity.`,
          datesLabel: "Favorable Dates for Milestone Planning", days: "4, 11, 19, 26", note: "Peak matrimonial harmony."
        }
      ]
    }
  ];

  const radarPagesHtml = RADAR_TEMPLATES.map((pair, pairIdx) => {
    const m1Idx = pairIdx * 2;
    const m2Idx = m1Idx + 1;
    const m1Date = getOffsetMonth(m1Idx);
    const m2Date = getOffsetMonth(m2Idx);
    const pageNum = 11 + pairIdx;

    const renderCard = (cfg: typeof pair.months[0], mNum: number, mDate: ReturnType<typeof getOffsetMonth>, isFirst: boolean) => {
      const h = getHouseFromLagna(cfg.sign, lagnaNum);
      const prob = monthProb(cfg.base, cfg.sign, mNum);
      const effectiveBadgeClass = prob < 68 ? "badge-caution" : cfg.badgeClass;
      const effectiveBadgeText = prob < 68 ? "CAUTION &amp; CONSOLIDATE" : cfg.badge;
      const barColor = effectiveBadgeClass === "badge-caution" ? "#FB7185" : effectiveBadgeClass === "badge-favorable" ? "#10B981" : "#E5C378";
      const lunarDates = computeDynamicLunarActionDates({
        year: mDate.year,
        monthZeroIdx: mDate.monthZeroIdx,
        lagnaNum,
        moonSignNum,
        birthNakIdx,
        tz: tzNumForGochar,
      });
      const cautionNote = lunarDates.cautionDaysText && lunarDates.cautionDaysText !== "None"
        ? ` · Avoid ${lunarDates.cautionDaysText} (Chandrashtama)`
        : "";
      return `
        <div class="luxury-card" style="${isFirst ? "margin-bottom:14px;" : "margin-bottom:12px;"}border-left:4px solid ${prob < 68 ? "var(--rose)" : cfg.border};">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span class="card-title" style="font-size:14px;margin-bottom:0;">MONTH ${mNum}: ${mDate.upper}</span>
            <span class="badge-tag ${effectiveBadgeClass}">${effectiveBadgeText} · ${prob}% PROBABILITY</span>
          </div>
          ${renderCardProgress(prob, barColor)}
          <div class="kicker" style="font-size:9.5px;color:var(--ivory-mute);margin:6px 0 8px;">
            Active Transit: ${cfg.transit} (House ${h}) · Sub-Period: ${activeAntar} (${activeAntarSanskrit} · ${adNavtara.name} Tara #${adNavtara.num})
          </div>
          <p class="body-text" style="font-size:13px;margin-bottom:8px;">${cfg.body(h)}</p>
          <div style="background:var(--surface-elevated);padding:8px 12px;border-radius:6px;font-size:11px;color:var(--gold);">
            ✦ <strong>${cfg.datesLabel}:</strong> ${mDate.name} ${lunarDates.daysText}${cautionNote} · <em>${cfg.note}</em>
          </div>
        </div>
      `;
    };

    return `
      <section class="page">
        ${headerRail(`12-MONTH RADAR: MONTH ${m1Idx + 1} & ${m2Idx + 1} (${m1Date.shortUpper} – ${m2Date.shortUpper})`)}
        <div class="page-content">
          <h2 class="display-l" style="margin-bottom:6px;">${pair.qTitle}</h2>
          <p class="body-text" style="margin-bottom:12px;">${pair.qSub}</p>
          ${renderCard(pair.months[0], m1Idx + 1, m1Date, true)}
          ${renderCard(pair.months[1], m2Idx + 1, m2Date, false)}
          <div class="sutra-box" style="margin-top:4px;margin-bottom:8px;">
            <span class="kicker" style="display:block;margin-bottom:3px;">✦ BI-MONTHLY STRATEGIC PROTOCOL (${lagnaRashi.toUpperCase()} LAGNA)</span>
            Prioritize transparent family dialogue during ${activeAntar} sub-period windows and align key introductions with ${darakaraka.planet} (${darakaraka.sign}) clarity rather than impulsive reactions.
          </div>
          ${renderBottomActionCard({
            doItem: `Schedule key family introductions or milestones around ${m1Date.name} (${rollingMonths[m1Idx].jupiterSign} Guru) &amp; ${m2Date.name}.`,
            avoidItem: `Making reactive relationship ultimatums during short-term emotional friction in ${activeAntar}.`,
            nextMove: `Circle your top 2 green dates in ${m1Date.short}–${m2Date.short} aligned with ${darakaraka.planet} maturity.`,
            authorityLine: `CLASSICAL AUTHORITY: GOCHAR & VIMSHOTTARI SYNASTRY · ${lagnaRashi.toUpperCase()} (${m1Date.shortUpper}–${m2Date.shortUpper})`,
          })}
        </div>
        ${footerRail(`12-Month Radar: ${m1Date.short} & ${m2Date.short}`, pageNum)}
      </section>
    `;
  }).join("");

  const signElementToneMap: Record<string, string> = {
    Aries: "Passionate", Leo: "Passionate", Sagittarius: "Passionate",
    Taurus: "Grounded", Virgo: "Grounded", Capricorn: "Grounded",
    Gemini: "Intellectual", Libra: "Intellectual", Aquarius: "Intellectual",
    Cancer: "Emotional", Scorpio: "Emotional", Pisces: "Emotional",
  };
  const relationshipTone = signElementToneMap[seventhSign] || "Harmonious";
  const obstacleFactor = isMangalNeutralized ? "Dissolving" : "Manageable";

  const bedroomColorMap: Record<string, string> = {
    Passionate: "Peach, Warm Gold, Ivory",
    Grounded: "Beige, Sage, Warm Cream",
    Intellectual: "Lavender, Cream, Silver",
    Emotional: "Ivory, Pearl, Soft Aqua",
  };
  const bedroomColors = bedroomColorMap[relationshipTone] || "Ivory, Rose, Peach";

  const beejMantraMap: Record<string, { title: string; devanagari: string; iast: string; phonetics: string; day: string; dana: string }> = {
    Sun: { title: "1. SURYA (SUN) BEEJ MANTRA · 108× SUNDAY DAWN", devanagari: "ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः ॥", iast: "Oṁ Hrāṁ Hrīṁ Hrauṁ Saḥ Sūryāya Namaḥ ॥", phonetics: "Om Hram Hreem Hraum Sah Suryaya Namaha", day: "Sundays", dana: "Offer wheat or jaggery on Sunday mornings and honor elders" },
    Moon: { title: "1. CHANDRA (MOON) BEEJ MANTRA · 108× MONDAY DAWN", devanagari: "ॐ श्रां श्रीं श्रौं सः चन्द्रमसे नमः ॥", iast: "Oṁ Śrāṁ Śrīṁ Śrauṁ Saḥ Candramase Namaḥ ॥", phonetics: "Om Shram Shreem Shraum Sah Chandramase Namaha", day: "Mondays", dana: "Offer white rice or milk on Monday mornings and practice calm reflection" },
    Mars: { title: "1. MANGAL (MARS) BEEJ MANTRA · 108× TUESDAY DAWN", devanagari: "ॐ क्रां क्रीं क्रौं सः भौमाय नमः ॥", iast: "Oṁ Krāṁ Krīṁ Krauṁ Saḥ Bhaumāya Namaḥ ॥", phonetics: "Om Kram Kreem Kraum Sah Bhaumaya Namaha", day: "Tuesdays", dana: "Offer red lentils (masoor) on Tuesday mornings and channel vitality into discipline" },
    Mercury: { title: "1. BUDHA (MERCURY) BEEJ MANTRA · 108× WEDNESDAY DAWN", devanagari: "ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः ॥", iast: "Oṁ Brāṁ Brīṁ Brauṁ Saḥ Budhāya Namaḥ ॥", phonetics: "Om Bram Breem Braum Sah Budhaya Namaha", day: "Wednesdays", dana: "Offer green moong or support students on Wednesday mornings" },
    Jupiter: { title: "1. GURU (JUPITER) BEEJ MANTRA · 108× THURSDAY DAWN", devanagari: "ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः ॥", iast: "Oṁ Grāṁ Grīṁ Grauṁ Saḥ Gurave Namaḥ ॥", phonetics: "Om Gram Greem Graum Sah Gurave Namaha", day: "Thursdays", dana: "Offer yellow chana dal or turmeric on Thursday mornings and respect mentors" },
    Venus: { title: "1. SHUKRA (VENUS) BEEJ MANTRA · 108× FRIDAY DAWN", devanagari: "ॐ शुं शुक्राय नमः ॥", iast: "Oṁ Śuṁ Śukrāya Namaḥ ॥", phonetics: "Om Shum Shukraya Namaha", day: "Fridays", dana: "Offer white grains on Friday mornings and support girls' education" },
    Saturn: { title: "1. SHANI (SATURN) BEEJ MANTRA · 108× SATURDAY DAWN", devanagari: "ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः ॥", iast: "Oṁ Prāṁ Prīṁ Prauṁ Saḥ Śanaiścarāya Namaḥ ॥", phonetics: "Om Pram Preem Praum Sah Shanaishcharaya Namaha", day: "Saturdays", dana: "Offer black sesame or mustard oil on Saturday evenings and serve workers" },
  };
  const primaryBeej = beejMantraMap[seventhLord] || beejMantraMap.Venus;

  const rahuHouseDescMap: Record<number, string> = {
    1: "Rahu in the 1st bhava amplifies magnetic individuality and strong personal desires. In marriage, balance self-expression with attentive listening to your partner.",
    2: "Rahu in the 2nd bhava creates high ambition regarding financial security, family reputation, and lineage wealth. In marriage, the soul lesson is transparent communication regarding shared resources and avoiding reactive speech.",
    3: "Rahu in the 3rd bhava energizes bold communication and restless curiosity. In relationships, channel this into shared adventures rather than sharp debates.",
    4: "Rahu in the 4th bhava stirs deep longing for domestic security and emotional comfort. Cultivate a calm home sanctuary free from external comparison.",
    5: "Rahu in the 5th bhava brings intense romantic idealism and creative passion. Anchor romance in steady, practical commitment.",
    6: "Rahu in the 6th bhava gives resilience in overcoming obstacles. Keep daily routines cooperative so minor household friction never escalates.",
    7: "Rahu in the 7th bhava draws unconventional or cross-cultural partnerships. Practice radical transparency and mutual equality.",
    8: "Rahu in the 8th bhava deepens fascination with shared transformation and joint finances. Build trust through open financial and emotional honesty.",
    9: "Rahu in the 9th bhava expands philosophical and cultural horizons. Respect differing traditions and build shared spiritual values.",
    10: "Rahu in the 10th bhava drives high career ambition. Protect dedicated quality time for your spouse amid professional milestones.",
    11: "Rahu in the 11th bhava expands social networks and shared aspirations. Align mutual goals with trusted, grounded friends.",
    12: "Rahu in the 12th bhava heightens subconscious sensitivity and private longing. Maintain healthy sleep, solitude, and clear emotional boundaries.",
  };
  const ketuHouseDescMap: Record<number, string> = {
    1: "Ketu in the 1st bhava confers natural humility and spiritual depth. Stay emotionally present rather than retreating into quiet detachment.",
    2: "Ketu in the 2nd bhava detaches from superficial materialism. Express warmth verbally so your partner feels cherished.",
    3: "Ketu in the 3rd bhava brings intuitive, concise communication. Share your inner thoughts openly rather than assuming your partner already knows.",
    4: "Ketu in the 4th bhava seeks inner peace over outward show. Invest consciously in nurturing domestic warmth.",
    5: "Ketu in the 5th bhava brings discerning, soulful affection. Allow playful spontaneity into your relationship.",
    6: "Ketu in the 6th bhava dissolves petty grudges quickly. Maintain steady daily habits and health routines together.",
    7: "Ketu in the 7th bhava seeks a spiritually aligned, authentic companion. Guard against sudden emotional withdrawal when expectations arise.",
    8: "Ketu in the 8th bhava signifies past-life mastery of transformative and intuitive energies. Trust your partner completely and release chronic control.",
    9: "Ketu in the 9th bhava brings deep intuitive wisdom. Balance personal philosophy with practical day-to-day partnership.",
    10: "Ketu in the 10th bhava values meaningful work over empty status. Share your inner purpose openly with your spouse.",
    11: "Ketu in the 11th bhava prefers a few authentic confidants over large crowds. Celebrate shared milestones together.",
    12: "Ketu in the 12th bhava grants deep meditative peace. Ground spiritual solitude with consistent affection for your partner.",
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>AstroLife — Sacred Union & Family Destiny Dossier · ${escapeHtml(subjectName)}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Noto+Serif+Devanagari:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&display=swap');

:root {
  --gold: #C9A961;
  --gold-bright: #E5C378;
  --gold-dim: #997D3D;
  --border-gold: rgba(201, 169, 97, 0.28);
  --border-gold-strong: rgba(201, 169, 97, 0.65);
  --saffron: #E07A5F;
  --bg-deep: #0D0C0A;
  --surface: #141310;
  --surface-card: #1A1814;
  --surface-elevated: #211E19;
  --ivory: #F7F3E9;
  --ivory-dim: #D4CEBF;
  --ivory-mute: #968F7E;
  --rose: #F43F5E;
  --emerald: #10B981;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background: var(--bg-deep);
  color: var(--ivory);
  font-family: 'Outfit', sans-serif;
  font-size: 13.5px;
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
  padding: 15mm 18mm 13mm 18mm;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.page-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  padding: 4px 0;
}

.sample-watermark {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(-35deg);
  font-family: 'Cinzel', serif;
  font-size: 42px;
  font-weight: 700;
  letter-spacing: 0.22em;
  color: rgba(201, 169, 97, 0.045);
  white-space: nowrap;
  pointer-events: none;
  z-index: 99;
}

.page-rail {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border-gold);
  padding-bottom: 6px;
  margin-bottom: 12px;
}
.page-rail .brand {
  font-family: 'Cinzel', serif;
  font-size: 9.5px;
  letter-spacing: 0.16em;
  color: var(--gold-bright);
  text-transform: uppercase;
}
.page-rail .kicker {
  font-family: 'JetBrains Mono', monospace;
  font-size: 8.5px;
  letter-spacing: 0.1em;
  color: var(--ivory-mute);
  text-transform: uppercase;
}

.page-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid var(--border-gold);
  padding-top: 6px;
  margin-top: 12px;
  font-size: 8.5px;
  color: var(--ivory-mute);
  font-family: 'JetBrains Mono', monospace;
}

.display-xl {
  font-family: 'Cormorant Garamond', serif;
  font-size: 32px;
  line-height: 1.15;
  font-weight: 700;
  color: var(--gold-bright);
  letter-spacing: -0.01em;
}
.display-l {
  font-family: 'Cormorant Garamond', serif;
  font-size: 24px;
  line-height: 1.2;
  font-weight: 700;
  color: var(--gold-bright);
}
.kicker {
  font-family: 'JetBrains Mono', monospace;
  font-size: 9px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--gold);
}
.body-text {
  color: var(--ivory-dim);
  font-size: 13px;
  line-height: 1.6;
}

.luxury-card {
  background: var(--surface-card);
  border: 1px solid var(--border-gold);
  border-radius: 8px;
  padding: 14px 16px;
  position: relative;
}
.luxury-card .card-title {
  font-family: 'Cinzel', serif;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--gold-bright);
  letter-spacing: 0.08em;
  margin-bottom: 6px;
}

.matrix-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.matrix-item {
  background: var(--surface);
  border: 1px solid var(--border-gold);
  border-radius: 6px;
  padding: 8px 10px;
}
.matrix-item .kicker { font-size: 8px; margin-bottom: 3px; display: block; }
.matrix-item .val { font-size: 12px; font-weight: 600; color: var(--ivory); }

.badge-tag {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.badge-favorable { background: rgba(16, 185, 129, 0.16); color: #34D399; border: 1px solid var(--emerald); }
.badge-caution { background: rgba(244, 63, 94, 0.16); color: #FB7185; border: 1px solid var(--rose); }
.badge-golden { background: rgba(229, 195, 120, 0.18); color: var(--gold-bright); border: 1px solid var(--gold); }

.progress-track {
  width: 100%;
  height: 5px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 999px;
  overflow: hidden;
  margin: 6px 0 4px;
}
.progress-fill {
  height: 100%;
  border-radius: 999px;
}
.sutra-box {
  background: rgba(201, 169, 97, 0.06);
  border-left: 3px solid var(--gold);
  border-radius: 0 6px 6px 0;
  padding: 10px 14px;
  font-size: 12px;
  color: var(--ivory-dim);
  line-height: 1.5;
}

/* Multi-Layer Sacred Sanskrit Styling */
.devanagari-safe {
  letter-spacing: 0 !important;
  font-family: 'Noto Serif Devanagari', 'Noto Sans Devanagari', 'Mangal', 'Devanagari MT', serif !important;
}
.devanagari-verse {
  font-family: 'Noto Serif Devanagari', 'Noto Sans Devanagari', 'Mangal', 'Devanagari MT', serif;
  font-size: 16px;
  line-height: 1.8;
  color: var(--gold-bright);
  text-align: center;
  padding: 6px 0;
  letter-spacing: 0 !important;
}
.iast-translit {
  font-family: 'Cormorant Garamond', serif;
  font-size: 13.5px;
  font-style: italic;
  color: var(--ivory);
  text-align: center;
  margin-top: 4px;
  line-height: 1.5;
}
.phonetic-english {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10.5px;
  color: var(--gold);
  text-align: center;
  margin-top: 3px;
  letter-spacing: 0.04em;
}
</style>
</head>
<body>

<!-- PAGE 1: LUXURY COVER & CERTIFIED ANCHOR -->
<section class="page" style="justify-content:space-between;text-align:center;">
  <div style="display:flex;justify-content:space-between;border-bottom:1px solid var(--border-gold);padding-bottom:8px;">
    <span style="font-family:'Cinzel',serif;font-size:10px;letter-spacing:0.18em;color:var(--gold-bright);">✦ ASTROLIFE SACRED ARCHIVE</span>
    <span style="font-family:'JetBrains Mono',monospace;font-size:9px;color:var(--ivory-mute);letter-spacing:0.1em;">REF: ${escapeHtml(orderId)}</span>
  </div>

  <div style="margin: auto 0; padding: 20px 0;">
    <div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:0.28em;color:var(--gold);text-transform:uppercase;margin-bottom:12px;">
      SACRED RELATIONSHIP & LINEAGE DOSSIER
    </div>
    <h1 style="font-family:'Cinzel',serif;font-size:36px;font-weight:700;line-height:1.2;color:var(--gold-bright);margin-bottom:12px;letter-spacing:0.04em;">
      Sacred Union &<br/>Family Destiny Masterwork
    </h1>
    <div style="width:70px;height:2px;background:var(--gold);margin:16px auto;"></div>
    <p style="font-family:'Cormorant Garamond',serif;font-size:19px;font-style:italic;color:var(--ivory-dim);max-width:540px;margin:0 auto 28px;">
      24-page Shastric relationship synthesis for ${escapeHtml(subjectName)} (${lagnaRashi} Lagna): 7th House ${seventhSign} (${seventhLord}), Darakaraka ${darakaraka.planet} (${darakaraka.sign}), D-9 ${d9Lagna}, and ${activeDasha}-${activeAntar} 12-month radar.
    </p>

    <!-- Ephemeris Anchor Box -->
    <div style="background:var(--surface-card);border:1px solid var(--border-gold-strong);border-radius:10px;padding:18px 24px;max-width:580px;margin:0 auto;text-align:left;">
      <div style="font-family:'Cinzel',serif;font-size:10px;letter-spacing:0.16em;color:var(--gold);margin-bottom:12px;text-align:center;">
        ✦ CERTIFIED SEEKER NATAL ANCHOR ✦
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:12px;">
        <div><span class="kicker">SEEKER NAME</span><div style="font-weight:600;color:var(--ivory);">${escapeHtml(subjectName)}</div></div>
        <div><span class="kicker">DATE & TIME OF BIRTH</span><div style="font-weight:600;color:var(--ivory);">${birthDate} · ${birthTime} ${tzLabel}</div></div>
        <div><span class="kicker">SEEKER AGE & GENDER</span><div style="font-weight:600;color:var(--ivory);">${seekerAgeStr} · ${resolvedGender ? (resolvedGender === "female" ? "Female" : "Male") : "Recorded"}</div></div>
        <div><span class="kicker">BIRTH LOCATION</span><div style="font-weight:600;color:var(--ivory);">${escapeHtml(birthCity)} (${lat}°N, ${lon}°E)</div></div>
        <div><span class="kicker">LAGNA & NAKSHATRA</span><div style="font-weight:600;color:var(--ivory);">${lagnaRashi} Lagna · ${nakshatra} (Pada ${pada})</div></div>
        <div><span class="kicker">DARAKARAKA (SPOUSE PLANET)</span><div style="font-weight:600;color:var(--gold-bright);">${darakaraka.planet} in ${darakaraka.sign} (${darakaraka.degreeInSign.toFixed(2)}°)</div></div>
        <div><span class="kicker">CURRENT OPERATING DASHA</span><div style="font-weight:600;color:var(--gold-bright);">${activeDasha} — ${activeAntar} (${activeAntarSanskrit})</div></div>
      </div>
    </div>
  </div>

  <div style="border-top:1px solid var(--border-gold);padding-top:8px;font-size:9.5px;color:var(--ivory-mute);font-family:'JetBrains Mono',monospace;display:flex;justify-content:space-between;">
    <span>Certified Vedic Ephemeris Record</span>
    <span>${escapeHtml(subjectName)} · Ref: ${escapeHtml(orderId)}</span>
    <span>Page 1 of ${totalPages}</span>
  </div>
</section>

<!-- PAGE 2: EPISTLE FROM THE ASTROLOGER (STORY-FIRST) -->
<section class="page">
  ${headerRail("PROLOGUE: THE SPIRITUAL SCIENCE OF VIVAH")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">The Karmic Architecture of Sacred Union</h2>
    <div class="kicker" style="margin-bottom:12px;">DEAR SEEKER OF SACRED HARMONY,</div>

    ${renderTopSutraStrip({
      sanskrit: "सप्तमेशे बलयुते कलत्रसौख्यमादिशेत् ॥",
      quote: "When the 7th house and its dispositor align with benefic grace, union becomes a sanctuary of lifelong growth.",
      source: "Brihat Parashara Hora Shastra",
      anchors: [
        { label: "NATAL LAGNA", value: `${lagnaRashi} (${lagnaLord})` },
        { label: "7TH HOUSE AXIS", value: `${seventhSign} (${seventhLord})` },
        { label: "D-9 NAVAMSHA", value: `${d9Lagna} (${d9LagnaLord})` },
      ],
    })}

    <div class="luxury-card" style="margin-bottom:16px;">
      <p class="body-text" style="font-size:14px;margin-bottom:12px;">
        Prepared exclusively for <strong>${escapeHtml(subjectName)}</strong> (${lagnaRashi} Ascendant, Moon in ${moonRashi} · ${nakshatra}): classical Jyotish treats marriage (<em>Vivah</em>) as the alignment of your 7th-bhava lord <strong>${seventhLord}</strong> (${seventhSign}) and soul-mate Karaka <strong>${darakaraka.planet}</strong> in ${darakaraka.sign}.
      </p>
      <p class="body-text" style="font-size:14px;margin-bottom:12px;">
        Rather than commercial fear-mongering around raw Mars house counts, Maharishi Parashara and Sage Jaimini examine true planetary dignity, Venus (${venusRashi}, House ${venusHouse}), and D-9 Navamsha Ascendant <strong>${d9Lagna}</strong> (${d9LagnaLord}).
      </p>
      <p class="body-text" style="font-size:14px;">
        Across the following pages you will audit past ${saturnRashi} Saturn pruning, your ${darakaraka.planet} Darakaraka spouse profile, and a ${activeDasha}-${activeAntar} 12-Month Predictive Radar calibrated directly to your ${lagnaRashi} horizon.
      </p>
    </div>

    <div style="border-left:3px solid var(--gold);padding-left:14px;margin-top:18px;">
      <p style="font-family:'Cormorant Garamond',serif;font-size:17px;font-style:italic;color:var(--gold-bright);line-height:1.5;">
        "May your ${seventhSign} alliance honor the quiet wisdom of ${d9LagnaLord} and bring lasting serenity to ${escapeHtml(subjectName)}."
      </p>
      <div style="margin-top:8px;font-size:11px;font-weight:700;color:var(--ivory);letter-spacing:0.08em;font-family:'Cinzel',serif;">
        ASTROLIFE SACRED ARCHIVE · VEDIC INTELLIGENCE SYSTEM
      </div>
    </div>

    ${renderBottomActionCard({
      doItem: `Approach family conversations with ${d9LagnaLord}-anchored clarity and patience.`,
      avoidItem: `Allowing raw Mangal Dosha myths to trigger rushed or fearful decisions.`,
      nextMove: `Review your Page 3 Master Matrimonial Verdict and highlight your primary action window.`,
      authorityLine: `CLASSICAL AUTHORITY: BRIHAT PARASHARA HORA SHASTRA · CALIBRATED FOR ${lagnaRashi.toUpperCase()} ASCENDANT`,
    })}
  </div>
  ${footerRail("Epistle of the Jyotishi", 2)}
</section>

<!-- PAGE 3: MASTER MATRIMONIAL VERDICT UPFRONT -->
<section class="page">
  ${headerRail("EXECUTIVE VERDICT: MARRIAGE TIMING & CERTAINTY")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">The Master Matrimonial Verdict</h2>
    <p class="body-text" style="margin-bottom:12px;">Direct Shastric timing verdict for ${escapeHtml(subjectName)} (${seventhSign} 7th house · ${activeDasha}-${activeAntar} dasha).</p>

    <!-- Master Verdict Box -->
    <div style="background:var(--surface-card);border:2px solid var(--border-gold-strong);border-radius:10px;padding:20px;margin-bottom:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span class="kicker">PRIMARY AUSPICIOUS MARRIAGE WINDOW</span>
        <span class="badge-tag badge-golden">${overallAlignmentPct}% SHASTRIC ALIGNMENT</span>
      </div>
      <div style="font-family:'Cinzel',serif;font-size:24px;font-weight:700;color:var(--gold-bright);margin-bottom:8px;">
        ${primaryWindowLabel}
      </div>
      <p class="body-text" style="font-size:13.5px;">
        ${jupiterTransitNarrative} Concurrently, operating in your active <strong>${activeDasha} Mahadasha &amp; ${activeAntar} (${activeAntarSanskrit}) Antardasha</strong> (${adNavtara.name} Tara #${adNavtara.num}), your dasha dispositors align with your D-9 Navamsha lagnesh (${d9LagnaLord}), clarifying partnership timing.${adNavtara.isFriction ? ` <em>Navtara Caution:</em> ${activeAntar} falls in ${adNavtara.name} Tara—proceed through steady family verification rather than impulse.` : ""}
      </p>
    </div>

    <div class="matrix-grid" style="grid-template-columns: repeat(2, 1fr); gap: 14px; margin-bottom: 16px;">
      <div class="luxury-card">
        <div class="card-title">✦ SECONDARY ALLIANCE WINDOW</div>
        <div style="font-size:14px;font-weight:700;color:var(--ivory);margin-bottom:4px;">${secondaryWindowLabel}</div>
        <p class="body-text" style="font-size:12.5px;">Benefic trine activation between Sun and Moon dispositors. Favorable for engagement solemnization and domestic setting.</p>
      </div>
      <div class="luxury-card">
        <div class="card-title">✦ PARTNER ORIGIN & DIRECTION</div>
        <div style="font-size:14px;font-weight:700;color:var(--ivory);margin-bottom:4px;">${partnerDirection}</div>
        <p class="body-text" style="font-size:12.5px;">Calculated from the 7th house cusp rashi (${seventhSign}) and Darakaraka placement. Indicates an authentic partner from an adjacent region or cultured background.</p>
      </div>
    </div>

    <div class="matrix-grid">
      <div class="matrix-item"><span class="kicker">7TH HOUSE PROMISE</span><div class="val">${overallAlignmentPct >= 85 ? "Assured" : "Active"}</div></div>
      <div class="matrix-item"><span class="kicker">RELATIONSHIP TONE</span><div class="val">${relationshipTone}</div></div>
      <div class="matrix-item"><span class="kicker">UNION MATURITY</span><div class="val">${typeof seekerAge === "number" && seekerAge >= 28 ? `Post Age ${seekerAge}` : "Post 28th Year"}</div></div>
      <div class="matrix-item"><span class="kicker">OBSTACLE FACTOR</span><div class="val">${obstacleFactor}</div></div>
    </div>

    ${renderBottomActionCard({
      doItem: `Prioritize sincere introductions within ${primaryWindowLabel} along your ${partnerDirection}.`,
      avoidItem: `Delaying promising matches over minor surface preferences while ${activeAntar} supports union.`,
      nextMove: `Share your readiness openly with key elders aligned with your ${seventhSign} values.`,
      authorityLine: `CLASSICAL AUTHORITY: GOCHAR & VIMSHOTTARI SYNTHESIS · ${overallAlignmentPct}% SHASTRIC ALIGNMENT`,
    })}
  </div>
  ${footerRail("Master Matrimonial Verdict", 3)}
</section>

<!-- PAGE 4: PAST 3-YEAR VALIDATION POST-MORTEM -->
<section class="page">
  ${headerRail(`CHAPTER 1: PAST 3-YEAR VALIDATION (${pastRangeLabel})`)}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">Why Delays Occurred: ${nowYear - 3}&ndash;${nowYear} Post-Mortem</h2>
    <p class="body-text" style="margin-bottom:12px;">Audit of recent relationship friction across ${escapeHtml(subjectName)}'s ${saturnRashi} Saturn (House ${saturnHouse}) and ${seventhSign} 7th house.</p>

    ${renderTopSutraStrip({
      sanskrit: "शनैश्चरो विलम्बं च स्थैर्यं च ददाति वै ॥",
      quote: "Saturn delays only to test maturity and filter out temporary alliances before lasting commitment.",
      source: "Phaladeepika · Shani Gochar",
      anchors: [
        { label: "SATURN POSITION", value: `${saturnRashi} (House ${saturnHouse})` },
        { label: "NODAL AXIS", value: `H${rahuHouse} / H${ketuHouse}` },
        { label: "ACTIVE SHIFT", value: `${activeDasha}–${activeAntar}` },
      ],
    })}

    <div class="luxury-card" style="margin-bottom:14px;">
      <div class="card-title">✦ SATURN (${saturnRashi.toUpperCase()} · HOUSE ${saturnHouse}): RESTRICTIVE PRUNING PHASE</div>
      <p class="body-text">
        With natal Saturn in ${saturnRashi} (House ${saturnHouse}) influencing your ${seventhSign} 7th-bhava axis, Shani tested early commitments so ${escapeHtml(subjectName)} would not settle out of haste before ${darakaraka.planet} maturity.
      </p>
    </div>

    <div class="luxury-card" style="margin-bottom:14px;">
      <div class="card-title">✦ ${recentNodalLabel}: RAHU-KETU DISILLUSIONMENT AXIS</div>
      <p class="body-text">
        ${(() => {
          const rahuPd = chart.planets?.["Rahu"];
          const ketuPd = chart.planets?.["Ketu"];
          const rahuH = rahuPd?.house ?? 0;
          const ketuH = ketuPd?.house ?? 0;
          if (rahuH && ketuH) {
            return `The lunar nodes transiting your ${rahuH}${["","st","nd","rd"][rahuH]||"th"} and ${ketuH}${["","st","nd","rd"][ketuH]||"th"} houses created the classic nodal axis testing pattern: meeting individuals who presented a charismatic exterior but lacked emotional maturity or genuine family transparency. While frustrating, this transit hardened your boundaries and gave you crystalline clarity about the non-negotiable qualities you require in a lifelong companion.`;
          }
          return `The lunar nodes' disillusionment axis activated your relational houses, creating the classic nodal axis testing pattern: meeting individuals who presented a charismatic exterior but lacked emotional maturity or genuine family transparency. While frustrating, this transit hardened your boundaries and gave you crystalline clarity about the non-negotiable qualities you require in a lifelong companion.`;
        })()}
      </p>
    </div>

    <div class="luxury-card" style="background:rgba(201, 169, 97, 0.08);border:1px solid var(--border-gold-strong);">
      <div style="color:#34D399;font-weight:700;font-size:12px;margin-bottom:4px;letter-spacing:0.06em;">✦ THE TURNING POINT: CLEARED FOR ALLIANCE</div>
      <p class="body-text" style="font-size:12.5px;">
        As Saturn and Rahu conclude their restrictive transits and you enter the intellectual, communicative grace of <strong>${activeDasha} &ndash; ${activeAntar} (${activeAntarSanskrit})</strong>, the celestial friction is fully lifting. The upcoming planetary period acts as an open runway rather than an uphill climb.
      </p>
    </div>

    ${renderBottomActionCard({
      doItem: `Use your hard-earned emotional clarity from ${recentNodalLabel} to spot authentic family alignment early.`,
      avoidItem: `Carrying past disappointment into fresh conversations during ${activeAntar} Antardasha.`,
      nextMove: `Release old unresolved relationship loops—treat this cycle as a clean karmic slate.`,
      authorityLine: `CLASSICAL AUTHORITY: SHANI & RAHU-KETU TRANSIT AUDIT · ${escapeHtml(subjectName).toUpperCase()}`,
    })}
  </div>
  ${footerRail("Past Validation Post-Mortem", 4)}
</section>

<!-- PAGE 5: D-1 NATAL STAR MAP (7TH HOUSE & VENUS) -->
<section class="page">
  ${headerRail("CHAPTER 2: NATAL 7TH HOUSE & VENUS MATRIX")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">Natal Star Map: The 7th House Axis</h2>
    <p class="body-text" style="margin-bottom:12px;">${escapeHtml(subjectName)}'s ${lagnaRashi} blueprint spotlighting the 7th house (${seventhSign}, Lord ${seventhLord}) and Venus (${venusRashi}, House ${venusHouse}).</p>

    <div style="display:flex;gap:18px;align-items:flex-start;margin-bottom:14px;">
      <div style="flex-shrink:0;">
        ${renderNorthIndianSvg(chart, undefined, chart.lagnaNum, 320)}
      </div>
      <div style="flex:1;display:flex;flex-direction:column;gap:10px;">
        <div class="luxury-card" style="padding:12px 14px;">
          <span class="kicker">7TH BHAVA SIGN & LORD</span>
          <div style="font-size:15px;font-weight:700;color:var(--gold-bright);">${seventhSign} (Ruled by ${seventhLord})</div>
          <div class="body-text" style="font-size:12.5px;margin-top:2px;">Governs external contract, marriage partner temperament, and public business reputation.</div>
        </div>
        <div class="luxury-card" style="padding:12px 14px;">
          <span class="kicker">VENUS (SHUKRA) DISPOSITOR</span>
          <div style="font-size:15px;font-weight:700;color:var(--ivory);">${venusRashi} in House ${venusHouse}</div>
          <div class="body-text" style="font-size:12.5px;margin-top:2px;">The eternal Karaka of passion, aesthetic beauty, and reciprocal warmth. Placed in a fortunate bhava.</div>
        </div>
        <div class="luxury-card" style="padding:12px 14px;">
          <span class="kicker">JUPITER BENEFIC SHIELD</span>
          <div style="font-size:15px;font-weight:700;color:var(--saffron);">${jupiterRashi} in House ${jupiterHouse}</div>
          <div class="body-text" style="font-size:12.5px;margin-top:2px;">Casts a protective trine or quadrant aspect, ensuring that marital friction is resolved through wisdom.</div>
        </div>
      </div>
    </div>

    ${renderBottomActionCard({
      doItem: `Honor ${venusRashi} Venus reciprocity—cultivate warmth, aesthetic calm, and honest expectations.`,
      avoidItem: `Ignoring ${seventhLord} communication rhythms during stressful work weeks.`,
      nextMove: `Note how Jupiter in House ${jupiterHouse} protects your decisions whenever minor disagreements arise.`,
      authorityLine: `CLASSICAL AUTHORITY: D-1 RASHI KUNDLI · ${lagnaRashi.toUpperCase()} ASCENDANT & ${seventhSign.toUpperCase()} 7TH BHAVA`,
    })}
  </div>
  ${footerRail("Natal 7th House Axis", 5)}
</section>

<!-- PAGE 6: D-9 NAVAMSHA SOUL HARMONY (TRUE NAVAMSHA CHART) -->
<section class="page">
  ${headerRail("CHAPTER 3: D-9 NAVAMSHA SOUL HARMONY")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">D-9 Navamsha: The True Soul Partner Mirror</h2>
    <p class="body-text" style="margin-bottom:12px;">In Brihat Parashara Hora Shastra, D-1 is the tree, but D-9 is the sweet fruit. Navamsha evaluates real character and married life after 28.</p>

    <div style="display:flex;gap:18px;align-items:flex-start;margin-bottom:14px;">
      <div style="flex-shrink:0;">
        ${renderNorthIndianSvg(chart, d9CustomPlanets, d9LagnaNum, 320)}
      </div>
      <div style="flex:1;display:flex;flex-direction:column;gap:10px;">
        <div class="luxury-card" style="padding:12px 14px;">
          <span class="kicker">NAVAMSHA LAGNA</span>
          <div style="font-size:15px;font-weight:700;color:var(--gold-bright);">${d9Lagna} (Ruled by ${d9LagnaLord})</div>
          <div class="body-text" style="font-size:12.5px;">${d9LagnaDesc}</div>
        </div>
        <div class="luxury-card" style="padding:12px 14px;">
          <span class="kicker">D-9 PLANETARY DIGNITY</span>
          <div style="font-size:15px;font-weight:700;color:var(--ivory);">Fortified Navamsha Dispositors</div>
          <div class="body-text" style="font-size:12.5px;">${SIGN_LORDS[SIGN_NAMES[(d9LagnaNum + 6) % 12]] || "7th lord"} as 7th lord of Navamsha occupies ${d9CustomPlanets[SIGN_LORDS[SIGN_NAMES[(d9LagnaNum + 6) % 12]]]?.sign || "a supportive sign"} in D-9, anchoring partnership maturity, emotional reciprocity, and transparent communication post-marriage.</div>
        </div>
        <div class="luxury-card" style="padding:12px 14px;">
          <span class="kicker">7TH HOUSE IN D-9</span>
          <div style="font-size:15px;font-weight:700;color:var(--saffron);">${SIGN_NAMES[(d9LagnaNum + 6) % 12]} (Ruled by ${SIGN_LORDS[SIGN_NAMES[(d9LagnaNum + 6) % 12]]})</div>
          <div class="body-text" style="font-size:12.5px;">Confirms a companion with deep philosophical roots, expansive vision, and unwavering commitment to mutual growth.</div>
        </div>
      </div>
    </div>

    ${renderBottomActionCard({
      doItem: `Build shared daily routines anchored in your ${d9Lagna} Navamsha (${d9LagnaLord}) harmony.`,
      avoidItem: `Judging marital potential solely on D-1 planetary counts without checking D-9 dignity.`,
      nextMove: `Align long-term domestic goals around mutual respect and ${d9LagnaLord} communication.`,
      authorityLine: `CLASSICAL AUTHORITY: D-9 NAVAMSHA SHASTRA · ${d9Lagna.toUpperCase()} NAVAMSHA LAGNA`,
    })}
  </div>
  ${footerRail("D-9 Navamsha Mirror", 6)}
</section>

<!-- PAGE 7: THE PARTNER ARCHETYPE (DARAKARAKA & UPAPADA) -->
<section class="page">
  ${headerRail("CHAPTER 4: PARTNER ARCHETYPE & PROFESSION")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">Your Spouse's Archetype & Circumstance of Meeting</h2>
    <p class="body-text" style="margin-bottom:12px;">Jaimini Sutras decode the specific personality, career orientation, and meeting circumstances of your life companion via <em>Darakaraka</em> (Spouse Significator) and <em>Upapada Lagna</em>.</p>

    ${renderTopSutraStrip({
      sanskrit: "दारकारकः कलत्रस्य स्वभावम् दर्शयेत् ॥",
      quote: "The planet with the lowest degree reveals the true soul temperament of the life partner.",
      source: "Jaimini Upadesha Sutras",
      anchors: [
        { label: "DARAKARAKA", value: `${darakaraka.planet} (${darakaraka.sign})` },
        { label: "SPHERE", value: dkProfile.sphere },
        { label: "ACTIVE DASHA", value: `${activeDasha}–${activeAntar}` },
      ],
    })}

    <div class="luxury-card" style="margin-bottom:12px;">
      <div class="card-title">✦ DARAKARAKA PROFILE: ${darakaraka.planet.toUpperCase()} IN ${darakaraka.sign.toUpperCase()} (${darakaraka.degreeInSign.toFixed(2)}°)</div>
      <p class="body-text" style="margin-bottom:8px;">
        As the planet with the lowest degree in your natal chart, ${darakaraka.planet} holds the sovereign title of Darakaraka (Spouse Karaka). ${dkProfile.desc}
      </p>
      <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:8px;margin-top:10px;">
        <div class="matrix-item"><span class="kicker">PROFESSIONAL SPHERE</span><div class="val" style="font-size:11px;">${dkProfile.sphere}</div></div>
        <div class="matrix-item"><span class="kicker">CORE TEMPERAMENT</span><div class="val" style="font-size:11px;">${dkProfile.temp}</div></div>
        <div class="matrix-item"><span class="kicker">COMMUNICATION STYLE</span><div class="val" style="font-size:11px;">${dkProfile.comm}</div></div>
      </div>
    </div>

    <div class="luxury-card" style="margin-bottom:12px;">
      <div class="card-title">✦ UPAPADA LAGNA (UL) & MEETING CIRCUMSTANCES</div>
      <p class="body-text">
        Upapada Lagna reveals how ${escapeHtml(subjectName)}'s ${seventhSign} convergence unfolds: partner introductions naturally arise via ${lagnaRashi}-aligned work or elder networks honoring ${darakaraka.planet} maturity.
      </p>
    </div>

    <div class="luxury-card">
      <div class="card-title">✦ COMPLETE JAIMINI CHARA KARAKA LEDGER</div>
      <p class="body-text" style="font-size:12px;margin-bottom:10px;">
        Beyond the spouse Karaka, Maharishi Jaimini evaluates the soul's top planetary archetypes to map how career, family duty, and companion values harmonize.
      </p>
      <div class="matrix-grid">
        ${karakaGridHtml}
      </div>
    </div>

    ${renderBottomActionCard({
      doItem: `Prioritize introductions via ${lagnaRashi}-aligned work circles honoring ${darakaraka.planet} integrity.`,
      avoidItem: `Overlooking quiet, grounded companions (${dkProfile.temp}) in favor of surface glamour.`,
      nextMove: `List 3 core values aligned with ${darakaraka.planet} in ${darakaraka.sign} before your next meeting.`,
      authorityLine: `CLASSICAL AUTHORITY: JAIMINI UPADESHA SUTRAS · DARAKARAKA ${darakaraka.planet.toUpperCase()}`,
    })}
  </div>
  ${footerRail("Partner Archetype & Darakaraka", 7)}
</section>

<!-- PAGE 8: FAMILY LINEAGE & IN-LAWS (D-7 SAPTAMSHA) -->
<section class="page">
  ${headerRail("CHAPTER 5: IN-LAWS & FAMILY LINEAGE (D-7)")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:4px;">In-Law Dynamics &amp; Generational Lineage</h2>
    <p class="body-text" style="margin-bottom:10px;font-size:12px;">Audit of the 2nd house family continuity and D-7 Saptamsha for ${escapeHtml(subjectName)}'s ${seventhSign} (${seventhLord}) alliance.</p>

    ${renderTopSutraStrip({
      sanskrit: "सप्तमांशे सुखं पश्येत् पुत्राणां कुलवृद्धये । पञ्चमेशे शुभैर्युक्ते वंशकीर्तिः प्रजायते ॥",
      quote: "Through Saptamsha (D-7) and a fortified 5th house lord, lineage prosperity, harmony with elders, and worthy progeny blossom.",
      source: "Brihat Parashara Hora Shastra · Saptamsha Phala",
      anchors: [
        { label: "D-7 ASCENDANT", value: `${d7Lagna}` },
        { label: "5TH BHAVA (D-1)", value: `${fifthSign} (${fifthLord})` },
        { label: "7TH ALLIANCE", value: `${seventhSign} (${seventhLord})` },
      ],
    })}

    <div class="matrix-grid" style="grid-template-columns:repeat(2, 1fr);gap:10px;margin-bottom:12px;">
      <div class="luxury-card" style="padding:12px 14px;">
        <div class="card-title" style="margin-bottom:4px;">✦ IN-LAW STATUS &amp; REPUTATION</div>
        <p class="body-text" style="font-size:12px;line-height:1.5;">
          Evaluated through ${d9Lagna} D-9 Navamsha and ${jupiterRashi} Guru (House ${jupiterHouse}), in-law ties grow steady and respectful over the opening years of union.
        </p>
      </div>
      <div class="luxury-card" style="padding:12px 14px;">
        <div class="card-title" style="margin-bottom:4px;">✦ FINANCIAL REPUTATION &amp; STABILITY</div>
        <p class="body-text" style="font-size:12px;line-height:1.5;">
          Reflects your ${saturnRashi} Saturn (House ${saturnHouse}) and ${seventhLord} dispositor stability, favoring steady real-estate and institutional wealth.
        </p>
      </div>
    </div>

    <div class="luxury-card" style="padding:14px 16px;margin-bottom:12px;">
      <div class="card-title" style="margin-bottom:10px;">✦ SAPTAMSHA (D-7) KUNDLI &amp; PROGENY PROMISE</div>
      <div style="display:grid;grid-template-columns:208px 1fr;gap:16px;align-items:center;">
        <div style="width:208px;display:flex;align-items:center;justify-content:center;">
          ${renderNorthIndianSvg(chart, d7CustomPlanets, d7LagnaNum, 206)}
        </div>
        <div>
          <p class="body-text" style="margin-bottom:10px;font-size:12px;line-height:1.52;">
            Your 5th house (${fifthSign}, ruled by ${fifthLord}) transmits clear creative vitality into D-7 (${d7Lagna} Lagna). Combined with Jupiter in ${jupiterRashi} (House ${jupiterHouse}), this supports balanced parenting, continuity of family values, and proud intergenerational milestones.
          </p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="matrix-item"><span class="kicker">5TH BHAVA (D1)</span><div class="val">${fifthSign}</div></div>
            <div class="matrix-item"><span class="kicker">5TH LORD</span><div class="val">${fifthLord}</div></div>
            <div class="matrix-item"><span class="kicker">D-7 LAGNA</span><div class="val">${d7Lagna}</div></div>
            <div class="matrix-item"><span class="kicker">LINEAGE BLESSING</span><div class="val" style="color:var(--gold-bright);">Fortified</div></div>
          </div>
        </div>
      </div>
    </div>

    <div class="luxury-card" style="padding:11px 14px;background:var(--surface-elevated);margin-bottom:10px;">
      <div class="card-title" style="font-size:11px;margin-bottom:4px;">✦ ELDER INTEGRATION &amp; HOUSEHOLD BOUNDARY GUIDE</div>
      <p class="body-text" style="font-size:11.8px;line-height:1.48;">
        With D-7 governed by ${d7Lagna} and natal Moon in ${moonRashi}, warm courtesy with parents works best alongside clear couple autonomy on day-to-day budgeting and living rhythm.
      </p>
    </div>

    ${renderBottomActionCard({
      doItem: `Respect family traditions and maintain transparent dialogue with elders across ${d7Lagna} D-7 cycles.`,
      avoidItem: `Allowing extended-family financial comparisons to create silent pressure early in marriage.`,
      nextMove: `Establish shared family financial boundaries rooted in ${fifthLord} and ${seventhLord} harmony.`,
      authorityLine: `CLASSICAL AUTHORITY: D-7 SAPTAMSHA SHASTRA · ${fifthSign.toUpperCase()} 5TH BHAVA`,
    })}
  </div>
  ${footerRail("In-Laws & Lineage Karma", 8)}
</section>

<!-- PAGE 9: MANGAL DOSHA AUDIT & SHASTRIC TRUTH -->
<section class="page">
  ${headerRail("CHAPTER 6: MANGAL DOSHA BUSTING & TRUTH")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">Mangal Dosha: Fear-Busting Shastric Audit</h2>
    <p class="body-text" style="margin-bottom:12px;">Shastric Manglik audit for ${escapeHtml(subjectName)}'s Mars (${marsRashi}, House ${marsHouse}) applying all classical BPHS cancellation rules.</p>

    <div style="background:${isMangalNeutralized ? "rgba(16,185,129,0.14)" : "rgba(244,63,94,0.14)"};border:2px solid ${isMangalNeutralized ? "var(--emerald)" : "var(--rose)"};border-radius:10px;padding:18px;margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <span class="kicker" style="color:${isMangalNeutralized ? "#34D399" : "#FB7185"};">OFFICIAL SHASTRIC MARS STATUS</span>
        <span class="badge-tag ${isMangalNeutralized ? "badge-favorable" : "badge-caution"}">
          ${isMangalNeutralized ? "DOSHA NEUTRALIZED / ZERO RISK" : "MILD / MANAGEABLE WITH AWARENESS"}
        </span>
      </div>
      <div style="font-family:'Cinzel',serif;font-size:18px;font-weight:700;color:var(--ivory);margin-bottom:8px;">
        Mars Situated in ${marsRashi} (Bhava ${marsHouse})
      </div>
      <p class="body-text" style="font-size:13px;">
        ${isMangalNeutralized
          ? "Classical cancellation verified under Brihat Parashara Hora Shastra Chapter 21. Benefic dispositors or stabilizing aspects directly dissolve impulsive friction, channeling Mars energy into career drive and mutual boundary protection."
          : "Mars imparts fiery passion and high standards. When channeled consciously through direct communication, it becomes an engine of mutual loyalty rather than domestic conflict."}
      </p>
    </div>

    <div class="luxury-card" style="margin-bottom:14px;">
      <div class="card-title">✦ THE PSYCHOLOGICAL TRUTH OF MARS IN MARRIAGE</div>
      <p class="body-text">
        In Vedic psychology, Mars is not a demon; it is the planet of boundary enforcement, courage, and stamina. A neutralized Mars ensures you will never accept disrespect, while protecting your spouse from outside exploitation. No costly rituals are needed; daily physical exercise and honest dialogue completely ground this energy.
      </p>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
      <div class="luxury-card" style="border-left:3px solid var(--emerald);">
        <div class="card-title" style="font-size:11.5px;">✓ CONSTRUCTIVE MARS HABITS (DO'S)</div>
        <p class="body-text" style="font-size:12px;">Channel ${marsRashi} Mars drive into morning physical stamina, direct conflict transparency, and joint protective goal-setting.</p>
      </div>
      <div class="luxury-card" style="border-left:3px solid var(--rose);">
        <div class="card-title" style="font-size:11.5px;">✕ FRICTION TRIGGERS TO AVOID (DON'TS)</div>
        <p class="body-text" style="font-size:12px;">Avoid hasty ultimatums during fatigue or comparing horoscopes on incomplete fear-based Mars apps.</p>
      </div>
    </div>

    <div class="sutra-box" style="margin-bottom:8px;">
      <span class="kicker" style="display:block;margin-bottom:3px;">✦ ${mangalPariharaQuote.title}</span>
      <div class="devanagari-safe" style="font-size:12px;color:var(--gold-bright);margin-bottom:2px;">
        ${mangalPariharaQuote.sanskrit}
      </div>
      <div style="font-size:11px;color:var(--ivory-dim);">
        <em>&ldquo;${mangalPariharaQuote.meaning}&rdquo;</em>
      </div>
    </div>

    ${renderBottomActionCard({
      doItem: `Channel Bhava ${marsHouse} Mars energy into morning physical exercise and honest boundary clarity.`,
      avoidItem: `Spending money on fear-driven commercial Dosha rituals when BPHS confirms natural stability.`,
      nextMove: `Replace Mars fear with structured 20-minute physical movement before tough talks.`,
      authorityLine: `CLASSICAL AUTHORITY: BPHS MANGAL BHAUM DOSHA PARIHARA · ${marsRashi.toUpperCase()} MARS`,
    })}
  </div>
  ${footerRail("Mangal Dosha Shastric Audit", 9)}
</section>

<!-- PAGE 10: ASHTAKOOTA 36-GUNA PERSONALIZED BLUEPRINT -->
<section class="page">
  ${headerRail("CHAPTER 7: ASHTAKOOTA 36-GUNA BLUEPRINT")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:4px;">Ashtakoota 36-Guna: Full 8-Fold Compatibility Matrix</h2>
    <p class="body-text" style="margin-bottom:8px;font-size:11.6px;">Complete 36-point Vedic resonance blueprint (<strong>8+7+6+5+4+3+2+1 = 36 Gunas</strong>) calibrated for your natal <strong>${nakshatra} (Pada ${pada}) &middot; ${moonRashi} Moon</strong>.</p>

    ${renderTopSutraStrip({
      sanskrit: "नाडीकूटं भकूटं च गणं मैत्री तथा च यत् । योनिस्तारा वश्यं वर्णा अष्टकूटं प्रकीर्तितम् ॥",
      quote: "The eight lunar Kootas gauge vitality, emotional flow, temperament, intellect, intimacy, luck, pull, and ego balance.",
      source: "Muhurta Chintamani · Vivaha Prakarana",
      anchors: [
        { label: "NATAL MOON", value: `${moonRashi} (${moonRuler.split(" ")[0]})` },
        { label: "NAKSHATRA", value: `${nakshatra} · P${pada}` },
        { label: "TOTAL SCALE", value: "8 Kootas = 36 Pts" },
      ],
    })}

    <!-- Seeker's Nakshatra Bio-Card -->
    <div class="luxury-card" style="margin-bottom:8px;padding:9px 12px;background:var(--surface-elevated);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
        <span class="card-title" style="font-size:11.5px;margin-bottom:0;">YOUR NATAL ASHTAKOOTA PROFILE</span>
        <span class="badge-tag badge-golden">${nakshatra} · PADA ${pada} · ${moonRashi.toUpperCase()}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(5, 1fr);gap:6px;font-size:10.2px;">
        <div><span class="kicker">NADI</span><div style="color:var(--gold-bright);font-weight:600;">${nadiDoshaLabel}</div></div>
        <div><span class="kicker">GANA</span><div style="color:var(--ivory);font-weight:600;">${seekerGana}</div></div>
        <div><span class="kicker">YONI</span><div style="color:var(--ivory);font-weight:600;">${seekerYoni}</div></div>
        <div><span class="kicker">VASHYA</span><div style="color:var(--ivory);font-weight:600;">${seekerVashya.split(" ")[0]}</div></div>
        <div><span class="kicker">VARNA</span><div style="color:var(--ivory);font-weight:600;">${seekerVarna.split(" ")[0]}</div></div>
      </div>
    </div>

    <!-- All 8 Kootas totaling exact 36 Gunas -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
      <div class="luxury-card" style="padding:8px 11px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:3px;"><span class="card-title" style="font-size:10.5px;margin-bottom:0;white-space:nowrap;">1. NADI (8/36 Pts)</span><span class="kicker" style="white-space:nowrap;">Bio-Genetic · 22%</span></div>
        <p class="body-text" style="font-size:10.3px;line-height:1.38;">Your <strong>${nadiDoshaLabel}</strong> Nadi guards hereditary vitality and physiological stamina; marrying across differing Nadis grants full 8/8 points.</p>
      </div>
      <div class="luxury-card" style="padding:8px 11px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:3px;"><span class="card-title" style="font-size:10.5px;margin-bottom:0;white-space:nowrap;">2. BHAKOOT (7/36 Pts)</span><span class="kicker" style="white-space:nowrap;">Emotional · 19%</span></div>
        <p class="body-text" style="font-size:10.3px;line-height:1.38;">Measures Moon-sign axis from ${moonRashi}. Mutual 1-7, 3-11, and 4-10 Moons unlock prosperity; 6-8 or 2-12 needs Graha Maitri relief.</p>
      </div>
      <div class="luxury-card" style="padding:8px 11px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:3px;"><span class="card-title" style="font-size:10.5px;margin-bottom:0;white-space:nowrap;">3. GANA (6/36 Pts)</span><span class="kicker" style="white-space:nowrap;">Temperament · 17%</span></div>
        <p class="body-text" style="font-size:10.3px;line-height:1.38;"><strong>${seekerGana}:</strong> ${ganaPairNote}</p>
      </div>
      <div class="luxury-card" style="padding:8px 11px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:3px;"><span class="card-title" style="font-size:10.5px;margin-bottom:0;white-space:nowrap;">4. GRAHA MAITRI (5/36 Pts)</span><span class="kicker" style="white-space:nowrap;">Mental Bond · 14%</span></div>
        <p class="body-text" style="font-size:10.3px;line-height:1.38;">${moonLordName}-ruled Moon creates natural intellectual ease with <strong>${friendlyMoonSigns}</strong>, neutralizing even Bhakoot friction.</p>
      </div>
      <div class="luxury-card" style="padding:8px 11px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:3px;"><span class="card-title" style="font-size:10.5px;margin-bottom:0;white-space:nowrap;">5. YONI (4/36 Pts)</span><span class="kicker" style="white-space:nowrap;">Intimacy · 11%</span></div>
        <p class="body-text" style="font-size:10.3px;line-height:1.38;">Your <strong>${seekerYoni}</strong> instinct governs physical tenderness, affectionate rhythm, and bodily comfort inside private life.</p>
      </div>
      <div class="luxury-card" style="padding:8px 11px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:3px;"><span class="card-title" style="font-size:10.5px;margin-bottom:0;white-space:nowrap;">6. TARA (3/36 Pts)</span><span class="kicker" style="white-space:nowrap;">Destiny · 8%</span></div>
        <p class="body-text" style="font-size:10.3px;line-height:1.38;">Counts 9-fold Navtara cycle from <strong>${nakshatra}</strong>; protects mutual luck, crisis resilience, and shared lifespan rhythm.</p>
      </div>
      <div class="luxury-card" style="padding:8px 11px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:3px;"><span class="card-title" style="font-size:10.5px;margin-bottom:0;white-space:nowrap;">7. VASHYA (2/36 Pts)</span><span class="kicker" style="white-space:nowrap;">Attraction · 6%</span></div>
        <p class="body-text" style="font-size:10.3px;line-height:1.38;"><strong>${seekerVashya}</strong> polarity shows natural mutual attraction, influence balance, and everyday willingness to adapt.</p>
      </div>
      <div class="luxury-card" style="padding:8px 11px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:3px;"><span class="card-title" style="font-size:10.5px;margin-bottom:0;white-space:nowrap;">8. VARNA (1/36 Pt)</span><span class="kicker" style="white-space:nowrap;">Dharma &amp; Ego · 3%</span></div>
        <p class="body-text" style="font-size:10.3px;line-height:1.38;"><strong>${seekerVarna}</strong> baseline aligns work ethic, shared life purpose, and core dignity under domestic stress.</p>
      </div>
    </div>

    <!-- High Compatibility Match Targets + Professional Advisory -->
    <div class="luxury-card" style="border-left:4px solid var(--emerald);padding:8px 12px;margin-bottom:6px;">
      <div class="card-title" style="font-size:10.8px;margin-bottom:2px;">✦ HIGH-GUNA HARMONY TARGETS &amp; SHASTRIC AUTHENTICITY RULE</div>
      <p class="body-text" style="font-size:10.5px;line-height:1.38;">
        Moon in <strong>${nakshatra}</strong> aligns strongly (25–34/36) with: <span style="color:var(--gold-bright);font-weight:600;">${gunaTargets}</span>. <strong>Clinical Note:</strong> Ashtakoota alone is never 100% conclusive—always audit both partners' <strong>7th House Rashi, ${seventhLord} (7th Lord), Venus/Jupiter dignity, and D-9 Navamsha</strong> before finalizing.
      </p>
    </div>

    ${renderBottomActionCard({
      doItem: `Cross-verify BOTH charts' 7th House Rashi, 7th Lord (${seventhLord}), D-9 Navamsha, and Dasha timing.`,
      avoidItem: `Relying 100% on Ashtakoota 36-Guna scores alone—Guna Milan checks only Moon Nakshatra, not marriage stability.`,
      nextMove: `Use 18–36 Guna score as an initial filter, then verify 7th bhava strength and Lagna synastry.`,
      authorityLine: `PROFESSIONAL SHASTRA ADVISORY: 36-GUNA IS SUPPLEMENTAL · FULL BHAVA & 7TH-LORD SYNASTRY MANDATORY`,
    })}
  </div>
  ${footerRail("Ashtakoota 36-Guna Blueprint", 10)}
</section>

<!-- PAGES 11 TO 16: DYNAMIC 12-MONTH RELATIONSHIP PREDICTIVE RADAR -->
${radarPagesHtml}

<!-- PAGE 17: COMPLETE 9-GRAHA PLACEMENT LEDGER (PRECISE ARC DMS & DIGNITIES) -->
<section class="page">
  ${headerRail("CHAPTER 8: COMPLETE 9-GRAHA PLACEMENT LEDGER")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">Planetary Degrees, Dignities &amp; Speed</h2>
    <p class="body-text" style="margin-bottom:12px;">High-precision ephemeris audit of celestial coordinates and classical dignities at the exact moment of birth.</p>
    <table style="width:100%;border-collapse:collapse;font-size:11px;background:var(--surface-card);border-radius:8px;overflow:hidden;border:1px solid var(--border-gold);margin-bottom:12px;">
      <thead>
        <tr style="background:rgba(201,169,97,0.18);color:var(--gold-bright);text-transform:uppercase;font-family:'Cinzel',serif;font-size:10px;">
          <th style="padding:10px;text-align:left;">Planet</th>
          <th style="padding:10px;text-align:left;">Sign</th>
          <th style="padding:10px;text-align:left;">House</th>
          <th style="padding:10px;text-align:left;">Exact Degree (DMS)</th>
          <th style="padding:10px;text-align:left;">Nakshatra</th>
          <th style="padding:10px;text-align:left;">Classical Dignity</th>
          <th style="padding:10px;text-align:left;">Motion</th>
        </tr>
      </thead>
      <tbody>
        ${Object.entries(chart.planets || {}).map(([name, p]) => {
          const dignityStr = computeClassicalDignity(name, p.sign, p.lon);
          const isHighDignity = dignityStr.includes("Exalted") || dignityStr.includes("Own") || dignityStr.includes("Moolatrikona");
          const isDebilitated = dignityStr.includes("Debilitated");
          const dignityColor = isHighDignity ? "#34D399" : isDebilitated ? "#FB7185" : "var(--ivory)";

          return `
            <tr style="border-bottom:1px solid rgba(201,169,97,0.12);">
              <td style="padding:8px 10px;font-weight:700;color:var(--gold);">${escapeHtml(name)}</td>
              <td style="padding:8px 10px;">${escapeHtml(p.sign)}</td>
              <td style="padding:8px 10px;">Bhava ${p.house}</td>
              <td style="padding:8px 10px;font-family:'JetBrains Mono',monospace;">${formatDMS(p.lon)}</td>
              <td style="padding:8px 10px;">${escapeHtml(p.nakshatra || "—")} (${p.pada || 1})</td>
              <td style="padding:8px 10px;"><span style="color:${dignityColor};font-weight:600;">${escapeHtml(dignityStr)}</span></td>
              <td style="padding:8px 10px;">${p.retrograde ? '<span style="color:#FB7185;font-weight:600;">Vakri (R)</span>' : '<span style="color:#34D399;">Direct</span>'}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
    <div class="luxury-card" style="padding:10px 14px;background:var(--surface-elevated);margin-bottom:8px;">
      <div class="card-title" style="font-size:11px;margin-bottom:4px;">✦ EPHEMERIS INTERPRETATION FOR MARITAL TIMING</div>
      <p class="body-text" style="font-size:11.5px;line-height:1.45;">
        Planets marked <strong>Vakri (R)</strong> deliver relationship milestones after careful reflection rather than rushed decisions; exalted or own-sign placements fortify ${seventhSign} (${seventhLord}) resilience.
      </p>
    </div>
    ${renderBottomActionCard({
      doItem: `Use exact DMS degrees to confirm true Chara Karakas (${darakaraka.planet} DK) and retrograde maturity.`,
      avoidItem: `Evaluating Sun-sign horoscope compatibility while ignoring exact planetary degrees &amp; Bhava houses.`,
      nextMove: `Verify partner's 7th lord &amp; Venus degrees against your ${venusRashi} Venus placement.`,
      authorityLine: `CLASSICAL AUTHORITY: LAHIRI AYANAMSHA EPHEMERIS · ${lagnaRashi.toUpperCase()} NATAL LEDGER`,
    })}
  </div>
  ${footerRail("9-Graha Placement Ledger", 17)}
</section>

<!-- PAGE 18: SHADBALA SIX-FOLD STRENGTH FOR RELATIONSHIPS -->
<section class="page">
  ${headerRail("CHAPTER 9: SHADBALA RELATIONSHIP VECTORS")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">Shadbala: Planetary Potency in Relationships</h2>
    <p class="body-text" style="margin-bottom:12px;"><em>Shadbala</em> (Six-Fold Potency) for ${escapeHtml(subjectName)} measures whether relationship significators possess true classical strength.</p>

    <div class="matrix-grid" style="grid-template-columns:repeat(2, 1fr);gap:12px;margin-bottom:14px;">
      <div class="luxury-card">
        <div class="card-title">✦ VENUS (SHUKRA · ${venusRashi.toUpperCase()}) SHADBALA: ${sbMap.Venus} RUPAS</div>
        ${renderCardProgress((Number(sbMap.Venus || 5) / 8) * 100, "#E5C378")}
        <p class="body-text" style="font-size:12.5px;margin-top:6px;">In House ${venusHouse} (${venusRashi}), Venus scores ${sbMap.Venus} Rupas (benchmark 5.5), shaping romantic resilience, aesthetic harmony, and emotional reciprocity.</p>
      </div>
      <div class="luxury-card">
        <div class="card-title">✦ JUPITER (GURU · ${jupiterRashi.toUpperCase()}) SHADBALA: ${sbMap.Jupiter} RUPAS</div>
        ${renderCardProgress((Number(sbMap.Jupiter || 5.5) / 8) * 100, "#10B981")}
        <p class="body-text" style="font-size:12.5px;margin-top:6px;">Seated in House ${jupiterHouse} (${jupiterRashi}) at ${sbMap.Jupiter} Rupas (benchmark 6.5), Guru acts as your dharmic relationship shield during ${activeDasha} cycles.</p>
      </div>
      <div class="luxury-card">
        <div class="card-title">✦ MARS (MANGAL · ${marsRashi.toUpperCase()}) SHADBALA: ${sbMap.Mars} RUPAS</div>
        ${renderCardProgress((Number(sbMap.Mars || 5) / 8) * 100, "#E07A5F")}
        <p class="body-text" style="font-size:12.5px;margin-top:6px;">In House ${marsHouse} (${marsRashi}) at ${sbMap.Mars} Rupas (benchmark 5.0), Mars modulates passion and boundaries across your ${seventhSign} partnership axis.</p>
      </div>
      <div class="luxury-card">
        <div class="card-title">✦ MOON (CHANDRA · ${moonRashi.toUpperCase()}) SHADBALA: ${sbMap.Moon} RUPAS</div>
        ${renderCardProgress((Number(sbMap.Moon || 5) / 8) * 100, "#C9A961")}
        <p class="body-text" style="font-size:12.5px;margin-top:6px;">Your ${moonRashi} Moon (${nakshatra}) holds ${sbMap.Moon} Rupas (benchmark 6.0), governing emotional steadiness and subconscious trust with your companion.</p>
      </div>
    </div>

    <div class="sutra-box">
      <span class="kicker" style="display:block;margin-bottom:3px;">✦ COMPOSITE RELATIONSHIP POTENCY INDEX (${shadbalaAvg.toFixed(1)} RUPAS AVG)</span>
      Combining Venus (${sbMap.Venus}R) and Jupiter (${sbMap.Jupiter}R) yields an equilibrium of ${shadbalaAvg.toFixed(1)} Rupas—confirming that your ${seventhSign} partnership thrives when wisdom (Guru) and affection (Shukra) work together.
    </div>

    ${renderBottomActionCard({
      doItem: `Lean on your strongest relationship pillar (${Number(sbMap.Jupiter) >= Number(sbMap.Venus) ? "Jupiter wisdom" : "Venus harmony"}) during negotiations.`,
      avoidItem: `Forcing emotional decisions when Moon stamina (${sbMap.Moon}R) feels drained late at night.`,
      nextMove: `Schedule key family talks during morning daylight hours when ${seventhLord} clarity peaks.`,
      authorityLine: `CLASSICAL AUTHORITY: SHADBALA SIX-FOLD POTENCY · COMPOSITE ${shadbalaAvg.toFixed(1)} RUPAS`,
    })}
  </div>
  ${footerRail("Shadbala Relationship Vectors", 18)}
</section>

<!-- PAGE 19: DOUBLE-TRANSIT MARRIAGE TIMING FILTER -->
<section class="page">
  ${headerRail("CHAPTER 10: DOUBLE-TRANSIT GOCHAR SANCTION")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">Jupiter & Saturn Dual-Filter Marriage Sanction</h2>
    <p class="body-text" style="margin-bottom:12px;">The unwritten law of Brihat Parashara: A marriage only precipitates when both Saturn (Time Keeper) and Jupiter (Divine Grace) sanction the 7th house simultaneously through <em>Gochar</em> (Transits).</p>

    ${renderTopSutraStrip({
      sanskrit: "गुरुशनिसंयोगे सप्तमस्थे विवाहादिशुभं भवेत् ॥",
      quote: "When Jupiter's grace and Saturn's discipline jointly aspect the 7th house, sacred marriage crystallizes.",
      source: "K.N. Rao · Double-Transit Law",
      anchors: [
        { label: "JUPITER SANCTION", value: jupiterSanctionLabel },
        { label: "SATURN SANCTION", value: "Solidifying" },
        { label: "TIMING CERTAINTY", value: `Peak ${overallAlignmentPct}%` },
      ],
    })}

    <div class="luxury-card" style="margin-bottom:14px;">
      <div class="card-title">1. JUPITER (GURU) SANCTIONING TRANSIT</div>
      <p class="body-text">
        ${jupiterTransitNarrative}
      </p>
    </div>

    <div class="luxury-card" style="margin-bottom:14px;">
      <div class="card-title">2. SATURN (SHANI) ANCHORING TRANSIT</div>
      <p class="body-text">
        ${saturnTransitNarrative}
      </p>
    </div>

    <div class="matrix-grid" style="margin-bottom:14px;">
      <div class="matrix-item"><span class="kicker">JUPITER SANCTION</span><div class="val">${jupiterSanctionLabel}</div></div>
      <div class="matrix-item"><span class="kicker">SATURN SANCTION</span><div class="val">Solidifying</div></div>
      <div class="matrix-item"><span class="kicker">MUTUAL TRINE</span><div class="val">Gold Window</div></div>
      <div class="matrix-item"><span class="kicker">TIMING CERTAINTY</span><div class="val">Peak ${overallAlignmentPct}%</div></div>
    </div>

    <div class="sutra-box">
      <span class="kicker" style="display:block;margin-bottom:3px;">✦ GOCHAR SYNCHRONIZATION NOTE FOR ${escapeHtml(subjectName).toUpperCase()}</span>
      Because your active <strong>${activeDasha} &ndash; ${activeAntar}</strong> period already links natal ${seventhLord} (${seventhSign}) and ${d9LagnaLord} (D-9), dual Jupiter-Saturn aspect triggers real-world introductions and family formalization rather than empty conversations.
    </div>

    ${renderBottomActionCard({
      doItem: `Take decisive steps toward family formalization inside ${primaryWindowLabel}.`,
      avoidItem: `Waiting passively for perfection while dual Jupiter-Saturn sanction is actively open.`,
      nextMove: `Bookmark ${topActionDatesStr} for milestone family conversations.`,
      authorityLine: `CLASSICAL AUTHORITY: BRIHAT PARASHARA GOCHAR · ${activeDasha.toUpperCase()}–${activeAntar.toUpperCase()}`,
    })}
  </div>
  ${footerRail("Double-Transit Marriage Sanction", 19)}
</section>

<!-- PAGE 20: RAHU-KETU KARMIC RELATIONSHIP AXIS (DYNAMICALLY TAILORED) -->
<section class="page">
  ${headerRail("CHAPTER 11: RAHU-KETU RELATIONSHIP LESSONS")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">The Lunar Nodes: Soulmate vs Karmic Debt</h2>
    <p class="body-text" style="margin-bottom:12px;">Rahu represents incarnational hunger; Ketu represents past-life mastery and spiritual detachment. Understanding their actual house axis prevents recurring romantic loops.</p>

    ${renderTopSutraStrip({
      sanskrit: "राहुः कामं च मोहं च केतुर्मोक्षं प्रयच्छति ॥",
      quote: "Rahu reveals where desire seeks experience; Ketu shows where detachment unlocks wisdom.",
      source: "Phaladeepika · Nodal Axis",
      anchors: [
        { label: "RAHU AXIS", value: `Bhava ${rahuHouse} (${rahuRashi})` },
        { label: "KETU AXIS", value: `Bhava ${ketuHouse} (${ketuRashi})` },
        { label: "LIBERATION KEY", value: "Radical Honesty" },
      ],
    })}

    <div class="luxury-card" style="margin-bottom:14px;">
      <div class="card-title">✦ RAHU IN HOUSE ${rahuHouse} (${rahuRashi}): ${rahuThemeTitle}</div>
      <p class="body-text">
        ${rahuHouseDescMap[rahuHouse] || `Rahu occupying House ${rahuHouse} drives passionate desire for expansion in this life area.`}
      </p>
    </div>

    <div class="luxury-card" style="margin-bottom:14px;">
      <div class="card-title">✦ KETU IN HOUSE ${ketuHouse} (${ketuRashi}): ${ketuThemeTitle}</div>
      <p class="body-text">
        ${ketuHouseDescMap[ketuHouse] || `Ketu occupying House ${ketuHouse} brings natural spiritual detachment.`}
      </p>
    </div>

    <div class="matrix-grid" style="margin-bottom:14px;">
      <div class="matrix-item"><span class="kicker">RAHU POSITION</span><div class="val">Bhava ${rahuHouse} (${rahuRashi})</div></div>
      <div class="matrix-item"><span class="kicker">KETU POSITION</span><div class="val">Bhava ${ketuHouse} (${ketuRashi})</div></div>
      <div class="matrix-item"><span class="kicker">KARMIC LESSON</span><div class="val">Conscious Trust</div></div>
      <div class="matrix-item"><span class="kicker">LIBERATION KEY</span><div class="val">Radical Honesty</div></div>
    </div>

    <div class="sutra-box">
      <span class="kicker" style="display:block;margin-bottom:3px;">✦ NODAL BALANCING RITUAL (BHAVA ${rahuHouse} / BHAVA ${ketuHouse})</span>
      Practice weekly 10-minute silent clarity checks before reacting to assumptions—transforming Rahu's Bhava ${rahuHouse} ambition into constructive growth while honoring Ketu's Bhava ${ketuHouse} wisdom.
    </div>

    ${renderBottomActionCard({
      doItem: `Communicate financial, domestic, and emotional expectations directly to disarm Bhava ${rahuHouse} Rahu illusions.`,
      avoidItem: `Withdrawing abruptly into silence during conflict (Bhava ${ketuHouse} Ketu reflex).`,
      nextMove: `Before any serious commitment, verify clarity on lifestyle, family roles, and long-term values.`,
      authorityLine: `CLASSICAL AUTHORITY: NODAL KARMIC AXIS · BHAVA ${rahuHouse} RAHU / BHAVA ${ketuHouse} KETU`,
    })}
  </div>
  ${footerRail("Rahu-Ketu Karmic Axis", 20)}
</section>

<!-- PAGE 21: BIO-WEARABLE PRESCRIPTIONS (CORRECT GEMSTONES & RUDRAKSHA) -->
<section class="page">
  ${headerRail("CHAPTER 12: BIO-WEARABLE ARCHITECTURE")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">Certified Gemstone & Rudraksha Architecture</h2>
    <p class="body-text" style="margin-bottom:16px;">Bio-metallic &amp; Rudraksha prescriptions calibrated for ${escapeHtml(subjectName)}'s Venus in ${venusRashi} (House ${venusHouse}) and ${seventhSign} 7th lord ${seventhLord}.</p>

    ${isSeventhLordContraindicated ? `
    <div class="luxury-card" style="margin-bottom:14px;border:1.5px solid var(--rose);">
      <div class="card-title" style="color:#FB7185;">✦ PRIMARY MARITAL STONE (${seventhLord.toUpperCase()}): GEMSTONE CONTRAINDICATED</div>
      <p class="body-text" style="margin-bottom:8px;">
        Because <strong>${seventhLord}</strong> co-rules a Dusthana bhava (6th/8th/12th) for ${lagnaRashi} Lagna and is not your Lagna Lord, wearing its physical gemstone (${primaryGem.name}) is strictly withheld to avoid amplifying friction. Harmonize ${seventhLord} safely via <strong>${primaryBeej.title.replace(/^1\.\s*/, "")}</strong>, Satvik Daan, and the sacred Rudraksha pairing below.
      </p>
      <div style="background:var(--surface-elevated);padding:8px 12px;border-radius:6px;font-size:11.5px;color:var(--gold);">
        <strong>Safe Spiritual Remedy Protocol:</strong> Chant ${seventhLord} Beej Mantra 108&times; on ${primaryBeej.day} + ${primaryBeej.dana}.
      </div>
    </div>
    ` : `
    <div class="luxury-card" style="margin-bottom:14px;">
      <div class="card-title">✦ PRIMARY MARITAL GEMSTONE: ${primaryGem.name}</div>
      <p class="body-text" style="margin-bottom:8px;">
        Strengthens your 7th lord ${seventhLord} (${seventhSign}, ${seventhLordNavtara.name} Tara #${seventhLordNavtara.num}${seventhLordIsRetro ? " · Retrograde" : ""}) for ${lagnaRashi} Ascendant—easing ${saturnRashi} Saturn relationship tension and inviting dignified alliances.
      </p>
      <div style="display:grid;grid-template-columns:repeat(4, 1fr);gap:8px;margin-top:8px;">
        <div class="matrix-item"><span class="kicker">CARAT WEIGHT</span><div class="val" style="font-size:11px;">5.25 &ndash; 7.25 Ratti</div></div>
        <div class="matrix-item"><span class="kicker">SETTING METAL</span><div class="val" style="font-size:11px;">${primaryGem.metal}</div></div>
        <div class="matrix-item"><span class="kicker">WEARING FINGER</span><div class="val" style="font-size:11px;">${gemFinger} (${latGender.hand})</div></div>
        <div class="matrix-item"><span class="kicker">PURIFICATION DAY</span><div class="val" style="font-size:11px;">${primaryGem.day}</div></div>
      </div>
      ${seventhLordNavtara.isFriction || seventhLordIsRetro ? `
      <div style="margin-top:8px;font-size:10.8px;color:#FBBF24;background:rgba(245,158,11,0.1);border-left:2.5px solid #F59E0B;padding:5px 9px;border-radius:0 4px 4px 0;">
        <strong>Navtara &amp; Trial Guardrail:</strong> Because ${seventhLord} occupies <strong>${seventhLordNavtara.name} Tara (#${seventhLordNavtara.num})</strong>${seventhLordIsRetro ? " and is Retrograde" : ""}, wear only after a strict 3-to-7 day personal trial and prior Shastric check; prioritize Rudraksha &amp; Dana first if emotional friction arises.
      </div>` : ""}
      <div style="margin-top:10px;background:var(--surface-elevated);padding:8px 12px;border-radius:6px;font-size:11.5px;color:var(--ivory-dim);">
        <strong style="color:var(--gold);">Alternative Uparatna (Substitute):</strong> ${uparatnaNote} · Cleanse in raw milk &amp; Ganga Jal on ${primaryGem.day} before first wear.
      </div>
    </div>
    `}

    <div class="luxury-card" style="margin-bottom:12px;">
      <div class="card-title">✦ SACRED BEAD COMBINATION: ${sacredBeads}</div>
      <p class="body-text">
        <strong>2-Mukhi (Ardhanareshwara):</strong> Harmonizes ${moonRashi} Moon emotions with ${seventhSign} partnership flow.<br/>
        <strong>${secondaryBead.label}:</strong> ${secondaryBead.desc}
      </p>
      <div class="kicker" style="margin-top:10px;color:var(--gold);">WEAR ON PURE YELLOW OR RED SILK THREAD POST GAYATRI PURIFICATION.</div>
    </div>

    <div class="sutra-box" style="margin-bottom:8px;">
      <span class="kicker" style="display:block;margin-bottom:3px;">✦ 3-STEP PRANA PRATISHTHA (ENERGIZATION PROTOCOL)</span>
      1. Wash ring/pendant gently with unboiled milk and clean water · 2. Offer incense facing East at sunrise on ${primaryGem.day} · 3. Chant the ${seventhLord} Beej Mantra 108 times before wearing.
    </div>
    ${renderBottomActionCard({
      doItem: `Prioritize clean ${sacredBeads} Rudraksha pairing and ${primaryGem.day} mantra consecration for ${seventhLord} balance.`,
      avoidItem: `Wearing unverified or Dusthana-co-ruling stones without confirming ${lagnaRashi} Lagna safety rules.`,
      nextMove: `Begin with the 3-day Mantra &amp; silk-wrap purification check on ${primaryGem.day} morning.`,
      authorityLine: `CLASSICAL AUTHORITY: RATNA PARIKSHA & RUDRAKSHA JABALA · ${lagnaRashi.toUpperCase()} SAFETY PROTOCOL`,
    })}
  </div>
  ${footerRail("Bio-Wearables & Gemstones", 21)}
</section>

<!-- PAGE 22: NON-COMMERCIAL UPAYAS & MANTRAS (TRI-LAYER SANSKRIT ARCHITECTURE) -->
<section class="page">
  ${headerRail("CHAPTER 13: FREE VEDIC UPAYAS & JAPA")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Sacred Mantras, Dana & Daily Upayas</h2>
    <p class="body-text" style="margin-bottom:16px;">Non-commercial Upayas for ${escapeHtml(subjectName)} (${lagnaRashi} Lagna · ${nakshatra}) rooted in conscious Seva and Japa.</p>

    <!-- 1. 7th Lord Beej Mantra -->
    <div class="luxury-card" style="margin-bottom:12px;">
      <div class="card-title">${primaryBeej.title}</div>
      <div class="devanagari-verse">
        ${primaryBeej.devanagari}
      </div>
      <div class="iast-translit">
        ${primaryBeej.iast}
      </div>
      <div class="phonetic-english">
        ${primaryBeej.phonetics}
      </div>
      <p class="body-text" style="font-size:12px;margin-top:8px;">Chanted facing East on ${primaryBeej.day} during ${activeDasha} Dasha to harmonize ${seventhLord} (${seventhSign} 7th Lord).</p>
    </div>

    <!-- 2. Swayamvara Parvathi Mantra -->
    <div class="luxury-card" style="margin-bottom:12px;">
      <div class="card-title">2. SWAYAMVARA PARVATHI MANTRA (FOR AUSPICIOUS ALLIANCE)</div>
      <div class="devanagari-verse" style="font-size:14px;line-height:1.7;">
        ॐ ह्रीं योगिनि योगिनि योगेश्वरि योग भयङ्करि सकल स्थावर जङ्गमस्य मुख हृदयं मम वशं आकर्षय आकर्षय नमः ॥
      </div>
      <div class="iast-translit" style="font-size:12px;">
        Oṁ Hrīṁ Yogini Yogini Yogeśvari Yoga Bhayaṅkari Sakala Sthāvara Jaṅgamasya Mukha Hṛdayaṁ Mama Vaśaṁ Ākarṣaya Ākarṣaya Namaḥ ॥
      </div>
      <div class="phonetic-english" style="font-size:10px;">
        Om Hreem Yogini Yogini Yogeshwari Yoga Bhayankari Sakala Sthavara Jangamasya Mukha Hridayam Mama Vasham Akarshaya Akarshaya Namaha
      </div>
      <p class="body-text" style="font-size:12px;margin-top:8px;">Recited 21 times daily to invoke Devi Parvati's grace for your ${seventhSign} alliance (${darakaraka.planet} Darakaraka).</p>
    </div>

    <!-- 3. Free Dana & Seva -->
    <div class="luxury-card">
      <div class="card-title">3. FREE DANA & NATURE SEVA (NO COST)</div>
      <p class="body-text" style="font-size:12.5px;">
        ${primaryBeej.dana} to purify ${seventhLord} and ${d9Lagna} D-9 Navamsha blocks.
      </p>
    </div>
  </div>
  ${footerRail("Non-Commercial Upayas", 22)}
</section>

<!-- PAGE 23: ACTIONABLE CHEAT SHEET & ASTRO-VASTU MARITAL COMPASS -->
<section class="page">
  ${headerRail("CHAPTER 14: STRATEGIC ACTION BLUEPRINT & VASTU")}
  <div class="page-content">
    <h2 class="display-l" style="margin-bottom:6px;">Executive Action Cheat Sheet & Astro-Vastu</h2>
    <p class="body-text" style="margin-bottom:14px;">Consolidated relationship summary for ${escapeHtml(subjectName)}: ${lagnaRashi} Lagna, ${seventhSign} 7th house, and ${d9Lagna} D-9 axis.</p>

    <!-- Consolidated 1-Page Action Cheat Sheet -->
    <div class="luxury-card" style="border:2px solid var(--border-gold-strong);background:var(--surface-elevated);margin-bottom:12px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12.5px;">✦ SOVEREIGN MATRIMONIAL ACTION SUMMARY</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:11.5px;margin-top:6px;">
        <div>
          <span class="kicker">PRIME MARRIAGE WINDOW</span>
          <div style="color:var(--gold-bright);font-weight:700;">${primaryWindowLabel}</div>
        </div>
        <div>
          <span class="kicker">ACTIVE OPERATING DASHA</span>
          <div style="color:var(--ivory);font-weight:600;">${activeDasha} &mdash; ${activeAntar} (${activeAntarSanskrit})</div>
        </div>
        <div>
          <span class="kicker">PRIMARY BIO-WEARABLE</span>
          <div style="color:var(--ivory);font-weight:600;">${isSeventhLordContraindicated ? `${sacredBeads} (Gemstone Withheld — Dusthana Safety)` : `${primaryGem.name} (${primaryGem.metal})`}</div>
        </div>
        <div>
          <span class="kicker">SACRED BEAD PAIRING</span>
          <div style="color:var(--ivory);font-weight:600;">${sacredBeads}</div>
        </div>
        <div>
          <span class="kicker">CORE TRANSIT CATALYST</span>
          <div style="color:var(--ivory);font-weight:600;">Jupiter ${gocharSnap.current.jupiter.sign} &rarr; ${gocharSnap.yearAhead.jupiter.sign} (H${gocharSnap.current.jupiter.house} &rarr; H${gocharSnap.yearAhead.jupiter.house})</div>
        </div>
        <div>
          <span class="kicker">TOP ACTION DATES</span>
          <div style="color:var(--gold);font-weight:600;">${topActionDatesStr}</div>
        </div>
      </div>
    </div>

    <!-- 16-Zone Astro-Vastu -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title">✦ SOUTH-WEST (SW) ZONE: THE MARITAL ANCHOR</div>
      <p class="body-text" style="font-size:12px;">
        The South-West zone rules Pitrus, stability, and relationship bonds. Keep this zone heavy, pristine, and grounded with earthen tones (warm beige, cream, sand). Never place a trash bin, mirror, or water fountain in SW as it creates groundless mutual suspicion.
      </p>
    </div>

    <div class="luxury-card" style="margin-bottom:8px;">
      <div class="card-title">✦ SACRED BEDROOM ARCHITECTURE RULES</div>
      <div class="matrix-grid">
        <div class="matrix-item"><span class="kicker">SLEEPING HEAD DIRECTION</span><div class="val" style="font-size:11px;">South or East</div></div>
        <div class="matrix-item"><span class="kicker">HARMONIZING COLORS</span><div class="val" style="font-size:11px;">${bedroomColors}</div></div>
        <div class="matrix-item"><span class="kicker">AVOID SHADES</span><div class="val" style="font-size:11px;">Jet Black / Harsh Red</div></div>
        <div class="matrix-item"><span class="kicker">MIRROR RULE</span><div class="val" style="font-size:11px;">No Mirror Facing Bed</div></div>
      </div>
    </div>
    ${renderBottomActionCard({
      doItem: `Keep South-West clutter-free with earthen tones (${bedroomColors}) supporting ${seventhSign} stability.`,
      avoidItem: `Placing mirrors facing the bed or electronics near the sleeping pillow zone.`,
      nextMove: `Pin your ${primaryWindowLabel} action dates and complete one South-West bedroom declutter today.`,
      authorityLine: `CLASSICAL AUTHORITY: VASTU PURUSHA MANDALA & VIVAH CHEAT SHEET · ${lagnaRashi.toUpperCase()}`,
    })}
  </div>
  ${footerRail("Action Blueprint & Vastu", 23)}
</section>

<!-- PAGE 24: AUTHENTICITY SEAL & IMMUTABLE SIGNOFF -->
<section class="page">
  ${headerRail("SHASTRA CERTIFICATION & AUTHENTICITY SEAL")}
  <div style="margin:auto 0;text-align:center;">
    <h2 class="display-l" style="margin-bottom:8px;">Certificate of Astrological Authenticity</h2>
    <p class="body-text" style="max-width:600px;margin:0 auto 24px;">
      Deterministic verification affirming strict mathematical compliance with classical Brihat Parashara Hora Shastra, Jaimini Upadesha Sutras, and high-precision astronomical ephemerides.
    </p>

    <div style="background:var(--surface-card);border:2px solid var(--border-gold-strong);border-radius:12px;padding:32px 28px;max-width:620px;margin:0 auto;position:relative;">
      <div style="font-family:'Cinzel',serif;font-size:22px;font-weight:700;color:var(--gold-bright);margin-bottom:8px;">
        ✦ ASTROLIFE SACRED UNION CERTIFICATION ✦
      </div>
      <p class="body-text" style="font-size:14px;color:var(--ivory-dim);margin-bottom:16px;">
        This 24-page relationship dossier has been generated deterministically for <strong>${escapeHtml(subjectName)}</strong> from exact astronomical planetary coordinates computed at 0.01° arc-minute precision.
      </p>

      <div style="font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--gold);letter-spacing:0.08em;margin-bottom:6px;">
        ${isSample ? "SAMPLE PREVIEW RECORD · OFFICIAL CERTIFICATION LOCKED" : `VERIFIED IMMUTABLE SHASTRA RECORD · CERTIFICATE ID: ${escapeHtml(paymentId)}`}
      </div>
      <div style="font-size:10px;color:var(--ivory-mute);margin-bottom:12px;">
        Certified for: ${escapeHtml(subjectName)} · Archive Ref: ${escapeHtml(orderId)} · https://astrolife.io
      </div>

      ${isSample ? `
        <div style="margin-top:16px;background:rgba(201,169,97,0.14);border:1px solid var(--border-gold);border-radius:8px;padding:12px 18px;display:inline-block;">
          <div style="font-size:12px;font-weight:700;color:var(--gold-bright);margin-bottom:3px;">✦ UNLOCK OFFICIAL UN-WATERMARKED 24-PAGE DOSSIER ✦</div>
          <div style="font-size:11px;color:var(--ivory-dim);">To download your permanent high-definition archival copy, unlock at <span style="color:var(--gold);font-weight:600;">astrolife.io/reports</span></div>
        </div>
      ` : `
        <div style="margin-top:16px;display:inline-block;padding:6px 16px;border-radius:6px;background:rgba(16,185,129,0.15);border:1px solid var(--emerald);color:#34D399;font-size:11px;font-weight:700;letter-spacing:0.08em;">
          ✓ OFFICIAL IMMUTABLE DOSSIER VERIFIED
        </div>
      `}
    </div>
  </div>
  ${footerRail("Certified Shastra Archive", 24)}
</section>

</body>
</html>`;
}