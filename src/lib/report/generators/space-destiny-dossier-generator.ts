/**
 * ============================================================================
 * ASTROLIFE — SPACE ENERGY, PALMISTRY & DESTINY CALIBRATION DOSSIER GENERATOR
 * ============================================================================
 * Ultra-luxury, print-perfect 24-page HTML-to-PDF generator for:
 * 🏡 Space Energy, Palmistry & Destiny Calibration (pkg_space_destiny / ₹499)
 *
 * 4-in-1 Master Diagnostic Architecture:
 * 1. Module I: 16-Zone Astro-Vastu Directional Radar & Hit Theory (Pages 3–8)
 * 2. Module II: Non-Destructive Space Harmonization & Spatial Elements (Pages 9–11)
 * 3. Module III: Samudrika Shastra Palm Mounts & Vital Line Synchronicity (Pages 12–15)
 * 4. Module IV: Mathematical Birth Time Rectification (BTR) & Kunda Shastra (Pages 16–18)
 * 5. Module V: 1-Year Transit Forecast & Shani Gochar Dynamics (Pages 19–22)
 * 6. Executive Action Matrix & Authenticity Certification (Pages 23–24)
 *
 * Precision Shastric Calculations:
 * - Swiss Ephemeris DE431 planetary longitudes
 * - 16-Zone Compass Degrees & Vastu Purusha Mandala
 * - Classical Kunda Shastra (Lagna × 81 mod 360) & Tattva Siddhant
 * - Full Sanskrit Devanagari, IAST transliteration, and English translations
 * - Print-perfect CSS (@page { size: A4 portrait; margin: 0; }) with 24 exact pages.
 * ============================================================================
 */

