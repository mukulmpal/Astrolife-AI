/**
 * ============================================================================
 * ASTROLIFE — AYURVEDIC MEDICAL & PSYCHOLOGICAL VITALITY SHIELD GENERATOR
 * ============================================================================
 * Ultra-luxury, print-perfect 24-page HTML-to-PDF generator for:
 * ⚕️ Ayurvedic Medical & Psychological Vitality Shield (pkg_ayurvedic_medical / ₹499)
 *
 * 5-Pillar Master Architecture:
 * 1. Pillar I: Constitutional Vitality & Natal Bio-Blueprint (Pages 1–5)
 * 2. Pillar II: Ayurvedic Tridosha & Sapta Dhatu Cellular Audit (Pages 6–10)
 * 3. Pillar III: Psychological Vitality & Cognitive Stress Shield (Pages 11–14)
 * 4. Pillar IV: Vimshottari Health Timeline & Transit Radar (Pages 15–18)
 * 5. Pillar V: Sacred Ayurveda Chikitsa, Astro-Sound & Upaya Protocols (Pages 19–24)
 *
 * Precision Shastric Calculations:
 * - Swiss Ephemeris DE431 planetary longitudes
 * - Classical Charaka Samhita, Sushruta Samhita, and Parashari Roga Siddhant
 * - Full Sanskrit Devanagari, IAST transliteration, and English translations
 * - Dedicated .mantra-devanagari CSS class with zero letter-spacing distortion
 * - Print-perfect CSS (@page { size: A4 portrait; margin: 0; }) with 24 exact pages.
 * ============================================================================
 */

import type { ChartData } from "../../astro-engine/calculations";
import type { PackageDossierOptions } from "../package-dossier-html-generator";
import {
  buildDynamicGocharSnapshot,
  getActiveDashaState,
  getPlanetLon,
  getPlanetNavtaraSafe,
  getSeekerAge,
  isDusthanaLord,
  resolveGender,
  resolveNakshatraIndexSafe,
  PLANET_WEEKDAYS,
} from "../dossier-shared-helpers";
import { calculateMedical, type MedicalResult } from "../../astro-engine/medical";
import {
  getPlanetaryDignity,
  getSignLord,
  ordinal,
  renderHumanImpactCardHtml,
  signFromHouse,
  withArticle
} from "../../astro/human-translator";

const RASHI_ANATOMY: Record<string, { organ: string; desc: string }> = {
  Aries: { organ: "Cranium, Brain & Head Circulation", desc: "Aries governs the cranial nerves, cerebral cortex, and arterial blood flow to the head. Ruled by Mars, your constitution is dynamic, fiery, and responsive to physical movement." },
  Taurus: { organ: "Vocal Cords, Throat, Thyroid & Cervical Spine", desc: "Taurus governs the throat, vocal mechanism, thyroid metabolism, and neck vertebrae. Ruled by Venus, your constitution thrives on steady rhythm, calm nourishment, and vocal harmony." },
  Gemini: { organ: "Bronchial Tubes, Shoulders, Arms & Nervous Synapses", desc: "Gemini governs the respiratory branches, shoulders, motor hands, and fast peripheral nervous signaling. Ruled by Mercury, your constitution is agile, intellectually active, and sensitive to air quality." },
  Cancer: { organ: "Chest, Thoracic Cavity, Stomach & Lymphatic Fluid", desc: "Cancer governs the gastric mucosa, lymphatic circulation, chest, and protective fluids. Ruled by the Moon, your physical vitality mirrors your emotional serenity and digestive hydration." },
  Leo: { organ: "Cardiovascular System, Heart & Spinal Architecture", desc: "Leo governs the cardiac muscle, coronary circulation, and the upper dorsal spine. Ruled by the Sun, your physical vessel embodies vital solar heat, strong posture, and natural leadership stamina." },
  Virgo: { organ: "Enteric Nervous System, Small Intestine & Abdomen", desc: "Virgo governs the abdominal cavity, small intestine, digestive enzyme synthesis, and the cellular enteric nervous system. Ruled by Mercury, your constitution is highly discerning and sensitive to bio-chemical purity." },
  Libra: { organ: "Kidneys, Adrenal Balance, Lumbar Spine & Skin", desc: "Libra governs renal filtration, fluid-electrolyte balance, and the lumbar spine. Ruled by Venus, your physical resilience requires harmonious hydration, low stress, and aesthetic balance." },
  Scorpio: { organ: "Pelvic Organs, Reproductive Vitality & Elimination", desc: "Scorpio governs reproductive vitality, prostate/uterine stamina, and deep cellular cleansing. Ruled by Mars, your vessel possesses profound regenerative phagocytosis and endurance." },
  Sagittarius: { organ: "Hepatic Reserve, Arteries, Hips & Thigh Muscles", desc: "Sagittarius governs liver glycogen synthesis, arterial elasticity, and locomotor strength. Ruled by Jupiter, your constitution benefits from spacious outdoor exercise and clean dietary intake." },
  Capricorn: { organ: "Skeletal Framework, Joints, Knees & Bone Mineralization", desc: "Capricorn governs the structural skeleton, knee joints, and calcium mineralization. Ruled by Saturn, your bodily vessel gains greater stamina and bone density through disciplined longevity regimens." },
  Aquarius: { organ: "Circulation, Calves, Ankles & Central Bio-Electricity", desc: "Aquarius governs central nervous system bio-electricity, calf muscles, and lower leg circulation. Ruled by Saturn, your body operates with high intellectual drive and needs regular circulatory pacing." },
  Pisces: { organ: "Lymphatic Drainage, Pineal Rhythm & Feet", desc: "Pisces governs lymphatic filtration, pineal melatonin synchronization, and the feet. Ruled by Jupiter, your vessel is deeply intuitive, highly receptive to sound therapy, and restorative sleep." },
};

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

function formatDMS(lon: number): string {
  const degInSign = Math.abs(lon % 30);
  const d = Math.floor(degInSign);
  const m = Math.floor((degInSign - d) * 60);
  const s = Math.floor(((degInSign - d) * 60 - m) * 60);
  return `${d}° ${String(m).padStart(2, "0")}' ${String(s).padStart(2, "0")}"`;
}

function renderNorthIndianChart(
  chart: ChartData,
  size = 220
): string {
  const houseContents: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) houseContents[h] = [];
  houseContents[1].push("As");

  const planetMap = chart.planets || {};
  for (const [name, pd] of Object.entries(planetMap)) {
    if (!pd) continue;
    const abbr = PLANET_ABBR[name] || name.slice(0, 2);
    const house = pd.house >= 1 && pd.house <= 12 ? pd.house : 1;
    const isRet = pd.retrograde;
    houseContents[house].push(abbr + (isRet ? "(R)" : ""));
  }

  const lagnaIndex = chart.lagnaNum !== undefined ? chart.lagnaNum : 5;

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

  return `<svg width="${size}" height="${size}" viewBox="0 0 360 360" class="kundli-svg" style="background:#09121E;border:1.5px solid var(--border-teal);border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,0.5);">
  <g stroke="#C9A961" stroke-width="0.75" fill="none" opacity="0.65">
    <rect x="10" y="10" width="340" height="340"/>
    <polygon points="180,10 350,180 180,350 10,180"/>
    <line x1="10" y1="10" x2="350" y2="350"/>
    <line x1="350" y1="10" x2="10" y2="350"/>
  </g>
  ${labels}
</svg>`;
}

