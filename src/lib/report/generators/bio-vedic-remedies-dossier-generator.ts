/**
 * ============================================================================
 * ASTROLIFE — BIO-VEDIC PROTECTION & SACRED REMEDY VAULT DOSSIER GENERATOR
 * ============================================================================
 * Ultra-luxury, print-perfect 24-page HTML-to-PDF generator for:
 * 🛡️ Bio-Vedic Protection & Sacred Remedy Vault (pkg_bio_remedies / ₹499)
 *
 * 5-in-1 Master Architecture:
 * 1. Pillar I: Advanced Gemstone Alchemy & Rudraksha Bio-Resonance
 * 2. Pillar II: Somatotopic Dot Therapy (बिंदु चिकित्सा) & 2-Inch Navel Desi Ghee Seal
 * 3. Pillar III: Sacred Protective Thread (रक्षा सूत्र / मौली) Consecration
 * 4. Pillar IV: Astro-Tattoo & Sacred Talismanic Skin Geometry (KP House Activation)
 * 5. Pillar V: Classical Lal Kitab Rin Siddhant & Zero-Cost Karmic Neutralization
 *
 * Precision Shastric Calculations:
 * - Swiss Ephemeris DE431 planetary longitudes
 * - Authentic Brihat Parashara Hora Shastra, Lal Kitab 1952, and KP House Dynamics
 * - Full Sanskrit Devanagari, IAST transliteration, and English translations
 * - Print-perfect CSS (@page { size: A4 portrait; margin: 0; }) with 24 exact pages.
 * ============================================================================
 */

import type { ChartData } from "../../astro-engine/calculations";
import { evaluateTransitNakshatraRemedy } from "../../astro-engine/transit-nakshatra-remedies";
import type { PackageDossierOptions } from "../package-dossier-html-generator";
import {
  buildDynamicGocharSnapshot,
  getActiveDashaState,
  getGenderLateralizationSafe,
  getPlanetLon,
  getPlanetNavtaraSafe,
  getSeekerAge,
  isDusthanaLord,
  resolveGender,
  resolveNakshatraIndexSafe,
} from "../dossier-shared-helpers";
import {
  getDynamicGemstonePrescription,
  getPlanetaryDignity,
  getSignLord,
  ordinal,
  signFromHouse,
  withArticle
} from "../../astro/human-translator";

const SIGN_NAMES = [
  "Aries", "Taurus", "Gemini", "Cancer",
  "Leo", "Virgo", "Libra", "Scorpio",
  "Sagittarius", "Capricorn", "Aquarius", "Pisces"
];

const SIGN_LORDS: Record<string, string> = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon",
  Leo: "Sun", Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars",
  Sagittarius: "Jupiter", Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter"
};

const PLANET_ABBR: Record<string, string> = {
  Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me",
  Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra",
  Ketu: "Ke", Ascendant: "As"
};

const HOUSE_POSITIONS: Record<number, [number, number]> = {
  1:  [180, 110], 2:  [100, 55],  3:  [55, 100],  4:  [110, 180],
  5:  [55, 260],  6:  [100, 305], 7:  [180, 250], 8:  [260, 305],
  9:  [305, 260], 10: [250, 180], 11: [305, 100], 12: [260, 55],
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
  const deg = Math.abs(lon % 30);
  if (planet === "Sun" && sign === "Aries" && deg <= 10) return "Param Uchcha (Deep Exalted)";
  if (planet === "Moon" && sign === "Taurus" && deg <= 3) return "Param Uchcha (Deep Exalted)";
  if (planet === "Mars" && sign === "Capricorn" && deg <= 28) return "Param Uchcha (Deep Exalted)";
  if (planet === "Mercury" && sign === "Virgo" && deg <= 15) return "Param Uchcha (Deep Exalted)";
  if (planet === "Jupiter" && sign === "Cancer" && deg <= 5) return "Param Uchcha (Deep Exalted)";
  if (planet === "Venus" && sign === "Pisces" && deg <= 27) return "Param Uchcha (Deep Exalted)";
  if (planet === "Saturn" && sign === "Libra" && deg <= 20) return "Param Uchcha (Deep Exalted)";

  const d = getPlanetaryDignity(planet, sign);
  if (d === "Exalted") return "Uchcha (Exalted)";
  if (d === "Debilitated") return "Neecha (Debilitated)";
  if (d === "Moolatrikona") return "Moolatrikona";
  if (d === "Own") return "Swakshetra (Own House)";
  if (d === "Friendly") return "Mitra Rashi (Friendly)";
  if (d === "Enemy") return "Shatru Rashi (Enemy)";
  return "Sama Rashi (Neutral)";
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

  const lagnaIndex = customLagnaNum !== undefined ? customLagnaNum : (chart.lagnaNum || 0);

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

  return `<svg width="${size}" height="${size}" viewBox="0 0 360 360" class="kundli-svg">
  <g stroke="#C9A961" stroke-width="0.75" fill="none" opacity="0.65">
    <rect x="10" y="10" width="340" height="340"/>
    <polygon points="180,10 350,180 180,350 10,180"/>
    <line x1="10" y1="10" x2="350" y2="350"/>
    <line x1="350" y1="10" x2="10" y2="350"/>
  </g>
  ${labels}
</svg>`;
}

function getPlanetRemedyRecommendation(planet: string): string {
  switch (planet) {
    case "Sun": return "Surya Arghya with copper vessel at sunrise";
    case "Moon": return "Cooling sandalwood dot & pure water offering";
    case "Mars": return "Hanuman Chalisa & copper vessel hydration";
    case "Mercury": return "Tulsi leaves offering & green clothing on Wed";
    case "Jupiter": return "Kesar / chandan tilak on Ajna chakra";
    case "Venus": return "White sandalwood fragrance & respect feminine principle";
    case "Saturn": return "Saturday evening canine seva & mustard oil lamp";
    case "Rahu": return "Clean electronic clutter & feed birds";
    case "Ketu": return "Ganesha worship & two-colored blanket donation";
    default: return "Daily meditation & satvik lifestyle";
  }
}

function getRemedyFunctionalStatus(planet: string, lagnaRashi: string, house: number): string {
  if (planet === SIGN_LORDS[lagnaRashi]) return "Lagna Lord (Primary Benefic)";
  if ([1, 5, 9].includes(house)) return "Trine Lord / Placement (Auspicious)";
  if ([6, 8, 12].includes(house)) return "Dusthana Sthana (Requires Pacification)";
  if ([4, 7, 10].includes(house)) return "Kendra Placement (Potent Action)";
  return "Functional Neutral / Growth Engine";
}