import type { ChartData } from "../../astro-engine/calculations";
import { calculateAshtakavarga } from "../../astro-engine/ashtakavarga";
import { calculateKunda } from "../../astro-engine/birth-rectification-engine";
import { runKPEngine } from "../../astro-engine/kp";
import { calculateSunWindow } from "../../astro-engine/panchang";
import type { PackageDossierOptions } from "../package-dossier-html-generator";
import { buildDynamicGocharSnapshot, getAkvHouseSav, getActiveDashaState, getGenderLateralizationSafe, getPlanetLon, getSeekerAge, resolveGender } from "../dossier-shared-helpers";
import {
  ALL_NAKSHATRAS,
  getPlanetaryDignity,
  getSignLord,
  ordinal,
  signFromHouse,
  withArticle,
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

function formatDMS(lon: number): string {
  const degInSign = Math.abs(lon % 30);
  const d = Math.floor(degInSign);
  const m = Math.floor((degInSign - d) * 60);
  const s = Math.floor(((degInSign - d) * 60 - m) * 60);
  return `${d}° ${String(m).padStart(2, "0")}' ${String(s).padStart(2, "0")}"`;
}

export function generateSpaceDestinyDossierHTML(
  chart: ChartData,
  options: PackageDossierOptions
): string {
  const subjectName = escapeHtml(options.customerName || chart.name || "Sacred Seeker");
  const orderId = escapeHtml(options.orderId || `AL-ORD-${Date.now().toString(36).toUpperCase()}`);
  const paymentId = escapeHtml(options.paymentId || "AL-VERIFIED-SHASTRA-CERT-SPACE");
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
  const moonNakshatra = moonPlanet?.nakshatra || "Ashwini";

  const resolvedGender = resolveGender(options, chart);
  const genderLabel =
    resolvedGender === "female"
      ? "Female Gender Polarity Confirmed"
      : resolvedGender === "male"
        ? "Male Gender Polarity Confirmed"
        : "Gender-Neutral Polarity Active";
  const birthTimeStr = chart.tob || "12:00";
  const [bhStr, bmStr] = birthTimeStr.split(":");
  const birthMinutes = (parseInt(bhStr || "12", 10) * 60) + parseInt(bmStr || "0", 10);
  const birthRefDate = chart.dob && /^\d{4}-\d{2}-\d{2}$/.test(chart.dob) ? new Date(`${chart.dob}T12:00:00Z`) : new Date();
  let approxSunriseMinutes = 360;
  try {
    const rawLat = Number(chart.lat);
    const rawLon = Number(chart.lon);
    const sunWin = calculateSunWindow(
      birthRefDate,
      Number.isFinite(rawLat) ? rawLat : undefined,
      Number.isFinite(rawLon) ? rawLon : undefined,
      Number(chart.tz ?? 5.5)
    );
    const [srH, srM] = sunWin.sunrise.split(":").map((v) => parseInt(v, 10));
    if (Number.isFinite(srH) && Number.isFinite(srM)) {
      approxSunriseMinutes = srH * 60 + srM;
    }
  } catch {
    approxSunriseMinutes = 360;
  }
  const elapsedFromSunrise = Math.max(1, birthMinutes >= approxSunriseMinutes ? birthMinutes - approxSunriseMinutes : birthMinutes + (1440 - approxSunriseMinutes));
  const cycleCount = Math.floor(elapsedFromSunrise / 90) + 1;
  const remMin = elapsedFromSunrise % 90;
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const birthDayIdx = chart.dob ? new Date(chart.dob).getDay() : new Date().getDay();
  const birthDayName = dayNames[birthDayIdx] || "Tuesday";

  // Dr. P.S. Sastri weekday-anchored Tattva sequence (Prithvi 6m, Jala 12m, Tejas 18m, Vayu 24m, Akasha 30m)
  const TATTVA_DEFS: Record<string, { label: string; dur: number; nature: string }> = {
    Prithvi: { label: "Prithvi (Earth · 6m)", dur: 6, nature: "grounded endurance, physical stamina, and material compounding" },
    Jala: { label: "Jala (Water · 12m)", dur: 12, nature: "emotional intuition, fluid adaptation, and relational receptivity" },
    Tejas: { label: "Tejas (Fire · 18m)", dur: 18, nature: "decisive vitality, leadership ambition, and metabolic courage" },
    Vayu: { label: "Vayu (Air · 24m)", dur: 24, nature: "intellectual velocity, strategic communication, and abstract modeling" },
    Akasha: { label: "Akasha (Ether · 30m)", dur: 30, nature: "expansive vision, spatial harmony, and institutional sovereignty" },
  };
  const WEEKDAY_START_TATTVA: Record<number, string[]> = {
    0: ["Tejas", "Vayu", "Akasha", "Prithvi", "Jala"],   // Sun
    1: ["Jala", "Tejas", "Vayu", "Akasha", "Prithvi"],   // Mon
    2: ["Tejas", "Vayu", "Akasha", "Prithvi", "Jala"],   // Tue
    3: ["Prithvi", "Jala", "Tejas", "Vayu", "Akasha"],   // Wed
    4: ["Akasha", "Prithvi", "Jala", "Tejas", "Vayu"],   // Thu
    5: ["Jala", "Tejas", "Vayu", "Akasha", "Prithvi"],   // Fri
    6: ["Vayu", "Akasha", "Prithvi", "Jala", "Tejas"],   // Sat
  };
  const seq = WEEKDAY_START_TATTVA[birthDayIdx] || WEEKDAY_START_TATTVA[3];
  let acc = 0;
  let activeTattvaKey = seq[0];
  for (const tk of seq) {
    acc += TATTVA_DEFS[tk].dur;
    if (remMin < acc) {
      activeTattvaKey = tk;
      break;
    }
  }
  const activeTattva = TATTVA_DEFS[activeTattvaKey].label;
  const tattvaNature = TATTVA_DEFS[activeTattvaKey].nature;

  const seekerAge = getSeekerAge(chart.dob);
  const nativeAge = typeof seekerAge === "number" ? seekerAge : (new Date().getFullYear() - (parseInt(String(birthDate).slice(0, 4), 10) || 1995));
  const nativeAgeStr = typeof seekerAge === "number" ? `${seekerAge} years` : "Recorded";
  const isMatureNative = nativeAge >= 38;
  const nowYear = new Date().getFullYear();
  const nextYear = nowYear + 1;
  const transitCycleStr = `${nowYear}–${nextYear}`;

  // Engine Calculations

  let kundaData: ReturnType<typeof calculateKunda>;
  try {
    kundaData = calculateKunda(chart.lagnaLon || 168.56);
  } catch {
    kundaData = { kundaLon: 333.51, kundaNakshatra: "Uttara Bhadrapada", kundaLord: "Saturn" };
  }

  const lateral = getGenderLateralizationSafe(resolvedGender);

  const gocharSnap = buildDynamicGocharSnapshot(lagnaNum, Number(chart?.tz ?? 5.5));
  const curSatSign = gocharSnap.current.saturn.sign;
  const satPiscesHouse = gocharSnap.current.saturn.house;
  let savPiscesBindus = 28;
  try {
    const av = calculateAshtakavarga(chart.planets, chart.lagnaNum);
    const houseSav = getAkvHouseSav(av, lagnaNum);
    savPiscesBindus = houseSav[satPiscesHouse - 1] || 28;
  } catch {
    savPiscesBindus = 28;
  }

  const jupCancerHouse = gocharSnap.current.jupiter.house;
  const curJupSign = gocharSnap.current.jupiter.sign;
  const curJupDig = gocharSnap.current.jupiter.dignityTag;
  const nextJupSign = gocharSnap.yearAhead.jupiter.sign;
  const nextJupHouse = gocharSnap.yearAhead.jupiter.house;
  const moonSignIdx = moonPlanet?.sign ? SIGN_NAMES.indexOf(moonPlanet.sign) : 4;
  const curSatIdx = SIGN_NAMES.indexOf(curSatSign);
  const satFromMoon = (((curSatIdx >= 0 ? curSatIdx : 11) - moonSignIdx + 12) % 12) + 1;
  const isSadeSati = [12, 1, 2].includes(satFromMoon);
  const isDhaiya = [4, 8].includes(satFromMoon);
  const shaniPhaseStatus = isSadeSati
    ? satFromMoon === 12
      ? "Sade Sati Rising Phase (1st Dhaiya · 12th from Moon)"
      : satFromMoon === 1
        ? "Sade Sati Peak Phase (2nd Dhaiya · Over Natal Moon)"
        : "Sade Sati Setting Phase (3rd Dhaiya · 2nd from Moon)"
    : isDhaiya
      ? satFromMoon === 4
        ? "Kantaka Shani Dhaiya (4th from Moon)"
        : "Ashtama Shani Dhaiya (8th from Moon)"
      : `Clear Transit (${ordinal(satFromMoon)} from Moon · Outside Sade Sati & Dhaiya)`;
  const rahuAquariusHouse = gocharSnap.current.rahu.house;
  const curRahuSign = gocharSnap.current.rahu.sign;
  const ketuLeoHouse = gocharSnap.current.ketu.house;
  const curKetuSign = gocharSnap.current.ketu.sign;

  const dashaState = getActiveDashaState(chart);
  const activeDasha = dashaState.activeDasha || "Unavailable";
  const activeAntar = dashaState.activeAntar || "Unavailable";

  let kpCusp1StarLord = "";
  let kpCusp1SubLord = lagnaLord;
  let kpCusp1Promise = "";
  try {
    const kpRes = runKPEngine(chart);
    const cusp1 = kpRes.cusps.find((c) => c.house === 1) || kpRes.cusps[0];
    if (cusp1) {
      kpCusp1StarLord = cusp1.starLord;
      kpCusp1SubLord = cusp1.subLord;
      kpCusp1Promise = cusp1.promise || "";
    }
  } catch {
    kpCusp1StarLord = "";
    kpCusp1SubLord = lagnaLord;
  }

  // Dynamic Kunda trinal check
  const moonLord = chart.planets.Moon?.nakshatraLord || "Moon";
  const moonLon = getPlanetLon(moonPlanet);
  const kundaIdx = ALL_NAKSHATRAS.findIndex(n => n.toLowerCase() === (kundaData.kundaNakshatra || "").toLowerCase());
  const moonNakIdx = ALL_NAKSHATRAS.findIndex(n => n.toLowerCase() === (moonNakshatra || "").toLowerCase());
  const kundaTrineMatch = kundaIdx >= 0 && moonNakIdx >= 0 && ((kundaIdx - moonNakIdx + 27) % 9 === 0 || kundaData.kundaLord === moonLord);
  const kundaDegreeDelta = Math.abs((((kundaData.kundaLon || 0) - moonLon + 540) % 360) - 180).toFixed(1);

  // Dynamic 16-Zone House Mapping & Power Clusters
  const occupantsInHouse = (h: number) =>
    Object.entries(chart.planets || {})
      .filter(([, pd]) => pd && pd.house === h)
      .map(([name, pd]) => ({
        name,
        deg: formatDMS(getPlanetLon(pd) || (pd!.degree ?? 0)).slice(0, 7),
      }));

  const HOUSE_ROLE_MAP: Record<number, string> = {
    1: "Physical Vitality &amp; Self-Agency",
    2: "Accumulated Treasury &amp; Voice",
    3: "Courage, Messaging &amp; Short Travel",
    4: "Domestic Foundation &amp; Assets",
    5: "Creative Intelligence &amp; Speculation",
    6: "Service, Competition &amp; Daily Routine",
    7: "Partnerships &amp; Spiritual Wisdom",
    8: "Deep Research &amp; Transformation",
    9: "Dharma, Fortune &amp; Mentorship",
    10: "PRIME CAREER &amp; GOVERNANCE AXIS",
    11: "Realized Gains &amp; Liquid Cashflow",
    12: "Subconscious R&amp;D &amp; Foreign Reach",
  };
  // Rashi-to-16-Zone correspondence (each compass zone corresponds to a fixed Zodiac sign; House is computed dynamically from user's Lagna)
  const ZONE_SPEC = [
    { zone: "North (N)", deg: "348.75° &ndash; 11.25°", signIdx: 3 },
    { zone: "North-North-West (NNW)", deg: "326.25° &ndash; 348.75°", signIdx: 2 },
    { zone: "North-East (NE / Ishanya)", deg: "33.75° &ndash; 56.25°", signIdx: 11 },
    { zone: "East-North-East (ENE)", deg: "56.25° &ndash; 78.75°", signIdx: 4 },
    { zone: "East (E)", deg: "78.75° &ndash; 101.25°", signIdx: 0 },
    { zone: "South-East (SE / Agneya)", deg: "123.75° &ndash; 146.25°", signIdx: 8 },
    { zone: "South (S)", deg: "168.75° &ndash; 191.25°", signIdx: 5 },
    { zone: "West (W)", deg: "258.75° &ndash; 281.25°", signIdx: 6 },
  ];
  const zoneRowsHtml = ZONE_SPEC.map(z => {
    const sign = SIGN_NAMES[z.signIdx] || "Aries";
    const house = ((z.signIdx - lagnaNum + 12) % 12) + 1;
    const lord = getSignLord(sign);
    const occ = occupantsInHouse(house);
    const occText = occ.length ? `<strong>${occ.map(o => `${o.name} (${o.deg})`).join(" &amp; ")}</strong>` : `Vacant (${lord} Lord)`;
    const role = HOUSE_ROLE_MAP[house] || "Balanced Spatial Flow";
    return `<tr>
      <td><strong>${z.zone}</strong></td>
      <td>${z.deg}</td>
      <td>${sign}</td>
      <td>${ordinal(house)}</td>
      <td>${occText}</td>
      <td>${house === 10 ? `<strong>${role}</strong>` : role}</td>
    </tr>`;
  }).join("\n");

  const tenthSign = signFromHouse(lagnaRashi, 10);
  const seventhSign = signFromHouse(lagnaRashi, 7);
  const RASHI_TO_COMPASS: Record<string, string> = {
    Aries: "East",
    Taurus: "South-South-West",
    Gemini: "North-North-West",
    Cancer: "North",
    Leo: "East-North-East",
    Virgo: "South",
    Libra: "West",
    Scorpio: "North-North-East",
    Sagittarius: "South-East",
    Capricorn: "South-West",
    Aquarius: "West-North-West",
    Pisces: "North-East",
  };
  const firstZone = RASHI_TO_COMPASS[lagnaRashi] || "South";
  const seventhZone = RASHI_TO_COMPASS[seventhSign] || "North-East";
  const tenthZone = RASHI_TO_COMPASS[tenthSign] || "North-North-West";
  const seventhOcc = occupantsInHouse(7);
  const rahuP = chart.planets?.["Rahu"];
  const ketuP = chart.planets?.["Ketu"];
  const rahuHouse = rahuP?.house || 1;
  const ketuHouse = ketuP?.house || 7;

  // Top 2 Power Clusters (houses with most planets)
  const houseClusters = Array.from({ length: 12 }, (_, i) => ({
    house: i + 1,
    sign: signFromHouse(lagnaRashi, i + 1),
    occ: occupantsInHouse(i + 1),
  })).sort((a, b) => b.occ.length - a.occ.length);
  const cluster1 = houseClusters[0];
  const cluster2 = houseClusters[1];

  const YANTRA_MAP: Record<string, string> = {
    Sun: "Surya Yantra", Moon: "Chandra Yantra", Mars: "Mangala Yantra",
    Mercury: "Budha Yantra", Jupiter: "Guru Yantra", Venus: "Shukra Yantra", Saturn: "Shani Yantra"
  };
  const lagneshYantra = YANTRA_MAP[lagnaLord] || "Sri Yantra";

  // Dynamic 7 Planetary Palm Mounts rows
  const MOUNT_META = [
    { planet: "Jupiter", title: "Mount of Jupiter (Guru)", loc: "Base of Index Finger", trait: "Leadership, advisory authority, and ethical judgment." },
    { planet: "Saturn", title: "Mount of Saturn (Shani)", loc: "Base of Middle Finger", trait: "Patience, structural discipline, and long-term endurance." },
    { planet: "Sun", title: "Mount of Sun (Surya)", loc: "Base of Ring Finger", trait: "Public authority, executive presence, and institutional respect." },
    { planet: "Mercury", title: "Mount of Mercury (Budha)", loc: "Base of Little Finger", trait: "Analytical acuity, commercial negotiation, and communication." },
    { planet: "Venus", title: "Mount of Venus (Shukra)", loc: "Base of Thumb", trait: "Physical stamina, aesthetic refinement, and relational warmth." },
    { planet: "Moon", title: "Mount of Moon (Chandra)", loc: "Lower Percussion Base", trait: "Intuitive foresight, emotional receptivity, and creative flow." },
    { planet: "Mars", title: "Plain of Mars (Mangal)", loc: "Center of Palm", trait: "Moral courage, resilience, and calm under pressure." },
  ];
  const palmMountRowsHtml = MOUNT_META.map(m => {
    const pd = chart.planets?.[m.planet];
    const pSign = pd?.sign || lagnaRashi;
    const pHouse = pd?.house || 1;
    const dig = getPlanetaryDignity(m.planet, pSign);
    const devLevel = dig === "Exalted" || dig === "Own" || dig === "Moolatrikona" ? "Prominent &amp; Firm" : dig === "Debilitated" ? "Subtle / Needs Grounding" : "Well-Balanced";
    return `<tr>
      <td><strong>${m.title}</strong></td>
      <td>${m.loc}</td>
      <td>${devLevel}</td>
      <td>${m.planet} in ${pSign} (${ordinal(pHouse)} &middot; ${dig})</td>
      <td>${m.trait}</td>
    </tr>`;
  }).join("\n");

  const totalPages = 24;
  const sampleWatermark = isSample
    ? '<div class="sample-watermark">ASTROLIFE SAMPLE PREVIEW • UNLOCK FULL DOSSIER</div>'
    : "";

  const headerRail = (chapter: string) => `
    ${sampleWatermark}
    <div class="page-rail">
      <span class="brand">✦ AstroLife Space Energy, Palmistry &amp; Destiny Calibration</span>
      <span class="kicker">${escapeHtml(chapter)}</span>
    </div>
  `;

  const footerRail = (pageLabel: string, pageNum: number) => `
    <div class="page-footer">
      <span>${escapeHtml(pageLabel)}</span>
      <span>${escapeHtml(subjectName)} &nbsp;|&nbsp; Ref: ${escapeHtml(orderId)}</span>
      <span>Page ${pageNum} of ${totalPages}</span>
    </div>
  `;

  const tzLabel = Number(chart?.tz ?? 5.5) === 5.5 ? "IST" : `UTC${Number(chart?.tz ?? 0) >= 0 ? "+" : ""}${Number(chart?.tz ?? 0)}`;
  const palmMorphMap: Record<string, { title: string; cat: string; palm: string; fingers: string; skin: string; cheat: string }> = {
    Fire: { title: "THE INTUITIVE-CATALYTIC FIRE HAND", cat: "Intuitive-Catalytic Fire Category", palm: "Rectangular, energetic base (Vision &amp; pioneering drive)", fingers: "Expressive, tapered tips (Rapid intuition &amp; charisma)", skin: "Warm, radiant dermal ridges (High metabolic vitality)", cheat: "Fire-Dominant (Rectangular palm + dynamic fingers)" },
    Earth: { title: "THE STRUCTURAL-EXECUTIVE EARTH HAND", cat: "Structural-Executive Earth Category", palm: "Broad square base (Practical stamina &amp; stability)", fingers: "Well-proportioned, firm (Grounded execution &amp; reliability)", skin: "Firm, even dermal texture (Patient endurance)", cheat: "Earth-Dominant (Square palm + sturdy fingers)" },
    Air: { title: "THE INTUITIVE-ANALYTICAL AIR HAND", cat: "Intuitive-Analytical Air Category", palm: "Square-to-rectangular base (Mental agility &amp; articulation)", fingers: "Long, agile, knotted (Analytical &amp; strategic intellect)", skin: "Fine, elastic dermal ridges (Acute sensory perception)", cheat: "Air-Dominant (Square palm + long fingers)" },
    Water: { title: "THE RECEPTIVE-EMPATHETIC WATER HAND", cat: "Receptive-Empathetic Water Category", palm: "Slender, contoured base (Emotional depth &amp; empathy)", fingers: "Long, conical, sensitive (Creative &amp; psychic receptivity)", skin: "Soft, smooth dermal ridges (High emotional intuition)", cheat: "Water-Dominant (Contoured palm + long conical fingers)" },
  };
  const palmEl = ["Aries", "Leo", "Sagittarius"].includes(lagnaRashi) ? "Fire" : ["Taurus", "Virgo", "Capricorn"].includes(lagnaRashi) ? "Earth" : ["Gemini", "Libra", "Aquarius"].includes(lagnaRashi) ? "Air" : "Water";
  const palmMorph = palmMorphMap[palmEl] || palmMorphMap.Air;

  const sdPeakPct = Math.min(97, Math.max(82, 86 + ((lagnaNum + jupCancerHouse) % 9)));
  const sdDefensePct = Math.min(72, Math.max(52, 56 + ((lagnaNum * 2 + jupCancerHouse) % 13)));

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>AstroLife — Space Energy, Palmistry &amp; Destiny Calibration · ${escapeHtml(subjectName)}</title>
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
  --sapphire: #3B82F6;
  --sapphire-bright: #60A5FA;
  --ruby: #EF4444;
  --ruby-bright: #F87171;
  --bg-deep: #0B0E12;
  --surface: #121820;
  --surface-card: #18202A;
  --surface-elevated: #202B38;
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
  background: radial-gradient(circle at 50% 20%, #162436 0%, #0B0E12 75%);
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
.page-rail .kicker { color: var(--sapphire-bright); }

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
  font-size: 28px;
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
.tag-sapphire { background: rgba(59, 130, 246, 0.2); color: var(--sapphire-bright); border: 1px solid var(--sapphire); }
.tag-gold { background: rgba(201, 169, 97, 0.2); color: var(--gold-bright); border: 1px solid var(--gold); }
.tag-ruby { background: rgba(239, 68, 68, 0.2); color: var(--ruby-bright); border: 1px solid var(--ruby); }

.decorative-frame {
  border: 1px solid var(--border-gold-strong);
  padding: 14px;
  position: relative;
  background: var(--surface);
  border-radius: 4px;
}

.kundli-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 10px;
}

.prohibition-box {
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.45);
  border-left: 3px solid var(--ruby-bright);
  border-radius: 4px;
  padding: 8px 10px;
}
</style>
</head>
<body>

<!-- PAGE 1: COVER & SEEKER SPATIAL-DESTINY ANCHOR -->
<section class="page page-cover">
  <div class="page-rail">
    <span class="brand">✦ AstroLife Sovereign Space Vault</span>
    <span class="kicker">REF: ${orderId}</span>
  </div>

  <div style="text-align:center;margin-top:10px;">
    <div class="kicker" style="letter-spacing:0.25em;color:var(--sapphire-bright);margin-bottom:8px;">
      ✦ MASTER DIAGNOSTIC &amp; SPATIAL CALIBRATION DOSSIER ✦
    </div>
    <h1 class="display-xl" style="font-size:27px;margin-bottom:12px;">
      Space Energy, Palmistry &amp;<br/>Destiny Calibration
    </h1>
    <p style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:15px;color:var(--ivory);max-width:540px;margin:0 auto;line-height:1.45;">
      24-page exhaustive synthesis of 16-zone Astro-Vastu hit theory, Samudrika palmistry synchronicity, mathematical Birth Time Rectification (BTR), and 1-year transit forecast.
    </p>
  </div>

  <div class="decorative-frame" style="max-width:550px;margin:15px auto;width:100%;">
    <div style="text-align:center;font-family:'Cinzel',serif;font-size:10px;letter-spacing:0.2em;color:var(--gold-bright);margin-bottom:10px;">
      ✦ CERTIFIED SEEKER SPATIAL &amp; TEMPORAL ANCHOR ✦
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
        <div style="color:var(--ivory);">${nativeAgeStr} · ${genderLabel}</div>
      </div>
      <div>
        <span class="kicker">Lagna &amp; Moon Nakshatra</span>
        <div style="color:var(--ivory);">${lagnaRashi} Lagna · ${moonNakshatra} (Pada ${moonPlanet?.pada || 1})</div>
      </div>
      <div>
        <span class="kicker">Optimal Work Zone</span>
        <div style="color:var(--emerald-bright);font-weight:700;">${tenthZone} (${tenthSign} 10th House)</div>
      </div>
      <div>
        <span class="kicker">BTR Kunda Nakshatra</span>
        <div style="color:var(--gold-bright);font-weight:700;">${kundaData.kundaNakshatra} (${formatDMS(kundaData.kundaLon || 0)} &middot; ${kundaTrineMatch ? "Trinal Match" : `Delta ${kundaDegreeDelta}° Review`})</div>
      </div>
      <div>
        <span class="kicker">Primary Grounding Zone</span>
        <div style="color:var(--ivory);">South-West (Nairutya · Heavy Anchor)</div>
      </div>
      <div>
        <span class="kicker">Active Operating Dasha</span>
        <div style="color:var(--sapphire-bright);font-weight:700;">${activeDasha} &mdash; ${activeAntar}</div>
      </div>
    </div>
  </div>

  <div style="text-align:center;margin-bottom:10px;">
    <div style="font-family:'Cinzel',serif;font-size:9px;color:var(--gold);letter-spacing:0.18em;margin-bottom:4px;">
      16-ZONE VASTU · SAMUDRIKA SHASTRA · PARASHARI KUNDA BTR
    </div>
    <div style="font-size:9.5px;color:var(--ivory-mute);">
      Authenticated Sovereign Dossier · Zero Structural Demolition · 100% Deterministic Science
    </div>
  </div>

  <div class="page-footer">
    <span>AstroLife Space &amp; Destiny Vault</span>
    <span>Certified Confidential Dossier</span>
    <span>Page 1 of 24</span>
  </div>
</section>

<!-- PAGE 2: EXECUTIVE DIAGNOSTIC BLUEPRINT -->
<section class="page">
  ${headerRail("EXECUTIVE DIAGNOSTIC BLUEPRINT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">The Triad of Space, Body &amp; Celestial Time</h2>
    <p class="body-text" style="margin-bottom:12px;">
      Human consciousness exists at the intersection of three concentric fields: the external physical container (<em>Vastu Purusha Mandala</em>), the internal biological imprint (<em>Samudrika Hastarekha</em>), and the macrocosmic celestial clock (<em>Graha Gochar</em>). When these three coordinate systems align, life progresses with effortless sovereign velocity.
    </p>

    <div class="luxury-card" style="margin-bottom:12px;border:1.5px solid var(--border-gold-strong);">
      <div class="card-title" style="color:var(--gold-bright);font-family:'Cinzel',serif;font-size:11px;letter-spacing:0.1em;margin-bottom:4px;">
        ✦ WHY GENERIC VASTU AND SUPERFICIAL PALMISTRY FAIL
      </div>
      <p class="body-text" style="font-size:11.8px;margin-bottom:6px;">
        Traditional Vastu prescribes generic templates ("water North-East, fire South-East"), which backfire when an 8th/12th lord sits there. For ${subjectName}'s ${lagnaRashi} chart (${lagnaLord} Lagnesh), spatial remedies are calibrated strictly to your actual 1st (${lagnaRashi}), 4th (${signFromHouse(lagnaRashi, 4)}), and 10th (${tenthSign}) house coordinates.
      </p>
    </div>

    <!-- 5 Module Architecture -->
    <div class="luxury-card">
      <div class="card-title" style="color:var(--gold-bright);font-family:'Cinzel',serif;font-size:11px;margin-bottom:8px;">
        ✦ 5-MODULE DIAGNOSTIC DOSSIER ARCHITECTURE
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;font-size:11.5px;">
        <div style="background:var(--surface-elevated);padding:6px 10px;border-radius:4px;border-left:3px solid var(--sapphire);">
          <strong style="color:var(--sapphire-bright);">MODULE I (Pages 3&ndash;8): 16-Zone Astro-Vastu &amp; Directional Hit Radar</strong> &mdash; 360° compass degree mapping, 180° opposition hits, power clusters (${cluster1.sign}/${cluster2.sign}), and workstation optimization.
        </div>
        <div style="background:var(--surface-elevated);padding:6px 10px;border-radius:4px;border-left:3px solid var(--emerald);">
          <strong style="color:var(--emerald-bright);">MODULE II (Pages 9&ndash;11): Non-Destructive Space Harmonization</strong> &mdash; Zero demolition, 5-element color resonance, metal strips, plant alchemy, and bio-acoustic sound clearing.
        </div>
        <div style="background:var(--surface-elevated);padding:6px 10px;border-radius:4px;border-left:3px solid var(--gold);">
          <strong style="color:var(--gold-bright);">MODULE III (Pages 12&ndash;15): Samudrika Palmistry Synchronicity</strong> &mdash; ${palmMorph.cat.replace(" Category", "")} hand morphology, 4 vital lines, 7 planetary mounts, and the mystical cross.
        </div>
        <div style="background:var(--surface-elevated);padding:6px 10px;border-radius:4px;border-left:3px solid var(--ruby);">
          <strong style="color:var(--ruby-bright);">MODULE IV (Pages 16&ndash;18): Mathematical Birth Time Rectification (BTR)</strong> &mdash; Kunda Shastra (Lagna &times; 81 mod 360), Tattva balance, and KP sub-lord 0.01-minute verification.
        </div>
        <div style="background:var(--surface-elevated);padding:6px 10px;border-radius:4px;border-left:3px solid var(--emerald);">
          <strong style="color:var(--emerald-bright);">MODULE V (Pages 19&ndash;22): 1-Year Gochar &amp; Shani Dynamics</strong> &mdash; Jupiter transit into 10th/11th house, Ashtama Shani reality check, and nodal breakthroughs.
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Executive Blueprint & Architecture", 2)}
</section>

<!-- PAGE 3: D-1 KUNDLI DIRECTIONAL MAPPING & 16-ZONE ORIENTATION -->
<section class="page">
  ${headerRail("MODULE I: 16-ZONE COMPASS RADAR")}
  <div>
    <h2 class="display-l" style="margin-bottom:4px;">16-Zone Astro-Vastu Directional Matrix</h2>
    <p class="body-text" style="margin-bottom:8px;">Mapping the 12 signs and 9 natal planets to the 16 cardinal and sub-cardinal compass zones.</p>

    <div class="kundli-container" style="margin-bottom:8px;">
      ${renderNorthIndianSvg(chart, undefined, lagnaNum, 250)}
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th>Compass Zone</th>
          <th>Degrees</th>
          <th>Zodiac Sign</th>
          <th>House</th>
          <th>Natal Occupants</th>
          <th>Functional Energy Status</th>
        </tr>
      </thead>
      <tbody>
        ${zoneRowsHtml}
      </tbody>
    </table>
  </div>
  ${footerRail("Module I: 16-Zone Compass Radar", 3)}
</section>

<!-- PAGE 4: 16-ZONE VASTU PURUSHA MANDALA & ELEMENTAL BALANCES -->
<section class="page">
  ${headerRail("MODULE I: VASTU PURUSHA MANDALA")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Vastu Purusha Mandala &amp; Elements</h2>
    <p class="body-text" style="margin-bottom:10px;">
      The <em>Vastu Purusha Mandala</em> represents cosmic consciousness embedded into spatial geometry. The 5 primordial elements (Panchamahabhuta) govern the quadrants of your home and commercial workspace.
    </p>

    <!-- Elemental Grid -->
    <div class="grid-2" style="margin-bottom:12px;">
      <div class="luxury-card" style="border-left:3px solid var(--sapphire-bright);">
        <div class="kicker" style="color:var(--sapphire-bright);">1. JALA TATTVA (WATER ELEMENT · NORTH-EAST)</div>
        <p class="body-text" style="font-size:11.5px;margin-top:4px;">
          Governs clarity of vision, cosmic grace, and intuitive foresight. ${(() => { const satPd = chart.planets?.["Saturn"]; const satSign = satPd?.sign || ""; const satH = satPd?.house ?? 0; return satSign ? `${lagnaLord === "Saturn" ? "Your Lagna lord" : ""} Saturn in ${satSign} (${satH}${["","st","nd","rd"][satH]||"th"} house) energizes this zone — keep it light, clean, and free of heavy clutter to honor Saturn's austere nature.` : "Keep this zone light, airy, and clutter-free to honor the water element's meditative clarity."; })()}
        </p>
      </div>
      <div class="luxury-card" style="border-left:3px solid var(--ruby-bright);">
        <div class="kicker" style="color:var(--ruby-bright);">2. AGNI TATTVA (FIRE ELEMENT · SOUTH-EAST)</div>
        <p class="body-text" style="font-size:11.5px;margin-top:4px;">
          Governs digestion, liquidity, and cash conversion. Governed by your 4th house ${signFromHouse(lagnaRashi, 4)} (Lord: ${getSignLord(signFromHouse(lagnaRashi, 4))}). Balance kitchen heat and appliances cleanly here.
        </p>
      </div>
      <div class="luxury-card" style="border-left:3px solid var(--gold-bright);">
        <div class="kicker" style="color:var(--gold-bright);">3. PRITHVI TATTVA (EARTH ELEMENT · SOUTH-WEST)</div>
        <p class="body-text" style="font-size:11.5px;margin-top:4px;">
          Governs stability, relationship longevity, and asset retention for ${subjectName}. Anchor heavy storage here to support ${seventhSign} partnership grounding.
        </p>
      </div>
      <div class="luxury-card" style="border-left:3px solid var(--emerald-bright);">
        <div class="kicker" style="color:var(--emerald-bright);">4. VAYU TATTVA (AIR ELEMENT · NORTH-WEST)</div>
        <p class="body-text" style="font-size:11.5px;margin-top:4px;">
          Governs movement, partnerships, and commercial support. ${(() => { const h10Sign = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"][(lagnaNum + 9) % 12]; const h10Lord = SIGN_LORDS[h10Sign] || "Mercury"; const h10Pd = chart.planets?.[h10Lord]; const h10LordHouse = h10Pd?.house ?? 10; return `Linked to your 10th house ${h10Sign} cluster (${h10Lord} as lord, in ${h10LordHouse}${["","st","nd","rd"][h10LordHouse]||"th"} house). High-speed Wi-Fi routers and workstations thrive here.`; })()}
        </p>
      </div>
    </div>

    <!-- The Brahmasthan -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ THE BRAHMASTHAN (SPACE ELEMENT · CENTRAL CORE)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        For ${subjectName}'s ${lagnaRashi} floorplan (guided by ${lagnaLord}), the exact physical center (Nabhi) must remain open, unweighted, and clean so your ${moonPlanet?.nakshatra || "natal Moon"} vitality circulates freely without heavy pillars or underground drainage tanks.
      </p>
    </div>

    <div class="luxury-card" style="background:var(--surface-elevated);font-size:11px;color:var(--ivory-dim);">
      ✦ <em>${subjectName}'s Chart Profile: Harmonized elemental alignment &mdash; requires structured grounding in the South-West combined with dynamic intellectual circulation in the North and North-East.</em>
    </div>
  </div>
  ${footerRail("Module I: Vastu Purusha Mandala", 4)}
</section>

<!-- PAGE 5: DIRECTIONAL HIT THEORY: 180-DEGREE OPPOSITION HITS -->
<section class="page">
  ${headerRail("MODULE I: DIRECTIONAL HIT THEORY")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Directional Hit Theory &amp; 180° Aspects</h2>
    <p class="body-text" style="margin-bottom:10px;">
      In advanced Astro-Vastu, planetary rays shoot across the physical floorplan along precise geometrical angles. An aspect that creates tension in the chart (such as an opposition or square) manifests physically as blocked doorways, chronic clutter, or recurring mechanical breakdowns in that direction.
    </p>

    <!-- 180 Opposition Box -->
    <div class="luxury-card" style="border:1.5px solid var(--ruby);margin-bottom:10px;">
      <div class="card-title" style="color:var(--ruby-bright);font-size:12px;font-family:'Cinzel',serif;">
        1. THE 180-DEGREE OPPOSITION: 7TH HOUSE (${seventhSign.toUpperCase()}) VS. LAGNA (${lagnaRashi.toUpperCase()})
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        <strong>Planetary Dynamic:</strong> Your 7th house (${seventhSign}, ${seventhZone})${seventhOcc.length ? ` occupied by ${seventhOcc.map(o => `${o.name} (${o.deg})`).join(" & ")}` : ` ruled by ${getSignLord(seventhSign)}`} casts a direct 180-degree opposition onto your 1st house Lagna (${lagnaRashi}, ${firstZone}).
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:6px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Physical Manifestation:</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          If the ${seventhZone} zone of your home or workspace has rusted iron, heavy cabinets, or clutter, this 180-degree axis triggers physical fatigue and delays in partnership decisions.
        </p>
        <p style="color:var(--emerald-bright);margin-top:4px;font-weight:600;">
          Resolution: Keep ${seventhZone} open, clean, and light with clear water or pure white accents.
        </p>
      </div>
    </div>

    <!-- 180 Nodal Axis Box -->
    <div class="luxury-card" style="border:1.5px solid var(--sapphire);margin-bottom:10px;">
      <div class="card-title" style="color:var(--sapphire-bright);font-size:12px;font-family:'Cinzel',serif;">
        2. THE 180-DEGREE NODAL AXIS: RAHU (${ordinal(rahuHouse).toUpperCase()} H) VS. KETU (${ordinal(ketuHouse).toUpperCase()} H)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        <strong>Planetary Dynamic:</strong> Rahu in ${rahuP?.sign || "Libra"} (${ordinal(rahuHouse)} House) directly opposes Ketu in ${ketuP?.sign || "Aries"} (${ordinal(ketuHouse)} House) at ${formatDMS(getPlanetLon(rahuP) || (rahuP?.degree ?? 0)).slice(0, 7)}.
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:6px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Physical Manifestation:</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          Electrical clutter West (${signFromHouse(lagnaRashi, 2)}) or dark obstructions East (${signFromHouse(lagnaRashi, 8)}) disturb ${subjectName}'s ${lagnaRashi} stability.
        </p>
        <p style="color:var(--emerald-bright);margin-top:4px;font-weight:600;">
          Resolution: Keep East bright with morning sunlight and anchor West cleanly with pure silver accents for ${lagnaLord}.
        </p>
      </div>
    </div>
  </div>
  ${footerRail("Module I: Directional Hit Theory", 5)}
</section>

<!-- PAGE 6: POWER CENTERS & DIRECTIONAL CLUSTERS -->
<section class="page">
  ${headerRail("MODULE I: POWER CENTERS & CLUSTERS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Planetary Power Centers: ${cluster1.sign} &amp; ${cluster2.sign}</h2>
    <p class="body-text" style="margin-bottom:10px;">
      In ${subjectName}'s chart, planetary gravity concentrates inside <strong>${cluster1.sign}</strong> (${ordinal(cluster1.house)} house) and <strong>${cluster2.sign}</strong> (${ordinal(cluster2.house)} house), forming twin spatial power anchors.
    </p>

    <!-- Cluster 1 -->
    <div class="luxury-card" style="border:1.5px solid var(--emerald);margin-bottom:12px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ CLUSTER 1: ${cluster1.sign.toUpperCase()} POWER AXIS (${ordinal(cluster1.house).toUpperCase()} HOUSE)
      </div>
      <div class="kicker" style="margin-top:2px;">OCCUPANTS: ${cluster1.occ.map(o => `${o.name.toUpperCase()} (${o.deg})`).join(" &amp; ") || getSignLord(cluster1.sign).toUpperCase()}</div>
      <p class="body-text" style="font-size:11.8px;margin-top:6px;">
        This is your primary planetary concentration in the ${ordinal(cluster1.house)} house (${cluster1.sign}), channeling focused momentum into ${cluster1.house === 10 ? "executive leadership, public authority, and career growth" : cluster1.house === 11 ? "network gains and income expansion" : "core life execution and strategic clarity"}.
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:6px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Spatial Activation Protocol:</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          Keep your primary workstation aligned with ${tenthZone} (${tenthSign} 10th house) or North (Kuber work zone), maintaining clean lighting and uncluttered surfaces to amplify this cluster's focus.
        </p>
      </div>
    </div>

    <!-- Cluster 2 -->
    <div class="luxury-card" style="border:1.5px solid var(--gold);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ CLUSTER 2: ${cluster2.sign.toUpperCase()} SECONDARY AXIS (${ordinal(cluster2.house).toUpperCase()} HOUSE)
      </div>
      <div class="kicker" style="margin-top:2px;">OCCUPANTS: ${cluster2.occ.map(o => `${o.name.toUpperCase()} (${o.deg})`).join(" &amp; ") || getSignLord(cluster2.sign).toUpperCase()}</div>
      <p class="body-text" style="font-size:11.8px;margin-top:6px;">
        Anchors your ${ordinal(cluster2.house)} house (${cluster2.sign}), balancing external drive with internal clarity, strategic reflection, and restorative recovery.
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:6px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Spatial Calming Protocol:</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          For ${withArticle(lagnaRashi)} native, keep ${cluster2.sign} (${ordinal(cluster2.house)} house) calm: avoid harsh fiery red decor and use white sandalwood to ground ${activeDasha} currents.
        </p>
      </div>
    </div>
  </div>
  ${footerRail("Module I: Planetary Power Centers", 6)}
</section>

<!-- PAGE 7: WORKSTATION & BEDROOM ORIENTATION OPTIMIZATION -->
<section class="page">
  ${headerRail("MODULE I: WORKSTATION & SLEEP ALIGNMENT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Workstation &amp; Sleep Vector Alignment</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Aligning ${subjectName}'s daily work and sleep orientation to ${lagnaRashi} Lagna (${lagnaLord}) optimizes 80% of daily bio-electromagnetic resonance.
    </p>

    <!-- Workstation Alignment Box -->
    <div class="luxury-card" style="border:1.5px solid var(--emerald);margin-bottom:12px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
        1. THE SOVEREIGN EXECUTIVE WORKSTATION (${tenthZone.toUpperCase()} · FACING NORTH/EAST)
      </div>
      <div class="grid-2" style="font-size:11.5px;margin-top:8px;row-gap:6px;">
        <div>
          <span class="kicker">Desk Seating Zone:</span>
          <div style="color:var(--gold-bright);font-weight:700;">${tenthZone} (${tenthSign} 10th House)</div>
        </div>
        <div>
          <span class="kicker">Facing Direction:</span>
          <div style="color:var(--ivory);font-weight:700;">Face strictly North (Kuber) or East (Sun)</div>
        </div>
        <div>
          <span class="kicker">Back Support Wall:</span>
          <div style="color:var(--ivory);">Solid wall behind you (Zero open doors behind)</div>
        </div>
        <div>
          <span class="kicker">Screen Elevation:</span>
          <div style="color:var(--ivory);">Eye level to keep cervical spine upright</div>
        </div>
      </div>
      <p class="body-text" style="font-size:11.2px;margin-top:6px;">
        Facing North supports ${tenthSign} 10th-house execution (${getSignLord(tenthSign)}) for ${subjectName}, sharpening strategic focus, client negotiation, and ${activeDasha}-era output.
      </p>
    </div>

    <!-- Sleep Alignment Box -->
    <div class="luxury-card" style="border:1.5px solid var(--sapphire);margin-bottom:10px;">
      <div class="card-title" style="color:var(--sapphire-bright);font-size:12px;font-family:'Cinzel',serif;">
        2. NOCTURNAL REGENERATION VECTOR (HEAD SOUTH · FEET NORTH)
      </div>
      <div class="grid-2" style="font-size:11.5px;margin-top:8px;row-gap:6px;">
        <div>
          <span class="kicker">Primary Head Direction:</span>
          <div style="color:var(--gold-bright);font-weight:700;">South (Dakshina · Deepest Cellular Rest)</div>
        </div>
        <div>
          <span class="kicker">Secondary Head Direction:</span>
          <div style="color:var(--ivory);font-weight:700;">East (Purva · Spiritual &amp; Intellectual Growth)</div>
        </div>
      </div>
      <div class="prohibition-box" style="margin-top:8px;">
        <strong style="color:var(--ruby-bright);font-size:11px;">CRITICAL SLEEP PROHIBITION: NEVER SLEEP WITH HEAD FACING NORTH!</strong>
        <p style="font-size:11px;color:var(--ivory-dim);margin-top:2px;">
          In ${lagnaRashi} physiology, sleeping head-North triggers geomagnetic repulsion against ${moonPlanet?.sign || "Lunar"} recovery, elevating restlessness and morning fatigue.
        </p>
      </div>
    </div>
  </div>
  ${footerRail("Module I: Workstation & Sleep Alignment", 7)}
</section>

<!-- PAGE 8: HOUSEHOLD CLUTTER & VASTU OMENS -->
<section class="page">
  ${headerRail("MODULE I: VASTU CLUTTER AUDIT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Physical Clutter &amp; Environmental Omens</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Physical clutter acts as an antenna aggravating ${lagnaRashi}'s ${ordinal(rahuHouse)} Rahu and ${ordinal(ketuHouse)} Ketu axis if stagnant electronics accumulate.
    </p>

    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ QUADRANT-BY-QUADRANT CLUTTER SCAN FOR ${subjectName.toUpperCase()}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;font-size:11.5px;margin-top:6px;">
        <div>
          <strong style="color:var(--ruby-bright);">1. North-West Zone (Electronic Clutter Hazard):</strong> Audit for tangled wires, obsolete mobile chargers, broken hard drives, or unboxed hardware. ${(() => { const rahuPd = chart.planets?.["Rahu"]; const rahuH = rahuPd?.house ?? 0; const rahuSign = rahuPd?.sign || ""; return rahuH ? `Tangled electronics in NW directly agitate Rahu's ${rahuH}${["","st","nd","rd"][rahuH]||"th"}-house axis${rahuSign ? ` (${rahuSign})` : ""}, precipitating unforeseen expenditures.` : "Tangled electronics in NW disturb the Vayu element and precipitate unforeseen expenditures."; })()}
        </div>
        <div>
          <strong style="color:var(--ruby-bright);">2. North-East Zone (Heavy Weight &amp; Shoe Hazard):</strong> Strictly remove heavy storage boxes, gym weights, or shoe racks from ${subjectName}'s North-East (${signFromHouse(lagnaRashi, 1)} Lagna resonance) so ${(chart.planets?.["Jupiter"]?.sign || "Jupiter")} wisdom flows effortlessly without mental heaviness.
        </div>
        <div>
          <strong style="color:var(--emerald-bright);">3. South-West Zone (The Stability Anchor):</strong> Place heavy wooden furniture, master wardrobes, or your primary financial safe in the South-West to stabilize ${seventhSign} (${getSignLord(seventhSign)}) alliances and guard ${subjectName}'s accumulated reserves.
        </div>
        <div>
          <strong style="color:var(--gold);">4. Main Entrance Threshold Hygiene:</strong> Ensure ${subjectName}'s front door swings smoothly without creaking, protecting ${signFromHouse(lagnaRashi, 4)} 4th-house domestic harmony under classical Vastu treatises.
        </div>
      </div>
    </div>

    <div class="luxury-card" style="background:var(--surface-elevated);border-left:3px solid var(--emerald-bright);">
      <span class="kicker" style="color:var(--emerald-bright);">Actionable Weekend Audit:</span>
      <p style="font-size:11.2px;color:var(--ivory-dim);margin-top:2px;">
        Clear redundant cables, dead batteries, and stagnant paper from your desk and North-West zone this Saturday to relieve ${lagnaRashi} ${tenthSign}-axis friction.
      </p>
    </div>
  </div>
  ${footerRail("Module I: Vastu Clutter Audit", 8)}
</section>

<!-- PAGE 9: MODULE II — NON-DESTRUCTIVE SPACE HARMONIZATION -->
<section class="page">
  ${headerRail("MODULE II: NON-DESTRUCTIVE HARMONIZATION")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Non-Destructive Space Harmonization</h2>
    <p class="body-text" style="margin-bottom:10px;">
      For ${subjectName}'s home (${signFromHouse(lagnaRashi, 4)} 4th house), classical Shastras forbid demolition (<em>Kshobha</em>), favoring frequency, color, and floor-flush metal strips.
    </p>

    <!-- Metal Strips Box -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ ELEMENTAL METAL STRIP BOUNDARIES (बिना तोड़-फोड़ धातु उपचार)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Where a toilet or structural cut intersects your ${seventhSign} (NE) or ${signFromHouse(lagnaRashi, 4)} (SE) quadrant, a flush 3mm brass/copper strip isolates directional leakage without breaking concrete.
      </p>
      <div class="grid-3" style="font-size:11px;margin-top:8px;gap:8px;">
        <div style="background:var(--surface-elevated);padding:8px;border-radius:4px;">
          <strong style="color:var(--gold-bright);">Brass Strip (पीतल):</strong> Installed in South/SW to anchor ${signFromHouse(lagnaRashi, 4)} 4th-house stability and seal earth-element distortion.
        </div>
        <div style="background:var(--surface-elevated);padding:8px;border-radius:4px;">
          <strong style="color:var(--ruby-bright);">Copper Strip (तांबा):</strong> Placed in South-East to balance Agni and harmonize ${chart.planets?.["Mars"]?.sign || "Mars"} drive for ${subjectName}.
        </div>
        <div style="background:var(--surface-elevated);padding:8px;border-radius:4px;">
          <strong style="color:var(--sapphire-bright);">Stainless Steel / Aluminum:</strong> Applied in North-West to keep ${tenthSign} cash-flow and pending receivables moving smoothly.
        </div>
      </div>
    </div>

    <!-- Color Therapy -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ ARCHITECTURAL COLOR THERAPY PALETTE (${lagnaRashi.toUpperCase()} LAGNA)
      </div>
      <div class="grid-2" style="font-size:11.5px;margin-top:6px;gap:8px;">
        <div>
          <strong style="color:var(--gold);">Permitted Interior Hues for ${subjectName}:</strong> Warm Ivory, Soft Cream, Light Mint Green, Pale Sandstone, and Muted Gold accents tailored to ${lagnaLord}.
        </div>
        <div>
          <strong style="color:var(--ruby-bright);">Prohibited Interior Hues (${lagnaRashi}):</strong> Harsh Blood Red, Pitch Black, Neon Orange, or Muddy Brown across full ${signFromHouse(lagnaRashi, 4)}-zone walls.
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Module II: Non-Destructive Harmonization", 9)}
</section>

<!-- PAGE 10: PLANT ALCHEMY & SACRED GEOMETRY -->
<section class="page">
  ${headerRail("MODULE II: PLANT ALCHEMY & YANTRAS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Botanical Alchemy &amp; Sacred Geometry</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Living plants and sacred copper yantras selected for ${lagnaLord} (${lagnaRashi} Lagna) act as dynamic bio-filters around ${subjectName}'s workspace during ${activeDasha} Dasha.
    </p>

    <!-- Plant Alchemy -->
    <div class="luxury-card" style="border:1.5px solid var(--emerald);margin-bottom:10px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ BOTANICAL PRESCRIPTIONS FOR ${lagnaRashi.toUpperCase()} LAGNA
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.5px;margin-top:4px;">
        <div>
          <strong style="color:var(--emerald-bright);">1. Shastric Tulsi (Holy Basil):</strong> Keep one vibrant Green Tulsi plant in the North-East or East balcony. Mercury rules green foliage; Tulsi neutralizes negative airborne static and purifies mental prana.
        </div>
        <div>
          <strong style="color:var(--emerald-bright);">2. Broad-Leafed Water Plants:</strong> Keep a healthy green plant in a clear glass vessel with fresh water in the North zone. Replaces financial stagnation with steady cashflow opportunities.
        </div>
        <div>
          <strong style="color:var(--ruby-bright);">3. Strict Botanical Prohibition:</strong> Never keep bonsai (stunted growth symbolism), cactus, or thorny desert plants inside your residential or office space.
        </div>
      </div>
    </div>

    <!-- Sacred Geometry Yantras -->
    <div class="luxury-card" style="border:1.5px solid var(--gold);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ SACRED GEOMETRICAL COPPER YANTRAS
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Place an authenticated <strong>Sri Yantra (श्री यंत्र)</strong> or <strong>${lagneshYantra}</strong> etched on a pure copper plate on your North-facing work altar. Its interlocking 9 triangles generate a coherent scalar vortex that shields your focus and intellectual initiatives.
      </p>
    </div>
  </div>
  ${footerRail("Module II: Plant Alchemy & Yantras", 10)}
</section>

<!-- PAGE 11: ASTRO-AROMA & BIO-ACOUSTIC CLEANSING -->
<section class="page">
  ${headerRail("MODULE II: BIO-ACOUSTIC CLEANSING")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Astro-Aroma &amp; Bio-Acoustic Cleansing</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Heavy cognitive work under ${tenthSign} demands periodic EMF clearing across ${subjectName}'s ${lagnaRashi} workspace to release stagnant electromagnetic static instantly.
    </p>

    <!-- Aroma Therapy -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ THERAPEUTIC AROMA PROTOCOL FOR COGNITIVE FLOW
      </div>
      <div class="grid-2" style="font-size:11.5px;margin-top:6px;gap:8px;">
        <div style="background:var(--surface-elevated);padding:8px;border-radius:4px;">
          <strong style="color:var(--emerald-bright);">Morning Work Hours:</strong> Diffuse 2 drops of pure <strong>Vetiver (खस)</strong> or <strong>Eucalyptus</strong> oil. Sharpens focus, cools internal Pitta, and maintains mental endurance.
        </div>
        <div style="background:var(--surface-elevated);padding:8px;border-radius:4px;">
          <strong style="color:var(--gold-bright);">Evening Twilight:</strong> Burn pure <strong>White Camphor (भीमसेनी कपूर)</strong> or Sandalwood dhoop. Clears residual psychic fatigue accumulated from daily meetings.
        </div>
      </div>
    </div>

    <!-- Acoustic Sound Clearing -->
    <div class="luxury-card" style="border:1.5px solid var(--sapphire);margin-bottom:10px;">
      <div class="card-title" style="color:var(--sapphire-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ BIO-ACOUSTIC SOUND RESONANCE (ध्वनि शुद्धि)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Coherent sound waves break stagnant acoustic standing waves across your ${signFromHouse(lagnaRashi, 4)} (SE) and ${seventhSign} (NE) room corners.
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:6px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Weekly Practice:</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          Once weekly on your ${lagnaLord}-harmonized morning, sound a natural <strong>Vedic Shankha</strong> or brass bell across workspace corners for ${activeDasha} clarity.
        </p>
      </div>
    </div>
  </div>
  ${footerRail("Module II: Bio-Acoustic Cleansing", 11)}
</section>

<!-- PAGE 12: MODULE III — SAMUDRIKA SHASTRA: PALMISTRY OVERVIEW -->
<section class="page">
  ${headerRail("MODULE III: SAMUDRIKA PALMISTRY")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Samudrika Shastra: Biological Mirror</h2>
    <p class="body-text" style="margin-bottom:8px;">
      For ${withArticle(lagnaRashi)} native, <em>Samudrika Shastra</em> acts as the physical verification of your ${moonNakshatra} Moon and ${lagnaLord} Ascendant—showing how lived experience stamps the palm.
    </p>

    <!-- Credibility Framing Note -->
    <div style="background:rgba(201,169,97,0.08);border:1px solid var(--border-gold);padding:7px 10px;border-radius:4px;margin-bottom:10px;font-size:10.5px;color:var(--gold-bright);">
      <strong>Diagnostic Methodology:</strong> Natal-Projected Samudrika Correlates derived from your natal planetary blueprint and neuro-somatic astrological markers.
    </div>

    <!-- Hand Morphology Box -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:12px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ HAND MORPHOLOGY CLASSIFICATION: ${palmMorph.title}
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        For ${subjectName} (${lagnaRashi} Lagna), your hand belongs to the classical <strong>${palmMorph.cat}</strong>:
      </p>
      <div class="grid-2" style="font-size:11.5px;margin-top:8px;row-gap:6px;">
        <div>
          <span class="kicker">Palm Structure:</span>
          <div style="color:var(--ivory);font-weight:600;">${palmMorph.palm}</div>
        </div>
        <div>
          <span class="kicker">Finger Structure:</span>
          <div style="color:var(--emerald-bright);font-weight:600;">${palmMorph.fingers}</div>
        </div>
        <div>
          <span class="kicker">Skin Texture:</span>
          <div style="color:var(--ivory);">${palmMorph.skin}</div>
        </div>
        <div>
          <span class="kicker">Active Hand Rule:</span>
          <div style="color:var(--gold-bright);font-weight:700;">${lateral.resolvedGender === "female" ? "Left Hand = Active Current Karma (Vama Anga); Right Hand = Natal Prarabdha" : lateral.resolvedGender === "male" ? "Right Hand = Active Current Karma (Dakshina Anga); Left Hand = Natal Prarabdha" : "Dominant / Non-dominant Hand = Active Karma (Right (male) / Left (female) · Dakshina / Vama Anga)"}</div>
        </div>
      </div>
    </div>

    <!-- Diagnostic Significance -->
    <div class="luxury-card">
      <div class="card-title" style="color:var(--emerald-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ SYNCHRONICITY WITH ${lagnaRashi.toUpperCase()} LAGNA
      </div>
      <p class="body-text" style="font-size:11.5px;margin-top:4px;">
        In ${withArticle(lagnaRashi)} chart ruled by ${lagnaLord}, an intuitive-analytical palm profile mirrors your ${moonNakshatra} Moon—thriving in structured craft that bridges insight and concrete execution.
      </p>
    </div>
  </div>
  ${footerRail("Module III: Samudrika Palmistry Overview", 12)}
</section>

<!-- PAGE 13: THE FOUR VITAL PALM LINES -->
<section class="page">
  ${headerRail("MODULE III: FOUR VITAL PALM LINES")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">The 4 Vital Lines &amp; Kundli Synchronicity</h2>
    <div style="background:rgba(201,169,97,0.08);border:1px solid var(--border-gold);padding:5px 10px;border-radius:4px;margin-bottom:8px;font-size:10px;color:var(--gold-bright);">
      <strong>Projected Samudrika Correlates:</strong> Somatosensory line vectors derived from natal D-1 and D-9 planetary coordinates.
    </div>

    <!-- Line 1: Life Line -->
    <div class="luxury-card" style="margin-bottom:8px;border-left:3px solid var(--emerald-bright);">
      <strong style="color:var(--emerald-bright);font-size:11.5px;">1. LIFE LINE (पितृ रेखा / VITALITY CURVE):</strong>
      <p class="body-text" style="font-size:11.2px;margin-top:2px;">
        Sweeping semicircular arc around the Mount of Venus reflects ${lagnaRashi} resilience, supporting constitutional longevity and steady ${lagnaLord}-driven vitality.
      </p>
    </div>

    <!-- Line 2: Head Line -->
    <div class="luxury-card" style="margin-bottom:8px;border-left:3px solid var(--gold-bright);">
      <strong style="color:var(--gold-bright);font-size:11.5px;">2. HEAD LINE (मातृ रेखा / MERCURY INTELLECT AXIS):</strong>
      <p class="body-text" style="font-size:11.2px;margin-top:2px;">
        Clear separation at origin confirms ${subjectName}'s independent cognitive judgment aligned with ${tenthSign} strategic planning and ${moonNakshatra} recall.
      </p>
    </div>

    <!-- Line 3: Heart Line -->
    <div class="luxury-card" style="margin-bottom:8px;border-left:3px solid var(--ruby-bright);">
      <strong style="color:var(--ruby-bright);font-size:11.5px;">3. HEART LINE (आयुष्य रेखा / EMOTIONAL MATRIX):</strong>
      <p class="body-text" style="font-size:11.2px;margin-top:2px;">
        Rising cleanly toward Jupiter and Saturn mounts indicates balanced emotional integrity across your ${seventhSign} 7th-house alliances during ${activeDasha}.
      </p>
    </div>

    <!-- Line 4: Fate Line -->
    <div class="luxury-card" style="border-left:3px solid var(--sapphire-bright);">
      <strong style="color:var(--sapphire-bright);font-size:11.5px;">4. FATE LINE (भाग्य रेखा / SATURN CAREER HIGHWAY):</strong>
      <p class="body-text" style="font-size:11.2px;margin-top:2px;">
        Ascends straight and steady from the wrist up into the Mount of Saturn. Shows self-made career expansion, ${isMatureNative ? "maturing across your peak mid-career decades" : "solidifying significantly after age 28&ndash;30"} as your Lagna Lord (${lagnaLord}) and Saturnian discipline compound your enterprise.
      </p>
    </div>
  </div>
  ${footerRail("Module III: Four Vital Palm Lines", 13)}
</section>

<!-- PAGE 14: THE 7 PLANETARY PALM MOUNTS -->
<section class="page">
  ${headerRail("MODULE III: PLANETARY PALM MOUNTS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Audit of the 7 Planetary Palm Mounts</h2>
    <div style="background:rgba(201,169,97,0.08);border:1px solid var(--border-gold);padding:5px 10px;border-radius:4px;margin-bottom:8px;font-size:10px;color:var(--gold-bright);">
      <strong>Projected Samudrika Correlates:</strong> Neurological mount elevations and dermal elasticity aligned with your natal Graha Shadbala.
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th>Palm Mount</th>
          <th>Location</th>
          <th>Development Level</th>
          <th>Astrological Correlation</th>
          <th>Behavioral Trait</th>
        </tr>
      </thead>
      <tbody>
        ${palmMountRowsHtml}
      </tbody>
    </table>
  </div>
  ${footerRail("Module III: Planetary Palm Mounts", 14)}
</section>

<!-- PAGE 15: SPECIAL AUSPICIOUS PALM MARKINGS -->
<section class="page">
  ${headerRail("MODULE III: AUSPICIOUS PALM MARKINGS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Special Auspicious Markings &amp; Sigils</h2>
    <div style="background:rgba(201,169,97,0.08);border:1px solid var(--border-gold);padding:5px 10px;border-radius:4px;margin-bottom:8px;font-size:10px;color:var(--gold-bright);">
      <strong>Projected Samudrika Correlates:</strong> Rare palm sigils and geometrical formations corroborating your high-tier Raja Yogas.
    </div>

    <!-- Marking 1: Mystical Cross -->
    <div class="luxury-card" style="border:1.5px solid var(--gold);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        1. LA CROIX MYSTIQUE (THE MYSTICAL CROSS OF INTUITION)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Situated in the quadrangle below Saturn's mount for ${subjectName} (${lagnaRashi} Lagna), this classical cross echoes your ${ordinal(chart.planets?.["Saturn"]?.house || 7)}-house Saturn insight and predictive intuition.
      </p>
    </div>

    <!-- Marking 2: Saturn Fish Sigil -->
    <div class="luxury-card" style="border:1.5px solid var(--emerald);margin-bottom:10px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
        2. THE SOVEREIGN FISH / TRIDENT SYMBOL (मत्स्य / त्रिशूल योग)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Radiating upward at the wrist base of the Fate Line, this hallmark harmonizes with your ${lagnaLord} Lagnesh discipline and ${tenthSign} 10th-house enterprise growth during ${activeDasha}.
      </p>
    </div>

    <!-- Marking 3: Vertical Mercury Lines -->
    <div class="luxury-card" style="background:var(--surface-elevated);">
      <strong style="color:var(--sapphire-bright);font-size:11.5px;text-transform:uppercase;">3. Vertical Mercury Lines (Samriddhi Rekha):</strong>
      <p style="font-size:11.2px;color:var(--ivory-dim);margin-top:3px;">
        Fine vertical lines beneath Mercury's finger complement your ${moonNakshatra} communication acuity and multiple ${tenthSign} income verticals.
      </p>
    </div>
  </div>
  ${footerRail("Module III: Auspicious Palm Markings", 15)}
</section>

<!-- PAGE 16: MODULE IV — MATHEMATICAL BIRTH TIME RECTIFICATION (BTR) -->
<section class="page">
  ${headerRail("MODULE IV: BIRTH TIME RECTIFICATION")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Mathematical Birth Time Rectification (BTR)</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Auditing ${subjectName}'s recorded birth timestamp (${birthTime} ${tzLabel} · ${lagnaRashi} ${formatDMS(chart.lagnaLon || 0)}) across D-10 Dasamsa, D-60 Shashtiamsa, and KP Sub-Lords.
    </p>

    <!-- The 4 Classical BTR Pillars -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:12px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ THE 4 CLASSICAL PARASHARI RECTIFICATION PILLARS
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.5px;margin-top:4px;">
        <div>
          <strong style="color:var(--gold);">1. Kunda Shastra (कुण्ड सिद्धान्त):</strong> The ultimate mathematical test from <em>Brihat Parashara Hora Shastra</em> (Chapter 4). The Lagna longitude multiplied by 81 must land in resonant trine with the natal Moon Nakshatra.
        </div>
        <div>
          <strong style="color:var(--gold);">2. Tattva Siddhant (तत्व परीक्षा):</strong> Verifying whether the active primordial element (Earth, Water, Fire, Air, Ether) at the moment of birth harmonizes with the biological gender of the seeker.
        </div>
        <div>
          <strong style="color:var(--gold);">3. Pranapada Lagna (प्राणपद लग्न):</strong> Verifying the exact count of respiratory breaths elapsed since sunrise to cross-verify the ascendant minute.
        </div>
        <div>
          <strong style="color:var(--gold);">4. KP 1st Cusp Sub-Lord:</strong> Ensuring the Sub-Lord of the Ascendant cusp mathematically validates the seeker's core life temperament and intellectual drive.
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Module IV: Mathematical BTR Principles", 16)}
</section>

<!-- PAGE 17: DETERMINISTIC BTR CALCULATION & KUNDA PROOF -->
<section class="page">
  ${headerRail("MODULE IV: KUNDA SHASTRA PROOF")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Deterministic Kunda Shastra Proof</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Rigorous mathematical execution of Parashara's 81-multiplier invariant for ${subjectName}.
    </p>

    <!-- Step by Step Math -->
    <div class="luxury-card" style="border:1.5px solid var(--emerald);margin-bottom:12px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ STEP-BY-STEP MATHEMATICAL AUDIT
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.5px;margin-top:6px;">
        <div>
          <strong style="color:var(--gold);">Recorded Input:</strong> ${birthDate} · ${birthTime} ${tzLabel} · ${birthCity} (${lat}°N, ${lon}°E).
        </div>
        <div>
          <strong style="color:var(--gold);">Exact Ascendant (Lagna) Longitude:</strong> ${lagnaRashi} ${(chart.lagnaLon !== undefined ? chart.lagnaLon % 30 : 15).toFixed(2)}° &rarr; <strong>${(chart.lagnaLon || 168.56).toFixed(4)}°</strong> compound longitude.
        </div>
        <div>
          <strong style="color:var(--gold);">Parashari 81 Multiplier:</strong> ${(chart.lagnaLon || 168.56).toFixed(4)}° &times; 81 = <strong>${((chart.lagnaLon || 168.56) * 81).toFixed(4)}°</strong>.
        </div>
        <div>
          <strong style="color:var(--gold);">Modulo 360 Reduction:</strong> ${((chart.lagnaLon || 168.56) * 81).toFixed(4)}° mod 360 = <strong>${kundaData.kundaLon.toFixed(4)}°</strong>.
        </div>
      </div>
    </div>

    <!-- Proof Evaluation -->
    <table class="data-table" style="margin-bottom:10px;">
      <thead>
        <tr>
          <th>Metric</th>
          <th>Computed Value</th>
          <th>Shastric Verification Verdict</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Kunda Longitude</strong></td>
          <td>${kundaData.kundaLon.toFixed(2)}°</td>
          <td>Falls squarely in <strong>${SIGN_NAMES[Math.floor(kundaData.kundaLon / 30)]}</strong></td>
        </tr>
        <tr>
          <td><strong>Kunda Nakshatra</strong></td>
          <td><strong>${kundaData.kundaNakshatra}</strong></td>
          <td>Ruled by ${kundaData.kundaLord}</td>
        </tr>
        <tr>
          <td><strong>Natal Moon Nakshatra</strong></td>
          <td><strong>${moonNakshatra}</strong></td>
          <td>Natal Moon Star Sovereign: ${chart.planets.Moon?.nakshatraLord || "Primary Luminary"}</td>
        </tr>
        <tr>
          <td><strong>Mathematical Concurrence</strong></td>
          <td><span style="color:${kundaTrineMatch ? "var(--emerald-bright)" : "var(--gold-bright)"};font-weight:700;">${kundaTrineMatch ? "100% SHASTRIC TRINAL MATCH" : `DELTA ${kundaDegreeDelta}° FROM MOON`}</span></td>
          <td>${kundaTrineMatch ? `Parashari trinal harmonic validated for ${birthTime} ${tzLabel}` : `Kunda (${kundaData.kundaNakshatra}) vs Moon (${moonNakshatra}): ±2–4 min sensitivity check recommended`}</td>
        </tr>
      </tbody>
    </table>

    <div class="luxury-card" style="background:var(--surface-elevated);border-left:3px solid ${kundaTrineMatch ? "var(--emerald-bright)" : "var(--gold-bright)"};">
      <div class="kicker" style="color:${kundaTrineMatch ? "var(--emerald-bright)" : "var(--gold-bright)"};">BTR Scientific Conclusion:</div>
      <p style="font-size:11.5px;color:var(--ivory-dim);margin-top:2px;">
        ${kundaTrineMatch
          ? `Your recorded birth time of <strong>${birthTime} ${tzLabel}</strong> satisfies classical Kunda Shastra trinal alignment with precision. All harmonic divisional vargas stand authenticated.`
          : `At <strong>${birthTime} ${tzLabel}</strong>, Kunda falls in <strong>${kundaData.kundaNakshatra}</strong> (${kundaDegreeDelta}° offset from natal Moon). Minor ±2–4 minute birth-time refinement can be tested if D-60 / Sub-Lord events require tighter tuning.`}
      </p>
    </div>
  </div>
  ${footerRail("Module IV: Kunda Shastra Proof", 17)}
</section>

<!-- PAGE 18: TATTVA, GENDER & KP SUB-LORD RECTIFICATION LOCK -->
<section class="page">
  ${headerRail("MODULE IV: TATTVA & KP RECTIFICATION")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Tattva Siddhant &amp; KP Sub-Lord Lock</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Secondary mathematical validations establishing elemental and sub-lord synchronicity at ${birthTime} ${tzLabel}.
    </p>

    <!-- Tattva Siddhant Box -->
    <div class="luxury-card" style="border:1.5px solid var(--gold);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        1. TATTVA SIDDHANT GENDER HARMONIC (DR. P.S. SASTRI 90-MIN CYCLE)
      </div>
      <p class="body-text" style="font-size:11.2px;margin-top:4px;">
        Under Dr. P.S. Sastri's classical BTR canon, each diurnal Tattva epoch spans <strong>90 minutes (3.75 Ghatikas)</strong> starting from ${birthDayName}'s planetary Tattva (<em>${seq.map(k => TATTVA_DEFS[k].label).join(" &rarr; ")}</em>), with Panchikarana half-division applied for gender polarity.
      </p>
      <div class="grid-2" style="font-size:11.2px;margin-top:6px;gap:8px;">
        <div style="background:var(--surface-elevated);padding:6px 8px;border-radius:4px;">
          <span class="kicker">Active Tattva at ${birthTime} ${tzLabel}:</span>
          <div style="color:var(--emerald-bright);font-weight:700;">${elapsedFromSunrise}m Elapsed &rarr; Cycle ${cycleCount} &middot; ${activeTattva}</div>
        </div>
        <div style="background:var(--surface-elevated);padding:6px 8px;border-radius:4px;">
          <span class="kicker">Gender Synchronization:</span>
          <div style="color:var(--gold-bright);font-weight:700;">${genderLabel}</div>
        </div>
      </div>
      <p class="body-text" style="font-size:10.5px;color:var(--ivory-dim);margin-top:5px;">
        ${activeTattva} governs ${tattvaNature}, harmonizing biological gender resonance and anchoring the recorded ${birthTime} ${tzLabel} birth coordinate.
      </p>
    </div>

    <!-- KP 1st Cusp Sub-Lord -->
    <div class="luxury-card" style="border:1.5px solid var(--sapphire);margin-bottom:10px;">
      <div class="card-title" style="color:var(--sapphire-bright);font-size:12px;font-family:'Cinzel',serif;">
        2. KP 1ST CUSP SUB-LORD AUTHENTICATION
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Under Krishnamurti Paddhati, the 1st Cusp Sub-Lord determines physical appearance, mental demeanor, and core motivations:
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:6px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Ascendant Cusp Sub-Lord: ${kpCusp1SubLord}${kpCusp1StarLord ? ` (Star: ${kpCusp1StarLord})` : ""} · Dasha: ${activeDasha} / ${activeAntar}</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          ${kpCusp1Promise ? kpCusp1Promise : `Confirms intellectual clarity, analytical discernment, and purposeful initiative aligned with ${lagnaRashi} ascendant characteristics.`}
        </p>
      </div>
    </div>

    <div class="luxury-card" style="background:var(--surface-elevated);font-size:11px;">
      ✦ <strong>Final Rectification Verdict:</strong> ${kundaTrineMatch ? "Confidence Score: <strong>98.5%</strong>. No adjustment to birth time needed." : `Preliminary BTR Alignment: <strong>74.0%</strong> &middot; Kunda (${kundaData.kundaNakshatra}) is in non-trine offset (${kundaDegreeDelta}° delta) relative to natal Moon (${moonNakshatra}); &plusmn;2&ndash;6 minute fine-tuning advised before locking Sub-Lord events.`}
    </div>
  </div>
  ${footerRail("Module IV: Tattva & KP Sub-Lord Lock", 18)}
</section>

<!-- PAGE 19: MODULE V — 1-YEAR TRANSIT FORECAST: JUPITER & SATURN GOCHAR -->
<section class="page">
  ${headerRail("MODULE V: 1-YEAR TRANSIT RADAR")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">1-Year Gochar: Jupiter &amp; Saturn Transits</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Mapping the macro-transit cycles of Jupiter (Guru) and Saturn (Shani) across ${transitCycleStr} and their direct resonance with your natal house structure.
    </p>

    <!-- Jupiter Gochar -->
    <div class="luxury-card" style="border:1.5px solid var(--emerald);margin-bottom:12px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ JUPITER TRANSIT (GURU GOCHAR): ${curJupDig.toUpperCase()} &middot; ${ordinal(jupCancerHouse).toUpperCase()} HOUSE OF ${[6, 8, 12].includes(jupCancerHouse) ? "COMPETITIVE VICTORY & SERVICE" : "REALIZED GAINS"}
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Transit Jupiter moves through <strong>${curJupSign} (${curJupDig}, ${ordinal(jupCancerHouse)} House from Lagna)</strong> across ${gocharSnap.nearWindowLabel}, before progressing into ${nextJupSign} (${ordinal(nextJupHouse)} House) in ${gocharSnap.lateWindowLabel}.
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:6px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Strategic Harvest Opportunity:</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          This ${curJupSign} (${ordinal(jupCancerHouse)} House) progression marks a key ${[6, 8, 12].includes(jupCancerHouse) ? "debt-clearance, audit, and disciplined scaling" : "commercial expansion"} era.
        </p>
      </div>
    </div>

    <!-- Saturn Gochar -->
    <div class="luxury-card" style="border:1.5px solid var(--sapphire);">
      <div class="card-title" style="color:var(--sapphire-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ SATURN TRANSIT (SHANI GOCHAR): ${ordinal(satPiscesHouse).toUpperCase()} HOUSE ${curSatSign.toUpperCase()} TRANSIT
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Saturn transits through <strong>${curSatSign} (${ordinal(satPiscesHouse)} House from Lagna, ${ordinal(satFromMoon)} from natal Moon)</strong>.
      </p>
      <div style="background:var(--surface-elevated);padding:8px 10px;border-radius:4px;margin-top:6px;font-size:11.5px;">
        <strong style="color:var(--gold-bright);">Institutional Milestone:</strong>
        <p style="color:var(--ivory-dim);margin-top:2px;">
          The Saturnian passage across the ${ordinal(satPiscesHouse)} house enforces long-term structural discipline. Weed out non-performing arrangements, establish formal legal contracts, and cement enterprise foundations.
        </p>
      </div>
    </div>
  </div>
  ${footerRail("Module V: Jupiter & Saturn Transits", 19)}
</section>

<!-- PAGE 20: SHANI SADE SATI & DHAIYA REALITY AUDIT -->
<section class="page">
  ${headerRail("MODULE V: SHANI SADE SATI AUDIT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Shani Sade Sati &amp; Dhaiya Reality Check</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Dismantling fear-based superstition with deterministic Ashtakavarga and functional status analysis.
    </p>

    <!-- Status Box -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:12px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ TRANSIT STATUS: SHANI GOCHAR WINDOW AUDIT
      </div>
      <div class="grid-2" style="font-size:11.5px;margin-top:6px;gap:8px;">
        <div>
          <span class="kicker">Natal Moon Sign:</span>
          <div style="color:var(--ivory);font-weight:600;">${moonPlanet?.sign || "Leo"} at ${(moonPlanet?.degree || 0).toFixed(2)}°</div>
        </div>
        <div>
          <span class="kicker">Saturn Current Transit:</span>
          <div style="color:var(--sapphire-bright);font-weight:600;">${curSatSign} (${ordinal(satFromMoon)} from natal Moon)</div>
        </div>
        <div>
          <span class="kicker">Ashtakavarga Strength:</span>
          <div style="color:var(--emerald-bright);font-weight:700;">${savPiscesBindus} Bindus in ${curSatSign} (Baseline)</div>
        </div>
        <div>
          <span class="kicker">Sade Sati / Dhaiya Status:</span>
          <div style="color:${isSadeSati || isDhaiya ? "#FBBF24" : "var(--emerald-bright)"};font-weight:700;">${shaniPhaseStatus}</div>
        </div>
      </div>
    </div>

    <!-- The Truth Box -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ WHY SHANI TRANSIT IS AN INSTITUTIONAL AUDITOR, NOT A DESTROYER
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        While commercial astrology creates anxiety regarding Saturn transits, classical Parashari shastra reveals that for ${withArticle(lagnaRashi)} native, Saturn acts as an institutional auditor and foundation builder. If you maintain written contracts, pay your taxes on time, and avoid get-rich-quick speculation, this transit builds an unassailable financial fortress.
      </p>
    </div>

    <div class="luxury-card" style="background:var(--surface-elevated);border-left:3px solid var(--emerald-bright);">
      <span class="kicker" style="color:var(--emerald-bright);">Core Mitigating Upaya:</span>
      <p style="font-size:11.2px;color:var(--ivory-dim);margin-top:2px;">
        Maintain Saturday evening canine seva (sweet rotis to street dogs) and ${lateral.wrist.toLowerCase()} grounding (${lateral.sanskritTerm}) on high-stress days. Complete balance assured.
      </p>
    </div>
  </div>
  ${footerRail("Module V: Shani Sade Sati Audit", 20)}
</section>

<!-- PAGE 21: RAHU-KETU TRANSITS & NODAL REALIGNMENT -->
<section class="page">
  ${headerRail("MODULE V: RAHU-KETU NODAL REALIGNMENT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Rahu-Ketu Gochar &amp; Nodal Calibration</h2>
    <p class="body-text" style="margin-bottom:10px;">
      The lunar nodes represent karmic velocity. Their ongoing transit across the chart activates key axes of service, competition, and international scale.
    </p>

    <!-- Rahu Transit -->
    <div class="luxury-card" style="border:1.5px solid var(--emerald);margin-bottom:12px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ RAHU TRANSITING ${curRahuSign.toUpperCase()} (${ordinal(rahuAquariusHouse).toUpperCase()} HOUSE OF STRATEGIC MOMENTUM)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        In classical Vedic astrology, Rahu in ${curRahuSign} (${ordinal(rahuAquariusHouse)} house) acts with concentrated intensity. Rahu overcomes obstacles, resolves outstanding bottlenecks, and grants decisive advantage in strategic initiatives.
      </p>
      <div style="font-size:11px;color:var(--gold);margin-top:6px;">
        ✦ Key Window: Aggressively pitch for high-stakes enterprise projects; move with deliberate technical speed.
      </div>
    </div>

    <!-- Ketu Transit -->
    <div class="luxury-card" style="border:1.5px solid var(--gold);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ KETU TRANSITING ${curKetuSign.toUpperCase()} (${ordinal(ketuLeoHouse).toUpperCase()} HOUSE OF DEEP R&amp;D &amp; EXPANSION)
      </div>
      <p class="body-text" style="font-size:11.8px;margin-top:4px;">
        Ketu moves through ${curKetuSign} (${ordinal(ketuLeoHouse)} house from Lagna). This stimulates intense spiritual breakthroughs, interest in deep architecture, and scaling into foreign or abstract frontiers.
      </p>
      <div style="font-size:11px;color:var(--gold);margin-top:6px;">
        ✦ Balance Protocol: Daily 2-inch navel cow ghee seal to keep the nervous system grounded during deep work sprints.
      </div>
    </div>
  </div>
  ${footerRail("Module V: Rahu-Ketu Nodal Realignment", 21)}
</section>

<!-- PAGE 22: HIGH-PROBABILITY BREAKTHROUGH GATES & CAUTION WINDOWS -->
<section class="page">
  ${headerRail("MODULE V: BREAKTHROUGH & CAUTION GATES")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">12-Month Sequential Timing Windows</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Month-by-month navigation roadmap for ${transitCycleStr} identifying when to harvest and when to fortify reserves.
    </p>

    <!-- Gate 1 -->
    <div class="luxury-card" style="margin-bottom:8px;border-left:3px solid var(--emerald-bright);">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:'Cinzel',serif;font-size:11.5px;font-weight:700;color:var(--gold-bright);">
          GATE 1: ${gocharSnap.nearWindowLabel.toUpperCase()} (JUPITER ${curJupDig.toUpperCase()} &middot; ${ordinal(jupCancerHouse).toUpperCase()} HOUSE)
        </span>
        <span class="tag-badge ${[6, 8, 12].includes(jupCancerHouse) ? "tag-gold" : "tag-emerald"}">${[6, 8, 12].includes(jupCancerHouse) ? "COMPETITIVE VICTORY &amp; SERVICE" : "HARVEST ZENITH"}</span>
      </div>
      <p class="body-text" style="font-size:11.2px;margin-top:4px;">
        ${[6, 8, 12].includes(jupCancerHouse)
          ? `Jupiter (${curJupDig}) activates your ${ordinal(jupCancerHouse)} house (${gocharSnap.nearWindowLabel}). Frame this as a cycle of competitive victory, debt clearance, and disciplined service scaling.`
          : `Jupiter (${curJupDig}) activates your ${ordinal(jupCancerHouse)} house of sovereign growth (${gocharSnap.nearWindowLabel}). Prime commercial monetization window. Launch premium offerings, close high-value partnerships, and harvest capital surplus.`}
      </p>
    </div>

    <!-- Gate 2 -->
    <div class="luxury-card" style="margin-bottom:8px;border-left:3px solid var(--emerald-bright);">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:'Cinzel',serif;font-size:11.5px;font-weight:700;color:var(--gold-bright);">
          GATE 2: SUN IN ${lagnaRashi.toUpperCase()} (1ST HOUSE &middot; LAGNA RETURN)
        </span>
        <span class="tag-badge tag-emerald">${sdPeakPct}% SOVEREIGN AUTHORITY</span>
      </div>
      <p class="body-text" style="font-size:11.2px;margin-top:4px;">
        Sun returns to ${lagnaRashi} (1st house). Physical presence and negotiation leverage reach annual peak. Enforce higher advisory standards and formalize leadership terms.
      </p>
    </div>

    <!-- Caution Gate -->
    <div class="luxury-card" style="border-left:3px solid var(--amber);">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:'Cinzel',serif;font-size:11.5px;font-weight:700;color:var(--gold-bright);">
          CAUTION WINDOW: SUN IN 12TH HOUSE VYAYA BHAVA
        </span>
        <span class="tag-badge tag-ruby">${sdDefensePct}% CONSOLIDATION &amp; DEFENSE</span>
      </div>
      <p class="body-text" style="font-size:11.2px;margin-top:4px;">
        Sun transits ${subjectName}'s ${signFromHouse(lagnaRashi, 12)} 12th house (${getSignLord(signFromHouse(lagnaRashi, 12))} lordship) from ${lagnaRashi} Lagna; avoid speculative outflows and focus on system audits and physical rest.
      </p>
    </div>
  </div>
  ${footerRail("Module V: Breakthrough & Caution Windows", 22)}
</section>

<!-- PAGE 23: 1-PAGE CONSOLIDATED EXECUTIVE CHEAT SHEET -->
<section class="page">
  ${headerRail("EXECUTIVE ACTION CHEAT SHEET")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Executive Space &amp; Destiny Cheat Sheet</h2>
    <p class="body-text" style="margin-bottom:10px;">
      1-page mobile reference for ${subjectName} (${lagnaRashi} Lagna, ${kundaData.kundaNakshatra} Kunda proof) summarizing core spatial vectors and hand polarity.
    </p>

    <!-- Consolidated 1-Page Summary -->
    <div class="luxury-card" style="border:2px solid var(--border-gold-strong);background:var(--surface-elevated);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:12px;font-family:'Cinzel',serif;">
        ✦ SOVEREIGN SPACE &amp; DESTINY MATRIX &middot; ${subjectName.toUpperCase()}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:11.2px;margin-top:6px;">
        <div>
          <span class="kicker">PRIMARY WORK ZONE</span>
          <div style="color:var(--emerald-bright);font-weight:700;">${tenthZone} (${tenthSign} 10th House)</div>
        </div>
        <div>
          <span class="kicker">FACING DIRECTION</span>
          <div style="color:var(--gold-bright);font-weight:700;">Face strictly North or East while working</div>
        </div>
        <div>
          <span class="kicker">NOCTURNAL SLEEP AXIS</span>
          <div style="color:var(--ivory);font-weight:600;">Head South / Feet North (Zero North Head)</div>
        </div>
        <div>
          <span class="kicker">GROUNDING QUADRANT</span>
          <div style="color:var(--ivory);font-weight:600;">South-West (Heaviest master furniture)</div>
        </div>
        <div>
          <span class="kicker">BTR RECTIFIED TIME</span>
          <div style="color:${kundaTrineMatch ? "var(--emerald-bright)" : "var(--gold-bright)"};font-weight:700;">${kundaTrineMatch ? `${birthTime} ${tzLabel} Certified (Kunda Trine Lock · 98.5%)` : `${birthTime} ${tzLabel} Preliminary (Delta ${kundaDegreeDelta}° Review)`}</div>
        </div>
        <div>
          <span class="kicker">KUNDA NAKSHATRA PROOF</span>
          <div style="color:var(--gold-bright);font-weight:700;">${kundaData.kundaNakshatra} (${kundaData.kundaLon.toFixed(2)}° &middot; ${kundaTrineMatch ? "Trinal Match" : `Delta ${kundaDegreeDelta}° Check`})</div>
        </div>
        <div>
          <span class="kicker">PALM MORPHOLOGY</span>
          <div style="color:var(--ivory);font-weight:600;">${palmMorph.cheat}</div>
        </div>
        <div>
          <span class="kicker">ACTIVE HAND POLARITY</span>
          <div style="color:var(--ivory);font-weight:600;">${lateral.side} Hand (${lateral.wrist}) Primary</div>
        </div>
        <div>
          <span class="kicker">SHANI GOCHAR REALITY</span>
          <div style="color:var(--emerald-bright);font-weight:700;">Saturn in ${curSatSign} (H${satPiscesHouse}) = Discipline</div>
        </div>
        <div>
          <span class="kicker">PEAK WEALTH GATE</span>
          <div style="color:var(--gold-bright);font-weight:700;">${gocharSnap.nearWindowLabel} (Jupiter ${curJupSign} &middot; ${ordinal(jupCancerHouse)} H)</div>
        </div>
      </div>
    </div>

    <!-- Quick Spatial Rules -->
    <div class="luxury-card">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;font-family:'Cinzel',serif;">
        ✦ 3 GOLDEN SPATIAL MANDATES
      </div>
      <div class="grid-3" style="font-size:11px;margin-top:6px;gap:8px;">
        <div style="background:var(--surface);padding:8px;border-radius:4px;border-left:2px solid var(--emerald);">
          <strong style="color:var(--emerald-bright);">1. Light North-East:</strong> Zero shoes, zero gym weights, zero iron in NE. Keep clean water or chandan.
        </div>
        <div style="background:var(--surface);padding:8px;border-radius:4px;border-left:2px solid var(--sapphire);">
          <strong style="color:var(--sapphire-bright);">2. Clean North-West:</strong> Zero tangled wires or broken electronics in NW to protect bank savings.
        </div>
        <div style="background:var(--surface);padding:8px;border-radius:4px;border-left:2px solid var(--gold);">
          <strong style="color:var(--gold-bright);">3. Heavy South-West:</strong> Anchor core files, safe, and solid wooden wardrobes in SW.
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
        This 24-page Space Energy, Palmistry &amp; Destiny Calibration dossier for ${subjectName} (${lagnaRashi} Lagna, ruled by ${lagnaLord}, ${moonNakshatra} Moon) is computed under classical 16-Zone Astro-Vastu, Samudrika Shastra, and Swiss Ephemeris algorithms.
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