export function generateAyurvedicMedicalDossierHTML(
  chart: ChartData,
  options: PackageDossierOptions = {}
): string {
  const subjectName = escapeHtml(options.customerName || chart.name || "Sacred Seeker");
  const orderId = escapeHtml(options.orderId || `MED_${Date.now().toString(36).toUpperCase()}`);

  const birthDate = chart.dob || "Recorded";
  const birthTime = chart.tob || "12:00";

  const lagnaRashi = chart.lagnaRashi || SIGN_NAMES[chart.lagnaNum || 0] || "Aries";
  const lagnaLord = SIGN_LORDS[lagnaRashi] || "Mars";
  const lagneshData = chart.planets?.[lagnaLord];
  const lagnaIndex = chart.lagnaNum !== undefined ? chart.lagnaNum : SIGN_NAMES.indexOf(lagnaRashi);
  const anatomy = RASHI_ANATOMY[lagnaRashi] || RASHI_ANATOMY["Aries"];
  const fifthSign = SIGN_NAMES[(lagnaIndex + 4) % 12];
  const eleventhSign = SIGN_NAMES[(lagnaIndex + 10) % 12];

  const moonPlanet = chart.planets?.["Moon"];
  const moonRashi = moonPlanet?.sign || "Leo";
  const nakshatra = moonPlanet?.nakshatra || "Uttara Phalguni";
  const moonPada = moonPlanet?.pada || 1;

  const resolvedGender = resolveGender(options, chart);
  const seekerAge = getSeekerAge(chart.dob);
  const seekerAgeStr = typeof seekerAge === "number" ? `${seekerAge} years` : "Recorded";

  const sunPlanet = chart.planets?.["Sun"];
  const sunRashi = sunPlanet?.sign || "Gemini";

  const marsPlanet = chart.planets?.["Mars"];
  const mercuryPlanet = chart.planets?.["Mercury"];
  const jupiterPlanet = chart.planets?.["Jupiter"];
  const saturnPlanet = chart.planets?.["Saturn"];
  const rahuPlanet = chart.planets?.["Rahu"];

  const dashaState = getActiveDashaState(chart);
  const activeDasha = dashaState.activeDasha || "Unavailable";
  const activeAntar = dashaState.activeAntar || "Unavailable";

  // Calculate Medical Profile from Engine
  const med: MedicalResult = calculateMedical(chart);

  // Fallback defaults if engine fields are sparse
  const vataPct = med.tridoshaBreakdown?.vata ?? 38;
  const pittaPct = med.tridoshaBreakdown?.pitta ?? 40;
  const kaphaPct = med.tridoshaBreakdown?.kapha ?? 22;
  const dominantDosha = med.tridoshaBreakdown?.dominant || "Pitta-Vata";
  const ojasScore = med.ojasScore ?? 78;
  const ojasRating = med.ojasRating || "Robust Resilience";
  const agniType = med.agniProfile?.type || "Samagni";
  const agniTitle = med.agniProfile?.title || `${agniType} (${agniType === "Samagni" ? "Balanced" : agniType === "Tikshnagni" ? "Sharp Pitta" : agniType === "Vishamagni" ? "Variable Vata" : "Slow Kapha"} Agni)`;
  const agniSanskrit = med.agniProfile?.sanskrit || "समाग्नि (Digestive Metabolism)";
  const agniSub = agniType === "Samagni" ? "Balanced Enzymatic Tone" : agniType === "Tikshnagni" ? "Sharp Pitta Fire" : agniType === "Vishamagni" ? "Irregular Vata Digestion" : "Sluggish Kapha Metabolism";
  const agniDesc = agniType === "Samagni"
    ? "Your metabolic fire is classified as <strong>Samagni (Balanced Agni)</strong>. Unlike <em>Tikshnagni</em> (excessive burning fire) or <em>Mandagni</em> (sluggish fire), Samagni digests meals smoothly within 3 to 4 hours and maintains steady blood glucose."
    : agniType === "Tikshnagni"
    ? "Your metabolic fire is classified as <strong>Tikshnagni (Sharp Pitta Agni)</strong>. Your digestive enzymes burn rapidly, creating strong appetite and occasional acidity if meals are delayed. Cooling grains, ghee, and regular meal times prevent hyperacidity."
    : agniType === "Vishamagni"
    ? "Your metabolic fire is classified as <strong>Vishamagni (Variable Vata Agni)</strong>. Appetite and digestion fluctuate with stress, travel, or irregular schedules. Warm cooked meals, ginger-cumin infusions, and fixed meal timings stabilize absorption."
    : "Your metabolic fire is classified as <strong>Mandagni (Slow Kapha Agni)</strong>. Digestion proceeds steadily but slowly, requiring light, warm, gently spiced meals and zero iced beverages to prevent sluggishness or Ama accumulation.";

  const prakritiSub = dominantDosha.includes("-") ? "Dual-Dosha Metabolic Core" : "Single-Dosha Metabolic Core";
  const sunHouse = sunPlanet?.house || 1;
  const sunDignity = getPlanetaryDignity("Sun", sunRashi);
  const moonHouse = moonPlanet?.house || 1;
  const marsHouse = marsPlanet?.house || 1;
  const mercuryHouse = mercuryPlanet?.house || 1;
  const rahuHouse = rahuPlanet?.house || 1;

  // Compute real Jaimini AK & AmK across 7 grahas
  const sevenGrahas = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
  const sortedByDeg = sevenGrahas
    .map(p => ({ p, deg: ((getPlanetLon(chart.planets?.[p]) || chart.planets?.[p]?.degree || 0) % 30 + 30) % 30 }))
    .sort((a, b) => b.deg - a.deg);
  const akPlanet = sortedByDeg[0]?.p || "Moon";
  const amkPlanet = sortedByDeg[1]?.p || "Mercury";
  const akPd = chart.planets?.[akPlanet];
  const akDegStr = formatDMS(getPlanetLon(akPd) || akPd?.degree || 0).slice(0, 6);

  // Dynamic Dusthana (6, 8, 12) and Recovery/Family houses
  const occupantsInHouse = (h: number): string[] =>
    Object.entries(chart.planets || {})
      .filter(([, pd]) => pd && pd.house === h)
      .map(([name]) => name);

  const h6Sign = signFromHouse(lagnaRashi, 6);
  const h6Lord = getSignLord(h6Sign);
  const h6LordHouse = chart.planets?.[h6Lord]?.house || 6;
  const h6Occ = occupantsInHouse(6);

  const h8Sign = signFromHouse(lagnaRashi, 8);
  const h8Lord = getSignLord(h8Sign);
  const h8LordHouse = chart.planets?.[h8Lord]?.house || 8;
  const h8Occ = occupantsInHouse(8);

  const h12Sign = signFromHouse(lagnaRashi, 12);
  const h12Lord = getSignLord(h12Sign);
  const h12LordHouse = chart.planets?.[h12Lord]?.house || 12;
  const h12Occ = occupantsInHouse(12);

  const h5Sign = signFromHouse(lagnaRashi, 5);
  const h5Lord = getSignLord(h5Sign);
  const SIGN_ELEMENT_MAP: Record<string, string> = {
    Aries: "Fire", Leo: "Fire", Sagittarius: "Fire",
    Taurus: "Earth", Virgo: "Earth", Capricorn: "Earth",
    Gemini: "Air", Libra: "Air", Aquarius: "Air",
    Cancer: "Water", Scorpio: "Water", Pisces: "Water",
  };
  const h5Element = SIGN_ELEMENT_MAP[h5Sign] || "Earth";
  const h5Modality = h5Element === "Earth"
    ? "Naturopathy, Osteopathic Structural Alignment, and Ayurvedic Panchakarma"
    : h5Element === "Fire"
    ? "Metabolic Agni Conditioning, Marma Acupressure, and Surya Chikitsa"
    : h5Element === "Water"
    ? "Hydrotherapy (Snan-Aushadhi), Rasayana Tonics, and Sound Healing"
    : "Pranayama Breathwork, Nervous System Reset, and Herbal Aromatherapy";

  // D-9 rows with real dignity-aware synthesis
  const d9Rows = sevenGrahas.map(p => {
    const pd = chart.planets?.[p];
    const sign = pd?.sign || "Aries";
    const house = pd?.house || 1;
    const d9 = pd?.navamsha || sign;
    const isVargottama = d9 === sign;
    const d9Dignity = getPlanetaryDignity(p, String(d9));
    const dignitySynthesis = isVargottama
      ? `Vargottama in ${d9}; deep constitutional lock and high cellular recovery`
      : d9Dignity === "Exalted"
      ? `Exalted in ${d9}; peak latent tissue vitality and immune reserve`
      : d9Dignity === "Own" || d9Dignity === "Moolatrikona"
      ? `${d9Dignity} sign ${d9}; self-sufficient cellular repair and stability`
      : d9Dignity === "Debilitated"
      ? `Debilitated in ${d9}; requires conscious lifestyle &amp; Rasayana support`
      : `${d9Dignity} placement in ${d9}; steady tissue regeneration with routine care`;
    const tissueMap: Record<string, string> = {
      Sun: "Asthi (Bones), Eye Vitality",
      Moon: "Rasa (Lymph), Pineal Cycle",
      Mars: "Mamsa (Muscles), Bone Marrow",
      Mercury: "Majja (Nerves), Skin Boundary",
      Jupiter: "Meda (Lipid), Liver Reserve",
      Venus: "Shukra (Endocrine Ojas)",
      Saturn: "Asthi (Joints), Teeth, Longevity"
    };
    return `<tr>
      <td><strong style="color:var(--gold-bright);">${p}</strong></td>
      <td>${sign} &middot; ${ordinal(house)}</td>
      <td>${d9}${isVargottama ? " (Vargottama)" : ""}</td>
      <td>${dignitySynthesis}</td>
      <td>${tissueMap[p] || "Somatic Equilibrium"}</td>
    </tr>`;
  }).join("\n");

  // Compact Dual-Layer HumanImpactCard strips for Pages 4, 5, 11, 15, 17
  const dusthanaHumanCard = renderHumanImpactCardHtml({
    tier: ojasScore >= 75 ? "TIER_HIGH" : ojasScore >= 60 ? "TIER_MID" : "TIER_LOW",
    badge: ojasScore >= 75 ? "Your Natural Edge" : ojasScore >= 60 ? "Steady Engine (Needs Structure)" : "Your Blind Spot & Fix",
    title: `Stress & Recovery Snapshot (${lagnaRashi} Lagna)`,
    plainWords: `Your body handles daily workload best when you protect your ${ordinal(h6LordHouse)} and ${ordinal(h12LordHouse)} house rhythms. Acute fatigue shows up first in your ${RASHI_ANATOMY[h6Sign]?.organ.split(",")[0].toLowerCase() || "nervous system"} before affecting deeper stamina.`,
    watchOutFor: `Ignoring early sleep or hydration signals when ${h12Occ.length ? h12Occ.join(" & ") : h12Lord} pressure builds up.`,
    nextMove: `Schedule a fixed 10-minute wind-down before sleep tonight and hydrate with warm water first thing tomorrow.`,
    shastricProof: `6th: ${h6Sign} (${h6Lord} in H${h6LordHouse}) · 8th: ${h8Sign} (${h8Lord} in H${h8LordHouse}) · 12th: ${h12Sign} (${h12Occ.join("+") || h12Lord})`
  }, { customStyle: "margin-bottom:8px;padding:8px 10px;" });

  const d9HumanCard = renderHumanImpactCardHtml({
    tier: "TIER_MID",
    badge: "Steady Engine (Needs Structure)",
    title: `Long-Term Cellular Resilience (${akPlanet} Atmakaraka)`,
    plainWords: `${subjectName}'s deeper tissue resilience is anchored by ${lagnaLord} in ${lagneshData?.navamsha || lagnaRashi} (D-9) and Atmakaraka ${akPlanet}, rewarding consistent ${dominantDosha} routines.`,
    watchOutFor: `Relying on youthful stamina while neglecting ${dominantDosha} meal and sleep schedules.`,
    nextMove: `Anchor one daily ${lagnaLord}-supporting Rasayana habit at a fixed lunch hour for 14 days.`,
    shastricProof: `Lagnesh ${lagnaLord} D-9: ${lagneshData?.navamsha || lagnaRashi} · AK: ${akPlanet} (${akDegStr})`
  }, { customStyle: "margin-top:8px;margin-bottom:0;padding:8px 10px;" });

  const cognitiveHumanCard = renderHumanImpactCardHtml({
    tier: moonHouse === 6 || moonHouse === 8 || moonHouse === 12 ? "TIER_LOW" : "TIER_MID",
    badge: moonHouse === 6 || moonHouse === 8 || moonHouse === 12 ? "Your Blind Spot & Fix" : "Steady Engine (Needs Structure)",
    title: `Mental Bandwidth & Stress Buffer (${moonRashi} Moon)`,
    plainWords: `With Moon in ${moonRashi} (${ordinal(moonHouse)} house) and Mercury in ${mercuryPlanet?.sign || "its sign"} (${ordinal(mercuryHouse)} house), ${subjectName}'s mind processes input rapidly; ${moonHouse === 12 ? "quiet evenings are essential to recharge." : "firm work boundaries protect clarity."}`,
    watchOutFor: `Overstimulating ${moonRashi} nervous reserves through late-night screens.`,
    nextMove: `Take a 20-minute screen-free walk before ${lagnaRashi} evening dinner.`,
    shastricProof: `Moon: ${moonRashi} H${moonHouse} · Mercury: ${mercuryPlanet?.sign || "-"} H${mercuryHouse} · Rahu: ${rahuPlanet?.sign || "-"} H${rahuHouse}`
  }, { customStyle: "margin-top:8px;margin-bottom:0;padding:8px 10px;" });

  const dashaHumanCard = renderHumanImpactCardHtml({
    tier: "TIER_MID",
    badge: "Steady Engine (Needs Structure)",
    title: `Current Health Chapter: ${activeDasha} Mahadasha`,
    plainWords: `Your ${activeDasha} period sets the pace for which body systems carry the heaviest load right now. Matching your exercise and meal timing to ${activeDasha}'s rhythm prevents burnout.`,
    watchOutFor: `Pushing through ${activeDasha} workload fatigue across ${h6Sign} stress days without recovery.`,
    nextMove: `Protect 7.5 hours of ${moonRashi} lunar rest tonight and finish dinner before 8:30 PM.`,
    shastricProof: `Active MD: ${activeDasha} · Lagnesh: ${lagnaLord} (H${lagneshData?.house || 1}) · Ojas: ${ojasScore}/100`
  }, { customStyle: "margin-top:8px;margin-bottom:0;padding:8px 10px;" });

  const medGochar = buildDynamicGocharSnapshot(lagnaIndex, Number(chart?.tz ?? 5.5));
  const piscesSaturnH = medGochar.current.saturn.house;
  const cancerJupH = medGochar.current.jupiter.house;
  const curSatMedSign = medGochar.current.saturn.sign;
  const curJupMedSign = medGochar.current.jupiter.sign;
  const curJupMedDig = medGochar.current.jupiter.dignityTag;

  const transitHumanCard = renderHumanImpactCardHtml({
    tier: cancerJupH === 6 || cancerJupH === 8 || cancerJupH === 12 ? "TIER_MID" : "TIER_HIGH",
    badge: cancerJupH === 6 || cancerJupH === 8 || cancerJupH === 12 ? "Steady Engine (Needs Structure)" : "Your Natural Edge",
    title: `${medGochar.nowYear}–${medGochar.nowYear + 1} Transit Outlook (Jupiter in ${ordinal(cancerJupH)} House)`,
    plainWords: `Jupiter (${curJupMedDig}) activates your ${ordinal(cancerJupH)} house, while Saturn in ${curSatMedSign} tests discipline in your ${ordinal(piscesSaturnH)} house. Together, they reward structured preventive care and steady posture.`,
    watchOutFor: `Skipping mobility or hydration across ${lagnaRashi} sprints during Saturn's ${ordinal(piscesSaturnH)} transit.`,
    nextMove: `Add 10 minutes of gentle posture decompression tomorrow to support ${lagnaLord}.`,
    shastricProof: `Saturn ${curSatMedSign}: H${piscesSaturnH} · Jupiter ${curJupMedSign}: H${cancerJupH} · Next Yr Jup: ${medGochar.yearAhead.jupiter.sign} (H${medGochar.yearAhead.jupiter.house})`
  }, { customStyle: "margin-top:8px;margin-bottom:0;padding:8px 10px;" });

  const headerRail = (sectionTitle: string) => `
    <div class="page-rail">
      <span class="brand">✦ AstroLife Sovereign Vitality Vault</span>
      <span class="section-tag">${sectionTitle}</span>
      <span class="kicker">REF: ${orderId}</span>
    </div>
  `;

  const footerRail = (moduleTitle: string, pageNum: number) => `
    <div class="footer-rail">
      <span>${moduleTitle} &middot; Confidential Clinical-Vedic Dossier</span>
      <span>Page ${pageNum} of 24</span>
    </div>
  `;

  const tzLabel = Number(chart?.tz ?? 5.5) === 5.5 ? "IST" : `UTC${Number(chart?.tz ?? 0) >= 0 ? "+" : ""}${Number(chart?.tz ?? 0)}`;
  const medNowYear = new Date().getFullYear();
  const birthNakIdx = resolveNakshatraIndexSafe(nakshatra, moonPlanet?.lon);
  const dhatuBadge = (planets: string[]): { badgeClass: string; tagText: string; isStrained: boolean } => {
    let strain = 0;
    let strong = 0;
    for (const p of planets) {
      const pd = chart.planets?.[p];
      const h = pd?.house || 1;
      const dig = getPlanetaryDignity(p, pd?.sign || lagnaRashi).toLowerCase();
      if ([6, 8, 12].includes(h)) strain += 1;
      if (p !== lagnaLord && isDusthanaLord(p, lagnaIndex)) strain += 1;
      if (dig.includes("debilitated") || dig.includes("enemy")) strain += 1;
      if (dig.includes("exalted") || dig.includes("own") || [1, 4, 5, 9, 10].includes(h)) strong += 1;
    }
    if (strain >= 2) {
      return { badgeClass: "tag-ruby", tagText: `GOVERNOR${planets.length > 1 ? "S" : ""}: ${planets.join(" / ").toUpperCase()} &middot; SENSITIVE`, isStrained: true };
    }
    if (strain === 1) {
      return { badgeClass: "tag-amber", tagText: `GOVERNOR${planets.length > 1 ? "S" : ""}: ${planets.join(" / ").toUpperCase()} &middot; MONITOR`, isStrained: true };
    }
    if (strong >= planets.length) {
      return { badgeClass: "tag-emerald", tagText: `GOVERNOR${planets.length > 1 ? "S" : ""}: ${planets.join(" / ").toUpperCase()} &middot; RESILIENT`, isStrained: false };
    }
    return { badgeClass: "tag-gold", tagText: `GOVERNOR${planets.length > 1 ? "S" : ""}: ${planets.join(" / ").toUpperCase()} &middot; BALANCED`, isStrained: false };
  };
  const dhatuRasa = dhatuBadge(["Moon"]);
  const dhatuRakta = dhatuBadge(["Mars", "Sun"]);
  const dhatuMamsa = dhatuBadge(["Mars"]);
  const dhatuMeda = dhatuBadge(["Jupiter"]);
  const dhatuAsthi = dhatuBadge(["Saturn", "Sun"]);
  const dhatuMajja = dhatuBadge(["Mercury", "Mars"]);
  const dhatuShukra = dhatuBadge(["Venus"]);

  const computeMdHealthRisk = (planet: string) => {
    const pd = chart.planets?.[planet];
    const house = pd?.house || 1;
    const sign = pd?.sign || lagnaRashi;
    const dignity = getPlanetaryDignity(planet, sign).toLowerCase();
    const nav = getPlanetNavtaraSafe(chart, planet, birthNakIdx);
    const isDusthana = planet !== lagnaLord && isDusthanaLord(planet, lagnaIndex);
    let risk = 30;
    if (isDusthana) risk += 16;
    if ([6, 8, 12].includes(house)) risk += 14;
    if (nav.isFriction) risk += 12;
    if (dignity.includes("debilitated") || dignity.includes("enemy")) risk += 10;
    if (planet === lagnaLord) risk -= 12;
    if (dignity.includes("exalted") || dignity.includes("own") || dignity.includes("friend")) risk -= 8;
    const pct = Math.min(82, Math.max(12, Math.round(risk)));
    const grade = pct >= 62 ? "Elevated" : pct >= 45 ? "Moderate" : pct >= 32 ? "Low-Mod" : "Low";
    const badgeClass = pct >= 62 ? "tag-ruby" : pct >= 45 ? "tag-amber" : pct >= 32 ? "tag-gold" : "tag-emerald";
    return { pct, grade, badgeClass, nav, house };
  };
  const MD_HEALTH_SPECS = [
    { p: "Ketu", label: "Ketu", color: "var(--purple-bright)", dur: "7 Years", organ: "Pineal gland, nerve endings, viral sensitivity", vuln: "Subconscious restlessness, psychosomatic fatigue" },
    { p: "Venus", label: "Venus (Shukra)", color: "var(--gold-bright)", dur: "20 Years", organ: "Endocrine system, kidneys, reproductive vitality", vuln: "Endocrine sugar/lipid load; guard indulgence" },
    { p: "Sun", label: "Sun (Surya)", color: "var(--ruby-bright)", dur: "6 Years", organ: "Cardiac rhythm, spine, eyesight, cranial heat", vuln: "Pitta heat spikes, eye strain, solar burnout" },
    { p: "Moon", label: "Moon (Chandra)", color: "var(--teal-bright)", dur: "10 Years", organ: "Lymphatic drainage, sleep quality, mucosal fluids", vuln: "Circadian fatigue, fluid sensitivity, emotional load" },
    { p: "Mars", label: "Mars (Mangala)", color: "var(--ruby)", dur: "7 Years", organ: "Muscular tissue, blood pressure, bile, adrenal drive", vuln: "Inflammatory heat, physical exertion sprains" },
    { p: "Rahu", label: "Rahu", color: "var(--amber)", dur: "18 Years", organ: "Enteric gut-brain axis, neurological tone, teeth", vuln: "Irregular meal timing, digital sensory fatigue" },
    { p: "Jupiter", label: "Jupiter (Guru)", color: "var(--gold)", dur: "16 Years", organ: "Liver metabolism, arterial lipid balance, cellular repair", vuln: "Hepatic richness &amp; adipose storage pace" },
    { p: "Saturn", label: "Saturn (Shani)", color: "var(--teal)", dur: "19 Years", organ: "Skeletal bones, teeth, knees, joints, longevity", vuln: "Joint stiffness &amp; dry tissue rigidity under stress" },
    { p: "Mercury", label: "Mercury (Budha)", color: "var(--emerald)", dur: "17 Years", organ: "Nervous system, speech, skin, respiratory ease", vuln: "Neural overdrive; requires deep mental rest" },
  ];
  const mdRiskRowsHtml = MD_HEALTH_SPECS.map((spec) => {
    const res = computeMdHealthRisk(spec.p);
    const isActiveMd = activeDasha === spec.p;
    return `
        <tr${isActiveMd ? ' style="background:rgba(139,92,246,0.14);"' : ""}>
          <td><strong style="color:${spec.color};">${spec.label}</strong>${isActiveMd ? ' <span style="font-size:8.5px;color:var(--gold-bright);">(ACTIVE)</span>' : ""}</td>
          <td>${spec.dur}</td>
          <td>${lagnaLord === spec.p ? "<strong>Lagna Lord!</strong> " : ""}${spec.organ}</td>
          <td>${spec.vuln} (H${res.house} &middot; ${res.nav.name} Tara)</td>
          <td><span class="tag-badge ${res.badgeClass}">${res.grade} &middot; ${res.pct}%</span></td>
        </tr>`;
  }).join("");

  const ACTIVE_MD_AGENDA: Record<string, string> = {
    Sun: "cardiac rhythm, spinal posture, ocular strain, and cranial Pitta regulation",
    Moon: "lymphatic hydration, circadian sleep latency, and autonomic emotional steadiness",
    Mars: "muscular drive, blood pressure regulation, and Pitta heat discharge",
    Mercury: "nervous transmission speed, thyroid/respiratory tone, and mental recovery",
    Jupiter: "liver glycogen, lipid balance, and steady Ojas tissue repair",
    Venus: "endocrine harmony, kidney filtration, and refined cellular Ojas",
    Saturn: "skeletal joints, knee/dental mineral density, and steady metabolic pacing",
    Rahu: "enteric vagal signaling, circadian regularity, and sensory decompression",
    Ketu: "nerve endings, pineal sleep cycles, and immune boundary clarity",
  };
  const somaticBase = (b: number, h: number) => Math.min(95, Math.max(62, b + (([1, 4, 5, 9, 10, 11].includes(h) ? 4 : -4)) + (((chart.lagnaNum ?? 0) * 2 + h) % 5) - 2));
  const somaticStamina = somaticBase(82, lagneshData?.house || 1);
  const somaticHeat = somaticBase(78, sunHouse);
  const somaticLymph = somaticBase(74, moonHouse);
  const somaticRepair = somaticBase(77, marsHouse);
  const cogStressIdx = Math.min(48, Math.max(14, 22 + ([6, 8, 12].includes(moonHouse) ? 10 : 0) + ((chart.lagnaNum ?? 0) % 7)));
  const cogStressLabel = cogStressIdx <= 24 ? "LOW" : cogStressIdx <= 34 ? "LOW-MODERATE" : "MODERATE";
  const isVataDom = dominantDosha.toLowerCase().includes("vata");
  const isKaphaDom = dominantDosha.toLowerCase().includes("kapha");
  const isPittaDom = dominantDosha.toLowerCase().includes("pitta");
  const domLower = dominantDosha.toLowerCase();
  const primaryDoshaTier: "kapha" | "vata" | "pitta" = domLower.startsWith("kapha") || (isKaphaDom && !isVataDom && !isPittaDom)
    ? "kapha"
    : domLower.startsWith("vata") || (isVataDom && !domLower.startsWith("pitta"))
      ? "vata"
      : "pitta";
  const powerHerb = isKaphaDom ? "Trikatu &amp; Guduchi" : isVataDom ? "Ashwagandha &amp; Bala" : "Brahmi &amp; Ghee";
  const restorativeHz = isKaphaDom ? "417 &amp; 285 Hz" : isVataDom ? "396 &amp; 141 Hz" : "528 &amp; 174 Hz";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>AstroLife — Ayurvedic Medical &amp; Psychological Vitality Shield · ${subjectName}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Serif+Devanagari:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&family=Rozha+One&display=swap');

:root {
  --bg-deep: #050B14;
  --bg-card: #0A1322;
  --surface: #0E1A2D;
  --surface-elevated: #13243D;
  --gold: #C9A961;
  --gold-bright: #E5C985;
  --gold-dim: #8C7440;
  --border-gold: rgba(201, 169, 97, 0.28);
  --border-gold-strong: rgba(201, 169, 97, 0.55);
  --ivory: #F5EFEB;
  --ivory-dim: #D6CEBE;
  --ivory-mute: #9E9689;
  --teal: #0284C7;
  --teal-bright: #38BDF8;
  --border-teal: rgba(56, 189, 248, 0.3);
  --emerald: #059669;
  --emerald-bright: #10B981;
  --sapphire: #2563EB;
  --sapphire-bright: #3B82F6;
  --ruby: #DC2626;
  --ruby-bright: #EF4444;
  --purple: #8B5CF6;
  --purple-bright: #A78BFA;
  --amber: #D97706;
}

@page {
  size: A4 portrait;
  margin: 0;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: 'Inter', sans-serif;
  background-color: var(--bg-deep);
  color: var(--ivory);
  font-size: 11px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -webkit-print-color-adjust: exact;
}

.page {
  width: 794px;
  height: 1123px;
  max-height: 1123px;
  overflow: hidden;
  position: relative;
  page-break-after: always;
  background-color: var(--bg-deep);
  padding: 40px 48px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.page-cover {
  justify-content: space-between;
}

.page-rail {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 8.5px;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  color: var(--ivory-mute);
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-gold);
}

.page-rail .brand {
  color: var(--teal-bright);
  font-weight: 700;
}

.page-rail .section-tag {
  color: var(--gold-bright);
  font-weight: 600;
}

.footer-rail {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 8px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--ivory-mute);
  padding-top: 10px;
  border-top: 1px solid rgba(201, 169, 97, 0.2);
}

.display-xl {
  font-family: 'Cinzel', serif;
  font-weight: 700;
  color: var(--gold-bright);
  line-height: 1.15;
  letter-spacing: 0.04em;
}

.display-l {
  font-family: 'Cinzel', serif;
  font-weight: 600;
  color: var(--gold-bright);
  font-size: 17px;
  line-height: 1.25;
  letter-spacing: 0.03em;
}

.display-m {
  font-family: 'Cinzel', serif;
  font-weight: 600;
  color: var(--gold);
  font-size: 13.5px;
  line-height: 1.3;
}

.kicker {
  font-family: 'JetBrains Mono', monospace;
  font-size: 9px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--teal-bright);
}

.body-text {
  font-size: 11.2px;
  line-height: 1.55;
  color: var(--ivory-dim);
}

.luxury-card {
  background: var(--bg-card);
  border: 1px solid var(--border-gold);
  border-radius: 6px;
  padding: 12px 14px;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 10.2px;
}

.data-table th {
  background: var(--surface-elevated);
  color: var(--gold-bright);
  font-family: 'Cinzel', serif;
  font-size: 8.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 6px 8px;
  border-bottom: 1px solid var(--border-gold-strong);
  text-align: left;
}

.data-table td {
  padding: 5px 8px;
  border-bottom: 1px solid rgba(201, 169, 97, 0.12);
  color: var(--ivory-dim);
}

.tag-badge {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.tag-emerald { background: rgba(16, 185, 129, 0.15); color: var(--emerald-bright); border: 1px solid rgba(16, 185, 129, 0.4); }
.tag-teal { background: rgba(56, 189, 248, 0.15); color: var(--teal-bright); border: 1px solid rgba(56, 189, 248, 0.4); }
.tag-sapphire { background: rgba(59, 130, 246, 0.15); color: var(--sapphire-bright); border: 1px solid rgba(59, 130, 246, 0.4); }
.tag-purple { background: rgba(139, 92, 246, 0.15); color: var(--purple-bright); border: 1px solid rgba(139, 92, 246, 0.4); }
.tag-gold { background: rgba(201, 169, 97, 0.15); color: var(--gold-bright); border: 1px solid rgba(201, 169, 97, 0.4); }
.tag-ruby { background: rgba(239, 68, 68, 0.15); color: var(--ruby-bright); border: 1px solid rgba(239, 68, 68, 0.4); }
.tag-amber { background: rgba(217, 119, 6, 0.15); color: var(--amber); border: 1px solid rgba(217, 119, 6, 0.4); }

.kundli-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 6px;
}