export function generateBioVedicRemediesDossierHTML(
  chart: ChartData,
  options: PackageDossierOptions
): string {
  const subjectName = escapeHtml(options.customerName || chart.name || "Sacred Seeker");
  const orderId = escapeHtml(options.orderId || `AL-ORD-${Date.now().toString(36).toUpperCase()}`);
  const paymentId = escapeHtml(options.paymentId || "AL-VERIFIED-SHASTRA-CERT-REMEDIES");
  const isSample = Boolean(options.isSample);

  const birthDate = chart.dob || "Recorded";
  const birthTime = chart.tob || "12:00";
  const birthCity = escapeHtml(chart.city || "Delhi");
  const lat = chart.lat !== undefined ? Number(chart.lat).toFixed(4) : "28.6139";
  const lon = chart.lon !== undefined ? Number(chart.lon).toFixed(4) : "77.2090";

  const lagnaNum = chart.lagnaNum !== undefined ? chart.lagnaNum : 0;
  const lagnaRashi = chart.lagnaRashi || SIGN_NAMES[lagnaNum] || "Aries";
  const lagnaLord = SIGN_LORDS[lagnaRashi] || "Mars";

  const moonPlanet = chart.planets?.["Moon"];
  const moonRashi = moonPlanet?.sign || "Leo";
  const moonNakshatra = moonPlanet?.nakshatra || "Ashwini";

  const resolvedGender = resolveGender(options, chart);
  const latGender = getGenderLateralizationSafe(resolvedGender);
  const gemPrescription = getDynamicGemstonePrescription(lagnaRashi, resolvedGender);
  const birthNakIdx = resolveNakshatraIndexSafe(moonNakshatra, moonPlanet?.lon);
  const lagnaLordNavtara = getPlanetNavtaraSafe(chart, lagnaLord, birthNakIdx);
  const lagnaLordRetro = Boolean(chart.planets?.[lagnaLord]?.retrograde);
  const seekerAge = getSeekerAge(chart.dob);
  const seekerAgeStr = typeof seekerAge === "number" ? `${seekerAge} years` : "Recorded";
  const moonPada = moonPlanet?.pada || 1;

  // This dossier only displays the transit remedy's Navtara guidance.
  let transitRemedy: ReturnType<typeof evaluateTransitNakshatraRemedy> | null;
  try {
    transitRemedy = evaluateTransitNakshatraRemedy(chart);
  } catch {
    transitRemedy = null;
  }

  const dashaState = getActiveDashaState(chart);
  const activeDasha = dashaState.activeDasha || "Unavailable";
  const activeAntar = dashaState.activeAntar || "Unavailable";

  // Dynamic 5th & 9th lord secondary gemstones (never repeat Lagnesh)
  const fifthSign = signFromHouse(lagnaRashi, 5);
  const ninthSign = signFromHouse(lagnaRashi, 9);
  const fifthLord = getSignLord(fifthSign);
  const ninthLord = getSignLord(ninthSign);
  const PLANET_GEM_INFO: Record<string, { gem: string; metal: string; hora: string; mantra: string }> = {
    Sun: { gem: "Natural Ruby (Manikya) or Red Garnet", metal: "Yellow Gold or Copper", hora: "Sunday Sunrise (Surya Hora)", mantra: "Om Hram Hreem Hroum Sah Suryaya Namah" },
    Moon: { gem: "Natural South Sea Pearl (Moti) or Moonstone", metal: "Pure Silver", hora: "Monday Morning (Chandra Hora)", mantra: "Om Shram Shreem Shroum Sah Chandraya Namah" },
    Mars: { gem: "Natural Red Coral (Moonga) or Carnelian", metal: "Copper or Yellow Gold", hora: "Tuesday Morning (Mangala Hora)", mantra: "Om Kram Kreem Kroum Sah Bhaumaya Namah" },
    Mercury: { gem: "Natural Emerald (Panna) or Peridot", metal: "Panchdhatu or Yellow Gold", hora: "Wednesday Morning (Budha Hora)", mantra: "Om Bram Breem Broum Sah Budhaya Namah" },
    Jupiter: { gem: "Natural Yellow Sapphire (Pukhraj) or Citrine", metal: "Yellow Gold or Brass", hora: "Thursday Morning (Guru Hora)", mantra: "Om Gram Greem Groum Sah Gurave Namah" },
    Venus: { gem: "Natural Diamond or White Zircon", metal: "Platinum or Silver", hora: "Friday Morning (Shukra Hora)", mantra: "Om Shum Shukraya Namah" },
    Saturn: { gem: "Natural Blue Sapphire (Neelam) or Amethyst", metal: "Silver or White Gold", hora: "Saturday Twilight (Shani Hora)", mantra: "Om Sham Shanaishcharaya Namah" },
  };
  const secLord1 = ninthLord !== lagnaLord ? ninthLord : fifthLord;
  const secLord2 = fifthLord !== lagnaLord && fifthLord !== secLord1 ? fifthLord : (ninthLord !== secLord1 ? ninthLord : "Jupiter");
  const secGem1 = PLANET_GEM_INFO[secLord1] || PLANET_GEM_INFO.Venus;
  const secGem2 = PLANET_GEM_INFO[secLord2] || PLANET_GEM_INFO.Mercury;
  const sec1Contraindicated = isDusthanaLord(secLord1, lagnaNum);
  const sec2Contraindicated = isDusthanaLord(secLord2, lagnaNum);

  // Dynamic Mrityu Bhaga detector (classical degrees per planet & sign)
  const MRITYU_BHAGA_DEGS: Record<string, Record<string, number>> = {
    Sun: { Aries: 20, Taurus: 9, Gemini: 12, Cancer: 6, Leo: 8, Virgo: 24, Libra: 16, Scorpio: 17, Sagittarius: 22, Capricorn: 2, Aquarius: 3, Pisces: 23 },
    Moon: { Aries: 26, Taurus: 12, Gemini: 13, Cancer: 25, Leo: 24, Virgo: 11, Libra: 26, Scorpio: 14, Sagittarius: 13, Capricorn: 25, Aquarius: 5, Pisces: 12 },
    Mars: { Aries: 19, Taurus: 28, Gemini: 25, Cancer: 23, Leo: 29, Virgo: 28, Libra: 14, Scorpio: 21, Sagittarius: 2, Capricorn: 15, Aquarius: 11, Pisces: 6 },
    Mercury: { Aries: 15, Taurus: 14, Gemini: 13, Cancer: 12, Leo: 8, Virgo: 18, Libra: 20, Scorpio: 10, Sagittarius: 21, Capricorn: 22, Aquarius: 7, Pisces: 5 },
    Jupiter: { Aries: 19, Taurus: 29, Gemini: 12, Cancer: 27, Leo: 6, Virgo: 4, Libra: 13, Scorpio: 10, Sagittarius: 17, Capricorn: 11, Aquarius: 15, Pisces: 28 },
    Venus: { Aries: 28, Taurus: 15, Gemini: 11, Cancer: 17, Leo: 10, Virgo: 13, Libra: 4, Scorpio: 6, Sagittarius: 27, Capricorn: 12, Aquarius: 29, Pisces: 19 },
    Saturn: { Aries: 10, Taurus: 4, Gemini: 7, Cancer: 9, Leo: 12, Virgo: 16, Libra: 3, Scorpio: 18, Sagittarius: 28, Capricorn: 14, Aquarius: 13, Pisces: 15 },
    Rahu: { Aries: 14, Taurus: 13, Gemini: 12, Cancer: 11, Leo: 24, Virgo: 23, Libra: 22, Scorpio: 21, Sagittarius: 10, Capricorn: 20, Aquarius: 18, Pisces: 8 },
    Ketu: { Aries: 8, Taurus: 18, Gemini: 20, Cancer: 10, Leo: 21, Virgo: 22, Libra: 23, Scorpio: 24, Sagittarius: 11, Capricorn: 12, Aquarius: 13, Pisces: 14 },
  };
  const PLANET_ORDER = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
  const mrityuAlerts: string[] = [];
  const tableRowsHtml = PLANET_ORDER.map(p => {
    const pd = chart.planets?.[p];
    const pRashi = pd?.sign || "Aries";
    const rawLon = getPlanetLon(pd) || (pd?.degree !== undefined ? pd.degree : 0);
    const degVal = Math.abs(rawLon % 30);
    const degInt = Math.floor(degVal);
    const minInt = Math.floor((degVal - degInt) * 60);
    const mbTarget = MRITYU_BHAGA_DEGS[p]?.[pRashi];
    const isMb = mbTarget !== undefined && Math.abs(degVal - mbTarget) <= 1.0;
    if (isMb) {
      mrityuAlerts.push(`${p} at ${degInt}° ${minInt.toString().padStart(2, "0")}' ${pRashi} (Mrityu Bhaga ${mbTarget}°)`);
    }
    const pDeg = `${pRashi} ${degInt}° ${minInt.toString().padStart(2, "0")}'`;
    const houseNum = pd?.house || 1;
    const pHouse = ordinal(houseNum);
    const pDignity = computeClassicalDignity(p, pRashi, getPlanetLon(pd) || (degVal + (SIGN_NAMES.indexOf(pRashi) * 30)));
    const funcStatus = getRemedyFunctionalStatus(p, lagnaRashi, houseNum);
    const remedy = getPlanetRemedyRecommendation(p);
    return `<tr>
      <td><strong>${p}${isMb ? " <span style=\"color:var(--ruby-bright);font-size:8px;\">(MB)</span>" : ""}</strong></td>
      <td>${pDeg}</td>
      <td>${pHouse}</td>
      <td>${pDignity}</td>
      <td>${funcStatus}</td>
      <td>${remedy}</td>
    </tr>`;
  }).join("\n");

  const rahuHouse = chart.planets?.["Rahu"]?.house || 2;
  const rahuSign = chart.planets?.["Rahu"]?.sign || "Libra";
  const ketuHouse = chart.planets?.["Ketu"]?.house || 8;
  const ketuSign = chart.planets?.["Ketu"]?.sign || "Aries";
  const moonHouse = chart.planets?.["Moon"]?.house || 1;
  const isSaturnLagna = lagnaLord === "Saturn";

  const totalPages = 24;
  const sampleWatermark = isSample
    ? '<div class="sample-watermark">ASTROLIFE SAMPLE PREVIEW • UNLOCK FULL DOSSIER</div>'
    : "";

  const headerRail = (chapter: string) => `
    ${sampleWatermark}
    <div class="page-rail">
      <span class="brand">✦ AstroLife Bio-Vedic Protection &amp; Sacred Remedy Vault</span>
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
  const BV_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const BV_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const bvOffset = (offset: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return {
      full: `${BV_MONTHS[d.getMonth()]} ${d.getFullYear()}`,
      shortUpper: `${BV_SHORT[d.getMonth()]} ${d.getFullYear()}`,
    };
  };
  const bvRangeFull = `${bvOffset(0).full} to ${bvOffset(11).full}`;
  const bvQ1 = `${bvOffset(0).shortUpper} &ndash; ${bvOffset(2).shortUpper}`;
  const bvQ2 = `${bvOffset(3).shortUpper} &ndash; ${bvOffset(5).shortUpper}`;
  const bvQ3 = `${bvOffset(6).shortUpper} &ndash; ${bvOffset(8).shortUpper}`;
  const bvQ4 = `${bvOffset(9).shortUpper} &ndash; ${bvOffset(11).shortUpper}`;

  const RUDRAKSHA_BY_PLANET: Record<string, { mukhi: string; deity: string; chakra: string; desc: string; mantra: string; day: string; trait: string }> = {
    Sun: {
      mukhi: "12-Mukhi",
      deity: "Lord Surya",
      chakra: "MANIPURA (SOLAR PLEXUS)",
      desc: "Governed by Lord Surya. Its twelve natural facets radiate executive authority, dissolve self-doubt, restore vitality, and command effortless institutional respect.",
      mantra: "<em>Om Kraum Kshraum Raum Namah</em> (108&times; Sunday)",
      day: "Sunday",
      trait: "Sovereign Radiance",
    },
    Moon: {
      mukhi: "2-Mukhi",
      deity: "Ardhanarishwara &amp; Chandra",
      chakra: "SWADHISHTHANA &amp; AJNA",
      desc: "Governed by Ardhanarishwara and Chandra. Harmonizes emotional tides, stabilizes autonomic nervous rhythm, and deepens intuitive relational equilibrium.",
      mantra: "<em>Om Namah</em> (108&times; Monday)",
      day: "Monday",
      trait: "Emotional Equilibrium",
    },
    Mars: {
      mukhi: "3-Mukhi",
      deity: "Lord Agni &amp; Mangala",
      chakra: "MANIPURA",
      desc: "Governed by Agni and Mangala. Burns stagnant karmic inertia, sharpens decisive courage, and protects blood and metabolic vitality under high pressure.",
      mantra: "<em>Om Kleem Namah</em> (108&times; Tuesday)",
      day: "Tuesday",
      trait: "Executive Courage",
    },
    Mercury: {
      mukhi: "4-Mukhi",
      deity: "Lord Brahma &amp; Budha",
      chakra: "ANAHATA &amp; VISHUDDHA",
      desc: "Governed by creator Brahma and planetary lord Mercury. Its four natural clefts balance the four lobes of the brain, enhancing memory retention, analytical clarity, and oratory.",
      mantra: "<em>Om Hreem Namah</em> (108&times; Wednesday)",
      day: "Wednesday",
      trait: "Analytical Intellect",
    },
    Jupiter: {
      mukhi: "5-Mukhi",
      deity: "Lord Brihaspati &amp; Kalagni",
      chakra: "VISHUDDHA &amp; AJNA",
      desc: "Governed by Brihaspati and Kalagni Rudra. Stabilizes blood pressure, expands dharmic wisdom, and anchors long-term prosperity without side effects.",
      mantra: "<em>Om Hreem Namah</em> (108&times; Thursday)",
      day: "Thursday",
      trait: "Dharmic Wisdom",
    },
    Venus: {
      mukhi: "6-Mukhi",
      deity: "Lord Kartikeya &amp; Shukra",
      chakra: "ANAHATA &amp; SWADHISHTHANA",
      desc: "Governed by Lord Kartikeya and Shukra. Cultivates magnetic poise, refines creative discernment, and protects against emotional burnout.",
      mantra: "<em>Om Hreem Hoom Namah</em> (108&times; Friday)",
      day: "Friday",
      trait: "Creative Magnetism",
    },
    Saturn: {
      mukhi: "7-Mukhi",
      deity: "Mahalakshmi &amp; Shani",
      chakra: "MANIPURA &amp; MULADHARA",
      desc: "Blessed by Goddess Mahalakshmi and the seven sages. Dissolves sudden financial blockages, unlocks stagnant cashflows, and harmonizes Shani&rsquo;s karmic discipline.",
      mantra: "<em>Om Hoom Namah</em> (108&times; Saturday)",
      day: "Saturday",
      trait: "Karmic Treasury",
    },
  };
  const rud1 = RUDRAKSHA_BY_PLANET[lagnaLord] || RUDRAKSHA_BY_PLANET.Jupiter;
  const rud2 = RUDRAKSHA_BY_PLANET[secLord1] || RUDRAKSHA_BY_PLANET.Sun;

  const bvGochar = buildDynamicGocharSnapshot(lagnaNum, Number(chart?.tz ?? 5.5), now);
  const buildSeasonalQuarterCard = (qNum: number, rangeStr: string, monthOffset: number, snap: { saturn: { sign: string; house: number }; jupiter: { sign: string; house: number } }) => {
    const startMonth = (now.getMonth() + monthOffset) % 12;
    const isWinter = startMonth === 11 || startMonth <= 1;
    const isSpring = startMonth >= 2 && startMonth <= 4;
    const isMonsoon = startMonth >= 5 && startMonth <= 7;
    const satHouseTxt = `${ordinal(snap.saturn.house)} House (${snap.saturn.sign})`;
    const jupHouseTxt = `${ordinal(snap.jupiter.house)} House (${snap.jupiter.sign})`;

    if (isWinter) {
      return {
        heading: `QUARTER ${qNum} (${rangeStr}): SATURNIAN GROUNDING &amp; COLD DEFENSE`,
        badgeClass: "tag-sapphire",
        badgeText: "WINTER FOCUS",
        transitFocus: `Sun transits Sagittarius–Capricorn–Aquarius arcs. Saturn anchors ${satHouseTxt}; Jupiter activates ${jupHouseTxt}.`,
        risk: "Lower back stiffness, peripheral dryness, sluggish morning Agni.",
        action: `Daily warm sesame oil foot-sole massage before sleep; apply ${latGender.side.toLowerCase()} knee kajal micro-dot on Saturdays; continue the 2-inch navel A2 cow ghee seal.`,
      };
    }
    if (isSpring) {
      return {
        heading: `QUARTER ${qNum} (${rangeStr}): SPRING SOLAR RENEWAL &amp; VITALITY PEAK`,
        badgeClass: "tag-emerald",
        badgeText: "RENEWAL WINDOW",
        transitFocus: `Sun transits Pisces–Aries–Taurus. Jupiter activates ${jupHouseTxt} while Saturn stabilizes ${satHouseTxt}.`,
        risk: "Seasonal Kapha liquefaction, mild spring heat rise, daytime dehydration.",
        action: `Re-purify ${gemPrescription.primaryGem.replace(/^Natural\s+/i, "")} in Ganga Jal; sip copper-vessel water at dawn and keep fresh Tulsi leaves at home.`,
      };
    }
    if (isMonsoon) {
      return {
        heading: `QUARTER ${qNum} (${rangeStr}): MONSOON DIGESTIVE DEFENSE &amp; CONSOLIDATION`,
        badgeClass: "tag-amber",
        badgeText: "CAUTION &amp; CONSOLIDATION",
        transitFocus: `Sun transits Gemini–Cancer–Leo arcs. Saturn guards ${satHouseTxt}; Jupiter guides ${jupHouseTxt}.`,
        risk: "Mandagni digestive sluggishness, acidity, Vata humidity sensitivity, vivid dreams.",
        action: `Consume warm, lightly spiced Satvik dinners before 8:00 PM; offer cold milk with white sesame on Mondays; avoid heavy deep-fried foods.`,
      };
    }
    return {
      heading: `QUARTER ${qNum} (${rangeStr}): AUTUMN EQUINOX &amp; ${lagnaRashi.toUpperCase()} EQUILIBRIUM`,
      badgeClass: "tag-gold",
      badgeText: "EQUILIBRIUM FOCUS",
      transitFocus: `Sun transits Virgo–Libra–Scorpio. Jupiter illuminates ${jupHouseTxt} alongside Saturn in ${satHouseTxt}.`,
      risk: "Residual Pitta heat flares, seasonal sleep transition, executive overwork.",
      action: `Consecrate a fresh Raksha Sutra (${latGender.wrist}); offer green fodder or cooling fruits; light a pure cow ghee lamp in the North-East at dusk.`,
    };
  };
  const bvQuartersHtml = [
    buildSeasonalQuarterCard(1, bvQ1, 0, bvGochar.current),
    buildSeasonalQuarterCard(2, bvQ2, 3, { saturn: bvGochar.current.saturn, jupiter: bvGochar.halfYearAhead.jupiter }),
    buildSeasonalQuarterCard(3, bvQ3, 6, bvGochar.halfYearAhead),
    buildSeasonalQuarterCard(4, bvQ4, 9, bvGochar.yearAhead),
  ]
    .map((q, idx) => `
    <div class="luxury-card"${idx < 3 ? ' style="margin-bottom:8px;"' : ""}>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:'Cinzel',serif;font-size:11.5px;font-weight:700;color:var(--gold-bright);">
          ${q.heading}
        </span>
        <span class="tag-badge ${q.badgeClass}">${q.badgeText}</span>
      </div>
      <p class="body-text" style="font-size:11.5px;margin-top:4px;">
        <strong>Transit Focus:</strong> ${q.transitFocus}<br/>
        <strong>Biological Profile:</strong> ${q.risk}<br/>
        <strong>Prescribed Action:</strong> ${q.action}
      </p>
    </div>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>AstroLife — Bio-Vedic Protection &amp; Sacred Remedy Vault · ${escapeHtml(subjectName)}</title>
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
  --sapphire: #3B82F6;
  --sapphire-bright: #60A5FA;
  --ruby: #EF4444;
  --ruby-bright: #F87171;
  --saffron: #E07A5F;
  --bg-deep: #0B0D0E;
  --surface: #121517;
  --surface-card: #181C1E;
  --surface-elevated: #202629;
  --ivory: #F7F3E9;
  --ivory-dim: #D4CEBF;
  --ivory-mute: #8E95A5;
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
  background: radial-gradient(circle at 50% 20%, #15221B 0%, #0B0D0E 75%);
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
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--gold-bright);
  line-height: 1.25;
}

.display-m {
  font-family: 'Cormorant Garamond', serif;
  font-size: 16px;
  font-weight: 600;
  color: var(--ivory);
  line-height: 1.35;
}

.body-text {
  font-size: 12.2px;
  color: var(--ivory-dim);
  line-height: 1.55;
  text-align: justify;
}

.kicker {
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--gold);
}

.luxury-card {
  background: var(--surface-card);
  border: 1px solid var(--border-gold);
  border-radius: 6px;
  padding: 12px 14px;
}