.mantra-devanagari, .devanagari-safe {
  font-family: 'Noto Serif Devanagari', 'Noto Sans Devanagari', serif;
  font-weight: 600;
  font-size: 14.5px;
  color: var(--gold-bright);
  text-align: center;
  margin: 4px 0;
  line-height: 1.6;
  letter-spacing: 0 !important;
}

.progress-bar-wrap {
  background: rgba(255, 255, 255, 0.08);
  border-radius: 4px;
  height: 8px;
  overflow: hidden;
  margin-top: 3px;
}
.progress-bar-fill {
  height: 100%;
  border-radius: 4px;
}
</style>
</head>
<body>

<!-- PAGE 1: COVER & SEEKER CLINICAL-VEDIC ANCHOR -->
<section class="page page-cover">
  <div class="page-rail">
    <span class="brand">✦ AstroLife Sovereign Vitality Vault</span>
    <span class="kicker">REF: ${orderId}</span>
  </div>

  <div style="text-align:center;margin-top:10px;">
    <div class="kicker" style="letter-spacing:0.25em;color:var(--teal-bright);margin-bottom:8px;">
      ✦ 4-IN-1 CLINICAL VEDIC HEALTH BLUEPRINT ✦
    </div>
    <h1 class="display-xl" style="font-size:26px;margin-bottom:10px;">
      Ayurvedic Medical &amp;<br/>Psychological Vitality Shield
    </h1>
    <div style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:14px;color:var(--ivory-dim);max-width:580px;margin:0 auto 14px;">
      Exhaustive 24-page preventive bio-astrological audit mapping planetary dusthanas to bodily organs, Tridosha balance, neuro-cognitive stress, and restorative Solfeggio sound therapy.
    </div>
    <div style="text-align:center;font-family:'Cinzel',serif;font-size:9.5px;letter-spacing:0.2em;color:var(--gold-bright);margin-bottom:8px;">
      PREPARED EXCLUSIVELY FOR: ${subjectName.toUpperCase()}
    </div>
  </div>

  <!-- Diagnostic Matrix -->
  <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);background:var(--surface);">
    <div style="display:flex;justify-content:space-between;border-bottom:1px solid var(--border-gold);padding-bottom:6px;margin-bottom:8px;">
      <span class="kicker" style="color:var(--gold-bright);">SEEKER VITALITY EPHEMERIS</span>
      <span class="kicker" style="color:var(--teal-bright);">${birthDate} &middot; ${birthTime} ${tzLabel}</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;text-align:center;">
      <div>
        <div class="kicker">ASCENDANT</div>
        <div style="font-weight:700;font-size:12.5px;color:var(--gold-bright);">${lagnaRashi}</div>
        <div style="font-size:9px;color:var(--ivory-mute);">${formatDMS(chart.lagnaLon || 0)}</div>
      </div>
      <div>
        <div class="kicker">MOON (CHANDRA)</div>
        <div style="font-weight:700;font-size:12.5px;color:var(--teal-bright);">${moonRashi}</div>
        <div style="font-size:9px;color:var(--ivory-mute);">${nakshatra} (Pada ${moonPada})</div>
      </div>
      <div>
        <div class="kicker">SEEKER AGE &amp; GENDER</div>
        <div style="font-weight:700;font-size:12.5px;color:var(--gold-bright);">${seekerAgeStr}</div>
        <div style="font-size:9px;color:var(--ivory-mute);">${resolvedGender ? (resolvedGender === "female" ? "Female" : "Male") : "Recorded"}</div>
      </div>
      <div>
        <div class="kicker">ACTIVE DASHA</div>
        <div style="font-weight:700;font-size:12.5px;color:var(--purple-bright);">${activeDasha} &mdash; ${activeAntar}</div>
        <div style="font-size:9px;color:var(--ivory-mute);">Vimshottari Engine</div>
      </div>
    </div>
  </div>

  <!-- 4 Core Bio-Astrological Gauges -->
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
    <div class="luxury-card" style="border-top:2px solid var(--emerald-bright);">
      <div class="kicker" style="color:var(--emerald-bright);">1. OJAS IMMUNITY</div>
      <div style="font-weight:700;font-size:13.5px;color:var(--gold-bright);margin:2px 0;">${ojasScore} / 100</div>
      <div style="font-size:9px;color:var(--ivory-dim);">${ojasRating}</div>
    </div>
    <div class="luxury-card" style="border-top:2px solid var(--teal-bright);">
      <div class="kicker" style="color:var(--teal-bright);">2. NATAL PRAKRITI</div>
      <div style="font-weight:700;font-size:13.5px;color:var(--gold-bright);margin:2px 0;">${dominantDosha}</div>
      <div style="font-size:9px;color:var(--ivory-dim);">${prakritiSub}</div>
    </div>
    <div class="luxury-card" style="border-top:2px solid var(--amber);">
      <div class="kicker" style="color:var(--amber);">3. JATHARAGNI</div>
      <div style="font-weight:700;font-size:13.5px;color:var(--gold-bright);margin:2px 0;">${agniType}</div>
      <div style="font-size:9px;color:var(--ivory-dim);">${agniSub}</div>
    </div>
    <div class="luxury-card" style="border-top:2px solid var(--purple-bright);">
      <div class="kicker" style="color:var(--purple-bright);">4. RESTORATIVE HZ</div>
      <div style="font-weight:700;font-size:13.5px;color:var(--gold-bright);margin:2px 0;">${restorativeHz}</div>
      <div style="font-size:9px;color:var(--ivory-dim);">Cellular &amp; Neuro Grounding</div>
    </div>
  </div>

  <div style="text-align:center;">
    <div style="display:inline-block;padding:6px 16px;background:rgba(2,132,199,0.08);border:1px solid rgba(2,132,199,0.3);border-radius:20px;font-family:'Cinzel',serif;font-size:9px;letter-spacing:0.14em;color:var(--teal-bright);">
      ✦ DETERMINISTIC MEDICAL SHASTRA &middot; CHARAKA &middot; SUSHRUTA &middot; PARASHARA ✦
    </div>
    <div style="margin-top:8px;font-size:8.5px;color:var(--ivory-mute);line-height:1.4;">
      Computed under Swiss Ephemeris DE431 algorithms. Standardized classical Ayurvedic Chikitsa principles. Not a substitute for clinical allopathic diagnosis.
    </div>
  </div>

  ${footerRail("Master Vitality Dossier", 1)}
</section>

<!-- PAGE 2: EXECUTIVE CLINICAL-VEDIC BRIEF & ARCHITECTURE -->
<section class="page">
  ${headerRail("EXECUTIVE CLINICAL-VEDIC BRIEF")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Executive Vitality Brief &amp; 5-Pillar Architecture</h2>
    <p class="body-text" style="margin-bottom:12px;">
      Ayurveda and Jyotish unite in ${subjectName}'s ${lagnaRashi} chart (${dominantDosha} constitution · ${agniType}): isolating ${h6Sign}, ${h8Sign}, and ${h12Sign} dusthana stressors with tailored nutrition and ${activeDasha}-era preventive protocols.
    </p>

    <!-- Ojas Banner -->
    <div class="luxury-card" style="background:var(--surface-elevated);border-left:4px solid var(--emerald-bright);margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span class="kicker" style="color:var(--emerald-bright);">NATAL IMMUNITY &amp; OJAS RESERVOIR</span>
        <span class="tag-badge tag-emerald">SCORE: ${ojasScore} / 100</span>
      </div>
      <p class="body-text" style="font-size:11px;">
        Your baseline vitality index sits at <strong>${ojasScore}/100 (${ojasRating})</strong>. In Ayurvedic physiology, <em>Ojas</em> is the quintessential refined biological sap produced after the full 30-day sequential digestion of food across all seven tissue strata (Sapta Dhatus). Your robust score indicates an enduring immune foundation capable of high intellectual strain, provided the enteric digestive fire (Jatharagni) is safeguarded.
      </p>
    </div>

    <!-- Table of Modules -->
    <div class="luxury-card" style="margin-bottom:12px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11px;margin-bottom:6px;">
        ✦ 5-PILLAR DIAGNOSTIC &amp; REMEDIAL ARCHITECTURE
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:10.5px;">
        <div>
          <strong style="color:var(--teal-bright);">PILLAR I (Pages 1&ndash;5): ${lagnaRashi} Vitality &amp; Bio-Blueprint</strong> &mdash; Somatic ${anatomy.organ.toLowerCase()} zone, ${h6Sign}/${h8Sign}/${h12Sign} Dusthana audit, and D1/D9 resilience.
        </div>
        <div>
          <strong style="color:var(--emerald-bright);">PILLAR II (Pages 6&ndash;10): ${dominantDosha} &amp; Sapta Dhatu Audit</strong> &mdash; Exact Vata ${vataPct}% / Pitta ${pittaPct}% / Kapha ${kaphaPct}% balance, ${agniType} digestion, and 7 tissue layers.
        </div>
        <div>
          <strong style="color:var(--purple-bright);">PILLAR III (Pages 11&ndash;14): ${moonRashi} Mind &amp; Stress Shield</strong> &mdash; Moon-Mercury(${mercuryPlanet?.sign || "-"})-Rahu cognitive axis, sleep hygiene, and meditative boundaries.
        </div>
        <div>
          <strong style="color:var(--gold-bright);">PILLAR IV (Pages 15&ndash;18): ${activeDasha} Dasha Health Timeline</strong> &mdash; 9-Mahadasha risk scores, transit triggers for ${subjectName}, and systemic longevity overview.
        </div>
        <div>
          <strong style="color:var(--teal-bright);">PILLAR V (Pages 19&ndash;24): Ayurveda Chikitsa &amp; Acoustic Rx</strong> &mdash; ${lagnaLord}-tuned bath herbs, daan-kaal timings, Solfeggio Hz therapy, and daily Rasayana plan.
        </div>
      </div>
    </div>

    <!-- 3 Cardinal Rules -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);">
      <div class="kicker" style="color:var(--gold-bright);margin-bottom:4px;">✦ 3 CARDINAL CLINICAL-VEDIC MANDATES FOR ${subjectName.toUpperCase()}</div>
      <div style="font-size:10.5px;color:var(--ivory-dim);line-height:1.5;">
        1. <strong>Protect Somatic Equilibrium:</strong> For ${withArticle(lagnaRashi)} constitution, mental strain settles first in your ${anatomy.organ.toLowerCase()}, so avoid rushed meals.<br/>
        2. <strong>Synchronize with Midday Agni:</strong> Anchor ${subjectName}'s primary ${dominantDosha} meal between 12:00 PM and 1:30 PM when digestive enzymes peak.<br/>
        3. <strong>Guard ${ordinal(moonHouse)} House Lunar Rest:</strong> With Moon in ${moonRashi} (${ordinal(moonHouse)} house), keep strict digital darkness before bed.
      </div>
    </div>
  </div>
  ${footerRail("Executive Vitality Brief", 2)}
</section>