.mantra-block {
  background: var(--surface-elevated);
  border-left: 3px solid var(--gold-bright);
  padding: 10px 14px;
  border-radius: 0 6px 6px 0;
  margin: 8px 0;
}

.mantra-devanagari {
  font-family: 'Noto Serif Devanagari', serif;
  font-size: 14px;
  color: var(--gold-bright);
  font-weight: 600;
  line-height: 1.6;
}

.devanagari-safe {
  letter-spacing: 0 !important;
  font-family: 'Noto Serif Devanagari', 'Noto Sans Devanagari', serif !important;
}

.mantra-iast {
  font-family: 'Cormorant Garamond', serif;
  font-style: italic;
  font-size: 12px;
  color: var(--ivory);
  margin-top: 2px;
}

.mantra-phonetic {
  font-size: 10.5px;
  color: var(--emerald-bright);
  margin-top: 2px;
  letter-spacing: 0.02em;
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.grid-3 {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 10px;
}

.grid-4 {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 1fr;
  gap: 8px;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 8px;
  font-size: 11px;
}

.data-table th {
  background: var(--surface-elevated);
  color: var(--gold);
  text-align: left;
  padding: 6px 8px;
  font-family: 'Cinzel', serif;
  font-weight: 600;
  font-size: 9.5px;
  letter-spacing: 0.08em;
  border-bottom: 1px solid var(--border-gold);
}

.data-table td {
  padding: 5.5px 8px;
  border-bottom: 1px solid rgba(201, 169, 97, 0.12);
  color: var(--ivory-dim);
}

.tag-badge {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 3px;
  font-size: 9px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.tag-emerald { background: rgba(16, 185, 129, 0.2); color: var(--emerald-bright); border: 1px solid var(--emerald); }
.tag-ruby { background: rgba(239, 68, 68, 0.2); color: var(--ruby-bright); border: 1px solid var(--ruby); }
.tag-gold { background: rgba(201, 169, 97, 0.2); color: var(--gold-bright); border: 1px solid var(--gold); }
.tag-sapphire { background: rgba(59, 130, 246, 0.2); color: var(--sapphire-bright); border: 1px solid var(--sapphire); }
.tag-amber { background: rgba(245, 158, 11, 0.2); color: #FBBF24; border: 1px solid #F59E0B; }

.prohibition-box {
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.4);
  border-radius: 6px;
  padding: 10px 12px;
  margin-bottom: 8px;
}

.kundli-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 10px;
}

.decorative-frame {
  border: 1px solid var(--border-gold-strong);
  padding: 14px;
  position: relative;
  background: var(--surface);
  border-radius: 4px;
}
</style>
</head>
<body>

<!-- PAGE 1: COVER & PRIMARY ENERGY ARMOR ANCHOR -->
<section class="page page-cover">
  <div class="page-rail">
    <span class="brand">✦ AstroLife Sovereign Protection Vault</span>
    <span class="kicker">REF: ${orderId}</span>
  </div>

  <div style="text-align:center;margin-top:10px;">
    <div class="kicker" style="letter-spacing:0.25em;color:var(--emerald-bright);margin-bottom:8px;">
      ✦ BIO-MAGNETIC SHIELD &amp; VEDIC REMEDIAL MASTER DOSSIER ✦
    </div>
    <h1 class="display-xl" style="font-size:28px;margin-bottom:12px;">
      Bio-Vedic Protection &amp;<br/>Sacred Remedy Vault
    </h1>
    <p style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:15px;color:var(--ivory);max-width:540px;margin:0 auto;line-height:1.45;">
      24-page exhaustive shastric synthesis of biological energy defense, gemstone alchemy, somatotopic dot therapy, talismanic sacred geometry, and zero-cost Lal Kitab debt neutralization.
    </p>
  </div>

  <div class="decorative-frame" style="max-width:550px;margin:15px auto;width:100%;">
    <div style="text-align:center;font-family:'Cinzel',serif;font-size:10px;letter-spacing:0.2em;color:var(--gold-bright);margin-bottom:10px;">
      ✦ CERTIFIED SEEKER NATAL ENERGY ANCHOR ✦
    </div>
    <div class="grid-2" style="font-size:11.5px;row-gap:8px;">
      <div>
        <span class="kicker">Seeker Name</span>
        <div style="font-weight:700;color:var(--gold-bright);font-size:13px;">${subjectName}</div>
      </div>
      <div>
        <span class="kicker">Date &amp; Time of Birth</span>
        <div style="color:var(--ivory);">${birthDate} · ${birthTime} ${tzLabel}</div>
      </div>
      <div>
        <span class="kicker">Birth Coordinates</span>
        <div style="color:var(--ivory);">${birthCity} (${lat}°N, ${lon}°E)</div>
      </div>
      <div>
        <span class="kicker">Seeker Age &amp; Gender</span>
        <div style="color:var(--ivory);">${seekerAgeStr} · ${resolvedGender ? (resolvedGender === "female" ? "Female" : "Male") : "Recorded"}</div>
      </div>
      <div>
        <span class="kicker">Lagna &amp; Moon Nakshatra</span>
        <div style="color:var(--ivory);">${lagnaRashi} Lagna · ${moonNakshatra} (Pada ${moonPada})</div>
      </div>
      <div>
        <span class="kicker">Primary Life Catalyst</span>
        <div style="color:var(--emerald-bright);font-weight:700;">${gemPrescription.primaryGem} (${gemPrescription.metal} · ${gemPrescription.finger})</div>
      </div>
      <div>
        <span class="kicker">Active Operating Dasha</span>
        <div style="color:var(--gold-bright);font-weight:700;">${activeDasha} &mdash; ${activeAntar}</div>
      </div>
      <div>
        <span class="kicker">Core Somatotopic Seal</span>
        <div style="color:var(--ivory);">2-Inch Navel Circle (Pure Cow Desi Ghee)</div>
      </div>
      <div>
        <span class="kicker">Lal Kitab Rin Immunity</span>
        <div style="color:var(--emerald-bright);">Solid Silver Ball + Stray Dog Seva</div>
      </div>
    </div>
  </div>

  <div style="text-align:center;margin-bottom:10px;">
    <div style="font-family:'Cinzel',serif;font-size:9px;color:var(--gold);letter-spacing:0.18em;margin-bottom:4px;">
      SWISS EPHEMERIS DE431 · LAL KITAB 1952 · KRISHNAMURTI PADDHATI
    </div>
    <div style="font-size:9.5px;color:var(--ivory-mute);">
      Authenticated Sovereign Dossier · Zero Fear-Mongering · 100% Deterministic Vedic Science
    </div>
  </div>

  <div class="page-footer">
    <span>AstroLife Bio-Vedic Protection Vault</span>
    <span>Certified Confidential Dossier</span>
    <span>Page 1 of 24</span>
  </div>
</section>

<!-- PAGE 2: EXECUTIVE SHASTRIC BLUEPRINT & DEFENSE ARCHITECTURE -->
<section class="page">
  ${headerRail("EXECUTIVE BLUEPRINT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Vedic Bio-Energetics &amp; 5-Pillar Defense</h2>
    <p class="body-text" style="margin-bottom:12px;">
      Classical Jyotish treats planetary alignment as resonant timing (<em>Graha Rashmi</em>) calibrated here for ${subjectName}'s ${lagnaRashi} chart (${activeDasha} Dasha) under <em>Brihat Samhita</em> principles.
    </p>

    <div class="luxury-card" style="margin-bottom:12px;border:1.5px solid var(--border-gold-strong);">
      <div class="card-title" style="color:var(--gold-bright);font-family:'Cinzel',serif;font-size:11px;letter-spacing:0.1em;margin-bottom:4px;">
        ✦ THE FOUR CLASSICAL REMEDIAL PILLARS: MANI, MANTRA, AUSHADHI, YANTRA
      </div>
      <p class="body-text" style="font-size:11.8px;margin-bottom:6px;">
        For ${subjectName} (${lagnaRashi} Lagna), prescribing heavy stones without calculating functional lordships fails: amplifying a 6th/8th/12th Dusthana or Maraka lord accelerates friction and debt.
      </p>
      <div class="grid-2" style="font-size:11px;margin-top:6px;">
        <div>
          <span style="color:var(--emerald-bright);font-weight:700;">1. Mani (Gemstones):</span> Fortifies ${lagnaLord} Lagnesh resonance (${gemPrescription.primaryGem}).
        </div>
        <div>
          <span style="color:var(--sapphire-bright);font-weight:700;">2. Mantra (Sound):</span> Calibrates ${moonRashi} lunar nervous steadiness via clean Japa.
        </div>
        <div>
          <span style="color:var(--gold-bright);font-weight:700;">3. Aushadhi (Herbs &amp; Ghee):</span> Balances ${lagnaRashi} metabolic heat through transdermal rituals.
        </div>
        <div>
          <span style="color:var(--ruby-bright);font-weight:700;">4. Yantra &amp; Dot (Geometry):</span> Deflects discordant cosmic angles across ${subjectName}'s reflex zones.
        </div>
      </div>
    </div>

    <div class="luxury-card">
      <div class="card-title" style="color:var(--gold-bright);font-family:'Cinzel',serif;font-size:11px;margin-bottom:8px;">
        ✦ 5-PILLAR REMEDIAL VAULT ARCHITECTURE
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;font-size:11.5px;">
        <div style="background:var(--surface-elevated);padding:6px 10px;border-radius:4px;border-left:3px solid var(--emerald);">
          <strong style="color:var(--emerald-bright);">PILLAR I (Pages 5&ndash;8): Gemstone &amp; Rudraksha Bio-Wearables</strong> &mdash; Exact carat weight, metal, finger, trial protocols, and strict prohibition of incompatible stones (${(gemPrescription.prohibitedGems || []).join(", ")}).
        </div>
        <div style="background:var(--surface-elevated);padding:6px 10px;border-radius:4px;border-left:3px solid var(--gold);">
          <strong style="color:var(--gold-bright);">PILLAR II (Pages 9&ndash;11): Somatotopic Dot Therapy (बिंदु चिकित्सा)</strong> &mdash; 12-sign bodily coordinates, the mandatory 2-inch navel desi ghee seal, and knee/forehead grounding points.
        </div>
        <div style="background:var(--surface-elevated);padding:6px 10px;border-radius:4px;border-left:3px solid var(--ruby);">
          <strong style="color:var(--ruby-bright);">PILLAR III (Pages 12&ndash;13): Sacred Protective Thread (मौली)</strong> &mdash; Kalawa consecration, wrist pulse energetics, exact Abhijeet Muhurat timings, and 21-day eco-disposal.
        </div>
        <div style="background:var(--surface-elevated);padding:6px 10px;border-radius:4px;border-left:3px solid var(--sapphire);">
          <strong style="color:var(--sapphire-bright);">PILLAR IV (Pages 14&ndash;15): Astro-Tattoo &amp; Talismanic Geometry</strong> &mdash; KP house negation (activating 2-6-10-11), ${latGender.side.toLowerCase()} lateralization (${latGender.sanskritTerm}), and herbal skin ink.
        </div>
        <div style="background:var(--surface-elevated);padding:6px 10px;border-radius:4px;border-left:3px solid var(--saffron);">
          <strong style="color:var(--saffron);">PILLAR V (Pages 16&ndash;19): Lal Kitab Rin Siddhant &amp; Shivling Abhisheka</strong> &mdash; Ancestral debt clearing, never-donate warnings, and active ${activeDasha}-${activeAntar} transit neutralization.
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Executive Blueprint & Architecture", 2)}
</section>

<!-- PAGE 3: KARMIC VULNERABILITY & PLANETARY STRESS DIAGNOSTIC -->
<section class="page">
  ${headerRail("KARMIC VULNERABILITY DIAGNOSTIC")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Planetary Stress &amp; Vulnerability Audit</h2>
    <p class="body-text" style="margin-bottom:12px;">
      For ${withArticle(lagnaRashi)} <strong>${lagnaRashi} Ascendant</strong>, classical Jyotish designates specific planets as functional benefics and others as functional malefics. Knowing your personal vulnerability zones prevents spiritual missteps and ineffective remedies.
    </p>

    <div class="grid-2" style="margin-bottom:12px;">
      <div class="luxury-card">
        <div class="kicker" style="color:var(--emerald-bright);">FUNCTIONAL BENEFACTOR AXIS</div>
        <div style="font-size:12px;color:var(--ivory);margin-top:4px;line-height:1.5;">
          <strong>Lagna Lord (${lagnaLord}):</strong> Your chief vitality engine and sovereign anchor. Strengthening ${lagnaLord} fortifies personal presence, mental stamina, and shields the somatic aura.
        </div>
      </div>
      <div class="luxury-card">
        <div class="kicker" style="color:var(--ruby-bright);">MARAKA &amp; DUSTHANA VULNERABILITY</div>
        <div style="font-size:12px;color:var(--ivory);margin-top:4px;line-height:1.5;">
          <strong>Dusthana &amp; Obstruction Axis:</strong> Houses 6, 8, and 12 govern acute obstacles, metabolic friction, and depletion. Amplifying these lords through gemstones is strictly forbidden in authentic Parashari shastra.
        </div>
      </div>
    </div>

    <div class="luxury-card" style="margin-bottom:12px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;margin-bottom:6px;">
        ✦ THE DUSTHANA TRIAD SCAN (HOUSES 6, 8, 12)
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.8px;">
        <div>
          <strong style="color:var(--gold);">House 6 (${SIGN_NAMES[(lagnaNum + 5) % 12]} · Resistance &amp; Vitality):</strong> Governs ${subjectName}'s daily discipline and immunity under ${SIGN_LORDS[SIGN_NAMES[(lagnaNum + 5) % 12]] || "its lord"}, fortified by steady schedules.
        </div>
        <div>
          <strong style="color:var(--ruby-bright);">House 8 (${SIGN_NAMES[(lagnaNum + 7) % 12]} · Transformation &amp; Deep Karma):</strong> Arena of sudden shifts governed by ${SIGN_LORDS[SIGN_NAMES[(lagnaNum + 7) % 12]] || "its lord"}, pacified via Satvik charity and breathwork for ${lagnaRashi} Lagna.
        </div>
        <div>
          <strong style="color:var(--sapphire-bright);">House 12 (${SIGN_NAMES[(lagnaNum + 11) % 12]} · Rest &amp; Realignment):</strong> Governs ${subjectName}'s sleep cycles and recovery (${SIGN_LORDS[SIGN_NAMES[(lagnaNum + 11) % 12]] || "12th lord"}), anchored via the pure cow desi ghee navel seal.
        </div>
      </div>
    </div>

    <div class="luxury-card" style="background:var(--surface-elevated);border-left:3px solid var(--emerald-bright);">
      <div style="font-weight:700;color:var(--emerald-bright);font-size:11px;text-transform:uppercase;margin-bottom:3px;">
        ✦ The Fundamental Remedial Law for ${subjectName}
      </div>
      <p class="body-text" style="font-size:11.5px;">
        <em>"Strengthen the Lagna Lord (${lagnaLord}) through Bio-Wearables; Pacify Dusthana influences exclusively through Satvik Dana, Water Offerings, and Desi Ghee &mdash; Never wear stones for 6th, 8th, or 12th lords."</em>
      </p>
    </div>
  </div>
  ${footerRail("Karmic Vulnerability Diagnostic", 3)}
</section>

<!-- PAGE 4: D-1 KUNDLI SHIELD & PLANETARY VULNERABILITY MATRIX -->
<section class="page">
  ${headerRail("D-1 NATAL SHIELD & VULNERABILITY MATRIX")}
  <div>
    <h2 class="display-l" style="margin-bottom:4px;">D-1 Rashi Kundli &amp; Planetary Ledger</h2>
    <p class="body-text" style="margin-bottom:8px;">Moshier &amp; Parashari ephemeris coordinates for ${subjectName}'s ${lagnaRashi} chart (${moonRashi} Moon · ${activeDasha} Dasha).</p>

    <div class="kundli-container" style="margin-bottom:6px;">
      ${renderNorthIndianSvg(chart, undefined, lagnaNum, 224)}
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th>Planet</th>
          <th>Rashi &amp; Deg</th>
          <th>House</th>
          <th>Dignity</th>
          <th>Functional Status</th>
          <th>Prescribed Protection</th>
        </tr>
      </thead>
      <tbody>
${tableRowsHtml}
      </tbody>
    </table>

    <div class="luxury-card" style="margin-top:6px;padding:7px 11px;border-left:3px solid ${mrityuAlerts.length ? "var(--ruby-bright)" : "var(--emerald-bright)"};background:var(--surface-elevated);font-size:10.5px;">
      <strong style="color:${mrityuAlerts.length ? "var(--ruby-bright)" : "var(--emerald-bright)"};">Mrityu Bhaga (MB) Degree Audit:</strong>
      ${mrityuAlerts.length
        ? `${mrityuAlerts.join(" &middot; ")}. <em>Prioritize calm mantra japa &amp; Satvik charity rather than gemstone amplification for any MB-flagged graha.</em>`
        : "Zero Mrityu Bhaga degree afflictions detected across all 9 planetary longitudes."}
    </div>
  </div>
  ${footerRail("D-1 Natal Shield & Vulnerability Matrix", 4)}
</section>

<!-- PAGE 5: PILLAR I — PRIMARY LIFE GEMSTONE: ${gemPrescription.primaryGem.toUpperCase()} -->
<section class="page">
  ${headerRail("PILLAR I: PRIMARY GEMSTONE ALCHEMY")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Primary Life Gemstone: ${gemPrescription.primaryGem}</h2>
    <p class="body-text" style="margin-bottom:10px;">
      For ${withArticle(lagnaRashi)} Ascendant, <strong>${lagnaLord}</strong> is the supreme ruler of your physical body, life force, and status. ${gemPrescription.rationale}
    </p>

    <div class="luxury-card" style="border:1.5px solid var(--emerald);margin-bottom:10px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ NATURAL UNTREATED ${gemPrescription.primaryGem.replace(/^Natural\s+/i, "").toUpperCase()}
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Acts as a targeted optical resonator concentrating ${lagnaLord}'s benefic wave (${lagnaLordNavtara.name} Tara #${lagnaLordNavtara.num}${lagnaLordRetro ? " · Retrograde" : ""}) into ${subjectName}'s ${lagnaRashi} aura, sharpening somatic stamina and ${activeDasha}-era clarity.
      </p>
      ${lagnaLordNavtara.isFriction || lagnaLordRetro ? `
      <div style="margin-top:6px;font-size:10.8px;color:#FBBF24;background:rgba(245,158,11,0.1);border-left:2.5px solid #F59E0B;padding:5px 9px;border-radius:0 4px 4px 0;">
        <strong>Navtara &amp; Trial Guardrail:</strong> Because ${lagnaLord} occupies <strong>${lagnaLordNavtara.name} Tara (#${lagnaLordNavtara.num})</strong>${lagnaLordRetro ? " and is Retrograde" : ""}, wear only after a strict 3-to-7 day personal trial wrapped in white cloth before permanent metal setting.
      </div>` : ""}
    </div>

    <table class="data-table" style="margin-bottom:10px;">
      <thead>
        <tr>
          <th>Specification</th>
          <th>Prescribed Value</th>
          <th>Shastric Compliance &amp; Instructions</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Carat Weight</strong></td>
          <td>5.25 to 6.25 Ratti (approx. 4.8 &ndash; 5.7 Carats)</td>
          <td>Must be untreated, natural, unheated, eye-clean stone.</td>
        </tr>
        <tr>
          <td><strong>Mounting Metal</strong></td>
          <td>${gemPrescription.metal}</td>
          <td>Bottom of setting remains open so pavilion touches skin.</td>
        </tr>
        <tr>
          <td><strong>Finger &amp; Hand</strong></td>
          <td>${gemPrescription.finger}</td>
          <td>Direct meridian link to active nervous pathways.</td>
        </tr>
        <tr>
          <td><strong>Activation Day &amp; Time</strong></td>
          <td>${gemPrescription.day}</td>
          <td>Perform during Shukla Paksha morning hours.</td>
        </tr>
        <tr>
          <td><strong>Purification Medium</strong></td>
          <td>Raw Cow Milk, Ganga Jal, and Tulsi leaves</td>
          <td>Soak for 45 minutes before sunrise, then rinse in pure water.</td>
        </tr>
      </tbody>
    </table>

    <div class="mantra-block">
      <div class="kicker" style="color:var(--emerald-bright);margin-bottom:3px;">CONSECRATION &amp; PRANA PRATISHTHA MANTRA (108 RECITATIONS)</div>
      <div class="mantra-devanagari devanagari-safe">${gemPrescription.mantra}</div>
    </div>

    <div class="luxury-card" style="background:var(--surface-elevated);margin-top:6px;">
      <span class="kicker" style="color:var(--gold-bright);">Affordable Vedic Alternative (Uparatna):</span>
      <span style="font-size:11.5px;color:var(--ivory-dim);margin-left:6px;">
        If untreated primary gemstone is cost-prohibitive, wear a natural <strong>${gemPrescription.uparatna}</strong> mounted in suitable metal on ${gemPrescription.day}.
      </span>
    </div>
  </div>
  ${footerRail("Pillar I: Primary Life Gemstone", 5)}
</section>

<!-- PAGE 6: PILLAR I — SECONDARY GEMSTONE: BLUE SAPPHIRE TRIAL & DIAMOND -->
<section class="page">
  ${headerRail("PILLAR I: SECONDARY GEMSTONE ALCHEMY")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Secondary Shield: ${sec1Contraindicated ? `${secLord1} Mantra (Gemstone Contraindicated)` : secGem1.gem.split("(")[0].trim()} &amp; ${sec2Contraindicated ? `${secLord2} Mantra (Gemstone Contraindicated)` : secGem2.gem.split("(")[0].trim()}</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Balancing personal vitality with trinal fortune: Auditing ${secLord1} (9th Lord of Fortune) and ${secLord2} (5th Lord of Intellect) for ${lagnaRashi} Ascendant — strictly filtering out any Dusthana (6th/8th/12th) co-lordships.
    </p>

    <!-- Secondary Gem 1 -->
    ${sec1Contraindicated
      ? `<div class="prohibition-box" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--ruby-bright);font-size:12px;font-family:'Cinzel',serif;">
        1. ${secLord1.toUpperCase()} (${ninthSign.toUpperCase()} 9TH LORD): ${secGem1.gem.toUpperCase()} — WITHHELD / CONTRAINDICATED
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        For ${withArticle(lagnaRashi)} Ascendant, although <strong>${secLord1}</strong> rules your 9th house (${ninthSign}), it simultaneously co-rules a Dusthana (6th/8th/12th house). Therefore, wearing ${secGem1.gem} is <strong>strictly prohibited and not recommended</strong> — avoid wearing it physically, and pacify ${secLord1} purely via Japa (${secGem1.mantra}) and green/charitable seva on ${secGem1.hora}.
      </p>
    </div>`
      : `<div class="luxury-card" style="border:1.5px solid var(--sapphire);margin-bottom:10px;">
      <div class="card-title" style="color:var(--sapphire-bright);font-size:12px;font-family:'Cinzel',serif;">
        1. ${secLord1.toUpperCase()} CATALYST (${ninthSign.toUpperCase()} 9TH LORD): ${secGem1.gem.toUpperCase()}
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        For ${withArticle(lagnaRashi)} Ascendant, <strong>${secLord1}</strong> rules your 9th house of fortune (${ninthSign}) and resides in the ${ordinal(chart.planets?.[secLord1]?.house || 9)} house without Dusthana co-lordship. Wearing <strong>${secGem1.gem}</strong> mounted in ${secGem1.metal} strengthens dharma, mentorship, and long-term luck.
      </p>
      <div class="prohibition-box" style="margin-top:8px;background:rgba(59,130,246,0.08);border-color:rgba(59,130,246,0.35);">
        <strong style="color:var(--sapphire-bright);font-size:11px;">MANDATORY 3-DAY TRIAL PROTOCOL (अनिवार्य परीक्षण विधान):</strong>
        <p style="font-size:11px;color:var(--ivory-dim);margin-top:2px;">
          Before setting ${secGem1.gem} into ${secGem1.metal} for ${subjectName} (${lagnaRashi}), keep the stone wrapped in clean silk under your pillow for 3 nights and proceed only if ${moonRashi} sleep stays peaceful; activate in ${secGem1.hora} with <em>${secGem1.mantra}</em>.
        </p>
      </div>
    </div>`}

    <!-- Secondary Gem 2 -->
    ${sec2Contraindicated
      ? `<div class="prohibition-box" style="margin-bottom:8px;">
      <div class="card-title" style="color:var(--ruby-bright);font-size:12px;font-family:'Cinzel',serif;">
        2. ${secLord2.toUpperCase()} (${fifthSign.toUpperCase()} 5TH LORD): ${secGem2.gem.toUpperCase()} — WITHHELD / CONTRAINDICATED
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Although <strong>${secLord2}</strong> governs your 5th house (${fifthSign}), for ${withArticle(lagnaRashi)} Ascendant it co-rules a Dusthana (6th/8th/12th house). Consequently, ${secGem2.gem} is <strong>withheld and contraindicated (do not wear)</strong>; activate 5th-house intellect cleanly via Mantra (<em>${secGem2.mantra}</em>) instead of amplification by gemstone.
      </p>
    </div>`
      : `<div class="luxury-card" style="border:1.5px solid var(--gold);margin-bottom:8px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        2. ${secLord2.toUpperCase()} CATALYST (${fifthSign.toUpperCase()} 5TH LORD): ${secGem2.gem.toUpperCase()}
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        <strong>${secLord2}</strong> governs your 5th house of intellect (${fifthSign}) and sits in the ${ordinal(chart.planets?.[secLord2]?.house || 5)} house without Dusthana co-lordship. A ${secGem2.gem} mounted in ${secGem2.metal} sharpens strategic discernment, emotional equilibrium, and executive presence.
      </p>
      <div style="font-size:11px;color:var(--gold);margin-top:6px;">
        ✦ Activation: ${secGem2.hora} &middot; Mantra: <em>${secGem2.mantra}</em> (108&times;).
      </div>
    </div>`}
  </div>
  ${footerRail("Pillar I: Secondary Gemstone Alchemy", 6)}
</section>

<!-- PAGE 7: PILLAR I — THE PROHIBITED GEMSTONE AUDIT -->
<section class="page">
  ${headerRail("PILLAR I: PROHIBITED GEMSTONE AUDIT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Lethal Gemstone Prohibitions (घातक रत्न निषेध)</h2>
    <p class="body-text" style="margin-bottom:10px;">
      In classical Jyotish, wearing the wrong gemstone is far more destructive than wearing no gemstone at all. The following stones are <strong>STRICTLY PROHIBITED</strong> for ${subjectName}'s natal chart configuration:
    </p>

    ${(gemPrescription.prohibitedGems || ["Yellow Sapphire", "Red Coral"]).map((gem, idx) => `
    <div class="prohibition-box" style="margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:'Cinzel',serif;font-size:12px;font-weight:700;color:var(--ruby-bright);">
          ${idx + 1}. ${gem.toUpperCase()} &mdash; ABSOLUTELY FORBIDDEN
        </span>
        <span class="tag-badge tag-ruby">LETHAL FOR ${lagnaRashi.toUpperCase()}</span>
      </div>
      <p class="body-text" style="font-size:11.5px;margin-top:4px;">
        <strong>Target Energy:</strong> Incompatible frequency for ${lagnaRashi} ascendant.<br/>
        <strong>Why It Causes Harm:</strong> Wearing an incompatible gemstone amplifies functional malefic or obstructionist (Dusthana/Badhaka) energies, precipitating health friction, erratic expenditures, and relational discord. Never wear stones for non-benefic houses.
      </p>
    </div>
    `).join("\n")}

    <div class="luxury-card" style="background:var(--surface-elevated);border:1px solid var(--border-gold);">
      <div class="kicker" style="color:var(--gold-bright);">Shastric Summary of Gemstone Safety:</div>
      <p style="font-size:11.2px;color:var(--ivory-dim);margin-top:3px;">
        Only ${gemPrescription.primaryGem} and tested harmonious secondary gems are permitted. All conflicting stones (${(gemPrescription.prohibitedGems || []).join(", ")}) are strictly locked out of your bio-field.
      </p>
    </div>
  </div>
  ${footerRail("Pillar I: Prohibited Gemstone Audit", 7)}
</section>

<!-- PAGE 8: PILLAR I — SACRED RUDRAKSHA BIO-ELECTROMAGNETIC PAIRING -->
<section class="page">
  ${headerRail("PILLAR I: SACRED RUDRAKSHA PAIRING")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Rudraksha Bio-Electromagnetic Shield</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Unlike gemstones, sacred Rudraksha beads harmonize ${subjectName}'s ${moonRashi} Moon (${moonNakshatra}) and ${activeDasha} stress pathways gently without negative amplification.
    </p>

    <div class="grid-2" style="margin-bottom:10px;">
      <!-- Primary Lagnesh Rudraksha -->
      <div class="luxury-card" style="border:1.5px solid var(--emerald);">
        <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
          ✦ ${rud1.mukhi.toUpperCase()} RUDRAKSHA (${rud1.deity.toUpperCase()})
        </div>
        <div class="kicker" style="margin-top:2px;">LAGNESH: ${lagnaLord.toUpperCase()} · ${rud1.chakra}</div>
        <p class="body-text" style="font-size:11.5px;margin-top:6px;">
          ${rud1.desc}
        </p>
        <div style="font-size:11px;color:var(--gold);margin-top:6px;">
          ✦ <strong>Mantra:</strong> ${rud1.mantra}
        </div>
      </div>

      <!-- Secondary 9th/5th Benefic Rudraksha -->
      <div class="luxury-card" style="border:1.5px solid var(--gold);">
        <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
          ✦ ${rud2.mukhi.toUpperCase()} RUDRAKSHA (${rud2.deity.toUpperCase()})
        </div>
        <div class="kicker" style="margin-top:2px;">TRIKONA BENEFIC: ${secLord1.toUpperCase()} · ${rud2.chakra}</div>
        <p class="body-text" style="font-size:11.5px;margin-top:6px;">
          ${rud2.desc}
        </p>
        <div style="font-size:11px;color:var(--gold);margin-top:6px;">
          ✦ <strong>Mantra:</strong> ${rud2.mantra}
        </div>
      </div>
    </div>

    <!-- Sacred Combination Protocol -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ THE ${rud1.trait.toUpperCase()} &amp; ${rud2.trait.toUpperCase()} COMBINATION (${rud1.mukhi.toUpperCase()} + ${rud2.mukhi.toUpperCase()})
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        String one collector-grade ${rud1.mukhi} bead and one collector-grade ${rud2.mukhi} bead together on an un-dyed pure raw red or natural silk thread. Cap both ends in pure silver or 22k gold.
      </p>
      <div class="grid-3" style="margin-top:8px;font-size:11px;">
        <div>
          <span class="kicker">Wearing Position:</span>
          <div style="color:var(--ivory);font-weight:600;">Around Neck touching Anahata (Heart)</div>
        </div>
        <div>
          <span class="kicker">Prana Pratishtha:</span>
          <div style="color:var(--ivory);font-weight:600;">${rud1.day} or ${rud2.day} at sunrise</div>
        </div>
        <div>
          <span class="kicker">Maintenance:</span>
          <div style="color:var(--ivory);font-weight:600;">Condition with pure almond oil monthly</div>
        </div>
      </div>
    </div>

    <div class="luxury-card" style="background:var(--surface-elevated);">
      <span class="kicker" style="color:var(--sapphire-bright);">Active Dasha Shield (${activeDasha} Mahadasha &middot; ${lagnaLord} Lagnesh):</span>
      <p style="font-size:11.2px;color:var(--ivory-dim);margin-top:2px;">
        Paired for your ${lagnaRashi} Ascendant (${lagnaLord}) and active ${activeDasha} Mahadasha: wear an 8-Mukhi (Lord Ganesha) or 7-Mukhi Rudraksha to dissolve bottlenecks and stabilize your ${ordinal(rahuHouse)}-house nodal axis.
      </p>
    </div>
  </div>
  ${footerRail("Pillar I: Sacred Rudraksha Pairing", 8)}
</section>

<!-- PAGE 9: PILLAR II — SOMATOTOPIC DOT THERAPY: PRINCIPLES -->
<section class="page">
  ${headerRail("PILLAR II: SOMATOTOPIC DOT THERAPY")}
  <div>
    <h2 class="display-l" style="margin-bottom:4px;">Somatotopic Dot Therapy (बिंदु चिकित्सा)</h2>
    <p class="body-text" style="margin-bottom:6px;font-size:11.5px;">
      Under Kalapurusha Somatotopic anatomy, ${subjectName}'s ${lagnaRashi} body map aligns the 12 Zodiac rashis to targeted reflex points ruled by ${lagnaLord}.
    </p>

    <div class="luxury-card" style="margin-bottom:6px;padding:8px 12px;border:1.5px solid var(--border-gold-strong);">
      <div class="card-title" style="color:var(--gold-bright);font-size:11px;font-family:'Cinzel',serif;">
        ✦ HOW BIOMETRIC DOT THERAPY DEFLECTS MALEFIC HIT ENERGIES
      </div>
      <p class="body-text" style="font-size:11px;margin-top:3px;line-height:1.4;">
        Where structural Vastu changes in a home are impractical, external 90°/180° strikes against ${lagnaRashi} or ${moonRashi} are buffered on skin reflex zones using ${lagnaLord}-compatible ghee, white sandalwood, or saffron to shift local bio-conductance.
      </p>
    </div>

    <!-- Kalapurusha Table -->
    <table class="data-table" style="margin-bottom:6px;font-size:10px;line-height:1.25;">
      <thead>
        <tr>
          <th>Zodiac Sign</th>
          <th>Kalapurusha Body Coordinate</th>
          <th>Planetary Lord</th>
          <th>Recommended Bio-Dot Medium</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Aries (Mesha · Rashi 01)</strong></td>
          <td>Cranial Vault, Head &amp; Brain</td>
          <td>Mars</td>
          <td>Cooling Chandan (Gentle Sattvic Tilak)</td>
        </tr>
        <tr>
          <td><strong>Taurus (Vrishabha · Rashi 02)</strong></td>
          <td>Face, Mouth, Vocal Cords &amp; Neck</td>
          <td>Venus</td>
          <td>White Sandalwood or Natural Attar</td>
        </tr>
        <tr>
          <td><strong>Gemini (Mithuna · Rashi 03)</strong></td>
          <td>Shoulders, Arms, Hands &amp; Lungs</td>
          <td>Mercury</td>
          <td>Green Tulsi leaf juice or Kesar</td>
        </tr>
        <tr>
          <td><strong>Cancer (Karka · Rashi 04)</strong></td>
          <td>Chest, Breasts &amp; Epigastrium</td>
          <td>Moon</td>
          <td>Pure Raw Cow Milk or Chandan</td>
        </tr>
        <tr>
          <td><strong>Leo (Simha · Rashi 05)</strong></td>
          <td>Upper Abdomen, Heart &amp; Spine</td>
          <td>Sun</td>
          <td>Saffron (Kesar) Tilak</td>
        </tr>
        <tr>
          <td><strong>Virgo (Kanya · Rashi 06)</strong></td>
          <td>Navel &amp; Abdominal Core (2-Inch Zone)</td>
          <td>Mercury</td>
          <td style="color:var(--gold-bright);">PURE COW DESI GHEE (NO SINDOOR)</td>
        </tr>
        <tr>
          <td><strong>Libra (Tula · Rashi 07)</strong></td>
          <td>Lumbar Spine, Pelvis &amp; Kidneys</td>
          <td>Venus</td>
          <td>White Chandan Dot</td>
        </tr>
        <tr>
          <td><strong>Scorpio (Vrishchika · Rashi 08)</strong></td>
          <td>External Genitalia &amp; Perineum</td>
          <td>Mars / Ketu</td>
          <td>Pure Cold Water rinse</td>
        </tr>
        <tr>
          <td><strong>Sagittarius (Dhanu · Rashi 09)</strong></td>
          <td>Hips, Sacrum &amp; Thighs</td>
          <td>Jupiter</td>
          <td>Turmeric (Haldi) Tilak</td>
        </tr>
        <tr>
          <td><strong>Capricorn (Makara · Rashi 10)</strong></td>
          <td>Knee Joints &amp; Skeletal System</td>
          <td>Saturn</td>
          <td>Micro Kajal Dot on ${latGender.side} Knee</td>
        </tr>
        <tr>
          <td><strong>Aquarius (Kumbha · Rashi 11)</strong></td>
          <td>Shins, Ankles &amp; Calves</td>
          <td>Saturn / Rahu</td>
          <td>Mustard oil massage before bath</td>
        </tr>
        <tr>
          <td><strong>Pisces (Meena · Rashi 12)</strong></td>
          <td>Feet, Soles &amp; Toes</td>
          <td>Jupiter / Ketu</td>
          <td>Warm salt water foot bath</td>
        </tr>
      </tbody>
    </table>

    <div class="luxury-card" style="background:var(--surface-elevated);font-size:10.8px;padding:8px 12px;">
      <strong style="color:var(--gold-bright);">Lateralization Rule (${subjectName}):</strong> Apply somatotopic dots on the <strong>${latGender.side}</strong> (${latGender.sanskritTerm}) via ${latGender.channel}.
    </div>
  </div>
  ${footerRail("Pillar II: Somatotopic Dot Therapy Principles", 9)}
</section>

<!-- PAGE 10: PILLAR II — THE 2-INCH NAVEL DESI GHEE PROTOCOL -->
<section class="page">
  ${headerRail("PILLAR II: NAVEL DESI GHEE PROTOCOL")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">The 2-Inch Navel Desi Ghee Protocol</h2>
    <p class="body-text" style="margin-bottom:10px;">
      The <strong>Navel (Nabhi Chakra)</strong> contains 72,000 subtle nadis radiating outward across ${subjectName}'s ${lagnaRashi} constitution (${lagnaLord} lordship), anchoring metabolic calm and vagal recovery.
    </p>

    <!-- The Invariant Box -->
    <div class="luxury-card" style="border:2px solid var(--emerald-bright);margin-bottom:12px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ THE ABSOLUTE NAVEL INVARIANT FOR ${subjectName.toUpperCase()} (${lagnaRashi.toUpperCase()} LAGNA)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        For ${subjectName} (${lagnaRashi} Lagna), maintaining balanced somatic cooling is vital; ${lagnaLord} regulates autonomic equilibrium across your ${ordinal(chart.planets?.[lagnaLord]?.house || 1)} house placement.
      </p>
      <div class="prohibition-box" style="margin-top:8px;margin-bottom:8px;">
        <strong style="color:var(--ruby-bright);font-size:11px;">CRITICAL PROHIBITION: NEVER APPLY RED VERMILION / SINDOOR TO THE NAVEL!</strong>
        <p style="font-size:11px;color:var(--ivory-dim);margin-top:2px;">
          Applying red kumkum or hot pastes to the navel agitates ${lagnaRashi} internal heat and disturbs ${moonRashi} lunar rest. Red vermilion must never touch the abdominal center.
        </p>
      </div>
    </div>

    <!-- The Exact Protocol -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ STEP-BY-STEP DESI GHEE APPLICATION PROTOCOL (नाभि अमृत विधान)
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;font-size:11.8px;margin-top:6px;">
        <div>
          <strong style="color:var(--gold);">1. Substance:</strong> Use pure organic <strong>A2 Desi Cow Ghee</strong> for ${subjectName}'s ${lagnaRashi} constitution rather than processed oils.
        </div>
        <div>
          <strong style="color:var(--gold);">2. Radial Zone:</strong> Apply 2 drops inside the navel and massage clockwise within a <strong>2-inch radius</strong> to soothe ${moonRashi} lunar sensitivity.
        </div>
        <div>
          <strong style="color:var(--gold);">3. Application Timings:</strong> Twice daily for ${lagnaLord}-guided alignment &mdash; post-morning bath and 15 minutes before bedtime.
        </div>
        <div>
          <strong style="color:var(--gold);">4. Bio-Vedic Benefits:</strong> Cools the vagus nerve, settles ${activeDasha}-period mental agitation, and steadies digestive equilibrium.
        </div>
      </div>
    </div>

    <div class="luxury-card" style="background:var(--surface-elevated);border-left:3px solid var(--emerald-bright);">
      <span class="kicker" style="color:var(--emerald-bright);">Clinical Astrological Observation:</span>
      <p style="font-size:11.2px;color:var(--ivory-dim);margin-top:2px;">
        Within 7 days of continuous application, ${lagnaRashi} Lagna natives commonly report smoother sleep onset and a noticeable reduction in midday mental fatigue.
      </p>
    </div>
  </div>
  ${footerRail("Pillar II: Navel Desi Ghee Protocol", 10)}
</section>

<!-- PAGE 11: PILLAR II — KNEE & FOREHEAD DOT PROTOCOLS -->
<section class="page">
  ${headerRail("PILLAR II: KNEE & FOREHEAD DOT PROTOCOLS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">${latGender.side} Knee &amp; Forehead Dot Protocols</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Targeted somatotopic reflex points for ${subjectName} (${lagnaRashi}) to ground Saturn's ${chart.planets?.["Saturn"]?.sign || "Capricorn"} discipline and steady ${moonRashi} Moon repose.
    </p>

    <!-- Knee Protocol -->
    <div class="luxury-card" style="border:1.5px solid var(--sapphire);margin-bottom:12px;">
      <div class="card-title" style="color:var(--sapphire-bright);font-size:12px;font-family:'Cinzel',serif;">
        1. ${latGender.side.toUpperCase()} KNEE KAJAL MICRO-DOT (मकर / शनि देह रक्षक बिंदु)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Under Kalapurusha mapping, <strong>Capricorn (Makara)</strong> governs the knee joints. For your ${lagnaRashi} configuration, targeted somatotopic grounding dissipates structural fatigue and aligns professional endurance.
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:8px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Execution Method:</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          On Saturdays, or during periods of acute work pressure, apply a tiny <strong>micro-dot (2mm) of pure natural herbal kajal</strong> (soot of cow ghee lamp) on the lateral side of your <strong>${latGender.side} Knee joint</strong>.
        </p>
        <p style="color:var(--ivory-dim);margin-top:4px;">
          <strong>Effect:</strong> Converts heavy structural friction into a grounding shield, preventing somatic fatigue and stabilizing erratic professional timelines.
        </p>
      </div>
    </div>

    <!-- Forehead Sandalwood Protocol -->
    <div class="luxury-card" style="border:1.5px solid var(--gold);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        2. AJNA CHAKRA WHITE SANDALWOOD DOT (चंद्र व मन शांति बिंदु)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Your natal Moon sits in <strong>${moonRashi} (${ordinal(moonPlanet?.house || 1)} house)</strong> in ${moonNakshatra}. This placement generates high intellectual ambition combined with periodic sensory overload.
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:8px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Execution Method:</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          Apply a small dot of freshly prepared <strong>Pure White Sandalwood paste (श्वेत चंदन)</strong> with your ${latGender.side.toLowerCase()} ring finger (Anamika) precisely between the eyebrows (Ajna Chakra) on Monday mornings and Full Moon (Purnima) evenings.
        </p>
        <p style="color:var(--ivory-dim);margin-top:4px;">
          <strong>Effect (${moonNakshatra}):</strong> Cools ${moonRashi} mental restlessness and shields ${subjectName}'s Ajna focus from sensory overload.
        </p>
      </div>
    </div>

    <div class="luxury-card" style="background:var(--surface-elevated);font-size:11px;color:var(--ivory-mute);">
      ✦ <em>Both zero-cost dot protocols take under 15 seconds daily for ${lagnaRashi} Lagna stabilization.</em>
    </div>
  </div>
  ${footerRail("Pillar II: Knee & Forehead Dot Protocols", 11)}
</section>

<!-- PAGE 12: PILLAR III — SACRED PROTECTIVE THREAD (मौली) ARCHITECTURE -->
<section class="page">
  ${headerRail("PILLAR III: SACRED PROTECTIVE THREAD")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Sacred Protective Thread: The Wrist Shield</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Tying the sacred thread (<em>Raksha Sutra</em>) around ${latGender.wrist.toLowerCase()} anchors traditional ${lagnaRashi} Lagna protection for ${subjectName} under ${activeDasha}.
    </p>

    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:12px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ ANATOMICAL &amp; BIO-MAGNETIC SCIENCE OF THE WRIST (MANIBANDHA)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        The wrist (Manibandha) carries the Vata, Pitta, and Kapha arterial pulses; gentle cotton pressure on ${latGender.wrist.toLowerCase()} harmonizes autonomic ${lagnaLord} rhythm and shields ${moonRashi} emotional steadiness.
      </p>
    </div>

    <!-- The Thread Trap Warning -->
    <div class="prohibition-box" style="margin-bottom:12px;">
      <strong style="color:var(--ruby-bright);font-size:11.5px;">✦ AVOID THE BLIND "BLACK THREAD" TRAP (काला धागा निषेध)</strong>
      <p class="body-text" style="font-size:11.5px;margin-top:3px;">
        ${isSaturnLagna
          ? `For ${withArticle(lagnaRashi)} Lagna native ruled by Saturn, a thick black wrist thread is unnecessary and can over-concentrate heavy Tamasic inertia on the pulse. Use the consecrated Red &amp; Yellow Mauli instead.`
          : `Many people blindly tie thick black threads around their wrists or ankles assuming it wards off evil. For ${withArticle(lagnaRashi)} Lagna native, wearing black thread on the active pulse draws heavy Saturnian lethargy and dampens somatic vitality. <strong>Do not wear black thread on your wrist.</strong>`}
      </p>
    </div>

    <!-- Prescribed Specifications -->
    <div class="luxury-card">
      <div class="card-title" style="color:var(--emerald-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ THE PRESCRIBED SACRED SPECIFICATIONS FOR ${subjectName.toUpperCase()}
      </div>
      <div class="grid-2" style="font-size:11.5px;margin-top:6px;row-gap:8px;">
        <div>
          <span class="kicker">Thread Material:</span>
          <div style="color:var(--ivory);font-weight:600;">100% Pure Raw Untreated Cotton</div>
        </div>
        <div>
          <span class="kicker">Color Composition:</span>
          <div style="color:var(--gold-bright);font-weight:600;">Traditional Red &amp; Yellow (Raksha Sutra)</div>
        </div>
        <div>
          <span class="kicker">Number of Wraps:</span>
          <div style="color:var(--ivory);font-weight:600;">Strictly 5 or 7 Wraps around wrist</div>
        </div>
        <div>
          <span class="kicker">Target Wrist:</span>
          <div style="color:var(--emerald-bright);font-weight:600;">Active ${latGender.wrist} (${latGender.resolvedGender === "female" ? "Vama Anga · Female Meridian" : latGender.resolvedGender === "male" ? "Dakshina Anga · Male Meridian" : "Dakshina / Vama Anga (Male: Right · Female: Left)"})</div>
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Pillar III: Sacred Thread Architecture", 12)}
</section>

<!-- PAGE 13: PILLAR III — THE SEEKER'S SACRED THREAD CONSECRATION -->
<section class="page">
  ${headerRail("PILLAR III: THREAD CONSECRATION PROTOCOL")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Sacred Thread Consecration &amp; Mantra</h2>
    <p class="body-text" style="margin-bottom:10px;">
      For ${subjectName} (${lagnaRashi} Lagna · ${activeDasha}-${activeAntar}), consecrating the thread with Vedic sankalpa transforms it into an active ${lagnaLord} protective seal.
    </p>

    <!-- Consecration Steps -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ STEP-BY-STEP CONSECRATION RITUAL (रक्षा बंधन विधान)
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.8px;margin-top:6px;">
        <div>
          <strong style="color:var(--emerald-bright);">1. Optimal Muhurat:</strong> Perform on a <strong>Tuesday or Sunday morning</strong> during the auspicious <em>Abhijeet Muhurat</em> (approx. 11:45 AM &ndash; 12:35 PM) or during sunrise hora.
        </div>
        <div>
          <strong style="color:var(--emerald-bright);">2. Pre-Purification:</strong> Light a cow ghee lamp facing East. Touch the thread to an image of Lord Vishnu, Shiva, or Hanuman.
        </div>
        <div>
          <strong style="color:var(--emerald-bright);">3. Tying Tension:</strong> Tie with comfortable snugness on the ${latGender.wrist.toLowerCase()} (holding a fist while tying). Do not tie too tight to impede capillary circulation.
        </div>
      </div>
    </div>

    <!-- The Classical Shloka -->
    <div class="mantra-block" style="margin-bottom:12px;">
      <div class="kicker" style="color:var(--gold-bright);margin-bottom:4px;">THE IMMUTABLE VEDIC RAKSHA MANTRA</div>
      <div class="mantra-devanagari devanagari-safe">
        येन बद्धो बली राजा दानवेन्द्रो महाबलः ।<br/>
        तेन त्वामनुबध्नामि रक्षे मा चल मा चल ॥
      </div>
      <div class="mantra-iast">
        Yena Baddho Balī Rājā Dānavendro Mahābalaḥ ।<br/>
        Tena Tvāmanubadhnāmi Rakṣe Mā Cala Mā Cala ॥
      </div>
      <p style="font-size:11px;color:var(--ivory-dim);margin-top:6px;line-height:1.45;">
        <em>Meaning for ${subjectName}'s ${lagnaRashi} Protection: "By the sovereign bond with which King Bali was sealed, I consecrate this ${latGender.wrist.toLowerCase()} raksha under ${lagnaLord} grace &mdash; may this shield never waver!"</em>
      </p>
    </div>

    <!-- 21-Day Ecological Disposal -->
    <div class="luxury-card" style="background:var(--surface-elevated);border-left:3px solid var(--gold);">
      <div class="kicker" style="color:var(--gold-bright);margin-bottom:3px;">THE 21-DAY REPLACEMENT &amp; ECO-DISPOSAL CODE</div>
      <p class="body-text" style="font-size:11.5px;">
        Replace ${subjectName}'s cotton raksha thread every <strong>21 to 28 days</strong> once frayed by untying it gently without steel scissors and immersing it in flowing water or beneath a sacred Tulsi or Peepal tree before consecrating a new ${lagnaLord}-aligned strand.
      </p>
    </div>
  </div>
  ${footerRail("Pillar III: Sacred Thread Consecration", 13)}
</section>

<!-- PAGE 14: PILLAR IV — ASTRO-TATTOO: TALISMANIC SKIN GEOMETRY -->
<section class="page">
  ${headerRail("PILLAR IV: ASTRO-TATTOO & TALISMANIC INK")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Astro-Tattoo: Sacred Skin Geometry</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Calibrated to ${subjectName}'s ${lagnaRashi} Ascendant (${activeDasha} cycle), Astro-Tattooing anchors benefic house geometry using <strong>Krishnamurti Paddhati (KP)</strong> &amp; <strong>Nadi</strong> rules.
    </p>

    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:12px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ KP ASTROLOGICAL HOUSE MULTIPLICATION &amp; NEGATION DYNAMICS
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        In KP astrology, every life goal is governed by a precise combination of houses:
      </p>
      <div class="grid-2" style="font-size:11px;margin-top:6px;gap:8px;">
        <div style="background:var(--surface-elevated);padding:6px 8px;border-radius:4px;">
          <strong style="color:var(--emerald-bright);">Wealth &amp; Liquid Accumulation:</strong> Houses 2, 6, 11 (2nd = bank balance, 6th = commercial recovery, 11th = realized profits).
        </div>
        <div style="background:var(--surface-elevated);padding:6px 8px;border-radius:4px;">
          <strong style="color:var(--sapphire-bright);">Career Power &amp; Authority:</strong> Houses 10, 11, 6 (10th = governance &amp; status, 11th = fulfillment).
        </div>
        <div style="background:var(--surface-elevated);padding:6px 8px;border-radius:4px;">
          <strong style="color:var(--gold-bright);">Health Defense (Disease Negation):</strong> House 5 (5th house is 12th from 6th, strictly terminating illness).
        </div>
        <div style="background:var(--surface-elevated);padding:6px 8px;border-radius:4px;">
          <strong style="color:var(--ruby-bright);">Dangerous Negations to Avoid:</strong> Never activate 12th house (isolation) or 8th house (scandal) on bodily skin.
        </div>
      </div>
    </div>

    <!-- Golden Rules -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ THE THREE SACRED RULES OF BIOMETRIC SKIN INK
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.5px;margin-top:4px;">
        <div>
          <strong style="color:var(--gold);">Rule 1 (${resolvedGender === "female" ? "Female Left Lateralization" : resolvedGender === "male" ? "Male Right Lateralization" : "Polarity-Matched Meridian Lateralization"}):</strong> ${resolvedGender ? `For ${resolvedGender} natives, planetary` : "Planetary"} sigils must be inscribed exclusively on the <strong>${latGender.side} of the Body</strong> (${latGender.side.toLowerCase()} arm, ${latGender.side.toLowerCase()} shoulder, ${latGender.side.toLowerCase()} calf). This channels ${latGender.channel}.
        </div>
        <div>
          <strong style="color:var(--gold);">Rule 2 (No Sacred Deities Below Waist):</strong> Never inscribe images of Gods, Om, or sacred Devanagari mantras below the navel or on the feet. Geometric yantras and planetary glyphs are strictly upper-body only.
        </div>
        <div>
          <strong style="color:var(--gold);">Rule 3 (Zero Domestic Rebound):</strong> Unlike physical vastu corrections that impact all household members, skin talismanic geometry impacts <em>only</em> the native whose dermal layer carries the ink.
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Pillar IV: Astro-Tattoo Principles", 14)}
</section>

<!-- PAGE 15: PILLAR IV — THE SEEKER'S OPTIMAL ASTRO-TATTOO COORDINATES -->
<section class="page">
  ${headerRail("PILLAR IV: SEEKER TATTOO SPECIFICATIONS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Seeker Talismanic Skin Coordinates</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Computational recommendation tailored specifically for ${subjectName}'s chart to unlock sovereign intellectual leverage, authority, and compounding vitality.
    </p>

    <div class="luxury-card" style="border:1.5px solid var(--emerald);margin-bottom:12px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ PRESCRIBED SIGIL: SACRED ${lagnaLord.toUpperCase()} YANTRA &middot; HARMONIC SYMBOL
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        <strong>Activating Energy:</strong> ${lagnaLord} &mdash; Sovereign Lord of ${lagnaRashi} Lagna. Primary life force anchor and vitality driver.
      </p>
      <div class="grid-2" style="font-size:11.5px;margin-top:8px;row-gap:6px;">
        <div>
          <span class="kicker">Anatomical Placement:</span>
          <div style="color:var(--gold-bright);font-weight:700;">${latGender.side} Upper Arm or Inner Forearm</div>
        </div>
        <div>
          <span class="kicker">Governing Zodiac Zone:</span>
          <div style="color:var(--ivory);">${lagnaRashi} / ${SIGN_NAMES[((lagnaNum + 9) % 12)]} (Executive Axis)</div>
        </div>
        <div>
          <span class="kicker">Ink Color Palette:</span>
          <div style="color:var(--emerald-bright);font-weight:600;">Turquoise / Emerald Green or Deep Charcoal</div>
        </div>
        <div>
          <span class="kicker">Optimal Size:</span>
          <div style="color:var(--ivory);">1.5 to 2.5 inches (Geometric / Minimalist)</div>
        </div>
      </div>
    </div>

    <!-- Sigil Details -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ SYMBOLIC GEOMETRY SPECIFICATION
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        The design features clean geometric harmony (an upward equilateral triangle intersected by a sovereign vertical axis) representing mental agility, strategic discernment, and commercial precision.
      </p>
      <div style="font-size:11px;color:var(--gold);margin-top:6px;">
        ✦ <strong>Temporary Alternative:</strong> If permanent ink is not preferred, use a skin-safe natural herbal marker or natural henna to draw a 5mm micro-symbol on the ${latGender.side.toLowerCase()} inner forearm on auspicious mornings during high-stakes initiatives.
      </div>
    </div>

    <div class="luxury-card" style="background:var(--surface-elevated);border-left:3px solid var(--emerald-bright);">
      <span class="kicker" style="color:var(--emerald-bright);">Dermal Activation Mechanism:</span>
      <p style="font-size:11.2px;color:var(--ivory-dim);margin-top:2px;">
        Inscribing consecrated geometry on the ${latGender.side.toLowerCase()} arm continuously reinforces the executive status vector, transforming communication from casual conversation into authoritative executive mandate.
      </p>
    </div>
  </div>
  ${footerRail("Pillar IV: Seeker Tattoo Specifications", 15)}
</section>

<!-- PAGE 16: PILLAR V — CLASSICAL LAL KITAB RIN SIDDHANT -->
<section class="page">
  ${headerRail("PILLAR V: LAL KITAB RIN SIDDHANT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Lal Kitab Rin Siddhant (ऋण सिद्धांत)</h2>
    <p class="body-text" style="margin-bottom:10px;">
      For ${subjectName}'s ${lagnaRashi} chart (${activeDasha} Dasha), the 1952 treatise <em>Lal Kitab</em> maps Pitridosh and Karmic Rins as actionable behavioral debts rather than fatalistic curses.
    </p>

    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:12px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ THE 9 ANCESTRAL DEBTS OF LAL KITAB (${lagnaRashi.toUpperCase()} OVERVIEW)
      </div>
      <p class="body-text" style="font-size:11.5px;margin-top:3px;">
        Audit ${subjectName}'s lineage obligations across 1. <strong>Pitra Rin (Jupiter · ${chart.planets?.["Jupiter"]?.house || 9}th H)</strong>, 2. <strong>Matra Rin (Moon · ${chart.planets?.["Moon"]?.sign || moonRashi})</strong>, 3. <strong>Stri Rin (Venus)</strong>, 4. <strong>Bhrata Rin (Mars)</strong>, 5. <strong>Swa Rin (Sun)</strong>, 6. <strong>Zalimyana Rin (Saturn)</strong>, 7. <strong>Kudrati Rin (Rahu · ${chart.planets?.["Rahu"]?.house || 1}th H)</strong>, 8. <strong>Dharmik Rin (Ketu · ${chart.planets?.["Ketu"]?.house || 7}th H)</strong>, and 9. <strong>Dushman Rin (Mercury)</strong> through ethical conduct, staff fairness, and ancestral reverence.
      </p>
    </div>

    <!-- Diagnostic Scan -->
    <div class="luxury-card">
      <div class="card-title" style="color:var(--ruby-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ ACTIVE LINEAGE KARMIC AUDIT FOR ${subjectName.toUpperCase()}
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.5px;margin-top:6px;">
        <div>
          <strong style="color:var(--gold);">1. Rahu in ${ordinal(chart.planets?.["Rahu"]?.house || 2)} House (Kudrati / Ancestral Lineage Factor):</strong> Rahu's placement indicates an area requiring strict ethical speech, conscious budgeting, and clear commitments to prevent expenditure leaks.
        </div>
        <div>
          <strong style="color:var(--gold);">2. Ketu in ${ordinal(chart.planets?.["Ketu"]?.house || 8)} House (Dharmik Balance):</strong> Ketu's house highlights deep intuitive reserves. Harmonized through canine seva, spiritual grounding, and regular meditation.
        </div>
        <div>
          <strong style="color:var(--gold);">3. Mars in ${ordinal(chart.planets?.["Mars"]?.house || 12)} House (Metabolic &amp; Vital Energy):</strong> Supported by mindful hydration, avoidance of emotional impatience, and physical fitness discipline.
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Pillar V: Lal Kitab Rin Siddhant", 16)}
</section>

<!-- PAGE 17: PILLAR V — LAL KITAB DEBT NEUTRALIZATION UPAYAS -->
<section class="page">
  ${headerRail("PILLAR V: ZERO-COST LAL KITAB UPAYAS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Zero-Cost Lal Kitab Neutralization Upayas</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Lal Kitab upayas are renowned worldwide for their zero-cost, behavioral simplicity. They require no expensive rituals or priests; they rely strictly on ethical actions, natural elements, and animal compassion.
    </p>

    <!-- Upaya 1: Solid Silver Ball -->
    <div class="luxury-card" style="border:1.5px solid var(--sapphire);margin-bottom:10px;">
      <div class="card-title" style="color:var(--sapphire-bright);font-size:12px;font-family:'Cinzel',serif;">
        1. RAHU IN ${ordinal(rahuHouse).toUpperCase()} HOUSE (${rahuSign.toUpperCase()}): THE SOLID SILVER BALL ANCHOR (ठोस चांदी की गोली)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        In Lal Kitab, Rahu in your ${ordinal(rahuHouse)} house (${rahuSign}) amplifies sensory restlessness and unbudgeted desires.
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:6px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Prescription:</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          Procure a small <strong>Solid Pure Silver Ball (ठोस चांदी की गोली &mdash; without any hole)</strong> weighing between 4 and 10 grams. Keep this ball continuously in your primary wallet or pocket.
        </p>
        <p style="color:var(--ivory-dim);margin-top:4px;">
          <strong>Shastric Mechanism:</strong> Silver represents the pure, pacifying energy of the Moon. Keeping solid silver calms Rahu's ${ordinal(rahuHouse)}-house volatility and protects steady liquidity.
        </p>
      </div>
    </div>

    <!-- Upaya 2: Street Dog Seva -->
    <div class="luxury-card" style="border:1.5px solid var(--gold);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        2. KETU IN ${ordinal(ketuHouse).toUpperCase()} HOUSE (${ketuSign.toUpperCase()}): STRAY DOG SWEET ROTI SEVA (श्वान सेवा)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        In Lal Kitab, dogs represent <strong>Ketu</strong>. When Ketu sits in your ${ordinal(ketuHouse)} house (${ketuSign}), sudden detours or restless transitions can arise.
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:6px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Prescription:</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          For ${subjectName} (${lagnaRashi} Lagna · Ketu in House ${ketuHouse}), feed 2 whole-wheat sweetened rotis with a drop of mustard oil to stray dogs on Wednesdays or Saturdays.
        </p>
        <p style="color:var(--ivory-dim);margin-top:4px;">
          <strong>Shastric Mechanism:</strong> Calms Ketu's ${ketuSign} resonance in the ${ordinal(ketuHouse)} house and eases sudden ${activeAntar}-cycle roadblocks.
        </p>
      </div>
    </div>

    <!-- Upaya 3: Temple Lemon Seva -->
    <div class="luxury-card" style="background:var(--surface-elevated);">
      <strong style="color:var(--emerald-bright);font-size:11px;text-transform:uppercase;">3. Yellow Lemon Temple Offering (Zero Cost):</strong>
      <p style="font-size:11.2px;color:var(--ivory-dim);margin-top:2px;">
        Across 3 Thursdays during ${activeDasha} Dasha, silently offer 4 fresh yellow lemons in a temple to clear ${rahuSign} Rahu (${ordinal(rahuHouse)} house) friction.
      </p>
    </div>
  </div>
  ${footerRail("Pillar V: Lal Kitab Upayas", 17)}
</section>

<!-- PAGE 18: PILLAR V — LAL KITAB NEVER-DONATE RULES & HOME OMENS -->
<section class="page">
  ${headerRail("PILLAR V: NEVER-DONATE RULES & OMENS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Lal Kitab "Never-Donate" Rules &amp; Omens</h2>
    <p class="body-text" style="margin-bottom:10px;">
      In Lal Kitab Siddhant for ${withArticle(lagnaRashi)} native, <strong>withhold donating strong benefic (${lagnaLord}) items</strong> while selectively donating afflicted house items.
    </p>

    <!-- Never Donate Box -->
    <div class="prohibition-box" style="margin-bottom:12px;">
      <div style="font-family:'Cinzel',serif;font-size:12px;font-weight:700;color:var(--ruby-bright);margin-bottom:6px;">
        ✦ STRICT "NEVER-DONATE" PROTOCOL FOR ${subjectName.toUpperCase()} (दान निषेध)
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.5px;">
        <div>
          <strong style="color:var(--ruby-bright);">1. NEVER DONATE ITEMS OF YOUR LAGNA LORD (${lagnaLord.toUpperCase()}) AS SACRIFICIAL CHARITY:</strong> Donating items of your primary functional benefic dissipates your own vitality and intellectual leverage. Honor your Lagna lord through conscious service and respect instead.
        </div>
        <div>
          <strong style="color:var(--ruby-bright);">2. NEVER DONATE MUSTARD OIL ON YOUR DOORSTEP ON SATURDAY:</strong> Giving mustard oil to wandering beggars at your main threshold invites Saturnian debt inside. Always make Saturnian donations outside, at a Shani temple or community kitchen.
        </div>
        <div>
          <strong style="color:var(--ruby-bright);">3. NEVER ACCEPT FREE ELECTRONICS OR AMULETS FROM STRANGERS:</strong> Accepting free unearned gadgets or talismans absorbs the giver's negative Rahu karma directly into your ${ordinal(rahuHouse)} house.
        </div>
      </div>
    </div>

    <!-- Home Omens Scan -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ HOUSEHOLD OMENS &amp; ARCHITECTURAL CORRECTIONS (मकान की निशानियां)
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.5px;margin-top:6px;">
        <div>
          <strong style="color:var(--gold);">1. North-West Clutter:</strong> If electrical wiring or broken electronics accumulate in the North-West zone of your residence, Rahu's ${ordinal(rahuHouse)}-house volatility spikes. Keep this sector immaculate.
        </div>
        <div>
          <strong style="color:var(--gold);">2. South-West Floor Dampness:</strong> Ensure the South-West master bedroom or storage area has zero plumbing leaks. Dampness here triggers ${ordinal(ketuHouse)}-house Ketu restlessness.
        </div>
        <div>
          <strong style="color:var(--gold);">3. Kitchen Tawa Hygiene:</strong> Never leave the flat iron pan (Tawa) unwashed overnight. Once cooled, clean it immediately and store it concealed from direct view.
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Pillar V: Never-Donate Rules & Omens", 18)}
</section>

<!-- PAGE 19: PILLAR V — TRANSIT NAKSHATRA & SHIVLING ABHISHEKA PROTOCOL -->
<section class="page">
  ${headerRail("PILLAR V: SHIVLING ABHISHEKA & TRANSITS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Shivling Abhisheka &amp; Tak Yog Mitigation</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Under classical Nakshatra Gochar, your active Mahadasha lord <strong>${activeDasha}</strong> and Antardasha lord <strong>${activeAntar}</strong> govern your current remedial cycle. Targeted Shivling Abhisheka cools planetary friction and harmonizes your ${ordinal(moonHouse)}-house Moon (${moonRashi}).
    </p>

    <!-- Shivling Abhisheka Box -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ THE SACRED SHIVLING WATER &amp; HERBAL ABHISHEKA PROTOCOL
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Lord Shiva is the supreme master of time (<em>Mahakala</em>) and cosmic poison neutralization (<em>Neelakantha</em>). Performing targeted Abhisheka cools heated astral rays.
      </p>
      <div class="grid-2" style="font-size:11.5px;margin-top:8px;gap:8px;">
        <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;">
          <strong style="color:var(--sapphire-bright);">Monday Morning Abhisheka:</strong>
          <p style="color:var(--ivory-dim);margin-top:2px;">
            Offer cold unboiled cow milk mixed with pure holy water and a pinch of <strong>White Sesame Seeds (सफेद तिल)</strong> over the Shivling while chanting <em>Om Namah Shivaya</em> 11 times. Pacifies ${ordinal(moonHouse)}-house Moon (${moonRashi}).
          </p>
        </div>
        <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;">
          <strong style="color:var(--emerald-bright);">Lagnesh (${lagnaLord}) Day Abhisheka:</strong>
          <p style="color:var(--ivory-dim);margin-top:2px;">
            Offer pure fresh water with Bilva leaves or Durva over the Shivling on ${gemPrescription.day.split(" ")[0]} morning. Awakens your Lagna lord ${lagnaLord} and dissolves commercial friction.
          </p>
        </div>
      </div>
    </div>

    <!-- Tara Chakra Analysis -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ NAVTARA RESILIENCE MAPPING
      </div>
      <p class="body-text" style="font-size:11.5px;margin-top:4px;">
        Anchored to your natal Moon Nakshatra (<strong>${moonNakshatra}</strong>), your active ${activeDasha} transit operates through <strong>${transitRemedy?.taraName || "Sadhana Tara"}</strong>. Pairing regular Shivling Abhisheka with your ${lagnaLord} Lagnesh discipline bridges any transit turbulence smoothly.
      </p>
    </div>

    <div class="mantra-block">
      <div class="kicker" style="color:var(--emerald-bright);margin-bottom:3px;">TAK YOG NEUTRALIZATION DHYANA MANTRA</div>
      <div class="mantra-devanagari">ॐ नमः शिवाय शुभं शुभं कुरू कुरू शिवाय नमः ॐ ॥</div>
      <div class="mantra-iast">Oṁ Namaḥ Śivāya Śubhaṁ Śubhaṁ Kuru Kuru Śivāya Namaḥ Oṁ ॥</div>
    </div>
  </div>
  ${footerRail("Pillar V: Shivling Abhisheka & Transits", 19)}
</section>

<!-- PAGE 20: THE 12-MONTH BIO-ENERGETIC DEFENSE CALENDAR -->
<section class="page">
  ${headerRail("12-MONTH BIO-ENERGETIC RADAR")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">12-Month Bio-Energetic Defense Calendar</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Quarterly remedial calibrations aligning your physical biology with planetary transits from ${bvRangeFull}.
    </p>

    ${bvQuartersHtml}
  </div>
  ${footerRail("12-Month Bio-Energetic Defense Calendar", 20)}
</section>

<!-- PAGE 21: DAILY BIO-VEDIC MORNING & NIGHT ARMOR ROUTINE -->
<section class="page">
  ${headerRail("DAILY BIO-VEDIC ARMOR ROUTINE")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Daily Bio-Vedic Armor Routines</h2>
    <p class="body-text" style="margin-bottom:10px;">
      High-performance spiritual habits structured into an 8-minute daily routine to keep your bio-magnetic field impervious to psychic and planetary static.
    </p>

    <!-- Morning Routine -->
    <div class="luxury-card" style="border:1.5px solid var(--emerald);margin-bottom:12px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ THE 5-MINUTE MORNING VITALITY SHIELD (प्रातः काल सुरक्षा विधान)
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.8px;margin-top:6px;">
        <div>
          <strong style="color:var(--gold);">1. Kara Darshanam (30 Seconds):</strong> Immediately upon waking, before touching feet to the floor, open your palms together and recite: <em>"Karagre Vasate Lakshmi, Karamadhye Saraswati..."</em> Look into your palms to awaken conscious self-agency.
        </div>
        <div>
          <strong style="color:var(--gold);">2. Clean Cold Eye Rinse (1 Minute):</strong> Splash cold water onto your eyes while holding a sip of fresh water in your mouth. Discharges excess cranial heat and sharpens ocular nerves.
        </div>
        <div>
          <strong style="color:var(--gold);">3. Navel Desi Ghee Seal (1 Minute):</strong> Post-shower, apply 2 drops of pure A2 cow desi ghee in a 2-inch clockwise circle around the navel. Seals the gut-brain axis.
        </div>
        <div>
          <strong style="color:var(--gold);">4. Surya Dhyana &amp; Arghya (2.5 Minutes):</strong> Face East during sunrise, offer clean water from a copper vessel, and recite the Gayatri or your Lagnesh (${lagnaLord}) mantra 11 times.
        </div>
      </div>
    </div>

    <!-- Evening Routine -->
    <div class="luxury-card" style="border:1.5px solid var(--sapphire);">
      <div class="card-title" style="color:var(--sapphire-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ THE 3-MINUTE NOCTURNAL SHIELD (सायं काल रक्षा विधान)
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.8px;margin-top:6px;">
        <div>
          <strong style="color:var(--gold);">1. Warm Salt Foot Wash (1.5 Minutes):</strong> Wash feet with warm water infused with a pinch of sea salt. Discharges static electromagnetic charges accumulated from laptop screens and mobile phones.
        </div>
        <div>
          <strong style="color:var(--gold);">2. North-East Ghee Lamp (1 Minute):</strong> Light a single small cow ghee diya or incense stick in the North-East zone of your home to neutralize household astral discord.
        </div>
        <div>
          <strong style="color:var(--gold);">3. Maha Mrityunjaya Japa (30 Seconds):</strong> Recite the Maha Mrityunjaya Mantra 3 times before lying down. Guarantees profound regenerative sleep and wards off nocturnal anxiety.
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Daily Bio-Vedic Armor Routine", 21)}
</section>

<!-- PAGE 22: SACRED STOTRAM & PROTECTION KAVACH VAULT -->
<section class="page">
  ${headerRail("SACRED STOTRAM & KAVACH VAULT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Sacred Stotram &amp; Kavach Vault</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Vedic sound codes (Mantra Kavachas) that create an acoustic electromagnetic barrier around the physical and subtle body.
    </p>

    <!-- Lagnesh Kavacham -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        1. ${lagnaLord.toUpperCase()} LAGNESH PROTECTION KAVACHAM (${lagnaRashi.toUpperCase()} SHIELD)
      </div>
      <div class="mantra-block">
        <div class="mantra-devanagari devanagari-safe">
          ${gemPrescription.mantra}
        </div>
        <div class="mantra-iast">
          Recite 108 times on ${gemPrescription.day} for ${lagnaLord} Lagnesh fortification.
        </div>
      </div>
      <p class="body-text" style="font-size:11.2px;">
        Recited to shield logical intellect, clarity of speech, executive stamina, and nervous system vitality for your ${lagnaRashi} Lagna.
      </p>
    </div>

    <!-- Dasharatha Shani Stotram -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--sapphire-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        2. DASHARATHA KRITA SHANI STOTRAM (KING DASHARATHA'S HYMN)
      </div>
      <div class="mantra-block">
        <div class="mantra-devanagari">
          नमः कृष्णाय नीलाय शितिकण्ठनिभाय च ।<br/>
          नमः कालाग्निरूपाय कृतान्ताय च वै नमः ॥
        </div>
        <div class="mantra-iast">
          Namaḥ Kṛṣṇāya Nīlāya Śitikaṇṭhanibhāya Ca ।<br/>
          Namaḥ Kālāgnirūpāya Kṛtāntāya Ca Vai Namaḥ ॥
        </div>
      </div>
      <p class="body-text" style="font-size:11.2px;">
        The supreme hymn revealed to King Dasharatha. Harmonizes Saturn's placement in your ${ordinal(chart.planets?.["Saturn"]?.house || 7)} house and completely eliminates depression and unearned setbacks.
      </p>
    </div>

    <!-- Maha Mrityunjaya -->
    <div class="luxury-card">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        3. MAHA MRITYUNJAYA MANTRA (SUPREME VICTORY OVER MORTALITY)
      </div>
      <div class="mantra-block">
        <div class="mantra-devanagari">
          ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम् ।<br/>
          उर्वारुकमिव बन्धनान्मृत्योर्मुक्षीय मामृतात् ॥
        </div>
        <div class="mantra-iast">
          Oṁ Tryambakaṁ Yajāmahe Sugandhiṁ Puṣṭivardhanam ।<br/>
          Urvārukamiva Bandhanān Mṛtyormukṣīya Māmṛtāt ॥
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Sacred Stotram & Protection Kavach Vault", 22)}
</section>

<!-- PAGE 23: 1-PAGE CONSOLIDATED EXECUTIVE ACTION CHEAT SHEET -->
<section class="page">
  ${headerRail("EXECUTIVE ACTION CHEAT SHEET")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Executive Action Cheat Sheet</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Screenshot-worthy 1-page executive summary of your core bio-catalysts, prohibited items, and daily routines.
    </p>

    <!-- Consolidated 1-Page Action Cheat Sheet -->
    <div class="luxury-card" style="border:2px solid var(--border-gold-strong);background:var(--surface-elevated);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ SOVEREIGN BIO-VEDIC ARMOR MATRIX · ${subjectName.toUpperCase()}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:11.2px;margin-top:6px;">
        <div>
          <span class="kicker">PRIMARY BIO-WEARABLE</span>
          <div style="color:var(--emerald-bright);font-weight:700;">${gemPrescription.primaryGem} (${gemPrescription.metal} · ${gemPrescription.finger})</div>
        </div>
        <div>
          <span class="kicker">SECONDARY BIO-SHIELD</span>
          <div style="color:${sec1Contraindicated && sec2Contraindicated ? "#FBBF24" : "var(--sapphire-bright)"};font-weight:700;">${sec1Contraindicated && sec2Contraindicated ? `${secLord1} &amp; ${secLord2} Mantra / Dana (Gems Contraindicated)` : !sec1Contraindicated ? `${secGem1.gem} (${secLord1} · ${secGem1.metal})` : `${secGem2.gem} (${secLord2} · ${secGem2.metal})`}</div>
        </div>
        <div>
          <span class="kicker">STRICTLY PROHIBITED GEMS</span>
          <div style="color:var(--ruby-bright);font-weight:700;">${(gemPrescription.prohibitedGems || []).join(", ")}</div>
        </div>
        <div>
          <span class="kicker">RUDRAKSHA PAIRING</span>
          <div style="color:var(--ivory);font-weight:600;">${rud1.mukhi} (${rud1.deity}) + ${rud2.mukhi} (${rud2.deity})</div>
        </div>
        <div>
          <span class="kicker">CORE DOT THERAPY PROTOCOL</span>
          <div style="color:var(--emerald-bright);font-weight:700;">2-Inch Navel Circle (Pure Cow Desi Ghee)</div>
        </div>
        <div>
          <span class="kicker">GROUNDING REFLEX DOT</span>
          <div style="color:var(--ivory);font-weight:600;">Micro-Kajal dot on ${latGender.side} Knee on Saturdays</div>
        </div>
        <div>
          <span class="kicker">SACRED WRIST THREAD</span>
          <div style="color:var(--gold-bright);font-weight:700;">Red &amp; Yellow Raw Cotton (7 wraps · ${latGender.wrist})</div>
        </div>
        <div>
          <span class="kicker">LAL KITAB RAHU ANCHOR</span>
          <div style="color:var(--ivory);font-weight:600;">Solid Pure Silver Ball in wallet / pocket</div>
        </div>
        <div>
          <span class="kicker">LAL KITAB KETU SEVA</span>
          <div style="color:var(--ivory);font-weight:600;">Feed sweet roasted rotis to stray dogs weekly</div>
        </div>
        <div>
          <span class="kicker">SHIVLING ABHISHEKA</span>
          <div style="color:var(--ivory);font-weight:600;">Pure water / milk offering with conscious mantra japa</div>
        </div>
      </div>
    </div>

    <!-- Quick Weekly Checklist -->
    <div class="luxury-card">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ WEEKLY DISCIPLINE CHECKLIST
      </div>
      <div class="grid-3" style="font-size:11px;margin-top:6px;gap:8px;">
        <div style="background:var(--surface);padding:8px;border-radius:4px;border-left:2px solid var(--emerald);">
          <strong style="color:var(--emerald-bright);">Weekly Benefic Seva:</strong> Honor the day of ${lagnaLord}, chant ruling mantra 108&times;, practice satvik compassion.
        </div>
        <div style="background:var(--surface);padding:8px;border-radius:4px;border-left:2px solid var(--sapphire);">
          <strong style="color:var(--sapphire-bright);">Saturday (Shani):</strong> Apply ${latGender.side.toLowerCase()} knee kajal dot, feed stray dogs sweet rotis, avoid mustard oil on doorstep.
        </div>
        <div style="background:var(--surface);padding:8px;border-radius:4px;border-left:2px solid var(--gold);">
          <strong style="color:var(--gold-bright);">Sunday / Tuesday:</strong> Consecrate or check wrist thread tension during Abhijeet Muhurat.
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Executive Action Cheat Sheet", 23)}
</section>

<!-- PAGE 24: SHASTRA CERTIFICATION & AUTHENTICITY SEAL -->
<section class="page">
  ${headerRail("SHASTRA CERTIFICATION & AUTHENTICITY SEAL")}
  <div style="display:flex;flex-direction:column;justify-content:center;align-items:center;height:100%;text-align:center;">
    <div class="decorative-frame" style="max-width:540px;width:100%;padding:25px 22px;">
      <div style="font-family:'Cinzel',serif;font-size:10px;letter-spacing:0.25em;color:var(--gold-bright);margin-bottom:8px;">
        ✦ ASTROLIFE SACRED SHASTRA CERTIFICATION ✦
      </div>
      <h2 class="display-l" style="font-size:18px;margin-bottom:10px;">
        Certificate of Astrological Authenticity
      </h2>
      <p class="body-text" style="text-align:center;font-size:11.5px;margin-bottom:16px;">
        This 24-page Bio-Vedic Protection &amp; Sacred Remedy Vault dossier is computed deterministically under classical Parashari principles, Lal Kitab 1952 treatises, and Swiss Ephemeris astronomical algorithms.
      </p>

      <div style="border-top:1px solid var(--border-gold);border-bottom:1px solid var(--border-gold);padding:12px 0;margin-bottom:16px;">
        <div style="font-size:11px;color:var(--gold-bright);letter-spacing:0.1em;text-transform:uppercase;">
          VERIFIED IMMUTABLE SHASTRA RECORD &middot; CERTIFICATE ID: ${paymentId}
        </div>
        <div style="font-size:10px;color:var(--ivory-dim);margin-top:4px;">
          Certified for: ${subjectName} &nbsp;&middot;&nbsp; Archive Ref: ${orderId} &nbsp;&middot;&nbsp; www.astrolife.io
        </div>
      </div>

      <div class="grid-2" style="font-size:10.5px;text-align:left;gap:12px;">
        <div>
          <span class="kicker">ASTRONOMICAL ENGINE</span>
          <div style="color:var(--ivory);font-weight:600;">Swiss Ephemeris DE431</div>
        </div>
        <div>
          <span class="kicker">ALGORITHMIC GOVERNANCE</span>
          <div style="color:var(--ivory);font-weight:600;">AstroLife Sovereign Shastra Council</div>
        </div>
        <div>
          <span class="kicker">COORDINATE PRECISION</span>
          <div style="color:var(--ivory);font-weight:600;">0.01° Arc-Minute Resolution</div>
        </div>
        <div>
          <span class="kicker">HASH VERIFICATION</span>
          <div style="color:var(--ivory);font-weight:600;">SHA-256 IMMUTABLE STAMP</div>
        </div>
      </div>

      <div style="margin-top:20px;font-family:'Cinzel',serif;font-size:9.5px;letter-spacing:0.15em;color:var(--gold-bright);">
        ✦ SACRED SHASTRA HERITAGE &middot; TIME-TESTED VEDIC WISDOM ✦
      </div>
    </div>
  </div>
  ${footerRail("Certified Shastra Archive", 24)}
</section>

</body>
</html>`;
}