<!-- PAGE 3: PILLAR I — ASCENDANT & BODILY CONSTITUTION -->
<section class="page">
  ${headerRail("PILLAR I: NATAL BIO-BLUEPRINT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Ascendant (Lagna) &amp; Somatic Constitution</h2>
    <p class="body-text" style="margin-bottom:10px;">
      In <em>Jataka Parijata</em>, ${withArticle(lagnaRashi)} 1st house ruled by <strong>${lagnaLord}</strong> governs ${subjectName}'s structural stamina, immunity, and baseline <em>Arogya Shakti</em> (${ojasScore}/100 Ojas).
    </p>

    <!-- Chart & Anatomy Box -->
    <div style="display:grid;grid-template-columns:230px 1fr;gap:14px;align-items:center;margin-bottom:12px;">
      <div class="kundli-container">
        ${renderNorthIndianChart(chart, 220)}
      </div>
      <div class="luxury-card" style="height:100%;display:flex;flex-direction:column;justify-content:center;">
        <div class="kicker" style="color:var(--teal-bright);">${lagnaRashi.toUpperCase()} ASCENDANT</div>
        <div style="font-weight:700;font-size:13px;color:var(--gold-bright);margin:2px 0;">Anatomical Sphere: ${anatomy.organ}</div>
        <p class="body-text" style="font-size:10.8px;margin-top:4px;">
          ${anatomy.desc}
        </p>
      </div>
    </div>

    <!-- Lagna Lord Placement -->
    <div class="luxury-card" style="margin-bottom:10px;border-left:3px solid var(--emerald-bright);">
      <div class="card-title" style="color:var(--emerald-bright);font-size:11.5px;">
        ✦ LAGNA LORD ${lagnaLord.toUpperCase()} IN HOUSE ${lagneshData?.house || 1} (${lagneshData?.sign || lagnaRashi})
      </div>
      <p class="body-text" style="font-size:11px;margin-top:2px;">
        Your vital ruler ${lagnaLord} occupies ${lagneshData?.sign || lagnaRashi} in the ${ordinal(lagneshData?.house || 1)} house. This placement governs constitutional vitality, cellular immunity, and natural recovery rhythm. Your physical recuperation operates through steady rhythm, clean hydration, and harmonious environments.
      </p>
    </div>

    <!-- Somatic Metrics Table -->
    <table class="data-table" style="margin-bottom:8px;">
      <thead>
        <tr>
          <th>Constitutional Metric</th>
          <th>Planetary Archetype</th>
          <th>Somatic Influence</th>
          <th>Resilience Grade</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Physical Stamina (Lagna)</strong></td>
          <td>${lagnaRashi} &middot; ${lagnaLord}</td>
          <td>Constitutional vitality and cellular recuperative stamina</td>
          <td><span class="tag-badge tag-emerald">${somaticStamina} / 100 &middot; ${somaticStamina >= 80 ? "High" : "Steady"}</span></td>
        </tr>
        <tr>
          <td><strong>Metabolic Heat (Sun)</strong></td>
          <td>${sunRashi} &middot; ${ordinal(sunHouse)} House</td>
          <td>Enzymatic furnace (${sunDignity}); governs vitality &amp; eye tone</td>
          <td><span class="tag-badge tag-gold">${somaticHeat} / 100 &middot; ${sunDignity}</span></td>
        </tr>
        <tr>
          <td><strong>Lymph &amp; Fluids (Moon)</strong></td>
          <td>${moonRashi} &middot; ${ordinal(moonHouse)} House</td>
          <td>Fluid balance &amp; emotional resilience; sensitive to sleep rhythm</td>
          <td><span class="tag-badge tag-amber">${somaticLymph} / 100 &middot; Responsive</span></td>
        </tr>
        <tr>
          <td><strong>Cellular Repair (Mars)</strong></td>
          <td>${marsPlanet?.sign || lagnaRashi} &middot; ${ordinal(marsHouse)} House</td>
          <td>Tissue regeneration &amp; muscular endurance (${getPlanetaryDignity("Mars", marsPlanet?.sign || lagnaRashi)})</td>
          <td><span class="tag-badge tag-teal">${somaticRepair} / 100 &middot; ${somaticRepair >= 80 ? "Strong" : "Good"}</span></td>
        </tr>
      </tbody>
    </table>
  </div>
  ${footerRail("Pillar I: Ascendant Constitution", 3)}
</section>

<!-- PAGE 4: PILLAR I — 6TH, 8TH & 12TH DUSTHANA AXIS -->
<section class="page">
  ${headerRail("PILLAR I: DUSTHANA AXIS AUDIT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">6th, 8th &amp; 12th Dusthana Medical Axis Audit</h2>
    <p class="body-text" style="margin-bottom:10px;">
      In classical Parashari medical astrology, the three <em>Dusthana</em> houses (6th, 8th, and 12th) govern the genesis, chronicity, and hospitalization vectors of disease. Auditing these houses prevents acute imbalances from transmuting into chronic systemic strain.
    </p>

    ${dusthanaHumanCard}
    <!-- 3 Dusthana Cards -->
    <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:8px;">
      <!-- 6th House -->
      <div class="luxury-card" style="border:1.5px solid var(--amber);background:var(--surface);padding:8px 10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">
          <div class="kicker" style="color:var(--amber);">6TH HOUSE (ROGA BHAVA &middot; ACUTE AILMENTS): ${h6Sign.toUpperCase()}</div>
          <span class="tag-badge tag-amber">RULER: ${h6Lord.toUpperCase()} IN ${ordinal(h6LordHouse).toUpperCase()}${h6Occ.length ? " &middot; OCC: " + h6Occ.join(", ").toUpperCase() : ""}</span>
        </div>
        <p class="body-text" style="font-size:10px;">
          ${h6Sign} on the 6th cusp governs ${RASHI_ANATOMY[h6Sign]?.organ.toLowerCase() || "metabolic recovery"}. Ruled by ${h6Lord} placed in the ${ordinal(h6LordHouse)} house${h6Occ.length ? ` (occupied by ${h6Occ.join(" and ")})` : ""}, acute health issues manifest first as routine stress or digestive/circulatory stagnation when daily rhythms slip.
        </p>
      </div>

      <!-- 8th House -->
      <div class="luxury-card" style="border:1.5px solid var(--ruby);background:var(--surface);padding:8px 10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">
          <div class="kicker" style="color:var(--ruby-bright);">8TH HOUSE (AYUR BHAVA &middot; CHRONIC AXIS): ${h8Sign.toUpperCase()}</div>
          <span class="tag-badge tag-ruby">RULER: ${h8Lord.toUpperCase()} IN ${ordinal(h8LordHouse).toUpperCase()}${h8Occ.length ? " &middot; OCC: " + h8Occ.join(", ").toUpperCase() : ""}</span>
        </div>
        <p class="body-text" style="font-size:10px;">
          ${h8Sign} on the 8th cusp governs ${RASHI_ANATOMY[h8Sign]?.organ.toLowerCase() || "deep cellular regeneration"}. Ruled by ${h8Lord} placed in the ${ordinal(h8LordHouse)} house${h8Occ.length ? ` (with ${h8Occ.join(" and ")} present)` : ""}, chronic resilience depends on pacing stress and discharging excess internal strain through steady movement.
        </p>
      </div>

      <!-- 12th House -->
      <div class="luxury-card" style="border:1.5px solid var(--purple);background:var(--surface);padding:8px 10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">
          <div class="kicker" style="color:var(--purple-bright);">12TH HOUSE (VYAYA BHAVA &middot; SLEEP &amp; LYMPH): ${h12Sign.toUpperCase()}</div>
          <span class="tag-badge tag-purple">${h12Occ.length ? "OCCUPANTS: " + h12Occ.join(" + ").toUpperCase() : "RULER: " + h12Lord.toUpperCase() + " IN " + ordinal(h12LordHouse).toUpperCase()}</span>
        </div>
        <p class="body-text" style="font-size:10px;">
          ${h12Sign} on the 12th cusp ${h12Occ.length ? `holds ${h12Occ.join(" and ")}` : `is ruled by ${h12Lord} in the ${ordinal(h12LordHouse)} house`}. The 12th house governs sleep architecture, subconscious dream processing, lymphatic drainage, and left-eye vitality. Quiet evening routines and acoustic grounding pacify this axis effortlessly.
        </p>
      </div>
    </div>

    <!-- Summary & Recovery Triad Box -->
    <div class="luxury-card" style="border-top:2px solid var(--teal-bright);margin-bottom:8px;">
      <div class="kicker" style="color:var(--teal-bright);margin-bottom:2px;">✦ THE 1-5-11 RECOVERY TRIAD VS 6-8-12 DUSTHANA AXIS</div>
      <p class="body-text" style="font-size:10.5px;">
        In AstroLife's classical health matrix, while houses ${ordinal(6)}, ${ordinal(8)}, and ${ordinal(12)} govern acute, chronic, and hospitalizing friction, <strong>Houses ${ordinal(1)}, ${ordinal(5)}, and ${ordinal(11)} form the Invincible Recovery Triad</strong>. Your 1st House (Lagna Lord ${lagnaLord} in House ${lagneshData?.house || 1}) grants innate stamina (<em>Deha Arogya</em>), your 5th House (${fifthSign}) governs swift therapeutic response (<em>Upachaya</em>), and your 11th House (${eleventhSign}) guarantees disease recovery (<em>Roga Mukti</em>) and cellular immunity.
      </p>
    </div>

    <!-- Ocular Spatial Rule Box -->
    <div class="luxury-card" style="border-left:3px solid var(--gold-bright);background:var(--surface);">
      <div class="kicker" style="color:var(--gold-bright);margin-bottom:2px;">✦ OCULAR HEALTH: RIGHT EYE (${SIGN_NAMES[(lagnaIndex + 1) % 12].toUpperCase()} 2ND) VS LEFT EYE (${h12Sign.toUpperCase()} 12TH)</div>
      <p class="body-text" style="font-size:10.5px;">
        In ${subjectName}'s ${lagnaRashi} chart, ${SIGN_NAMES[(lagnaIndex + 1) % 12]} (2nd) governs Right Eye solar vitality while ${h12Sign} (12th) governs Left Eye lunar hydration, rewarded by regular screen breaks.
      </p>
    </div>
  </div>
  ${footerRail("Pillar I: Dusthana Axis", 4)}
</section>

<!-- PAGE 5: PILLAR I — D1 RASHI & D9 NAVAMSHA CROSS-EXAMINATION -->
<section class="page">
  ${headerRail("PILLAR I: D1/D9 CELLULAR DURABILITY")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">D1 Rashi &amp; D9 Navamsha Medical Cross-Examination</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Comparing ${subjectName}'s D-1 physical chart against D-9 cellular DNA (${lagnaLord} in ${lagneshData?.navamsha || lagnaRashi}) exposes deeper ${dominantDosha} recuperative reserves.
    </p>

    <!-- Cross Examination Table -->
    <table class="data-table" style="margin-bottom:12px;">
      <thead>
        <tr>
          <th>Graha</th>
          <th>D-1 Rashi Placement</th>
          <th>D-9 Navamsha Sign</th>
          <th>Cellular Vitality Synthesis</th>
          <th>Tissue Resonance</th>
        </tr>
      </thead>
      <tbody>
        ${d9Rows}
      </tbody>
    </table>

    <!-- Vargottama & Exaltation Highlighting -->
    <div class="luxury-card" style="border-left:3px solid var(--gold-bright);margin-bottom:8px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;">
        ✦ CELLULAR HEALTH ANCHORS IN NAVAMSHA (D-9)
      </div>
      <p class="body-text" style="font-size:11px;margin-top:2px;">
        1. <strong>Lagnesh ${lagnaLord} in D-9 (${lagneshData?.navamsha || lagnaRashi}):</strong> Confers deep cellular resilience, constitutional longevity, and robust immune mucosal integrity.<br/>
        2. <strong>Atmakaraka ${akPlanet} in D-9 (${akPd?.navamsha || akPd?.sign || lagnaRashi}):</strong> Anchors spiritual vitality, cellular regeneration, and steady tissue recuperation across mid-life cycles.
      </p>
    </div>
    ${d9HumanCard}
  </div>
  ${footerRail("Pillar I: D1/D9 Cellular Durability", 5)}
</section>

<!-- PAGE 6: PILLAR II — AYURVEDIC TRIDOSHA NATAL BREAKDOWN -->
<section class="page">
  ${headerRail("PILLAR II: TRIDOSHA CELLULAR AUDIT")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Ayurvedic Tridosha Natal Constitution Analysis</h2>
    <p class="body-text" style="margin-bottom:10px;">
      According to Maharishi Charaka, human biological physiology is governed by three fundamental energetic forces (<em>Doshas</em>): <strong>Vata</strong> (Kinetic Energy &amp; Motion), <strong>Pitta</strong> (Thermal Energy &amp; Transformation), and <strong>Kapha</strong> (Potential Energy &amp; Cohesion).
    </p>

    <!-- Tridosha Visual Bars Card -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span class="kicker" style="color:var(--gold-bright);">NATAL DOSHA CONSTITUTION PROPORTION</span>
        <span class="tag-badge tag-teal">${dominantDosha} &middot; ${dominantDosha.includes("-") ? "Dual-Dosha" : "Single-Dosha"}</span>
      </div>

      <!-- Vata Bar -->
      <div style="margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:600;">
          <span style="color:var(--teal-bright);">✦ VATA (WIND &middot; AIR + ETHER)</span>
          <span style="color:var(--teal-bright);">${vataPct}%</span>
        </div>
        <div class="progress-bar-wrap">
          <div class="progress-bar-fill" style="width:${vataPct}%;background:linear-gradient(90deg, #0284c7, #38bdf8);"></div>
        </div>
        <div style="font-size:9px;color:var(--ivory-mute);margin-top:2px;">
          Controls nervous impulse conduction, gut peristalsis, breath mechanics, and creative cognitive speed.
        </div>
      </div>

      <!-- Pitta Bar -->
      <div style="margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:600;">
          <span style="color:var(--ruby-bright);">✦ PITTA (FIRE &middot; FIRE + WATER)</span>
          <span style="color:var(--ruby-bright);">${pittaPct}%</span>
        </div>
        <div class="progress-bar-wrap">
          <div class="progress-bar-fill" style="width:${pittaPct}%;background:linear-gradient(90deg, #dc2626, #ef4444);"></div>
        </div>
        <div style="font-size:9px;color:var(--ivory-mute);margin-top:2px;">
          Governs digestive acid, enzyme secretion, visual acuity, liver metabolism, ambition, and internal heat.
        </div>
      </div>

      <!-- Kapha Bar -->
      <div>
        <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:600;">
          <span style="color:var(--emerald-bright);">✦ KAPHA (WATER &middot; EARTH + WATER)</span>
          <span style="color:var(--emerald-bright);">${kaphaPct}%</span>
        </div>
        <div class="progress-bar-wrap">
          <div class="progress-bar-fill" style="width:${kaphaPct}%;background:linear-gradient(90deg, #059669, #10b981);"></div>
        </div>
        <div style="font-size:9px;color:var(--ivory-mute);margin-top:2px;">
          Supplies structural stability, synovial joint lubrication, mucosal immunity, and emotional patience.
        </div>
      </div>
    </div>

    <!-- Dual Dosha Interpretation -->
    <div class="luxury-card" style="margin-bottom:8px;border-left:3px solid var(--teal-bright);">
      <div class="card-title" style="color:var(--teal-bright);font-size:11.5px;">
        ✦ ${dominantDosha.includes("-") ? `DUAL-DOSHA DYNAMICS: THE ${dominantDosha.toUpperCase()} ENTERIC PROFILE` : `MONO-DOSHA DYNAMICS: THE ${dominantDosha.toUpperCase()} CONSTITUTION`}
      </div>
      <p class="body-text" style="font-size:11px;margin-top:4px;">
        Your baseline constitution is a ${dominantDosha.includes("-") ? `dynamic <strong>${dominantDosha}</strong> blend` : `focused <strong>${dominantDosha}</strong> constitution`} driven by your natal Moon in ${moonRashi} (${moonPlanet?.nakshatra || "Ashwini"}), Ascendant in ${lagnaRashi}, and metabolic fire profile (${agniType}). Dietary, circadian, and herbal alignment must honor this primary elemental signature rather than generic one-size-fits-all regimens.
      </p>
      <p class="body-text" style="font-size:11px;margin-top:4px;">
        <strong>The Latent Hazard:</strong> ${
          primaryDoshaTier === "kapha"
            ? `When overloaded or sedentary, Kapha heaviness slows digestive enzymes and creates mucosal congestion, morning sluggishness, or fluid retention. Balancing Kapha requires warming lightness: ginger-cinnamon tea, brisk morning movement, and light cooked greens.`
            : primaryDoshaTier === "vata"
              ? `When overloaded with irregular schedules, Vata dries cellular moisture—triggering dry skin, nervous tension, cervical stiffness, and variable appetite. Pacifying Vata requires grounding warmth: sesame abhyanga, warm soupy grains with A2 ghee, and fixed sleep rhythms.`
              : `When overloaded with deadlines, Pitta elevates gastric acidity and hepatic heat${isVataDom ? ", while Vata simultaneously dries mucosal hydration" : ""}. Pacifying this intensity requires cooling nourishment: coriander-fennel infusions, sweet ripe fruits, A2 cow ghee at lunch, and calm evening walks.`
        }
      </p>
    </div>
  </div>
  ${footerRail("Pillar II: Tridosha Constitution", 6)}
</section>

<!-- PAGE 7: PILLAR II — JATHARAGNI & METABOLIC CONVERSION -->
<section class="page">
  ${headerRail("PILLAR II: JATHARAGNI METABOLISM")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Jatharagni (Digestive Fire) &amp; Metabolic Conversion</h2>
    <p class="body-text" style="margin-bottom:10px;">
      In the foundational medical treatise <em>Charaka Samhita</em> (Chikitsasthana 15/3), it is stated: <em>"Ayu, varna, bala, swasthya, utsaha, upachaya, prabha, ojas, teja, prana &mdash; sarvam agnau pratishthitam."</em> (Longevity, complexion, physical strength, immunity, vitality, and life itself are all rooted in Agni).
    </p>

    <!-- Agni Status Box -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold);background:var(--surface);margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span class="kicker" style="color:var(--gold-bright);">NATAL JATHARAGNI CLASSIFICATION</span>
        <span class="tag-badge tag-emerald">${agniTitle}</span>
      </div>
      <div style="font-family:'Noto Serif Devanagari',serif;font-size:12px;color:var(--gold-bright);margin-bottom:4px;">
        ${agniSanskrit}
      </div>
      <p class="body-text" style="font-size:11px;">
        ${agniDesc}
      </p>
    </div>

    <!-- Charaka Samhita Ahara Vidhi -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--emerald-bright);font-size:11.5px;">
        ✦ CHARAKA SAMHITA AHARA VIDHI (SACRED NUTRITION LAWS)
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;font-size:10.5px;color:var(--ivory-dim);margin-top:4px;">
        <div>
          <strong>1. Ushnam Ashniyat (Consume Warm Meals):</strong> Food must always be warm and cooked. Cold salads, refrigerated leftovers, or iced drinks disrupt ${agniType} digestion and generate toxic endotoxins (<em>Ama</em>).
        </div>
        <div>
          <strong>2. Snigdham Ashniyat (${primaryDoshaTier === "kapha" ? "Light Measured Fats" : "Include Healthy Fats"}):</strong> ${primaryDoshaTier === "kapha" ? `Use light cold-pressed mustard or 1/2 tsp sesame oil with warming spices rather than heavy dairy so ${subjectName}'s ${dominantDosha} channels stay clear.` : `Add 1 tsp pure A2 Desi Ghee at lunch so ${subjectName}'s ${dominantDosha} mucosa stays lubricated.`}
        </div>
        <div>
          <strong>3. Matravat Ashniyat (Eat to 75% Capacity):</strong> Reserve one-third stomach space so ${agniType} Agni digests smoothly for ${lagnaRashi}.
        </div>
        <div>
          <strong>4. Tanmana Bhunjita (Eat in Calm Focus):</strong> Keep screens away during meals so ${moonRashi} vagal tone secretes enzymes cleanly.
        </div>
      </div>
    </div>

    <!-- Rasas Balancing Matrix -->
    <table class="data-table">
      <thead>
        <tr>
          <th>Ayurvedic Taste (Rasa)</th>
          <th>Planetary Lord</th>
          <th>Impact on ${dominantDosha}</th>
          <th>Prescription for Native</th>
        </tr>
      </thead>
      <tbody>
        ${
          primaryDoshaTier === "kapha"
            ? `
        <tr>
          <td><strong style="color:var(--emerald-bright);">Katu (Pungent)</strong></td>
          <td>Mars &middot; Sun</td>
          <td>Kindles Agni &amp; clears ${dominantDosha} congestion</td>
          <td>Favor ginger, black pepper, long pepper (Trikatu), garlic, and cinnamon</td>
        </tr>
        <tr>
          <td><strong style="color:var(--teal-bright);">Tikta (Bitter)</strong></td>
          <td>Ketu &middot; Saturn</td>
          <td>Scrapes excess lipid/mucous stagnation (Meda/Ama)</td>
          <td>Include fenugreek greens, bitter gourd, neem, and turmeric in daily meals</td>
        </tr>
        <tr>
          <td><strong style="color:var(--gold);">Kashaya (Astringent)</strong></td>
          <td>Saturn &middot; Mercury</td>
          <td>Tones tissues &amp; absorbs excess Kapha moisture</td>
          <td>Favor chickpeas, lentils, pomegranate, green apples, and Triphala tea</td>
        </tr>
        <tr>
          <td><strong style="color:var(--ruby-bright);">Madhura &amp; Lavana (Sweet/Salty)</strong></td>
          <td>Venus &middot; Moon</td>
          <td>Aggravates Kapha heaviness and water retention</td>
          <td>Minimize heavy cream, aged cheese, refined sweets, iced dairy, and excess salt</td>
        </tr>`
            : primaryDoshaTier === "vata"
              ? `
        <tr>
          <td><strong style="color:var(--emerald-bright);">Madhura (Sweet)</strong></td>
          <td>Jupiter &middot; Moon</td>
          <td>Nourishes dry Vata nerves &amp; builds deep Ojas</td>
          <td>Favor warm basmati, oats, sweet potatoes, soaked almonds, and A2 ghee</td>
        </tr>
        <tr>
          <td><strong style="color:var(--teal-bright);">Amla (Sour)</strong></td>
          <td>Venus</td>
          <td>Lubricates Vata peristalsis &amp; awakens appetite</td>
          <td>Include warm lemon water, kokum, or mild tamarind in cooked dals</td>
        </tr>
        <tr>
          <td><strong style="color:var(--gold);">Lavana (Salty)</strong></td>
          <td>Moon &middot; Mars</td>
          <td>Anchors cellular hydration &amp; calms Vata dryness</td>
          <td>Use small amounts of mineral rock salt (Saindhava) in warm cooked meals</td>
        </tr>
        <tr>
          <td><strong style="color:var(--ruby-bright);">Tikta &amp; Kashaya (Bitter/Dry)</strong></td>
          <td>Saturn &middot; Rahu</td>
          <td>Increases Vata dryness, gas, and erratic peristalsis</td>
          <td>Minimize dry crackers, cold raw crucifers, popcorn, and excessive bitter teas</td>
        </tr>`
              : `
        <tr>
          <td><strong style="color:var(--emerald-bright);">Madhura (Sweet)</strong></td>
          <td>Jupiter &middot; Moon</td>
          <td>Pacifies Pitta heat${isVataDom ? " &amp; Vata dryness" : ""}; builds Ojas</td>
          <td>Favor cooling sweet foods: Basmati rice, sweet potatoes, soaked almonds, milk</td>
        </tr>
        <tr>
          <td><strong style="color:var(--teal-bright);">Tikta (Bitter)</strong></td>
          <td>Mars &middot; Ketu</td>
          <td>Cleanses liver, cools blood heat, subdues Pitta</td>
          <td>Include leafy greens, turmeric, cilantro, cucumber, and neem in moderation</td>
        </tr>
        <tr>
          <td><strong style="color:var(--gold);">Kashaya (Astringent)</strong></td>
          <td>Saturn &middot; Sun</td>
          <td>Tones mucosal membranes &amp; calms gastric acidity</td>
          <td>Favor pomegranate, green tea, moong lentils, and Triphala infusions</td>
        </tr>
        <tr>
          <td><strong style="color:var(--ruby-bright);">Amla &amp; Katu (Sour/Pungent)</strong></td>
          <td>Sun &middot; Mars &middot; Venus</td>
          <td>Aggravates internal Pitta fire; generates bile heat</td>
          <td>Strictly minimize deep-fried snacks, vinegar, raw chilies, and sour curds</td>
        </tr>`
        }
      </tbody>
    </table>
  </div>
  ${footerRail("Pillar II: Jatharagni Metabolism", 7)}
</section>

<!-- PAGE 8: PILLAR II — SAPTA DHATU CELLULAR AUDIT (PART 1) -->
<section class="page">
  ${headerRail("PILLAR II: SAPTA DHATU AUDIT (PART 1)")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Sapta Dhatu Tissue Diagnostics: Primary Strata</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Under <em>Sushruta Samhita</em> Sharirasthana 14, ${subjectName}'s seven <em>Sapta Dhatus</em> metabolize sequentially across 30 days—modulated here by ${lagnaLord}, ${moonRashi} Moon, and ${dominantDosha} balance.
    </p>

    <!-- 4 Dhatu Cards -->
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
      <!-- Rasa -->
      <div class="luxury-card" style="border-left:3px solid var(--teal-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--teal-bright);">1. RASA DHATU &middot; रस धातु (PLASMA, LYMPH &amp; CHYLE)</div>
          <span class="tag-badge ${dhatuRasa.badgeClass}">${dhatuRasa.tagText}</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          Rasa provides cellular hydration and emotional poise (<em>Preenana</em>); with Moon in your ${ordinal(moonHouse)} house (${moonRashi}), sip warm fennel-infused water across ${activeDasha} stress days.
        </p>
      </div>

      <!-- Rakta -->
      <div class="luxury-card" style="border-left:3px solid var(--ruby-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--ruby-bright);">2. RAKTA DHATU &middot; रक्त धातु (BLOOD, ERYTHROCYTES &amp; BILE)</div>
          <span class="tag-badge ${dhatuRakta.badgeClass}">${dhatuRakta.tagText}</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          Rakta governs arterial oxygenation and hepatic vitality (<em>Jeevana</em>); with Mars in ${marsPlanet?.sign || lagnaRashi} (${ordinal(marsHouse)} H) and Sun in ${sunPlanet?.sign || lagnaRashi} (${ordinal(sunPlanet?.house || 1)} H), watch internal ${pittaPct >= 34 ? "Pitta liver heat" : "metabolic tone"} using pomegranate juice and coriander infusions.
        </p>
      </div>

      <!-- Mamsa -->
      <div class="luxury-card" style="border-left:3px solid var(--amber);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--amber);">3. MAMSA DHATU &middot; मांस धातु (MUSCLE TISSUE &amp; STRUCTURAL FASCIA)</div>
          <span class="tag-badge ${dhatuMamsa.badgeClass}">${dhatuMamsa.tagText}</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          Mamsa governs muscular fascia (<em>Lepana</em>) through Mars in your ${ordinal(marsHouse)} house (${marsPlanet?.sign || lagnaRashi}), pairing structured strength drills with a daily 10-minute sesame oil stretch for ${subjectName}.
        </p>
      </div>

      <!-- Meda -->
      <div class="luxury-card" style="border-left:3px solid var(--gold-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--gold-bright);">4. MEDA DHATU &middot; मेद धातु (ADIPOSE &amp; LIPID LUBRICATION)</div>
          <span class="tag-badge ${dhatuMeda.badgeClass}">${dhatuMeda.tagText}</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          Meda supplies lubrication to joints and protects neural sheaths (<em>Snehana</em>). Governed by Jupiter in ${jupiterPlanet?.sign || 'its sign'} (House ${jupiterPlanet?.house || 1}, ${jupiterPlanet?.navamsha || 'Navamsha'} D-9), ${dhatuMeda.isStrained ? "prioritize light lipid digestion and daily walking to prevent adipose stagnation" : "your lipid metabolism stays responsive when supported by clean cold-pressed oils"}.
        </p>
      </div>
    </div>
  </div>
  ${footerRail("Pillar II: Sapta Dhatu Audit (Part 1)", 8)}
</section>

<!-- PAGE 9: PILLAR II — SAPTA DHATU CELLULAR AUDIT (PART 2) -->
<section class="page">
  ${headerRail("PILLAR II: SAPTA DHATU AUDIT (PART 2)")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Sapta Dhatu Tissue Diagnostics: Deep Cellular Strata</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Deep tissue strata (<strong>Asthi, Majja, Shukra</strong>) govern skeletal resilience and neuro-signaling in ${lagnaRashi} physiology, culminating in your ${ojasScore}/100 <strong>Ojas</strong> field.
    </p>

    <!-- 3 Deep Dhatu Cards -->
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
      <!-- Asthi -->
      <div class="luxury-card" style="border-left:3px solid var(--purple-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--purple-bright);">5. ASTHI DHATU &middot; अस्थि धातु (BONE, CARTILAGE &amp; TEETH)</div>
          <span class="tag-badge ${dhatuAsthi.badgeClass}">${dhatuAsthi.tagText}</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          Asthi gives structural architecture to the frame (<em>Dharana</em>). Governed by Saturn in ${saturnPlanet?.sign || 'its sign'} (House ${saturnPlanet?.house || 1}) and the Sun (${sunPlanet?.sign || 'its sign'} House ${sunPlanet?.house || 1}), ${dhatuAsthi.isStrained ? "guard bone density and lumbar flexibility with warm sesame oil massage and morning Vitamin D" : "skeletal endurance stays solid with regular morning sunlight and mineral-rich warm meals"}.
        </p>
      </div>

      <!-- Majja -->
      <div class="luxury-card" style="border-left:3px solid var(--emerald-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--emerald-bright);">6. MAJJA DHATU &middot; मज्जा धातु (BONE MARROW &amp; NERVOUS SYSTEM)</div>
          <span class="tag-badge ${dhatuMajja.badgeClass}">${dhatuMajja.tagText}</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          Majja constitutes bone marrow and peripheral neural signaling (<em>Poorana</em>). With Mercury in ${mercuryPlanet?.sign || 'its sign'} (House ${mercuryPlanet?.house || 1}), ${dhatuMajja.isStrained ? "buffer cognitive overwork and screen strain intentionally" : "neural processing speed stays crisp when paired with rhythmic rest"}. <em>Protocol: ${powerHerb} infusion to soothe neural synapses.</em>
        </p>
      </div>

      <!-- Shukra & Ojas -->
      <div class="luxury-card" style="border-left:3px solid var(--gold-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--gold-bright);">7. SHUKRA DHATU &amp; OJAS &middot; शुक्र धातु एवं ओजस (VITAL REGENERATIVE ESSENCE)</div>
          <span class="tag-badge ${dhatuShukra.badgeClass}">${dhatuShukra.tagText}</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          Shukra governs endocrine vitality, cellular regeneration, and reproductive stamina (<em>Garbhotpadana</em>). From the distillation of Shukra arises <strong>Ojas</strong> &mdash; the ultimate golden biological shield that prevents viral infections and premature cellular senescence. Your Ojas score of <strong>${ojasScore}/100</strong> (${ojasRating}) reflects your constitutional reserve.
        </p>
      </div>
    </div>

    <!-- Ojas Maintenance Formula -->
    <div class="luxury-card" style="border:1.5px solid var(--gold-bright);background:var(--surface);">
      <div class="card-title" style="color:var(--gold-bright);font-size:11px;margin-bottom:3px;">
        ✦ CLASSICAL RASAYANA RECIPE FOR OJAS NOURISHMENT
      </div>
      <p class="body-text" style="font-size:10.8px;">
        ${primaryDoshaTier === "kapha"
          ? `Warm Spiced Turmeric-Ginger Herbal Infusion (simmered water with 1/4 tsp dry ginger, 1 pinch turmeric, 2 crushed black peppercorns, and 1 crushed cardamom pod; zero heavy dairy or butterfat). Consume warm around 9:00 PM to keep Kapha channels light while nurturing clean Ojas circulation.`
          : `Warm A2 Cow Milk (boiled with 2 crushed green cardamoms, 1 pinch of nutmeg, 1 saffron strand, and 1 teaspoon of pure cow ghee). Consume at 9:30 PM before bed. In Charaka Samhita, this sacred preparation directly enters the Rasa and Shukra channels, calming nocturnal ${dominantDosha} balance and ensuring deep cellular repair.`}
      </p>
    </div>
  </div>
  ${footerRail("Pillar II: Sapta Dhatu Audit (Part 2)", 9)}
</section>

<!-- PAGE 10: PILLAR II — CLASSICAL DISEASE COMBINATIONS & MARMA AUDIT -->
<section class="page">
  ${headerRail("PILLAR II: SHASHTRIC IMMUNITY PROGNOSIS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Classical Disease Combinations &amp; Marma Audit</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Classical texts (<em>Brihat Parashara Hora Shastra</em>, Chapter 28; <em>Sushruta Samhita</em>, Sharirasthana 6) delineate critical planetary conjunctions that trigger chronic vulnerabilities at vital anatomical intersections known as <strong>Marmas</strong> (107 lethal energy points).
    </p>

    <!-- Charaka Prognosis Card -->
    <div class="luxury-card" style="background:var(--surface-elevated);border-left:4px solid var(--teal-bright);margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span class="kicker" style="color:var(--teal-bright);">CHARAKA SAMHITA CLINICAL PROGNOSIS</span>
        <span class="tag-badge tag-teal">${med.ayurvedicPrognosis?.classification || 'Yapya'} &middot; Manageable</span>
      </div>
      <div style="font-family:'Noto Serif Devanagari',serif;font-size:11.5px;color:var(--gold-bright);margin-bottom:4px;">
        ${med.ayurvedicPrognosis?.charakaReference || 'चरकसंहिता सूत्रस्थान 10/17-18 — शेषत्वादायुषो याप्यं...'}
      </div>
      <p class="body-text" style="font-size:10.8px;">
        In Charaka Samhita, ${subjectName}'s constitutional tier (<strong>${med.ayurvedicPrognosis?.classification || "Yapya"}</strong>, Ojas ${ojasScore}/100) indicates resilient stamina sustained by ${dominantDosha} dining discipline, seasonal <em>Ritucharya</em>, and periodic detoxification.
      </p>
    </div>

    <!-- Marma Points Audit -->
    <div class="luxury-card" style="margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;">
        ✦ ANATOMICAL MARMA VULNERABILITY AUDIT (107 VITAL JUNCTIONS)
      </div>
      <table class="data-table" style="margin-top:6px;">
        <thead>
          <tr>
            <th>Marma Point</th>
            <th>Anatomical Location</th>
            <th>Governing Graha</th>
            <th>Somatic Function &amp; Protection Protocol</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Nabhi Marma (नाभि)</strong></td>
            <td>Navel / Solar Plexus</td>
            <td>Sun &middot; Mars (Fire)</td>
            <td>Root of all 72,000 Nadis; Apply 2 drops warm Desi Ghee nightly to seal Prana.</td>
          </tr>
          <tr>
            <td><strong>Hridaya Marma (हृदय)</strong></td>
            <td>Cardiac Center &middot; Chest</td>
            <td>Sun &middot; Moon (Ojas)</td>
            <td>Seat of Supreme Consciousness; avoid chronic suppressed grief; practice Anuloma Viloma.</td>
          </tr>
          <tr>
            <td><strong>Sthapani Marma (स्थापनी)</strong></td>
            <td>Third Eye &middot; Glabella</td>
            <td>Jupiter &middot; Mercury</td>
            <td>Governs pineal melatonin balance; apply sandalwood paste during high mental stress.</td>
          </tr>
          <tr>
            <td><strong>Guda Marma (गुद)</strong></td>
            <td>Pelvic Base &middot; Perineum</td>
            <td>Saturn &middot; Apana Vata</td>
            <td>Eliminative gate; prevent chronic constipation through Triphala and warm hydration.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Verified Classical Combination & Treatment Modality -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
      <div class="luxury-card" style="border-left:3px solid var(--amber);">
        <div class="kicker" style="color:var(--amber);">CARDIOVASCULAR &amp; HEMODYNAMIC PRESSURE DYNAMICS</div>
        <p style="font-size:10px;color:var(--ivory-dim);margin-top:2px;">
          ${moonHouse === marsHouse
            ? `Mars (vascular pressure, adrenaline) and Moon (systemic plasma, emotional heartbeat rhythm) co-reside in your ${ordinal(moonHouse)} house (${moonRashi}). Monitor resting blood pressure periodically, avoid excessive table salt, and practice evening Sheetali pranayama.`
            : `Mars in your ${ordinal(marsHouse)} house (${marsPlanet?.sign || lagnaRashi}) governs vascular pressure and adrenaline, while Moon in your ${ordinal(moonHouse)} house (${moonRashi}) regulates plasma and heart rhythm. Maintain steady hydration, moderate sodium, and evening pranayama.`}
        </p>
      </div>
      <div class="luxury-card" style="border-left:3px solid var(--teal-bright);">
        <div class="kicker" style="color:var(--teal-bright);">5TH CUSP TREATMENT MODALITY</div>
        <p style="font-size:10px;color:var(--ivory-dim);margin-top:2px;">
          Your 5th House of healing is ${h5Sign} (ruled by ${h5Lord}). In AstroLife's verified medical matrix, ${h5Element}/${h5Lord} signifies that <strong>${h5Modality}</strong> are your most synergistic healing modalities.
        </p>
      </div>
    </div>

    <!-- Zero Lethal Combinations -->
    <div class="luxury-card" style="border:1.5px solid var(--emerald);background:rgba(16,185,129,0.06);">
      <div class="kicker" style="color:var(--emerald-bright);margin-bottom:2px;">✦ CRITICAL SHASTRIC AUDIT (${lagnaRashi.toUpperCase()})</div>
      <p class="body-text" style="font-size:10.5px;">
        Cross-checking ${subjectName}'s ${h6Lord} (6th lord in H${h6LordHouse}), ${h8Lord} (8th lord in H${h8LordHouse}), and ${h12Lord} (12th lord) confirms structured preventive leverage for ${lagnaRashi} longevity under ${activeDasha}.
      </p>
    </div>
  </div>
  ${footerRail("Pillar II: Shastric Immunity Prognosis", 10)}
</section>

<!-- PAGE 11: PILLAR III — MOON-MERCURY-RAHU COGNITIVE MATRIX -->
<section class="page">
  ${headerRail("PILLAR III: COGNITIVE STRESS SHIELD")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Moon-Mercury-Rahu Neuro-Cognitive Stress Matrix</h2>
    <p class="body-text" style="margin-bottom:10px;">
      In psychological Vedic astrology, mental health, cognitive resilience, and sleep stability are governed by the interplay between <strong>Chandra</strong> (Manas / Sensory Mind &amp; Emotions), <strong>Budha</strong> (Buddhi / Intellect &amp; Synaptic Transmission), and <strong>Rahu</strong> (Maya / Sensory Amplification &amp; Neurotic Dispersion).
    </p>

    <!-- Cognitive Triad Cards -->
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
      <!-- Moon -->
      <div class="luxury-card" style="border:1.5px solid var(--purple);background:var(--surface);padding:8px 10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--purple-bright);">MOON IN ${moonRashi.toUpperCase()} (${ordinal(moonHouse).toUpperCase()} HOUSE &middot; ${formatDMS(getPlanetLon(moonPlanet) || moonPlanet?.degree || 0).slice(0, 6)}${akPlanet === "Moon" ? " &middot; ATMAKARAKA" : ""})</div>
          <span class="tag-badge tag-purple">${moonHouse === 12 ? "INTUITIVE &middot; SOLITARY PROCESSING" : "EMOTIONAL &amp; SENSORY ANCHOR"}</span>
        </div>
        <p class="body-text" style="font-size:10px;margin-top:2px;">
          Moon placed in ${moonRashi} (${ordinal(moonHouse)} house) shapes how you absorb emotional stress. ${moonHouse === 12 ? "Your equilibrium requires conscious solitary sanctuary and daily silent resets." : "Regular emotional expression and calm evening routines keep your nervous system steady."} <em>Remedy: Daily 20-minute silent digital disconnect.</em>
        </p>
      </div>

      <!-- Mercury -->
      <div class="luxury-card" style="border:1.5px solid var(--emerald);background:var(--surface);padding:8px 10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--emerald-bright);">MERCURY IN ${(mercuryPlanet?.sign || lagnaRashi).toUpperCase()} (${ordinal(mercuryHouse).toUpperCase()} HOUSE &middot; ${formatDMS(getPlanetLon(mercuryPlanet) || mercuryPlanet?.degree || 0).slice(0, 6)}${amkPlanet === "Mercury" ? " &middot; AMATYAKARAKA" : ""})</div>
          <span class="tag-badge tag-emerald">BUDDHI &amp; SYNAPTIC TONE</span>
        </div>
        <p class="body-text" style="font-size:10px;margin-top:2px;">
          Mercury in ${mercuryPlanet?.sign || lagnaRashi} (${ordinal(mercuryHouse)} house) governs analytical speed and nerve signaling. Your cognitive risk is over-analysis or mental rumination (<em>Chinta</em>) when plans stall. <em>Remedy: Fresh air walks and structured breaks between deep focus blocks.</em>
        </p>
      </div>

      <!-- Rahu -->
      <div class="luxury-card" style="border:1.5px solid var(--amber);background:var(--surface);padding:8px 10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--amber);">RAHU IN ${(rahuPlanet?.sign || "Libra").toUpperCase()} (${ordinal(rahuHouse).toUpperCase()} HOUSE &middot; ${formatDMS(getPlanetLon(rahuPlanet) || rahuPlanet?.degree || 0).slice(0, 6)})</div>
          <span class="tag-badge tag-amber">SENSORY AMPLIFICATION</span>
        </div>
        <p class="body-text" style="font-size:10px;margin-top:2px;">
          Rahu in ${rahuPlanet?.sign || "Libra"} (${ordinal(rahuHouse)} house) amplifies sensory focus and multi-tasking drive. Under fatigue, it can trigger irregular meal times or screen-induced eye strain. <em>Remedy: Avoid eating while staring at screens; chew food deliberately.</em>
        </p>
      </div>
    </div>
    ${cognitiveHumanCard}

    <!-- Cognitive Stress Index -->
    <div class="luxury-card" style="border-top:2px solid var(--teal-bright);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">
        <span class="kicker" style="color:var(--teal-bright);">COGNITIVE STRESS SUSCEPTIBILITY INDEX</span>
        <span class="tag-badge tag-emerald">${cogStressIdx} / 100 &middot; ${cogStressLabel}</span>
      </div>
      <p class="body-text" style="font-size:10.5px;">
        Your mind is structurally insulated against acute neurological panic attacks or severe clinical depression due to the protective configuration of Lagnesh ${lagnaLord} and Lagna (${lagnaRashi}). Maintaining emotional boundaries keeps your cognitive engine invincible.
      </p>
    </div>
  </div>
  ${footerRail("Pillar III: Cognitive Stress Shield", 11)}
</section>

<!-- PAGE 12: PILLAR III — CIRCADIAN RHYTHM & SLEEP ARCHITECTURE -->
<section class="page">
  ${headerRail("PILLAR III: SLEEP & CIRCADIAN RHYTHM")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Circadian Rhythm, Pineal Gland &amp; Sleep Architecture</h2>
    <p class="body-text" style="margin-bottom:10px;">
      In Vedic medicine, sleep (<em>Nidra</em>) is one of the three foundational pillars of life (<em>Trayopastambha</em> &mdash; Ahara, Swapna, Brahmacharya). A disruption in nocturnal rest depletes the Ojas bio-shield faster than any physical disease.
    </p>

    <!-- Sleep Latency Card -->
    <div class="luxury-card" style="background:var(--surface-elevated);border-left:4px solid var(--purple-bright);margin-bottom:10px;">
      <div class="kicker" style="color:var(--purple-bright);margin-bottom:3px;">12TH HOUSE (${h12Sign.toUpperCase()}) SLEEP &amp; NOCTURNAL DYNAMICS</div>
      <p class="body-text" style="font-size:10.8px;">
        Your 12th house of sleep and subconscious withdrawal falls in <strong>${h12Sign}</strong> (ruled by ${h12Lord} in the ${ordinal(h12LordHouse)} house${h12Occ.length ? `, occupied by ${h12Occ.join(" and ")}` : ""}). When overstimulated late at night, your mind continues processing unresolved tasks during REM cycles. Protecting a dark, quiet wind-down window before 10:30 PM restores deep Delta sleep.
      </p>
    </div>

    <!-- The 10-2-7 Bedtime Protocol -->
    <div class="luxury-card" style="margin-bottom:10px;border:1.5px solid var(--border-gold-strong);">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;margin-bottom:4px;">
        ✦ THE SACRED 10-2-7 CHRONOBIOLOGY BEDTIME PROTOCOL
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:10.5px;">
        <div>
          <strong style="color:var(--gold);">10:30 PM &mdash; The Kapha Sleep Gate:</strong> Retire to bed before 11:00 PM. The Kapha time of night (6:00 PM &ndash; 10:00 PM) naturally induces heavy, restorative sleep. If you stay awake past 11:00 PM, nocturnal Pitta activates, generating a 'second wind' of alertness that destroys sleep latency.
        </div>
        <div>
          <strong style="color:var(--teal-bright);">2 Hours Prior &mdash; Blue Light Zero-Tolerance:</strong> Shut down laptops and phones by 8:30 PM. Blue spectrum photons strike the retina, signaling the suprachiasmatic nucleus to suppress melatonin synthesis, confusing the pineal gland.
        </div>
        <div>
          <strong style="color:var(--emerald-bright);">7 Minutes &mdash; Padabhyanga (Foot Oil Massage):</strong> Massage the soles of your feet (<em>Kansa Thali</em> or bronze bowl with warm sesame/ghee) for 7 minutes. This draws excess fiery Prana down from the overactive brain into the earth element.
        </div>
      </div>
    </div>

    <!-- Sleep Architecture Table -->
    <table class="data-table">
      <thead>
        <tr>
          <th>Sleep Stage</th>
          <th>Biological Function</th>
          <th>Planetary Influence</th>
          <th>Optimization Strategy</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Sleep Latency (Falling Asleep)</strong></td>
          <td>Transition from Beta to Alpha brainwaves</td>
          <td>Moon in ${ordinal(moonHouse)} &middot; ${moonRashi}</td>
          <td>Listen to 432 Hz Solfeggio audio for 10 minutes</td>
        </tr>
        <tr>
          <td><strong>Deep Delta Sleep (Stages 3 &amp; 4)</strong></td>
          <td>Human Growth Hormone release, tissue repair</td>
          <td>Saturn &middot; Mars</td>
          <td>Total pitch-black bedroom; room temperature 19&ndash;21°C</td>
        </tr>
        <tr>
          <td><strong>REM Dream State</strong></td>
          <td>Emotional file indexing &amp; subconscious purge</td>
          <td>Ketu &middot; Moon</td>
          <td>Avoid spicy or protein-heavy dinners past 8:00 PM</td>
        </tr>
      </tbody>
    </table>
  </div>
  ${footerRail("Pillar III: Sleep & Circadian Rhythm", 12)}
</section>

<!-- PAGE 13: PILLAR III — VATA GROUNDING & ENTERIC-GUT AXIS -->
<section class="page">
  ${headerRail("PILLAR III: ENTERIC GUT-BRAIN AXIS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">${dominantDosha} Nervous System Grounding &amp; Enteric-Gut Axis</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Modern neuro-gastroenterology confirms what Maharishi Parashara declared millennia ago: the digestive tract contains a dedicated nervous system &mdash; the <strong>Enteric Nervous System (ENS)</strong> &mdash; housing over 500 million neurons and producing 90% of the body's serotonin. In your chart, this axis is calibrated to your ${lagnaRashi} Lagna.
    </p>

    <!-- Gut-Brain Circuit Box -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold);margin-bottom:10px;background:var(--surface);">
      <div class="kicker" style="color:var(--gold-bright);margin-bottom:2px;">THE ${lagnaRashi.toUpperCase()} SOMATIC CIRCUIT</div>
      <p class="body-text" style="font-size:10.8px;">
        For ${withArticle(lagnaRashi)} Ascendant, unresolved professional tension or mental perfectionism does not remain in the cranium &mdash; it translates into immediate gut motor changes. High stress triggers excessive metabolic and nervous fluctuations, causing gut hyper-motility, abdominal bloating, or intermittent appetite loss.
      </p>
    </div>

    <!-- 4 Grounding Protocols -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
      <div class="luxury-card" style="border-left:3px solid var(--emerald-bright);">
        <div class="kicker" style="color:var(--emerald-bright);">1. APANA VATA CENTERING (${dominantDosha.toUpperCase()})</div>
        <p style="font-size:10.5px;color:var(--ivory-dim);margin-top:2px;">
          Practice 5 minutes of <em>Apana Mudra</em> post-meals to steady ${dominantDosha} downward elimination and soothe ${h6Sign} 6th-house digestion.
        </p>
      </div>
      <div class="luxury-card" style="border-left:3px solid var(--teal-bright);">
        <div class="kicker" style="color:var(--teal-bright);">2. SHATAPADI PROTOCOL (${agniType.toUpperCase()})</div>
        <p style="font-size:10.5px;color:var(--ivory-dim);margin-top:2px;">
          Walk 100 gentle steps (<em>Shatapadi</em>) after meals to support ${agniType} enzymatic assimilation in ${lagnaRashi} physiology.
        </p>
      </div>
      <div class="luxury-card" style="border-left:3px solid var(--gold-bright);">
        <div class="kicker" style="color:var(--gold-bright);">3. CCF DIGESTIVE DECOCTION</div>
        <p style="font-size:10.5px;color:var(--ivory-dim);margin-top:2px;">
          Sip warm Cumin-Coriander-Fennel tea across afternoon hours to buffer ${h8Sign} 8th-house metabolic strain during ${activeDasha}.
        </p>
      </div>
      <div class="luxury-card" style="border-left:3px solid var(--purple-bright);">
        <div class="kicker" style="color:var(--purple-bright);">4. ENTERIC GHEE SEAL</div>
        <p style="font-size:10.5px;color:var(--ivory-dim);margin-top:2px;">
          Warm A2 Desi Ghee applied at the navel calms ${moonRashi} nocturnal nerves and protects ${lagnaLord}-governed gut motility.
        </p>
      </div>
    </div>

    <!-- Dosha-Aligned Gut Guidelines -->
    <div class="luxury-card" style="border-top:2px solid var(--teal-bright);">
      <div class="card-title" style="color:var(--teal-bright);font-size:11px;margin-bottom:2px;">
        ✦ ${dominantDosha.toUpperCase()} ENTERIC DIETARY ANCHORS
      </div>
      <p class="body-text" style="font-size:10.5px;">
        ${
          primaryDoshaTier === "kapha"
            ? "Favor: Light spiced millet or barley khichdi, steamed greens with ginger, soaked apricots, baked apples with cinnamon. Avoid: Iced milkshakes, heavy aged cheese, deep-fried sweets, and daytime napping."
            : primaryDoshaTier === "vata"
              ? "Favor: Warm khichdi with A2 ghee, steamed seasonal squash, soaked almonds, dates, stewed apples with cloves. Avoid: Raw cabbage, popcorn, iced carbonated drinks, and dry crackers during hectic work phases."
              : "Favor: Cooling basmati rice with coriander, steamed zucchini, sweet pears, pomegranate, fennel-cardamom infusions. Avoid: Excess red chilies, vinegar pickles, sour fermented curds, and skipped midday meals."
        }
      </p>
    </div>
  </div>
  ${footerRail("Pillar III: Enteric Gut-Brain Axis", 13)}
</section>

<!-- PAGE 14: PILLAR III — EMOTIONAL ARMOR & MEDITATIVE SOLITUDE -->
<section class="page">
  ${headerRail("PILLAR III: EMOTIONAL ARMOR")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Emotional Armor &amp; Meditative Solitude (Manasika Shanti)</h2>
    <p class="body-text" style="margin-bottom:10px;">
      In Vedic psychotherapy (<em>Sattvavajaya Chikitsa</em>), true healing is not merely biochemical &mdash; it is the deliberate cultivation of <strong>Sattva Guna</strong> (Mental Purity, Equilibrium &amp; Luminescence) to conquer Rajas (Restlessness) and Tamas (Inertia).
    </p>

    <!-- Atmakaraka Moon Protection -->
    <div class="luxury-card" style="border:1.5px solid var(--gold-bright);background:var(--surface);margin-bottom:10px;">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;margin-bottom:3px;">
        ✦ PROTECTING THE ATMAKARAKA ${akPlanet.toUpperCase()} (KING OF THE SOUL)
      </div>
      <p class="body-text" style="font-size:10.8px;">
        Because ${akPlanet} holds the supreme rank of <strong>Atmakaraka (AK &middot; ${akPd?.sign || moonRashi} ${akDegStr})</strong>, its emotional and nervous equilibrium directly dictates your cellular vitality. Meanwhile, Moon in ${moonRashi} (${ordinal(moonHouse)} house) governs daily emotional recharge. Protecting your peace is biological medicine.
      </p>
    </div>

    <!-- 3 Pillars of Manasika Shanti -->
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
      <div class="luxury-card" style="border-left:3px solid var(--teal-bright);">
        <div class="kicker" style="color:var(--teal-bright);">1. MAUNA VRATA (SACRED MORNING SILENCE)</div>
        <p class="body-text" style="font-size:10.5px;margin-top:2px;">
          Observe complete verbal silence for the first 45 minutes after waking up. Do not speak, answer phone calls, or read text messages. This anchors the morning Prana in the heart center and prevents early-morning Vata dispersal.
        </p>
      </div>

      <div class="luxury-card" style="border-left:3px solid var(--emerald-bright);">
        <div class="kicker" style="color:var(--emerald-bright);">2. PSYCHIC BOUNDARY ARCHITECTURE</div>
        <p class="body-text" style="font-size:10.5px;margin-top:2px;">
          With Moon in the ${ordinal(moonHouse)} house (${moonRashi}), you carry heightened emotional sensitivity. Learn to set clear mental boundaries against draining environments and prioritize restorative quiet time.
        </p>
      </div>

      <div class="luxury-card" style="border-left:3px solid var(--purple-bright);">
        <div class="kicker" style="color:var(--purple-bright);">3. JAL TATTVA WATER COMMUNION</div>
        <p class="body-text" style="font-size:10.5px;margin-top:2px;">
          Because ${subjectName}'s Moon resides in ${moonRashi} (${ordinal(moonHouse)} house), spending 15 minutes near natural water or taking a warm evening bath rapidly cools accumulated mental tension.
        </p>
      </div>

      <div class="luxury-card" style="border-left:3px solid var(--gold-bright);">
        <div class="kicker" style="color:var(--gold-bright);">4. CELEBRATION &amp; ENERGY SHIELD RULE</div>
        <p class="body-text" style="font-size:10.5px;margin-top:2px;">
          Under ${withArticle(lagnaRashi)} vitality protection, keeping major milestones discreet until consolidated guards ${lagnaLord}-ruled Ojas (${ojasScore}/100) from social exhaustion.
        </p>
      </div>
    </div>

    <!-- Sattvavajaya Quote -->
    <div class="luxury-card" style="border:1px solid rgba(139,92,246,0.3);background:rgba(139,92,246,0.06);">
      <p style="font-style:italic;font-size:10.5px;color:var(--purple-bright);text-align:center;">
        &ldquo;A tranquil mind safeguards ${subjectName}'s Ojas across every ${activeDasha} transition.&rdquo;
      </p>
    </div>
  </div>
  ${footerRail("Pillar III: Emotional Armor", 14)}
</section>

<!-- PAGE 15: PILLAR IV — LIFETIME 9-MAHADASHA HEALTH RISK MATRIX -->
<section class="page">
  ${headerRail("PILLAR IV: VIMSHOTTARI HEALTH TIMELINE")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Lifetime 9-Mahadasha Health Risk Matrix</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Across ${subjectName}'s Vimshottari timeline (${activeDasha} active), each dasha engages distinct physiological organ spheres calibrated to ${lagnaRashi} house lordships (${h6Lord}/${h8Lord}/${h12Lord}).
    </p>

    <!-- 9-Mahadasha Health Table -->
    <table class="data-table" style="margin-bottom:12px;">
      <thead>
        <tr>
          <th>Mahadasha</th>
          <th>Duration</th>
          <th>Organ Focus &amp; Tissue Sphere</th>
          <th>Vulnerability Profile</th>
          <th>Health Risk Grade</th>
        </tr>
      </thead>
      <tbody>
        ${mdRiskRowsHtml}
      </tbody>
    </table>

    ${dashaHumanCard}

    <!-- Lifetime Summary Box -->
    <div class="luxury-card" style="border-left:3px solid var(--emerald-bright);">
      <div class="card-title" style="color:var(--emerald-bright);font-size:11px;margin-bottom:2px;">
        ✦ LONG-TERM CHRONIC EPHEMERIS SUMMARY
      </div>
      <p class="body-text" style="font-size:10.5px;">
        Across ${subjectName}'s ${lagnaRashi} longevity curve (Ojas ${ojasScore}/100), keeping ${dominantDosha} meals punctual and protecting ${moonRashi} sleep buffers cumulative ${h6Lord}/${h8Lord} strain.
      </p>
    </div>
  </div>
  ${footerRail("Pillar IV: 9-Mahadasha Risk Matrix", 15)}
</section>

<!-- PAGE 16: PILLAR IV — ACTIVE MAHADASHA HEALTH & VITALITY AUDIT -->
<section class="page">
  ${headerRail("PILLAR IV: ACTIVE DASHA HEALTH")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Active Mahadasha Health &amp; Vitality Audit</h2>
    <p class="body-text" style="margin-bottom:10px;">
      During ${subjectName}'s running <strong>${activeDasha}–${activeAntar}</strong> chapter, ${lagnaLord}-guided endocrine pacing prevents silent burnout across ${anatomy.organ.toLowerCase()}.
    </p>

    <!-- Active Dasha Banner -->
    <div class="luxury-card" style="background:var(--surface-elevated);border:1.5px solid var(--purple-bright);margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span class="kicker" style="color:var(--purple-bright);">CURRENT OPERATIONAL DRIVER</span>
        <span class="tag-badge tag-purple">ACTIVE: ${activeDasha.toUpperCase()} PERIOD</span>
      </div>
      <h3 style="font-family:'Cinzel',serif;font-size:14px;color:var(--gold-bright);margin-bottom:4px;">
        Biological Agenda of Your ${activeDasha} Mahadasha (${chart.planets?.[activeDasha]?.sign || lagnaRashi} &middot; ${ordinal(chart.planets?.[activeDasha]?.house || 1)} House)
      </h3>
      <p class="body-text" style="font-size:11px;">
        During your active <strong>${activeDasha}</strong> period (placed in ${chart.planets?.[activeDasha]?.sign || lagnaRashi}, ${ordinal(chart.planets?.[activeDasha]?.house || 1)} house), bodily demand centers on ${ACTIVE_MD_AGENDA[activeDasha] || "nervous transmission pathways, ocular muscles, and adrenal reserve"}.
      </p>
    </div>

    <!-- 3 Active Dasha Vulnerability Focal Points -->
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
      <div class="luxury-card" style="border-left:3px solid var(--amber);">
        <div class="kicker" style="color:var(--amber);">1. NEUROLOGICAL OVERCLOCKING RISK</div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          During ${activeDasha} sprints, excess ${dominantDosha} subtle heat (<em>Tejas</em>) can tense ocular muscles around your ${lagnaRashi} frame; cool with 5 minutes of Sheetali Pranayama.
        </p>
      </div>

      <div class="luxury-card" style="border-left:3px solid var(--teal-bright);">
        <div class="kicker" style="color:var(--teal-bright);">2. VOCAL &amp; ENTERIC FLUID BALANCE</div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          Protect ${subjectName}'s mucosal hydration and ${agniType} digestion with warm fennel or ginger-tulsi water instead of dry stimulants.
        </p>
      </div>

      <div class="luxury-card" style="border-left:3px solid var(--emerald-bright);">
        <div class="kicker" style="color:var(--emerald-bright);">3. SLEEP RESTORATION SURGE</div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          Honor ${moonRashi} lunar recovery (House ${moonHouse}) with 7.5 hours of dark, screen-free sleep for full cellular repair.
        </p>
      </div>
    </div>

    <!-- Action Box -->
    <div class="luxury-card" style="border-top:2px solid var(--gold-bright);">
      <div class="kicker" style="color:var(--gold-bright);margin-bottom:2px;">✦ CURRENT SPRINT SHIELD MANDATE</div>
      <p class="body-text" style="font-size:10.5px;">
        Close demanding screens by 9:00 PM so ${lagnaLord} and your ${h12Sign} 12th-house rest axis shift effortlessly into parasympathetic restoration.
      </p>
    </div>
  </div>
  ${footerRail("Pillar IV: Active Dasha Health", 16)}
</section>

<!-- PAGE 17: PILLAR IV — 5-YEAR HIGH-RISK TRANSIT HEALTH WINDOWS -->
<section class="page">
  ${headerRail(`PILLAR IV: TRANSIT RADAR (${medNowYear}–${medNowYear + 5})`)}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">5-Year Transit Health Windows (${medNowYear}–${medNowYear + 5})</h2>
    <p class="body-text" style="margin-bottom:10px;">
      While natal dashas describe the internal biological tides, major slow-moving transits (<strong>Gochar</strong> &mdash; Shani, Guru, Rahu, Ketu) act as external environmental triggers that test bodily resilience.
    </p>

    <!-- Transit Windows Table -->
    <table class="data-table" style="margin-bottom:12px;">
      <thead>
        <tr>
          <th>Transit Window</th>
          <th>Planetary Movement</th>
          <th>Anatomical Impact Zone</th>
          <th>Preventive Medical Protocol</th>
        </tr>
      </thead>
      <tbody>
        ${medGochar.fiveYearRows.map((row, idx) => {
          const isSatHighlight = idx % 2 === 0;
          const leadPlanet = isSatHighlight ? "Saturn" : idx === 1 ? "Jupiter" : "Rahu";
          const target = isSatHighlight ? row.saturn : idx === 1 ? row.jupiter : row.rahu;
          const occ = occupantsInHouse(target.house);
          const col = ["var(--amber)", "var(--emerald-bright)", "var(--purple-bright)", "var(--ruby-bright)", "var(--teal-bright)"][idx % 5];
          const organ = (RASHI_ANATOMY[target.sign]?.organ) || "Systemic Vitality & Cellular Balance";
          const proto = isSatHighlight
            ? "Daily mobility stretching; warm sesame oil grounding; avoid cold draft exposure"
            : idx === 1
            ? "Strong Ojas recovery window; ideal for preventive checkups and rejuvenation"
            : "Favor balanced warm meals; practice breathwork mindfulness during high-output periods";
          return `
        <tr>
          <td><strong style="color:${col};">${row.windowLabel}</strong></td>
          <td>${leadPlanet} ${target.dignityTag} &middot; ${ordinal(target.house)} House${occ.length ? ` (over ${occ.join(", ")})` : ""}</td>
          <td>${organ}</td>
          <td>${proto}</td>
        </tr>`;
        }).join("")}
      </tbody>
    </table>

    <!-- Critical Caution Box -->
    <div class="luxury-card" style="border:1.5px solid var(--amber);background:var(--surface);">
      <div class="card-title" style="color:var(--amber);font-size:11.5px;margin-bottom:3px;">
        ✦ STRATEGIC HEALTH FOCUS FOR ${medGochar.nowYear}&ndash;${medGochar.nowYear + 1} (SATURN IN ${curSatMedSign.toUpperCase()} &middot; ${ordinal(piscesSaturnH).toUpperCase()} HOUSE)
      </div>
      <p class="body-text" style="font-size:10.8px;">
        In classical Jyotish, Saturn transiting your ${ordinal(piscesSaturnH)} house enforces physical discipline: if you have been ignoring postural ergonomics, hydration, or sleep, Saturn manifests temporary stiffness or fatigue to prompt rest. Embracing daily stretching turns this transit into steady resilience.
      </p>
    </div>
    ${transitHumanCard}
  </div>
  ${footerRail("Pillar IV: 5-Year Transit Radar", 17)}
</section>

<!-- PAGE 18: PILLAR IV — BHAVAT BHAVAM FAMILY HEALTH OVERVIEW -->
<section class="page">
  ${headerRail("PILLAR IV: FAMILY HEALTH SCAN")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Bhavat Bhavam Family Health Vulnerability Overview</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Applying <em>Bhavat Bhavam</em> from ${subjectName}'s ${lagnaRashi} Ascendant (${lagnaLord}) reveals ambient preventive health windows across parents, spouse, and siblings.
    </p>

    <!-- 4 Family Cards -->
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
      <!-- Father -->
      <div class="luxury-card" style="border-left:3px solid var(--gold-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--gold-bright);">1. FATHER'S HEALTH AXIS (9TH HOUSE &middot; ${signFromHouse(lagnaRashi, 9).toUpperCase()} &middot; SURYA KARAKA)</div>
          <span class="tag-badge tag-emerald">LORD: ${getSignLord(signFromHouse(lagnaRashi, 9)).toUpperCase()} IN ${ordinal(chart.planets?.[getSignLord(signFromHouse(lagnaRashi, 9))]?.house || 9).toUpperCase()}</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          The 9th house (${signFromHouse(lagnaRashi, 9)}) ${occupantsInHouse(9).length ? `holds ${occupantsInHouse(9).join(" and ")}` : `is unoccupied`}, with ruler ${getSignLord(signFromHouse(lagnaRashi, 9))} in the ${ordinal(chart.planets?.[getSignLord(signFromHouse(lagnaRashi, 9))]?.house || 9)} house. Preventive focus: Monitor blood pressure stability, cardiac tone, and routine ophthalmic checkups.
        </p>
      </div>

      <!-- Mother -->
      <div class="luxury-card" style="border-left:3px solid var(--teal-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--teal-bright);">2. MOTHER'S HEALTH AXIS (4TH HOUSE &middot; ${signFromHouse(lagnaRashi, 4).toUpperCase()} &middot; CHANDRA KARAKA)</div>
          <span class="tag-badge tag-amber">LORD: ${getSignLord(signFromHouse(lagnaRashi, 4)).toUpperCase()} IN ${ordinal(chart.planets?.[getSignLord(signFromHouse(lagnaRashi, 4))]?.house || 4).toUpperCase()}</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          The 4th house (${signFromHouse(lagnaRashi, 4)}) ${occupantsInHouse(4).length ? `holds ${occupantsInHouse(4).join(" and ")}` : `is ruled by ${getSignLord(signFromHouse(lagnaRashi, 4))} in the ${ordinal(chart.planets?.[getSignLord(signFromHouse(lagnaRashi, 4))]?.house || 4)} house`}. Preventive focus: Joint mobility, lower back flexibility, and respiratory ease during seasonal shifts.
        </p>
      </div>

      <!-- Spouse -->
      <div class="luxury-card" style="border-left:3px solid var(--purple-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--purple-bright);">3. SPOUSE'S HEALTH AXIS (7TH HOUSE &middot; ${signFromHouse(lagnaRashi, 7).toUpperCase()} &middot; SHUKRA KARAKA)</div>
          <span class="tag-badge tag-emerald">LORD: ${getSignLord(signFromHouse(lagnaRashi, 7)).toUpperCase()} IN ${ordinal(chart.planets?.[getSignLord(signFromHouse(lagnaRashi, 7))]?.house || 7).toUpperCase()}</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          The 7th house (${signFromHouse(lagnaRashi, 7)}) ${occupantsInHouse(7).length ? `holds ${occupantsInHouse(7).join(" and ")}` : `is ruled by ${getSignLord(signFromHouse(lagnaRashi, 7))} in the ${ordinal(chart.planets?.[getSignLord(signFromHouse(lagnaRashi, 7))]?.house || 7)} house`}. Preventive focus: Endocrine balance, steady hydration, and avoiding physical exhaustion.
        </p>
      </div>

      <!-- Siblings / Team -->
      <div class="luxury-card" style="border-left:3px solid var(--ruby-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--ruby-bright);">4. SIBLINGS &amp; PEERS (3RD HOUSE &middot; ${signFromHouse(lagnaRashi, 3).toUpperCase()} &middot; MANGALA KARAKA)</div>
          <span class="tag-badge tag-teal">LORD: ${getSignLord(signFromHouse(lagnaRashi, 3)).toUpperCase()} IN ${ordinal(chart.planets?.[getSignLord(signFromHouse(lagnaRashi, 3))]?.house || 3).toUpperCase()}</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          The 3rd house (${signFromHouse(lagnaRashi, 3)}) ${occupantsInHouse(3).length ? `holds ${occupantsInHouse(3).join(" and ")}` : `is ruled by ${getSignLord(signFromHouse(lagnaRashi, 3))} in the ${ordinal(chart.planets?.[getSignLord(signFromHouse(lagnaRashi, 3))]?.house || 3)} house`}. Preventive focus: Warm up before workouts and avoid sudden muscular strains.
        </p>
      </div>
    </div>

    <div class="luxury-card" style="background:rgba(2,132,199,0.06);border:1px solid rgba(2,132,199,0.25);">
      <p style="font-size:10px;color:var(--ivory-dim);text-align:center;">
        <em>Note: Derivative Bhavat Bhavam assessments offer ambient lineage context and do not replace individual natal charts.</em>
      </p>
    </div>
  </div>
  ${footerRail("Pillar IV: Family Health Scan", 18)}
</section>

<!-- PAGE 19: PILLAR V — PLANETARY SNAN-AUSHADHI HYDROTHERAPY -->
<section class="page">
  ${headerRail("PILLAR V: SACRED AYURVEDA CHIKITSA")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Planetary Snan-Aushadhi (Herbal Hydrotherapy Protocols)</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Published in classical academic literature (<em>AYU Journal, Vol 34, 2013</em> &mdash; "आयुर्वेद एवं ज्योतिषशास्त्रीय सिद्धान्तों की अन्तर्सम्बन्धीय मीमांसा"), <strong>Snan-Aushadhi</strong> is the sacred Ayurvedic methodology of infusing bath water with specific botanical roots during planetary horas to cleanse the subtle electromagnetic bio-field (<em>Aura</em>).
    </p>

    <!-- 9-Planetary Bath Formulations Table -->
    <table class="data-table" style="margin-bottom:12px;">
      <thead>
        <tr>
          <th>Graha</th>
          <th>Sacred Botanical (Sanskrit &amp; Hindi)</th>
          <th>Preparation &amp; Water Consecration Method</th>
          <th>Therapeutic Bio-Field Benefit</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong style="color:var(--gold-bright);">Sun (Surya)</strong></td>
          <td>Lajwanti / छुईमुई (<em>Mimosa pudica</em>)</td>
          <td>Infuse crushed leaves in warm bath water during Sunday sunrise</td>
          <td>Clears cranial heat, pacifies eye fatigue, stimulates metabolic Ojas</td>
        </tr>
        <tr>
          <td><strong style="color:var(--teal-bright);">Moon (Chandra)</strong></td>
          <td>Kustha / कूठ (<em>Saussurea lappa</em>)</td>
          <td>Steep fragrant root powder in warm water on Monday evening</td>
          <td>Soothes lymphatic stagnation, emotional restlessness, dry skin</td>
        </tr>
        <tr>
          <td><strong style="color:var(--ruby-bright);">Mars (Mangala)</strong></td>
          <td>Bariyar / अतिबला (<em>Abutilon indicum</em>)</td>
          <td>Decoct Bariyar roots in warm bath water on Tuesday morning</td>
          <td>Subdues internal Pitta blood heat, muscle spasms, physical exhaustion</td>
        </tr>
        <tr>
          <td><strong style="color:var(--emerald-bright);">Mercury (Budha)</strong></td>
          <td>Apamarga / चिरचिटा (<em>Achyranthes aspera</em>)</td>
          <td>Boil whole Apamarga herb; bathe on Wednesday morning</td>
          <td>Sharpens nervous transmission, clears mental fog, tones skin pores</td>
        </tr>
        <tr>
          <td><strong style="color:var(--gold);">Jupiter (Guru)</strong></td>
          <td>Mulethi / मुलेठी (<em>Glycyrrhiza glabra</em>)</td>
          <td>Steep licorice root decoction in bath water on Thursday morning</td>
          <td>Expands liver detoxification, strengthens Ojas, induces serene mind</td>
        </tr>
        <tr>
          <td><strong style="color:var(--purple-bright);">Venus (Shukra)</strong></td>
          <td>Cardamom &amp; Rose (<em>Ela &amp; Shatapatri</em>)</td>
          <td>Add crushed green cardamom and pure rose water on Friday morning</td>
          <td>Nourishes endocrine tone, balances skin sebum, enhances cellular radiance</td>
        </tr>
        <tr>
          <td><strong style="color:var(--amber);">Saturn (Shani)</strong></td>
          <td>Black Sesame &amp; Khus (<em>Til &amp; Ushira</em>)</td>
          <td>Infuse black sesame seeds and vetiver roots on Saturday twilight</td>
          <td>Deeply grounds skeletal stiffness, pacifies Vata, promotes deep sleep</td>
        </tr>
        <tr>
          <td><strong style="color:var(--purple);">Rahu</strong></td>
          <td>Sharpunkha / शरपुंखा (<em>Tephrosia purpurea</em>)</td>
          <td>Boil Sharpunkha herb; bathe during Saturday evening twilight</td>
          <td>Detoxifies sluggish lymphatic chyle, clears mystery skin allergies</td>
        </tr>
        <tr>
          <td><strong style="color:var(--teal);">Ketu</strong></td>
          <td>Kusha Grass / कुश (<em>Desmostachya bipinnata</em>)</td>
          <td>Steep sacred Kusha grass in water during Tuesday sunrise</td>
          <td>Purges psychic toxicity, seals bio-field leaks, awakens pineal calm</td>
        </tr>
      </tbody>
    </table>

    <!-- Primary Prescription Box -->
    <div class="luxury-card" style="border:1.5px solid var(--teal-bright);background:var(--surface);">
      <div class="card-title" style="color:var(--teal-bright);font-size:11.5px;margin-bottom:2px;">
        ✦ PRIMARY PERSONAL PRESCRIPTION FOR SEEKER
      </div>
      <p class="body-text" style="font-size:10.8px;">
        With Moon in the ${ordinal(moonHouse)} house (${moonRashi}) and active ${activeDasha} Mahadasha, your master formulation is <strong>${dominantDosha.includes("Pitta") ? "Shatavari &amp; Chandana infusion" : dominantDosha.includes("Vata") ? "Ashwagandha with warm milk &amp; ghee" : "Trikatu &amp; Tulsi decoction"} on ${PLANET_WEEKDAYS[activeDasha] || "Monday"} evenings</strong> alternating with <strong>pure organic herbal decoction on Thursday mornings</strong>. This dual hydrotherapy protocol balances ${dominantDosha.toLowerCase()} elements for emotional equanimity and cellular Ojas.
      </p>
    </div>
  </div>
  ${footerRail("Pillar V: Planetary Snan-Aushadhi", 19)}
</section>

<!-- PAGE 20: PILLAR V — DAIVA VYAPASHRAYA CHIKITSA & DAAN-KAAL -->
<section class="page">
  ${headerRail("PILLAR V: DAIVA VYAPASHRAYA CHIKITSA")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Daiva Vyapashraya Chikitsa &amp; Planetary Daan-Kaal</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Ayurveda categorizes therapies into three tiers: <em>Yukti Vyapashraya</em> (Pharmacological Herbs &amp; Diet), <em>Sattvavajaya</em> (Psychotherapy &amp; Meditation), and <strong>Daiva Vyapashraya</strong> (Spiritual Remedies, Mantras, Charity &amp; Karmic Realignment).
    </p>

    <!-- Daan-Kaal Timing Table -->
    <table class="data-table" style="margin-bottom:12px;">
      <thead>
        <tr>
          <th>Graha</th>
          <th>Auspicious Timing (Daan-Kaal)</th>
          <th>Consecrated Items for Donation</th>
          <th>Sanskrit Japa Count</th>
          <th>Target Bodily Ailment Cleansed</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong style="color:var(--ruby-bright);">Sun (Surya)</strong></td>
          <td>Sunday sunrise (First 2 Ghatis &middot; 48 mins)</td>
          <td>Whole wheat, copper vessel, jaggery (Gud)</td>
          <td>7,000 Japa</td>
          <td>Cranial tension, chronic fever, bone weakness</td>
        </tr>
        <tr>
          <td><strong style="color:var(--teal-bright);">Moon (Chandra)</strong></td>
          <td>Monday evening twilight / Purnima</td>
          <td>Raw milk, rice, white camphor, silver ball</td>
          <td>11,000 Japa</td>
          <td>Sleep disruption, emotional burnout, lymph edema</td>
        </tr>
        <tr>
          <td><strong style="color:var(--ruby);">Mars (Mangala)</strong></td>
          <td>Tuesday noon (Mars Hora)</td>
          <td>Red lentils (Masoor Dal), copper, red cloth</td>
          <td>10,000 Japa</td>
          <td>Blood pressure spikes, inflammatory boils, muscular cramps</td>
        </tr>
        <tr>
          <td><strong style="color:var(--emerald-bright);">Mercury (Budha)</strong></td>
          <td>Wednesday morning (Mercury Hora)</td>
          <td>Whole Moong dal, green vegetables, bronze</td>
          <td>9,000 Japa</td>
          <td>Enteric gut motility, speech exhaustion, skin rash</td>
        </tr>
        <tr>
          <td><strong style="color:var(--gold);">Jupiter (Guru)</strong></td>
          <td>Thursday morning (First Ghati)</td>
          <td>Chana dal, turmeric roots, yellow brass, saffron</td>
          <td>19,000 Japa</td>
          <td>Liver sluggishness, lipid imbalance, endocrine wear</td>
        </tr>
        <tr>
          <td><strong style="color:var(--purple-bright);">Venus (Shukra)</strong></td>
          <td>Friday sunrise / Morning Hora</td>
          <td>Misri (rock sugar), pure ghee, white silk, curd</td>
          <td>16,000 Japa</td>
          <td>Hormonal burnout, ocular dryness, reproductive fatigue</td>
        </tr>
        <tr>
          <td><strong style="color:var(--amber);">Saturn (Shani)</strong></td>
          <td>Saturday twilight / Sunset (Pradosha)</td>
          <td>Mustard oil, black sesame seeds, iron skillet</td>
          <td>23,000 Japa</td>
          <td>Joint stiffness, lumbar pain, chronic skeletal fatigue</td>
        </tr>
      </tbody>
    </table>

    ${moonHouse === 12
      ? `<!-- 16-Day Burn & Flow Protocol Box (Moon in 12th House Only) -->
    <div class="luxury-card" style="border-left:3px solid var(--purple-bright);margin-bottom:8px;background:var(--surface);">
      <div class="card-title" style="color:var(--purple-bright);font-size:11px;margin-bottom:2px;">
        ✦ ASTROLIFE PROPRIETARY 16-DAY BURN &amp; FLOW PROTOCOL (FOR 12TH HOUSE MOON)
      </div>
      <p class="body-text" style="font-size:10.2px;">
        Prepare <strong>16 small packets</strong> using pure white cotton cloth. Place <strong>1 teaspoon of whole raw white rice</strong> in each packet. Every night right before retiring to bed, place one packet inside a stainless steel tea strainer and burn it completely over the kitchen gas flame (<em>safety mandate: use a long-handled stainless steel tea strainer or metal tongs in a well-ventilated kitchen to avoid burning handles or fingers</em>). Take a clean glass tumbler with 2 tablespoons of raw cow milk, mix the burned ash into the milk, and wash it down the kitchen sink with cold running tap water. <em>Mandate: Strictly avoid drinking plain milk at night during this 16-day cycle.</em> Clears psychosomatic anxiety, nocturnal dream static, and restores deep restorative sleep.
      </p>
    </div>`
      : `<!-- Lunar Nervous System Restorative Protocol (Specific to House ${moonHouse} Moon) -->
    <div class="luxury-card" style="border-left:3px solid var(--purple-bright);margin-bottom:8px;background:var(--surface);">
      <div class="card-title" style="color:var(--purple-bright);font-size:11px;margin-bottom:2px;">
        ✦ LUNAR PRANA &amp; RESTORATIVE PROTOCOL (FOR ${ordinal(moonHouse).toUpperCase()} HOUSE MOON &middot; ${activeDasha.toUpperCase()} CYCLE)
      </div>
      <p class="body-text" style="font-size:10.2px;">
        Because your natal Moon occupies the <strong>${ordinal(moonHouse)} house (${moonRashi}, ${moonPlanet?.nakshatra || "Ashwini"})</strong>, nocturnal emotional regulation is best anchored through soothing lunar routines: practice 11 cycles of <em>Chandra Bhedana</em> (left-nostril cool breathing) before sleep, drink warm spiced water or cardamom infusion 60 minutes prior to bed, and keep digital screens away from your bedroom during the ${activeDasha} cycle.
      </p>
    </div>`}

    <!-- The Gemstone Warning -->
    <div class="luxury-card" style="border:1.5px solid var(--ruby);background:rgba(220,38,38,0.06);">
      <div class="card-title" style="color:var(--ruby-bright);font-size:11.5px;margin-bottom:3px;">
        ⚠️ CRITICAL SHASTRA WARNING: NEVER WEAR GEMSTONES FOR 6TH/8TH LORDS
      </div>
      <p class="body-text" style="font-size:10.5px;">
        Commercial astrologers often recklessly prescribe gemstones to 'strengthen' diseased houses. In classical shastra, <strong>wearing a gemstone amplifies that planet's radiation indiscriminately</strong>. Wearing gems for Dusthana or Badhaka lords accelerates inflammatory friction. For ${withArticle(lagnaRashi)} native, ensure you only wear gemstones suited to your functional benefics. Use <em>Daan</em>, <em>Snan-Aushadhi</em>, and <em>16-Day Protocols</em> to pacify; never wear physical stones for functional malefics.
      </p>
    </div>
  </div>
  ${footerRail("Pillar V: Daiva Vyapashraya Chikitsa", 20)}
</section>

<!-- PAGE 21: PILLAR V — ASTRO-SOUND & SOLFEGGIO CELLULAR FREQUENCIES -->
<section class="page">
  ${headerRail("PILLAR V: ASTRO-SOUND THERAPY")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Astro-Sound Hz &amp; Solfeggio Cellular Healing Frequencies</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Sound is the foundational primordial vibration (<em>Nada Brahma</em>). Under Hans Cousto's <em>Cosmic Octave</em> physics and ancient Nada Yoga, every celestial orbit translates mathematically into audible acoustic hertz frequencies that harmonize cellular mitochondria.
    </p>

    <!-- Planetary Frequencies Table -->
    <table class="data-table" style="margin-bottom:12px;">
      <thead>
        <tr>
          <th>Cosmic Entity</th>
          <th>Acoustic Frequency</th>
          <th>Chakra Resonance</th>
          <th>Biological &amp; Neurological Cellular Action</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong style="color:var(--gold-bright);">Sun (Surya)</strong></td>
          <td>126.22 Hz</td>
          <td>Manipura (Solar Plexus)</td>
          <td>Ignites Jatharagni digestive fire, stimulates Ojas radiance, dispels winter lethargy</td>
        </tr>
        <tr>
          <td><strong style="color:var(--teal-bright);">Moon (Chandra)</strong></td>
          <td>210.42 Hz</td>
          <td>Swadhisthana (Sacral)</td>
          <td>Regulates lymphatic and cellular water balance, dissolves emotional shock, deepens sleep</td>
        </tr>
        <tr>
          <td><strong style="color:var(--ruby-bright);">Mars (Mangala)</strong></td>
          <td>144.72 Hz</td>
          <td>Muladhara (Root Center)</td>
          <td>Grounds muscular adrenaline, stabilizes red blood cell regeneration, calms tremors</td>
        </tr>
        <tr>
          <td><strong style="color:var(--emerald-bright);">Mercury (Budha)</strong></td>
          <td>141.27 Hz</td>
          <td>Vishuddha (Throat Center)</td>
          <td>Clears neuro-synaptic clutter, sharpens cognitive discernment, restores enteric harmony</td>
        </tr>
        <tr>
          <td><strong style="color:var(--gold);">Jupiter (Guru)</strong></td>
          <td>183.58 Hz</td>
          <td>Ajna (Third Eye)</td>
          <td>Promotes hepatic liver balance, cellular regeneration, expansive cognitive tranquility</td>
        </tr>
        <tr>
          <td><strong style="color:var(--purple-bright);">Saturn (Shani)</strong></td>
          <td>147.85 Hz</td>
          <td>Muladhara &middot; Skeletal</td>
          <td>Deep musculoskeletal grounding, joint stiffness relief, slow restorative Delta waves</td>
        </tr>
        <tr>
          <td><strong style="color:var(--emerald);">Solfeggio 528 Hz</strong></td>
          <td>528.00 Hz</td>
          <td>Anahata &middot; DNA Repair</td>
          <td>The 'Miracle Tone': Restores cellular water structure and promotes DNA harmonic equilibrium</td>
        </tr>
        <tr>
          <td><strong style="color:var(--teal);">Universal 432 Hz</strong></td>
          <td>432.00 Hz</td>
          <td>Whole Body &middot; Alpha State</td>
          <td>Natural biological tuning; shifts brainwaves into 8&ndash;12 Hz Alpha state for healing</td>
        </tr>
      </tbody>
    </table>

    <!-- Raga Chikitsa Recommendations -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);background:var(--surface);">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;margin-bottom:4px;">
        ✦ PERSONALIZED RAGA CHIKITSA (ACOUSTIC MEDICINE)
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;font-size:10.5px;color:var(--ivory-dim);">
        <div>
          <strong style="color:var(--gold-bright);">Morning (06:00 &ndash; 08:00 AM): Raga Bhairav / Ahir Bhairav</strong> &mdash; Deep grounding tone that pacifies morning Vata, centers the heartbeat, and stimulates calm metabolic awakeness.
        </div>
        <div>
          <strong style="color:var(--teal-bright);">Midday (12:00 &ndash; 02:00 PM): Raga Sarang / Shuddha Sarang</strong> &mdash; Cools excessive midday Pitta heat, harmonizes digestive enzyme secretion, and prevents mental irritation.
        </div>
        <div>
          <strong style="color:var(--purple-bright);">Night (09:30 &ndash; 10:30 PM): Raga Yaman / Raga Darbari Kanada</strong> &mdash; Induces profound neurological sedation, lowers nocturnal cortisol levels, and invites deep Delta-wave sleep.
        </div>
      </div>
    </div>
  </div>
  ${footerRail("Pillar V: Astro-Sound Hz Therapy", 21)}
</section>

<!-- PAGE 22: PILLAR V — SACRED AYURVEDIC HERBAL FORMULATIONS -->
<section class="page">
  ${headerRail("PILLAR V: SACRED HERBAL CHIKITSA")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Sacred Ayurvedic Herbal Formulations &amp; Ahara Guidelines</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Vedic pharmacology (<em>Dravyaguna Shastra</em>) utilizes targeted plant chemistry (<em>Rasayana</em>) to repair the cellular matrix without creating toxic synthetic dependencies.
    </p>

    <!-- 4 Core Formulations -->
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
      <div class="luxury-card" style="border-left:3px solid var(--emerald-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--emerald-bright);">1. BRAHMI &amp; SHANKHPUSHPI (${primaryDoshaTier === "kapha" ? "LIGHT HERBAL BASE" : "MEDHYA GHRITA"})</div>
          <span class="tag-badge tag-emerald">MEDHYA RASAYANA</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          <em>Bacopa monnieri</em> and <em>Convolvulus pluricaulis</em> calibrated for ${lagnaRashi} physiology. ${primaryDoshaTier === "kapha" ? "Taken as light Brahmi–Trikatu churna with warm honey-water in the morning to sharpen clarity without adding heaviness." : "Infused in A2 cow ghee (1/2 tsp in warm milk or warm water at night) to soothe synaptic fatigue and enhance memory retention."}
        </p>
      </div>

      <div class="luxury-card" style="border-left:3px solid var(--teal-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--teal-bright);">2. TRIPHALA CHURNA (FOR ENTERIC-GUT DETOXIFICATION)</div>
          <span class="tag-badge tag-teal">TRIDOSHA SAMANA</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          For ${subjectName}'s ${dominantDosha} profile, Haritaki (Vata), Amalaki (Pitta), and Bibhitaki (Kapha) gently clear ${agniType}-related mucosal <em>Ama</em> (1 tsp in warm water 30 mins before sleep).
        </p>
      </div>

      <div class="luxury-card" style="border-left:3px solid var(--gold-bright);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="kicker" style="color:var(--gold-bright);">3. ${powerHerb.toUpperCase()} RASAYANA (FOR OJAS EXPANSION)</div>
          <span class="tag-badge tag-gold">OJAS VARDHAK</span>
        </div>
        <p class="body-text" style="font-size:10.8px;margin-top:2px;">
          Targeted botanical pair (${powerHerb}) rebuilds ${lagnaRashi} Ojas (${ojasScore}/100) during ${activeDasha} strain without aggravating ${dominantDosha} balance.
        </p>
      </div>
    </div>

    <!-- Dietary Do's & Don'ts Table -->
    <div class="luxury-card" style="border:1.5px solid var(--border-gold-strong);">
      <div class="card-title" style="color:var(--gold-bright);font-size:11px;margin-bottom:4px;">
        ✦ ${dominantDosha.toUpperCase()} DIETARY RECONCILIATION TABLE
      </div>
      <table class="data-table" style="font-size:9.5px;">
        <thead>
          <tr>
            <th style="color:var(--emerald-bright);">FAVOR (THERAPEUTIC MEDICINE)</th>
            <th style="color:var(--ruby-bright);">MINIMIZE (INFLAMMATORY HAZARD)</th>
          </tr>
        </thead>
        <tbody>
          ${
            primaryDoshaTier === "kapha"
              ? `
          <tr>
            <td>Light cold-pressed mustard or flax oil (measured 1–2 tsp)</td>
            <td>Heavy clarified butter, thick cream, deep-fried pastries</td>
          </tr>
          <tr>
            <td>Aged barley, millet (bajra/jowar), buckwheat, moong dal</td>
            <td>Polished white flour pastries, heavy wheat, cold pasta</td>
          </tr>
          <tr>
            <td>Light astringent fruits: Pomegranate, berries, green apples, pears</td>
            <td>Bananas, heavy chilled avocados, sugary canned juices</td>
          </tr>
          <tr>
            <td>Warming spices: Dry ginger, black pepper, turmeric, cinnamon</td>
            <td>Excess refined sugar, table salt, iced cold beverages</td>
          </tr>`
              : primaryDoshaTier === "vata"
                ? `
          <tr>
            <td>Warm A2 Desi Cow Ghee and cold-pressed sesame oil</td>
            <td>Dry fat-free foods, refined seed oils, trans fats</td>
          </tr>
          <tr>
            <td>Well-cooked basmati rice, oats, moong khichdi, warm soups</td>
            <td>Dry puffed cornflakes, popcorn, raw dry crackers</td>
          </tr>
          <tr>
            <td>Stewed sweet fruits: Soaked dates, figs, stewed apples, ripe papaya</td>
            <td>Cold frozen smoothies, unripe astringent apples, raw melons</td>
          </tr>
          <tr>
            <td>Warming carminatives: Cumin, fresh ginger, ajwain, cardamom, nutmeg</td>
            <td>Excess espresso shots, dry chili flakes, cold iced salads</td>
          </tr>`
                : `
          <tr>
            <td>A2 Desi Cow Ghee, coconut &amp; cold-pressed olive oil</td>
            <td>Refined seed oils (canola, soybean, corn), deep-fried snacks</td>
          </tr>
          <tr>
            <td>Cooling basmati rice, barley, quinoa, cooked rolled oats</td>
            <td>Hot fermented breads, excessive salted chips, dry crackers</td>
          </tr>
          <tr>
            <td>Sweet cooling fruits: Pears, sweet apples, pomegranate, soaked figs</td>
            <td>Sour unripe citrus, fermented pickles, vinegar dressings</td>
          </tr>
          <tr>
            <td>Cooling spices: Coriander, fennel, cardamom, mint, small fresh ginger</td>
            <td>Excess red chili powder, habanero, raw garlic, sour mustard</td>
          </tr>`
          }
        </tbody>
      </table>
    </div>
  </div>
  ${footerRail("Pillar V: Sacred Herbal Chikitsa", 22)}
</section>

<!-- PAGE 23: PILLAR V — MAHA MRITYUNJAYA & DHANVANTARI MANTRAS -->
<section class="page">
  ${headerRail("PILLAR V: SACRED HEALING MANTRAS")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Maha Mrityunjaya &amp; Dhanvantari Healing Mantras</h2>
    <p class="body-text" style="margin-bottom:10px;">
      Selected acoustic mantras for ${subjectName}'s ${dominantDosha} constitution (${lagnaRashi} Lagna · ${agniType}) calm neuro-endocrine stress across ${activeDasha} Dasha.
    </p>

    <!-- Dhanvantari Mantra -->
    <div class="luxury-card" style="margin-bottom:8px;border:1.5px solid var(--teal);">
      <div class="card-title" style="color:var(--teal-bright);font-size:11.5px;">
        1. SRI DHANVANTARI MOOLA MANTRA (GOD OF AYURVEDA &amp; HEALING)
      </div>
      <div class="mantra-devanagari">
        ॐ नमो भगवते वासुदेवाय धन्वन्तरये अमृतकलशहस्ताय सर्वभयविनाशाय त्रैलोक्यनाथाय श्रीमहाविष्णुस्वरूपाय श्रीधन्वन्तरिस्वरूपाय श्रीश्रीश्री औषधचक्रनारायणाय स्वाहा ॥
      </div>
      <div style="font-size:9px;color:var(--ivory-dim);text-align:center;font-style:italic;">
        OM NAMO BHAGAVATE VASUDEVAYA DHANVANTARAYE AMRITA-KALASHA-HASTAYA SARVA-BHAYA-VINASHAYA TRAILOKYA-NATHAYA SRI MAHA-VISHNU-SWAROOPAYA SRI DHANVANTARI-SWAROOPAYA SREE SREE SREE AUSHADHA-CHAKRA-NARAYANAYA SWAHA ||
      </div>
      <p style="font-size:10.5px;color:var(--ivory-dim);margin-top:4px;">
        <strong>Protocol (${lagnaLord} Vitality):</strong> Chant 11 times facing East before morning hydration to nurture your ${ojasScore}/100 Ojas and ${agniType} digestion.
      </p>
    </div>

    <!-- Maha Mrityunjaya Mantra -->
    <div class="luxury-card" style="margin-bottom:8px;border:1.5px solid var(--purple);">
      <div class="card-title" style="color:var(--purple-bright);font-size:11.5px;">
        2. MAHA MRITYUNJAYA MANTRA (SUPREME VITALITY &amp; DISEASE SHIELD)
      </div>
      <div class="mantra-devanagari">
        ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम् । उर्वारुकमिव बन्धनान्मृत्योर्मुक्षीय मामृतात् ॥
      </div>
      <div style="font-size:9px;color:var(--ivory-dim);text-align:center;font-style:italic;">
        OM TRYAMBAKAM YAJAMAHE SUGANDHIM PUSHTI-VARDHANAM | URVARUKAM-IVA BANDHANAN MRITYOR-MUKSHIYA MA-AMRITAT ||
      </div>
      <p style="font-size:10.5px;color:var(--ivory-dim);margin-top:4px;">
        <strong>Protocol (${h8Sign} 8th-House Shield):</strong> Chant 108 times during Monday or Saturday twilight to fortify ${moonRashi} Moon resilience.
      </p>
    </div>

    <!-- Surya Arogya Mantra -->
    <div class="luxury-card" style="margin-bottom:8px;border:1.5px solid var(--gold);">
      <div class="card-title" style="color:var(--gold-bright);font-size:11.5px;">
        3. SURYA AROGYA GAYATRI MANTRA (SOLAR OXYGENATION &amp; EYE HEALTH)
      </div>
      <div class="mantra-devanagari">
        ॐ भास्कराय विद्महे महाद्युतिकराय धीमहि। तन्नो सूर्यः प्रचोदयात् ॥
      </div>
      <div style="font-size:9px;color:var(--ivory-dim);text-align:center;font-style:italic;">
        OM BHASKARAYA VIDMAHE MAHA-DYUTI-KARAYA DHIMAHI | TANNO SURYAH PRACHODAYAT ||
      </div>
      <p style="font-size:10.5px;color:var(--ivory-dim);margin-top:4px;">
        <strong>Protocol (${lagnaRashi} Solar Charge):</strong> Offer copper-vessel water to rising Sun with ${resolvedGender === "female" ? "your Left hand (Vama Anga / lunar channel)" : resolvedGender === "male" ? "your Right hand (Dakshina Anga / solar channel)" : "Right / Left hand (Male: Right · Female: Left) / Dakshina / Vama Anga"} chanting 3 times to protect eyesight and spinal posture.
      </p>
    </div>
  </div>
  ${footerRail("Pillar V: Sacred Healing Mantras", 23)}
</section>

<!-- PAGE 24: PILLAR V — 1-PAGE DAILY VITALITY BLUEPRINT & ACTION CHEAT SHEET -->
<section class="page">
  ${headerRail("PILLAR V: 1-PAGE HEALTH CHEAT SHEET")}
  <div>
    <h2 class="display-l" style="margin-bottom:6px;">Executive Vitality Summary &amp; 1-Page Daily Blueprint</h2>
    <p class="body-text" style="margin-bottom:8px;">
      Daily health reference for ${subjectName} (${lagnaRashi} Lagna · ${dominantDosha} · ${agniType} · ${activeDasha} Dasha).
    </p>

    <!-- 24-Hour Chrono-Schedule -->
    <div class="luxury-card" style="margin-bottom:8px;border:1.5px solid var(--border-gold-strong);">
      <div class="card-title" style="color:var(--gold-bright);font-size:11px;margin-bottom:4px;">
        ✦ 24-HOUR CHRONO-BIOLOGICAL MASTER REGIMEN
      </div>
      <table class="data-table" style="font-size:9.5px;">
        <thead>
          <tr>
            <th>Time Window</th>
            <th>Sacred Action &amp; Biological Purpose</th>
            <th>Planetary / Elemental Focus</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>06:00 &ndash; 06:45 AM</strong></td>
            <td>Wake in Brahma Muhurat; drink 500ml warm copper/silver water; 5 mins silence</td>
            <td>Sun &middot; Prana Awakening</td>
          </tr>
          <tr>
            <td><strong>07:00 &ndash; 07:30 AM</strong></td>
            <td>Sun Surya Namaskar; 11x Dhanvantari Mantra; warm herbal bath (classical snan aushadhi)</td>
            <td>Mars &middot; Muscular Tone</td>
          </tr>
          <tr>
            <td><strong>08:30 &ndash; 09:00 AM</strong></td>
            <td>Warm nourishing breakfast: basmati porridge or stewed apples; ${powerHerb} infusion</td>
            <td>Jupiter &middot; Ojas Synthesis</td>
          </tr>
          <tr>
            <td><strong>12:30 &ndash; 01:30 PM</strong></td>
            <td>${primaryDoshaTier === "kapha" ? "Principal Midday Meal: Warm barley/millet, spiced moong dal, steamed bitter greens (zero heavy dairy/ghee); 100 steps walk" : "Principal Midday Meal: Cooked grains, lentils, fresh veggies, 1 tsp A2 Ghee; 100 steps walk"}</td>
            <td>Sun Midday Agni Zenith</td>
          </tr>
          <tr>
            <td><strong>04:30 &ndash; 05:00 PM</strong></td>
            <td>Cumin-Coriander-Fennel (CCF) tea; 5 minutes deep belly breathing; eye rest</td>
            <td>Mercury &middot; Enteric Cooling</td>
          </tr>
          <tr>
            <td><strong>07:30 &ndash; 08:30 PM</strong></td>
            <td>Light, easily digestible dinner (warm vegetable soup or khichdi); zero screens</td>
            <td>Moon &middot; Lymphatic Preparation</td>
          </tr>
          <tr>
            <td><strong>09:30 &ndash; 10:30 PM</strong></td>
            <td>${primaryDoshaTier === "kapha" ? "Warm spiced turmeric-ginger herbal infusion (zero heavy dairy or ghee); dry brush / light Abhyanga; 432 Hz audio; sleep by 10:30 PM" : "Warm spiced milk with nutmeg/ghee; 2 drops ghee in navel; 432 Hz audio; sleep by 10:30 PM"}</td>
            <td>Moon &middot; Saturn Delta Rest</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Quick Reference Summary Cards -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:8px;">
      <div class="luxury-card" style="border-top:2px solid var(--emerald-bright);padding:8px;">
        <div class="kicker" style="color:var(--emerald-bright);">POWER HERB</div>
        <div style="font-weight:700;font-size:11px;color:var(--gold-bright);">${powerHerb}</div>
        <div style="font-size:8.5px;color:var(--ivory-dim);">Neuro-protective Ojas</div>
      </div>
      <div class="luxury-card" style="border-top:2px solid var(--teal-bright);padding:8px;">
        <div class="kicker" style="color:var(--teal-bright);">POWER FREQUENCY</div>
        <div style="font-weight:700;font-size:11px;color:var(--gold-bright);">${restorativeHz}</div>
        <div style="font-size:8.5px;color:var(--ivory-dim);">DNA &amp; Cognitive repair</div>
      </div>
      <div class="luxury-card" style="border-top:2px solid var(--ruby-bright);padding:8px;">
        <div class="kicker" style="color:var(--ruby-bright);">NEVER DONATE</div>
        <div style="font-weight:700;font-size:11px;color:var(--gold-bright);">${lagnaLord} Sacred Items</div>
        <div style="font-size:8.5px;color:var(--ivory-dim);">${lagnaLord} Lagnesh Balance</div>
      </div>
      <div class="luxury-card" style="border-top:2px solid var(--purple-bright);padding:8px;">
        <div class="kicker" style="color:var(--purple-bright);">BEDTIME KEY</div>
        <div style="font-weight:700;font-size:11px;color:var(--gold-bright);">10:30 PM Sleep</div>
        <div style="font-size:8.5px;color:var(--ivory-dim);">Catches Kapha wave</div>
      </div>
    </div>

    <!-- Final Shastric Seal & Legal Notice -->
    <div style="text-align:center;padding:6px;background:rgba(2,132,199,0.06);border:1px solid rgba(2,132,199,0.25);border-radius:4px;">
      <div style="font-family:'Cinzel',serif;font-size:9px;letter-spacing:0.12em;color:var(--teal-bright);font-weight:700;">
        ✦ ASTROLIFE SACRED WELLNESS SEAL ✦
      </div>
      <div style="font-size:8.5px;color:var(--ivory-mute);line-height:1.35;margin-top:2px;">
        This dossier is an ancient bio-astrological preventative blueprint based on classical Charaka, Sushruta, and Parashari traditions. It is designed to complement, not replace, licensed allopathic medical diagnosis, surgery, or clinical pharmacotherapy. Consult a certified medical practitioner for acute medical emergencies.
      </div>
    </div>
  </div>
  ${footerRail("Master Health Cheat Sheet", 24)}
</section>

</body>
</html>`;
}
