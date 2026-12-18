import { computePlanets, getJD, type ChartData } from "../../astro-engine/calculations";
import {
  getAntardashas,
  getMahadashas,
  getNakshatraFromLongitude,
  getNavtara,
  getPratyantardashas,
  NAKSHATRAS,
  type Nakshatra,
} from "../../astro-engine/dasha";
import { calculateDivisional, type DivChart } from "../../astro-engine/divisional";
import { calculateAshtakavarga } from "../../astro-engine/ashtakavarga";
import { calculateKarakas } from "../../astro-engine/jaimini";
import { calculateLalKitab } from "../../astro-engine/lalkitab";
import { generateGemstoneReportFromChart } from "../../astro-engine/gemstone";
import { analyzeBhagyaRituals } from "../../astro-engine/bhagya-ritual-engine";
import { runKPEngine } from "../../astro-engine/kp";
import { buildCurrentDashaHierarchyEvidence } from "../../astro-engine/kp-dasha-evidence";
import { runMedicalEngine } from "../../astro-engine/health";
import type { PackageDossierOptions } from "../package-dossier-html-generator";
import {
  computeCareerSuitability,
  getActiveDashaState,
  getPlanetLon,
  SIGN_LORDS,
  SIGN_NAMES,
} from "../dossier-shared-helpers";

const SIGN_HI: Record<string, string> = {
  Aries: "मेष",
  Taurus: "वृषभ",
  Gemini: "मिथुन",
  Cancer: "कर्क",
  Leo: "सिंह",
  Virgo: "कन्या",
  Libra: "तुला",
  Scorpio: "वृश्चिक",
  Sagittarius: "धनु",
  Capricorn: "मकर",
  Aquarius: "कुंभ",
  Pisces: "मीन",
};

const PLANET_HI: Record<string, string> = {
  Sun: "सूर्य",
  Moon: "चंद्र",
  Mars: "मंगल",
  Mercury: "बुध",
  Jupiter: "गुरु",
  Venus: "शुक्र",
  Saturn: "शनि",
  Rahu: "राहु",
  Ketu: "केतु",
};

const NAK_HI: Record<string, string> = {
  Ashwini: "अश्विनी",
  Bharani: "भरणी",
  Krittika: "कृत्तिका",
  Rohini: "रोहिणी",
  Mrigashira: "मृगशिरा",
  Ardra: "आर्द्रा",
  Punarvasu: "पुनर्वसु",
  Pushya: "पुष्य",
  Ashlesha: "आश्लेषा",
  Magha: "मघा",
  "Purva Phalguni": "पूर्वा फाल्गुनी",
  "Uttara Phalguni": "उत्तरा फाल्गुनी",
  Hasta: "हस्त",
  Chitra: "चित्रा",
  Swati: "स्वाति",
  Vishakha: "विशाखा",
  Anuradha: "अनुराधा",
  Jyeshtha: "ज्येष्ठा",
  Mula: "मूल",
  "Purva Ashadha": "पूर्वाषाढ़ा",
  "Uttara Ashadha": "उत्तराषाढ़ा",
  Shravana: "श्रवण",
  Dhanishta: "धनिष्ठा",
  Dhanishtha: "धनिष्ठा",
  Shatabhisha: "शतभिषा",
  "Purva Bhadrapada": "पूर्वा भाद्रपद",
  "Uttara Bhadrapada": "उत्तरा भाद्रपद",
  Revati: "रेवती",
};

const TARA_HI: Record<number, string> = {
  1: "1. जन्म तारा",
  2: "2. संपत तारा",
  3: "3. विपत तारा",
  4: "4. क्षेम तारा",
  5: "5. प्रत्यक तारा",
  6: "6. साधना तारा",
  7: "7. नैधन तारा",
  8: "8. मित्र तारा",
  9: "9. परम मित्र तारा",
};

const TARA_MEANING_HI: Record<number, string> = {
  1: "स्वयं मन और शरीर का आधार; अनुशासित दिनचर्या आवश्यक।",
  2: "धन व समृद्धि (Benefic): आय, संसाधन और स्थिर लाभ में सहायक।",
  3: "संघर्ष व परीक्षा (Malefic): आवेगी निर्णय और बिना जांच जोखिम टालें।",
  4: "सुरक्षा व पोषण (Benefic): संरक्षण, स्वास्थ्य और स्थिर प्रगति देता है।",
  5: "अड़चन के बाद सिद्धि (Malefic): धैर्य और निरंतर परिश्रम से ही फल मिलता है।",
  6: "साधना व सिद्धि (Benefic): अभ्यास, नियम और एकाग्रता से बड़ा परिणाम।",
  7: "रीसेट व परिवर्तन (Malefic): पुराने ढर्रे रोककर नया अनुशासित ढांचा मांगता है।",
  8: "सहयोगी (Benefic): मित्रों, मेंटर और नेटवर्क से सहज सहायता।",
  9: "सर्वोच्च सहायक (Highly Benefic): स्वाभाविक कृपा और उत्तम सफलता।",
};

const DIGNITY_HI: Record<string, string> = {
  Exalted: "उच्च",
  Moolatrikona: "मूलत्रिकोण",
  Own: "स्वराशि",
  Friendly: "मित्र राशि",
  Neutral: "सम राशि",
  Enemy: "शत्रु राशि",
  Debilitated: "नीच",
};

const GANDMOOL_NAKS = new Set(["Ashwini", "Ashlesha", "Magha", "Jyeshtha", "Mula", "Revati"]);

const GEM_HI: Record<string, string> = {
  Ruby: "माणिक्य",
  Pearl: "मोती",
  "Red Coral": "मूंगा",
  Emerald: "पन्ना",
  "Yellow Sapphire": "पुखराज",
  Diamond: "हीरा",
  Opal: "ओपल",
  "Blue Sapphire": "नीलम",
  Amethyst: "अमेटिस्ट",
  Gomed: "गोमेद",
  Hessonite: "गोमेद",
  "Cat's Eye": "लहसुनिया",
};

function localizeGemText(raw: string): string {
  let out = raw;
  for (const [en, hi] of Object.entries(GEM_HI)) {
    out = out.replace(new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), `${hi} (${en})`);
  }
  return out;
}

function localizeLalKitabText(raw: string): string {
  return raw
    .replace(/\bVarshphal\b/gi, "वर्षफल")
    .replace(/\bRunning Age\b/gi, "वर्तमान आयु")
    .replace(/\bVarsheshwar\b/gi, "वर्षेश्वर")
    .replace(/\bJupiter\b/g, "गुरु")
    .replace(/\bSaturn\b/g, "शनि")
    .replace(/\bSun\b/g, "सूर्य")
    .replace(/\bMoon\b/g, "चंद्र")
    .replace(/\bMars\b/g, "मंगल")
    .replace(/\bMercury\b/g, "बुध")
    .replace(/\bVenus\b/g, "शुक्र")
    .replace(/\bRahu\b/g, "राहु")
    .replace(/\bKetu\b/g, "केतु")
    .replace(/\bshubh phal de sakte hain\b/gi, "शुभ फल दे सकते हैं")
    .replace(/\bse savdhaan rahein\b/gi, "से सावधान रहें")
    .replace(/\bIs varsh ke Pramukh Lal Kitab Upaya:\b/gi, "इस वर्ष के प्रमुख लाल किताब उपाय:")
    .replace(/\bhetu\b/gi, "हेतु")
    .replace(/\bpita ka samman karein\b/gi, "पिता का सम्मान करें")
    .replace(/\btaambe ke bartan se surya ko jal arpit karein\b/gi, "तांबे के पात्र से सूर्य को जल दें")
    .replace(/\bgusse se bachein\b/gi, "क्रोध से बचें")
    .replace(/\bshanti ke liye\b/gi, "शांति के लिए")
    .replace(/\btaambe ka chhed wala sikka gale mein dharan karein\b/gi, "तांबे का छेद वाला सिक्का गले में धारण करें")
    .replace(/\bya behan[- ]?beti ko samman dein\b/gi, "या बहन/बेटी/बुआ का सम्मान करें")
    .replace(/\bIs varsh\b/gi, "इस वर्ष")
    .replace(/\bke liye\b/gi, "के लिए")
    .replace(/\bka daan\b/gi, "का दान")
    .replace(/\bse\b/gi, "से")
    .replace(/\bNiyam:\b/gi, "नियम:")
    .replace(/\bYeh upaya keval is varsh ke liye hain\.\b/gi, "यह उपाय केवल इस वर्ष के लिए हैं।")
    .replace(/\bKismat jagane wale shubh grah ki mukhya vastu ka daan kadapi na karein!\b/gi, "भाग्य जगाने वाले शुभ ग्रह की मुख्य वस्तु का दान कदापि न करें!");
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pHi(p: string): string {
  return PLANET_HI[p] || p;
}

function sHi(s: string): string {
  return SIGN_HI[s] || s;
}

function nHi(n: string): string {
  return NAK_HI[n] || n;
}

function dHi(d: string): string {
  for (const [k, v] of Object.entries(DIGNITY_HI)) {
    if (d.includes(k)) return v;
  }
  return d;
}

function fmtDateShort(d: Date): string {
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${String(d.getDate()).padStart(2, "0")} ${m[d.getMonth()]} ${d.getFullYear()}`;
}

function parseBirthDateSafe(dobStr: string, tobStr: string, tzOffsetHours: number): Date | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobStr.trim());
  const tm = /^(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*(AM|PM))?$/i.exec(tobStr.trim());
  if (!dm || !tm) return null;
  let hh = parseInt(tm[1], 10);
  const mm = parseInt(tm[2], 10);
  const ap = tm[3]?.toUpperCase();
  if (ap === "PM" && hh < 12) hh += 12;
  if (ap === "AM" && hh === 12) hh = 0;
  const utcMs = Date.UTC(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]), hh, mm, 0) - tzOffsetHours * 3600_000;
  return new Date(utcMs);
}

export function generateHindi3PageDossierHTML(chart: ChartData, options: PackageDossierOptions): string {
  const now = new Date();
  const y0 = now.getFullYear();
  const y1 = y0 + 1;
  const y2 = y0 + 2;

  const subjectName = escapeHtml((options.customerName || chart.name || "Native").trim());
  const dob = chart.dob || "Recorded";
  const tob = chart.tob || "12:00";
  const place = escapeHtml((chart.city || "India").trim());
  const tzNum = Number(chart.tz ?? 5.5);
  const lagnaNum = typeof chart.lagnaNum === "number" ? chart.lagnaNum : 0;
  const lagnaSign = chart.lagnaRashi || SIGN_NAMES[lagnaNum] || "Aries";

  const moonPd = chart.planets?.Moon;
  const moonSign = moonPd?.sign || "Aries";
  const moonLon = getPlanetLon(moonPd);
  const moonNakInfo = getNakshatraFromLongitude(moonLon);
  const janmaNak: Nakshatra = NAKSHATRAS.includes(moonNakInfo.name as Nakshatra)
    ? (moonNakInfo.name as Nakshatra)
    : "Ashwini";
  const isGandmool = GANDMOOL_NAKS.has(janmaNak);

  const lagnaLon = typeof chart.lagnaLon === "number" ? chart.lagnaLon : lagnaNum * 30;
  const lagnaNak = getNakshatraFromLongitude(lagnaLon);
  const lagnaDeg = Math.floor(lagnaLon % 30);
  const lagnaMin = Math.floor(((lagnaLon % 30) - lagnaDeg) * 60);

  const hLords: Record<number, string> = {};
  for (let h = 1; h <= 12; h++) {
    const s = SIGN_NAMES[(lagnaNum + h - 1) % 12];
    hLords[h] = SIGN_LORDS[s] || "Sun";
  }

  let d9Chart: DivChart | null = null;
  let d10Chart: DivChart | null = null;
  const d9Map: Record<string, { house: number; sign: string }> = {};
  const d10Map: Record<string, { house: number; sign: string }> = {};
  try {
    const divs = calculateDivisional(chart.planets, lagnaNum, lagnaLon);
    d9Chart = divs.find((d) => d.key === "D9") || null;
    d10Chart = divs.find((d) => d.key === "D10") || null;
    for (const p of d9Chart?.planets || []) d9Map[p.planet] = { house: p.house, sign: p.sign };
    for (const p of d10Chart?.planets || []) d10Map[p.planet] = { house: p.house, sign: p.sign };
  } catch {
    // Graceful fallback
  }

  const savHouses: Record<number, number> = {};
  try {
    const av = calculateAshtakavarga(chart.planets, lagnaNum);
    for (let h = 1; h <= 12; h++) {
      const rashiIdx = (lagnaNum + h - 1) % 12;
      savHouses[h] = av.sarva[rashiIdx] ?? 28;
    }
  } catch {
    for (let h = 1; h <= 12; h++) savHouses[h] = 28;
  }

  let akPlanet = "Sun";
  let amkPlanet = "Mercury";
  try {
    const karakas = calculateKarakas(chart.planets);
    akPlanet = karakas.find((k) => k.role === "AK")?.planet || "Sun";
    amkPlanet = karakas.find((k) => k.role === "AmK")?.planet || "Mercury";
  } catch {
    // Fallback
  }

  const suitability = computeCareerSuitability({
    chart,
    savHouses,
    hLords,
    amkPlanet,
    d10Planets: d10Map,
  });

  const dashaState = getActiveDashaState(chart, now);
  const hasDasha = dashaState.activeDasha !== "Unavailable";
  const activeMD = hasDasha ? dashaState.activeDasha : "Unavailable";
  const activeAD = hasDasha ? dashaState.activeAntar : "Unavailable";

  const adNak = (chart.planets?.[activeAD]?.nakshatra || janmaNak) as Nakshatra;
  const adNav = getNavtara(janmaNak, NAKSHATRAS.includes(adNak) ? adNak : janmaNak);
  const activeAdIsFriction = hasDasha && [3, 5, 7].includes(adNav.taraNum);

  const careerDrivers = new Set([activeMD, activeAD, amkPlanet, hLords[10], "Jupiter", "Venus"]);
  const d10Dusthana = Object.entries(d10Map)
    .filter(([pl, v]) => careerDrivers.has(pl) && [6, 8, 12].includes(v.house))
    .map(([pl, v]) => `${pHi(pl)} (H${v.house})`);

  const angularDist = (a: number, b: number) => {
    const d = Math.abs((((a % 360) + 360) % 360) - (((b % 360) + 360) % 360));
    return Math.min(d, 360 - d);
  };
  const rahuH = chart.planets?.Rahu?.house || 1;
  const rahuLon = getPlanetLon(chart.planets?.Rahu);
  const jupLon = getPlanetLon(chart.planets?.Jupiter);
  const venLon = getPlanetLon(chart.planets?.Venus);
  const hasGuruChandal = Boolean(chart.planets?.Jupiter?.house === rahuH && angularDist(jupLon, rahuLon) <= 10);
  const hasVenusRahu = Boolean(chart.planets?.Venus?.house === rahuH && angularDist(venLon, rahuLon) <= 8);

  const frictionAlerts: string[] = [];
  if (activeAdIsFriction) {
    frictionAlerts.push(
      `सक्रिय अंतर्दशा <strong>${pHi(activeAD)} (${TARA_HI[adNav.taraNum]})</strong> में होने से बिना लिखित नियम के बड़े बदलाव या साझेदारी टालें।`
    );
  }
  if (d10Dusthana.length >= 2) {
    frictionAlerts.push(
      `D-10 करियर चार्ट में <strong>${d10Dusthana.slice(0, 4).join(", ")}</strong> दुस्थान (6/8/12) में होने से कार्यक्षेत्र में अतिरिक्त अनुशासन व SOP आवश्यक है।`
    );
  }
  if (hasGuruChandal || hasVenusRahu) {
    const nodalCombo = [
      hasGuruChandal ? "गुरु-चांडाल (गुरु-राहु)" : "",
      hasVenusRahu ? "शुक्र-राहु" : "",
    ]
      .filter(Boolean)
      .join(" व ");
    frictionAlerts.push(
      `D-1 के भाव ${rahuH} में <strong>${nodalCombo}</strong> युति से गलत सलाहकारों या मौखिक समझौतों से बचें।`
    );
  }

  interface DashaRow {
    label: string;
    range: string;
    note: string;
  }
  const dashaRows: DashaRow[] = [];
  if (hasDasha) {
    try {
      const birthDate = parseBirthDateSafe(dob, tob, tzNum);
      if (birthDate) {
        const mds = getMahadashas(birthDate, moonNakInfo);
        const curMd = mds.find((m) => now >= m.startDate && now <= m.endDate);
        if (curMd) {
          const ads = getAntardashas(curMd);
          const curAdIdx = ads.findIndex((a) => now >= a.startDate && now <= a.endDate);
          const curAd = ads[curAdIdx];
          if (curAd) {
            for (const pd of getPratyantardashas(curAd, curMd)) {
              if (pd.endDate >= now && dashaRows.length < 4) {
                const pNak = (chart.planets?.[pd.lord]?.nakshatra || janmaNak) as Nakshatra;
                const nav = getNavtara(janmaNak, NAKSHATRAS.includes(pNak) ? pNak : janmaNak);
                const isMal = nav.nature === "malefic";
                dashaRows.push({
                  label: `${pHi(curMd.lord)} → ${pHi(curAd.lord)} → ${pHi(pd.lord)}`,
                  range: `${fmtDateShort(pd.startDate)} – ${fmtDateShort(pd.endDate)}`,
                  note: isMal
                    ? `<span class="badge-warn">${TARA_HI[nav.taraNum]}:</span> धैर्य व लिखित अनुशासन रखें; बड़े जोखिम टालें।`
                    : `<span class="badge-good">${TARA_HI[nav.taraNum]}:</span> सहयोगी समय — करियर व नियोजित कार्यों के लिए अनुकूल।`,
                });
              }
            }
            const nextAd = ads[curAdIdx + 1];
            if (nextAd) {
              const nNak = (chart.planets?.[nextAd.lord]?.nakshatra || janmaNak) as Nakshatra;
              const nav = getNavtara(janmaNak, NAKSHATRAS.includes(nNak) ? nNak : janmaNak);
              dashaRows.push({
                label: `${pHi(curMd.lord)} → ${pHi(nextAd.lord)} (आगामी AD)`,
                range: `${fmtDateShort(nextAd.startDate)} – ${fmtDateShort(nextAd.endDate)}`,
                note: `${TARA_HI[nav.taraNum]} सक्रिय — नए चरण की तैयारी के साथ संतुलित निर्णय लें।`,
              });
            }
          }
        }
      }
    } catch {
      // Safe fallback
    }
  }
  if (dashaRows.length === 0) {
    dashaRows.push({
      label: hasDasha ? `${pHi(activeMD)} → ${pHi(activeAD)}` : "दशा अनुपलब्ध",
      range: "वर्तमान चरण",
      note: "सटीक जन्म समय के साथ सक्रिय अंतर्दशा अनुसार नियमबद्ध कार्य करें।",
    });
  }

  const PLANET_ORDER = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
  const d1RowsHtml = PLANET_ORDER.map((pl) => {
    const pd = chart.planets?.[pl];
    const sign = pd?.sign || "Aries";
    const h = pd?.house || 1;
    const lon = getPlanetLon(pd);
    const degInSign = Math.abs(lon % 30);
    const deg = Math.floor(degInSign);
    const min = Math.floor((degInSign - deg) * 60);
    const nak = pd?.nakshatra || "Ashwini";
    const pada = pd?.pada || 1;
    const nakLord = pd?.nakshatraLord || "";
    const dig = pd?.dignity || "Neutral Sign";
    const d9p = d9Map[pl];
    const d10p = d10Map[pl];
    const nav = getNavtara(janmaNak, (NAKSHATRAS.includes(nak as Nakshatra) ? nak : janmaNak) as Nakshatra);
    const digClass =
      dig.includes("Exalted") || dig.includes("Own") || dig.includes("Moolatrikona")
        ? "badge-good"
        : dig.includes("Debilitated")
          ? "badge-bad"
          : "";
    return `<tr>
      <td><strong>${pHi(pl)}${pd?.retrograde ? " [R]" : ""}</strong></td>
      <td>${h}</td>
      <td>${sHi(sign)} ${deg}° ${String(min).padStart(2, "0")}'</td>
      <td>${nHi(nak)} P${pada} (${pHi(nakLord)})</td>
      <td><span class="${digClass}">${dHi(dig)}</span> · ${TARA_HI[nav.taraNum]}</td>
      <td>${d9p ? `${sHi(d9p.sign)} (H${d9p.house})` : "—"}</td>
      <td>${d10p ? `${sHi(d10p.sign)} (H${d10p.house})` : "—"}</td>
    </tr>`;
  }).join("");

  const navtaraRowsHtml = PLANET_ORDER.map((pl) => {
    const pd = chart.planets?.[pl];
    const h = pd?.house || 1;
    const nak = (pd?.nakshatra || janmaNak) as Nakshatra;
    const nav = getNavtara(janmaNak, NAKSHATRAS.includes(nak) ? nak : janmaNak);
    const isMal = nav.nature === "malefic";
    const cls = isMal ? "badge-bad" : nav.taraNum === 1 ? "" : "badge-good";
    const houseTag =
      h === 10 ? "कर्म भाव (H10)" : h === 11 ? "लाभ भाव (H11)" : h === 9 ? "भाग्य भाव (H9)" : `भाव ${h}`;
    const d1HouseNote = `${houseTag} — ${TARA_MEANING_HI[nav.taraNum] || escapeHtml(nav.meaning)}`;
    return `<tr>
      <td><strong>${pHi(pl)}${pd?.retrograde ? " [R]" : ""}</strong></td>
      <td>${nHi(nak)}</td>
      <td><strong>${TARA_HI[nav.taraNum]}</strong></td>
      <td><span class="${cls}">${d1HouseNote}</span></td>
    </tr>`;
  }).join("");

  const transitRowsHtml = (() => {
    try {
      const dsNow = now.toISOString().slice(0, 10);
      const tpNow = computePlanets(getJD(dsNow, "12:00", tzNum));
      const hOf = (lon: number) => ((Math.floor((((lon % 360) + 360) % 360) / 30) - lagnaNum + 12) % 12) + 1;
      const sOf = (lon: number) => sHi(SIGN_NAMES[Math.floor((((lon % 360) + 360) % 360) / 30)] || "Aries");
      const moonHOf = (lon: number) => {
        const mSign = Math.floor((((lon % 360) + 360) % 360) / 30);
        const nMoonSign = Math.max(0, (SIGN_NAMES as readonly string[]).indexOf(moonSign));
        return ((mSign - nMoonSign + 12) % 12) + 1;
      };
      const scanIngressChanges = (pl: "Jupiter" | "Saturn" | "Rahu" | "Ketu") => {
        const changes: Array<{ date: string; sign: string; house: number }> = [];
        let prevSign = -1;
        for (let dayOffset = 0; dayOffset <= 730; dayOffset += 15) {
          const dt = new Date(now.getTime() + dayOffset * 86400_000);
          const tp = computePlanets(getJD(dt.toISOString().slice(0, 10), "12:00", tzNum));
          const sIdx = Math.floor((((tp[pl] % 360) + 360) % 360) / 30);
          if (prevSign !== -1 && sIdx !== prevSign) {
            const h = ((sIdx - lagnaNum + 12) % 12) + 1;
            changes.push({ date: fmtDateShort(dt), sign: sHi(SIGN_NAMES[sIdx] || "Aries"), house: h });
          }
          prevSign = sIdx;
        }
        return changes;
      };

      const jChg = scanIngressChanges("Jupiter").map((c) => `${c.date}: ${c.sign} H${c.house}`).join(" · ") || "वर्तमान राशि में स्थिर";
      const sChg = scanIngressChanges("Saturn").map((c) => `${c.date}: ${c.sign} H${c.house}`).join(" · ") || "वर्तमान राशि में स्थिर";
      const rChg = scanIngressChanges("Rahu").map((c) => `${c.date}: ${c.sign} H${c.house}`).join(" · ") || `${y1}–${y2} अक्षीय स्थिरता`;
      const sMoon0 = moonHOf(tpNow.Saturn);

      return `
        <tr>
          <td><strong>${pHi("Jupiter")}</strong></td>
          <td>अभी (${sOf(tpNow.Jupiter)} H${hOf(tpNow.Jupiter)})</td>
          <td>${jChg}</td>
          <td>गुरु का गोचर — निर्णय, ज्ञान व आय के अवसरों को चरणबद्ध रूप से सक्रिय करता है।</td>
        </tr>
        <tr>
          <td><strong>${pHi("Saturn")}</strong></td>
          <td>अभी (${sOf(tpNow.Saturn)} H${hOf(tpNow.Saturn)} · चंद्र से H${sMoon0})</td>
          <td>${sChg}</td>
          <td>शनि (${sMoon0 === 8 ? "अष्टम/गोचर संवेदनशीलता" : "अनुशासन व संरचना"}) — समय-सारिणी, नियमितता व जोखिम नियंत्रण से स्थिर लाभ।</td>
        </tr>
        <tr>
          <td><strong>${pHi("Rahu")} / ${pHi("Ketu")}</strong></td>
          <td>राहु: ${sOf(tpNow.Rahu)} H${hOf(tpNow.Rahu)} · केतु: ${sOf(tpNow.Ketu)} H${hOf(tpNow.Ketu)}</td>
          <td>${rChg}</td>
          <td>राहु नए माध्यम व डिजिटल/विश्लेषणात्मक गति देता है; केतु अति-आवेग रोककर स्पष्टता मांगता है।</td>
        </tr>
      `;
    } catch {
      return `<tr><td colspan="4">गोचर गणना उपलब्ध नहीं।</td></tr>`;
    }
  })();

  let lkSummary = "नियमित दिनचर्या, रसोई में भोजन और माता-पिता की सेवा सर्वोत्तम उपाय है।";
  let lkRemedy = "शनिवार को श्रमिकों का सम्मान करें व धार्मिक अनुष्ठान विधिवत करें।";
  try {
    const lk = calculateLalKitab(chart.planets, dob, lagnaNum, now);
    lkSummary = lk.varshphal.summary || lkSummary;
    lkRemedy = lk.varshphal.annualPrediction?.remedy || lkRemedy;
  } catch {
    // Fallback
  }

  let primaryGem = "विशेषज्ञ परीक्षण उपरांत";
  let avoidGems = "बिना जांच कोई रत्न न पहनें";
  let gemGuardrail = "";
  try {
    const gems = generateGemstoneReportFromChart(chart);
    const pg = gems.primaryGemstone.planet;
    const pgPd = chart.planets?.[pg];
    const pgNak = (pgPd?.nakshatra || janmaNak) as Nakshatra;
    const pgNav = getNavtara(janmaNak, NAKSHATRAS.includes(pgNak) ? pgNak : janmaNak);
    const needsTrial = Boolean(pgPd?.retrograde || [3, 5, 7].includes(pgNav.taraNum));
    primaryGem = `${gems.primaryGemstone.gemstone} (${pHi(pg)})`;
    avoidGems = gems.avoidGemstones.map((g) => `${g.gemstone} (${pHi(g.planet)})`).join(", ") || avoidGems;
    if (needsTrial) {
      gemGuardrail = " (वक्री/तारा स्थिति के कारण पहनने से पहले 3–7 दिन का ट्रायल अनिवार्य रखें)";
    }
  } catch {
    // Fallback
  }

  const bhagya = analyzeBhagyaRituals(chart);
  const kp = (() => {
    try {
      return runKPEngine(chart);
    } catch {
      return null;
    }
  })();
  const kp7 = kp?.cusps?.find((c) => c.house === 7);
  const kp10 = kp?.cusps?.find((c) => c.house === 10);
  const kp2 = kp?.cusps?.find((c) => c.house === 2);

  let healthSummary = "नियमित नींद, संतुलित आहार व प्राणायाम बनाए रखें।";
  try {
    if (kp?.predictiveEvidence) {
      const med = runMedicalEngine({
        ...kp.predictiveEvidence,
        dashaEvidence: buildCurrentDashaHierarchyEvidence(chart, kp.predictiveEvidence, now),
      });
      healthSummary = `जीवन-शक्ति ${med.scorecard.constitutionalVitality}/100 · रिकवरी ${med.scorecard.recoveryResilience}/100`;
    }
  } catch {
    // Fallback
  }

  const curAdEndText = (() => {
    try {
      const birthDate = parseBirthDateSafe(dob, tob, tzNum);
      if (!birthDate) return "";
      const mds = getMahadashas(birthDate, moonNakInfo);
      const curMd = mds.find((m) => now >= m.startDate && now <= m.endDate);
      if (!curMd) return "";
      const curAd = getAntardashas(curMd).find((a) => now >= a.startDate && now <= a.endDate);
      return curAd ? ` · ${fmtDateShort(curAd.endDate)} तक` : "";
    } catch {
      return "";
    }
  })();

  const lagna10thLord = hLords[10];
  const lagna9thLord = hLords[9];
  const lagna10thHouse = chart.planets?.[lagna10thLord]?.house || 10;
  const lagna9thHouse = chart.planets?.[lagna9thLord]?.house || 9;
  const hasDharmaKarmaExchange =
    (lagna9thHouse === 10 && lagna10thHouse === 9) ||
    (lagna9thHouse === 10 && lagna10thHouse === 10) ||
    (lagna9thHouse === 9 && lagna10thHouse === 10);

  const yogaHighlights: string[] = [];
  const merc = chart.planets?.Mercury;
  if (merc && [1, 4, 7, 10].includes(merc.house) && (merc.sign === "Gemini" || merc.sign === "Virgo")) {
    yogaHighlights.push("भद्र महापुरुष योग");
  }
  if (hasDharmaKarmaExchange) yogaHighlights.push("धर्म-कर्माधिपति योग");
  if (chart.planets?.Sun?.house === chart.planets?.Mercury?.house) yogaHighlights.push("बुधादित्य योग");

  const kp10SubLord = kp?.cusps?.find((c) => c.house === 10)?.subLord || "";
  const kp7SubLord = kp?.cusps?.find((c) => c.house === 7)?.subLord || "";
  const d10StrongPlanets = Object.entries(d10Map)
    .filter(([, v]) => [1, 2, 5, 9, 10, 11].includes(v.house))
    .map(([pl, v]) => `${pHi(pl)} (${sHi(v.sign)} H${v.house})`);

  const lkSummaryHi = escapeHtml(localizeLalKitabText(lkSummary));
  const lkRemedyHi = escapeHtml(localizeLalKitabText(lkRemedy));
  const primaryGemHi = escapeHtml(localizeGemText(primaryGem));
  const avoidGemsHi = escapeHtml(localizeGemText(avoidGems));
  const healthFocusNote = `${sHi(lagnaSign)} लग्न व ${sHi(moonSign)} राशि के अनुसार नींद, पाचन और मानसिक विश्राम का संतुलन बनाए रखें।`;

  const remedyRows: Array<{ title: string; body: string }> = [];
  if (isGandmool) {
    remedyRows.push({
      title: `${nHi(janmaNak)} गंडमूल शांति`,
      body: `किसी योग्य आचार्य से ${nHi(janmaNak)} नक्षत्र के दिन विधिवत गंडमूल शांति पूजन कराएं और जरूरतमंदों को अन्न/वस्त्र दान करें।`,
    });
  }
  remedyRows.push(
    {
      title: "9वां भाव एवं पितृ रिचुअल",
      body: escapeHtml(bhagya.ninthLordRule?.ritualRemedy || "गुरुजनों व बड़ों का सम्मान करें और अमावस्या पर अन्न दान करें।"),
    },
    { title: "लाल किताब वार्षिक उपाय", body: lkRemedyHi },
    {
      title: "सक्रिय दशा एवं कार्य अनुशासन",
      body: `सक्रिय ${hasDasha ? `${pHi(activeMD)} → ${pHi(activeAD)}` : "वर्तमान"} चरण में लिखित SOP, नियमित दिनचर्या और आय का 20% सुरक्षित बचत नियम अपनाएं।`,
    },
    {
      title: "रत्न मार्गदर्शन (Gemstones)",
      body: `<strong>प्रमुख रत्न:</strong> ${primaryGemHi}${escapeHtml(gemGuardrail)} · <strong>परहेज (Avoid):</strong> ${avoidGemsHi}`,
    }
  );
  const remedyRowsHtml = remedyRows
    .map((r, i) => `<tr><td><strong>${i + 1}. ${r.title}</strong></td><td>${r.body}</td></tr>`)
    .join("");

  const tpNowTransits = (() => {
    try {
      const tp = computePlanets(getJD(now.toISOString().slice(0, 10), "12:00", tzNum));
      const tInfo = (pl: string) => {
        const sIdx = Math.floor((((tp[pl] % 360) + 360) % 360) / 30);
        const h = ((sIdx - lagnaNum + 12) % 12) + 1;
        const nak = getNakshatraFromLongitude(tp[pl]);
        const nav = getNavtara(janmaNak, (NAKSHATRAS.includes(nak.name as Nakshatra) ? nak.name : janmaNak) as Nakshatra);
        return `${pHi(pl)} ${sHi(SIGN_NAMES[sIdx] || "Aries")} (H${h} · ${nHi(nak.name)} · ${TARA_HI[nav.taraNum]})`;
      };
      return `${tInfo("Jupiter")}, ${tInfo("Saturn")}, ${tInfo("Rahu")}, ${tInfo("Ketu")}`;
    } catch {
      return "वर्तमान गोचर सक्रिय";
    }
  })();

  const reportDateStr = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const bestTrackHindi =
    suitability.job.score >= suitability.business.score + 12
      ? `कार्यक्षेत्र में जॉब (${suitability.job.score}/100) और सोलो कंसल्टिंग (${suitability.soloAdvisory.score}/100) को प्राथमिकता दें; भारी स्टॉक या मौखिक साझेदारी (${suitability.business.score}/100) से बचें।`
      : `व्यवसाय (${suitability.business.score}/100) व सोलो कंसल्टिंग (${suitability.soloAdvisory.score}/100) दोनों में लिखित समझौते के साथ संतुलित अवसर हैं।`;

  return `<!DOCTYPE html>
<html lang="hi">
<head>
<meta charset="UTF-8" />
<title>AstroLife — ${subjectName} Complete Analysis</title>
<style>
  @page { size: A4; margin: 10mm 11mm; }
  * { box-sizing: border-box; }
  body {
    font-family: "Kohinoor Devanagari", "Noto Sans Devanagari", "Helvetica Neue", Arial, sans-serif;
    color: #1e1b18;
    background: #ffffff;
    margin: 0;
    padding: 0;
    font-size: 9.2pt;
    line-height: 1.4;
  }
  .cover-banner {
    background: linear-gradient(135deg, #1a120b 0%, #3c2a1e 55%, #6b4423 100%);
    color: #fdf8f0;
    padding: 15px 20px;
    border-radius: 10px;
    border: 1.5px solid #d4af37;
    margin-bottom: 9px;
  }
  .brand-kicker { font-size: 8.2pt; letter-spacing: 2px; text-transform: uppercase; color: #f3d27a; font-weight: 700; margin-bottom: 4px; }
  .cover-title { font-size: 16.5pt; font-weight: 800; margin: 0 0 4px 0; color: #ffffff; }
  .cover-sub { font-size: 9pt; color: #eadbc8; margin: 0 0 9px 0; }
  .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: rgba(255,255,255,0.08); padding: 8px 10px; border-radius: 7px; border: 1px solid rgba(212,175,55,0.35); font-size: 8.4pt; }
  .meta-item strong { display: block; color: #f3d27a; font-size: 7.4pt; text-transform: uppercase; margin-bottom: 1px; }
  h2 { font-size: 11.4pt; color: #5c3317; border-bottom: 1.5px solid #d4af37; padding-bottom: 3px; margin: 11px 0 6px 0; page-break-after: avoid; break-after: avoid; }
  h3 { font-size: 10pt; color: #2c1e14; margin: 8px 0 4px 0; page-break-after: avoid; break-after: avoid; }
  p { margin: 0 0 5px 0; }
  ul, ol { margin: 3px 0 7px 0; padding-left: 16px; }
  li { margin-bottom: 3px; }
  table { width: 100%; border-collapse: collapse; margin: 5px 0 8px 0; font-size: 8.5pt; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; break-inside: avoid; }
  th { background: #f5ebd6; color: #3c2a1e; font-weight: 700; text-align: left; padding: 4.5px 6px; border: 1px solid #d9c39a; }
  td { padding: 4px 6px; border: 1px solid #e4d6bb; vertical-align: top; }
  tr:nth-child(even) td { background: #fcfaf5; }
  .callout { background: #fdf8ec; border-left: 4px solid #c59b27; padding: 6.5px 10px; border-radius: 0 7px 7px 0; margin: 6px 0 8px 0; page-break-inside: avoid; break-inside: avoid; }
  .callout-red { background: #fef2f2; border-left: 4px solid #dc2626; padding: 6.5px 10px; border-radius: 0 7px 7px 0; margin: 6px 0 8px 0; page-break-inside: avoid; break-inside: avoid; }
  .kpi-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 6px 0 8px 0; page-break-inside: avoid; break-inside: avoid; }
  .kpi-box { border: 1px solid #e2d1b0; background: #faf6ee; border-radius: 7px; padding: 6.5px 9px; }
  .kpi-label { font-size: 7.5pt; color: #7c5c32; font-weight: 700; text-transform: uppercase; }
  .kpi-val { font-size: 11pt; font-weight: 800; color: #2c1e14; margin: 2px 0; }
  .kpi-note { font-size: 7.9pt; color: #4b4237; }
  .badge-good { color: #15803d; font-weight: 700; }
  .badge-warn { color: #b45309; font-weight: 700; }
  .badge-bad  { color: #b91c1c; font-weight: 700; }
  .footer-sign { margin-top: 12px; padding: 10px 16px; border-top: 2px solid #d4af37; background: linear-gradient(90deg, #faf4e6 0%, #ffffff 100%); border-radius: 8px; text-align: center; page-break-inside: avoid; break-inside: avoid; }
  .footer-sign .sig-main { font-size: 14.5pt; font-weight: 800; letter-spacing: 1.5px; color: #5c3317; margin-bottom: 3px; }
  .footer-sign .sig-sub { font-size: 8.6pt; color: #6b5b47; }
</style>
</head>
<body>

  <div class="cover-banner">
    <div class="brand-kicker">AstroLife · Comprehensive Kundli, Transit &amp; Remedial Dossier</div>
    <h1 class="cover-title">${subjectName} — संपूर्ण कुंडली, करियर, गोचर एवं उपाय रिपोर्ट</h1>
    <p class="cover-sub">जन्म कुंडली (D1/D9/D10), नवतारा चक्र विश्लेषण, भाग्य रिचुअल सिद्धांत, वर्तमान व आगामी गोचर (${y0}–${y2}) तथा अचूक उपाय समाधान</p>
    <div class="meta-grid">
      <div class="meta-item"><strong>नाम (Native)</strong>${subjectName}</div>
      <div class="meta-item"><strong>जन्म तिथि व समय</strong>${escapeHtml(dob)} · ${escapeHtml(tob)}</div>
      <div class="meta-item"><strong>जन्म स्थान</strong>${place}</div>
      <div class="meta-item"><strong>रिपोर्ट तिथि</strong>${escapeHtml(reportDateStr)}</div>
    </div>
  </div>

  <div class="kpi-row">
    <div class="kpi-box">
      <div class="kpi-label">लग्न व राशि</div>
      <div class="kpi-val">${sHi(lagnaSign)} लग्न · ${sHi(moonSign)} राशि</div>
      <div class="kpi-note">जन्म नक्षत्र: <strong>${nHi(janmaNak)} (चरण ${moonNakInfo.pada} · ${pHi(moonNakInfo.lord)})</strong>${isGandmool ? " — गंडमूल" : ""}</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-label">सक्रिय विंशोत्तरी दशा</div>
      <div class="kpi-val">${hasDasha ? `${pHi(activeMD)} → ${pHi(activeAD)}` : "अनुपलब्ध"}</div>
      <div class="kpi-note">${hasDasha ? `वर्तमान अंतर्दशा${curAdEndText} सक्रिय` : "जन्म समय सत्यापित करें"}</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-label">करियर बनाम बिजनेस</div>
      <div class="kpi-val">Job ${suitability.job.score} · Solo ${suitability.soloAdvisory.score} · Biz ${suitability.business.score}</div>
      <div class="kpi-note">Property ${suitability.property.score}/100 · SAV H11=${savHouses[11]} / H12=${savHouses[12]}</div>
    </div>
  </div>

  <h2>1. जन्म कुंडली विवरण (D1 लग्न, D9 नवमांश एवं D10 दशमांश)</h2>
  <table>
    <thead>
      <tr>
        <th>ग्रह</th>
        <th>भाव (D1)</th>
        <th>राशि व अंश</th>
        <th>नक्षत्र (स्वामी)</th>
        <th>बल / नवतारा स्थिति</th>
        <th>D9 (नवमांश)</th>
        <th>D10 (करियर)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>लग्न</strong></td>
        <td>1</td>
        <td>${sHi(lagnaSign)} ${lagnaDeg}° ${String(lagnaMin).padStart(2, "0")}'</td>
        <td>${nHi(lagnaNak.name)} (${pHi(lagnaNak.lord)})</td>
        <td>लग्नेश ${pHi(hLords[1])}</td>
        <td>${d9Chart ? sHi(d9Chart.lagna) : "—"}</td>
        <td>${d10Chart ? sHi(d10Chart.lagna) : "—"}</td>
      </tr>
      ${d1RowsHtml}
    </tbody>
  </table>

  <div class="callout">
    <strong>ज्योतिषीय सारांश:</strong> ${subjectName} जी की कुंडली में <strong>${pHi(akPlanet)} आत्मकारक (AK)</strong> और <strong>${pHi(amkPlanet)} अमात्यकारक (AmK)</strong> हैं${yogaHighlights.length ? ` (${yogaHighlights.join(", ")})` : ""}${kp10SubLord ? ` तथा 10वें भाव के KP उपस्वामी <strong>${pHi(kp10SubLord)}</strong> हैं` : ""}${d10StrongPlanets.length ? `। D-10 दशमांश में ${d10StrongPlanets.slice(0, 3).join(", ")} कार्य-बल देते हैं` : ""}। ${bestTrackHindi}
  </div>

  <h2>2. करियर, धन-संचय व जीवन विश्लेषण (D1 + D10 + KP + भाग्य सिद्धांत)</h2>
  <ol>
    <li><strong>करियर बनाम बिजनेस व सूक्ष्म KP संकेत (Solo ${suitability.soloAdvisory.score} · Job ${suitability.job.score} · Biz ${suitability.business.score}):</strong><br/>
    10वें भाव के स्वामी <strong>${pHi(hLords[10])}</strong> और 10th KP Sub-Lord <strong>${kp10 ? pHi(kp10.subLord) : pHi(hLords[10])}</strong> के अनुसार ${bestTrackHindi}</li>
    <li><strong>धन-संचय व खर्च संतुलन (SAV H11 = ${savHouses[11]} vs H12 = ${savHouses[12]} · H2 = ${savHouses[2]}):</strong><br/>
    2nd Cusp Sub-Lord <strong>${kp2 ? pHi(kp2.subLord) : pHi(hLords[2])}</strong> हैं। ${savHouses[11] >= savHouses[12] ? "आय और बचत का संतुलन सकारात्मक है; अनावश्यक जोखिम से बचें।" : "12वें भाव में अधिक बिन्दु होने से आवेगी खर्च व बिना बजट निवेश पर नियंत्रण जरूरी है।"}</li>
    <li><strong>साझेदारी व व्यावसायिक अनुबंध (7th House SAV = ${savHouses[7]}):</strong><br/>
    7th Cusp Sub-Lord <strong>${kp7 ? pHi(kp7.subLord) : pHi(hLords[7])}</strong> होने से व्यावसायिक साझेदारी और समझौतों में स्पष्ट संवाद, धैर्य और लिखित शर्तें अनिवार्य हैं।</li>
  </ol>

  <h3>🌟 भाग्य स्थान (9th House &amp; Bhagya) सिद्धांत से गहरा निदान</h3>
  <div class="callout-red">
    <ul>
      ${frictionAlerts.map((f) => `<li>${f}</li>`).join("")}
      <li><strong>नवमेश ${pHi(bhagya.ninthLord)} (भाव ${bhagya.ninthLordHouse}) — ${escapeHtml(bhagya.ninthLordRule?.themeTitle || "भाग्य सिद्धांत")}:</strong> ${escapeHtml(bhagya.ninthLordRule?.bhagyaTrigger || "")} <em>सावधानी:</em> ${escapeHtml(bhagya.ninthLordRule?.pitfallToAvoid || "")}</li>
      <li><strong>अष्टम–नवम संबंध:</strong> ${escapeHtml(bhagya.eighthNinthLink?.headline || "")} — ${escapeHtml(bhagya.eighthNinthLink?.amavasyaPractice || "")}</li>
    </ul>
  </div>

  <h2>3. विंशोत्तरी दशा समय-रेखा</h2>
  <table>
    <thead>
      <tr>
        <th>दशा / प्रत्यंतर</th>
        <th>अवधि (तारीख से तारीख)</th>
        <th>प्रभाव व सावधानी निर्देश</th>
      </tr>
    </thead>
    <tbody>
      ${dashaRows.map((r) => `<tr><td><strong>${r.label}</strong></td><td>${r.range}</td><td>${r.note}</td></tr>`).join("")}
    </tbody>
  </table>

  <h2>4. वर्तमान एवं आगामी गोचर (${y0} – ${y2})</h2>
  <table>
    <thead>
      <tr>
        <th>ग्रह</th>
        <th>वर्तमान स्थिति</th>
        <th>आगामी परिवर्तन (${y1} – ${y2})</th>
        <th>प्रभाव निर्देश</th>
      </tr>
    </thead>
    <tbody>
      ${transitRowsHtml}
    </tbody>
  </table>

  <h2 style="page-break-before: always; break-before: page;">5. नवतारा चक्र विश्लेषण (जन्म नक्षत्र ${nHi(janmaNak)} से गणना)</h2>
  <table>
    <thead>
      <tr>
        <th>जन्म ग्रह</th>
        <th>नक्षत्र</th>
        <th>नवतारा (क्रम)</th>
        <th>प्रकृति व दशा पर प्रभाव</th>
      </tr>
    </thead>
    <tbody>
      ${navtaraRowsHtml}
    </tbody>
  </table>

  <div class="callout-green" style="background:#f0fdf4;border-left:4px solid #16a34a;padding:6.5px 10px;border-radius:0 7px 7px 0;margin:6px 0 8px 0;">
    <strong>वर्तमान गोचर का नवतारा प्रभाव (${escapeHtml(reportDateStr)}):</strong>
    <p style="margin:3px 0 0 0;">${escapeHtml(tpNowTransits)}</p>
  </div>

  <h2>6. करियर, स्वास्थ्य एवं वर्षफल सारांश</h2>
  <ul>
    <li><strong>सर्वोत्तम कार्य-मॉडल (Best Work Model):</strong> ${bestTrackHindi} (संपत्ति/अचल संपत्ति: ${suitability.property.score}/100)</li>
    <li><strong>स्वास्थ्य संकेतक:</strong> ${escapeHtml(healthSummary)} — ${healthFocusNote}</li>
    <li><strong>लाल किताब वर्षफल:</strong> ${lkSummaryHi}</li>
  </ul>

  <h2>7. अचूक ज्योतिषीय एवं रिचुअल उपाय (Action Plan)</h2>
  <table>
    <thead>
      <tr>
        <th>उपाय श्रेणी</th>
        <th>विशिष्ट विधि एवं नियम</th>
      </tr>
    </thead>
    <tbody>
      ${remedyRowsHtml}
    </tbody>
  </table>

  <div class="footer-sign">
    <div class="sig-main">AstroLife</div>
    <div class="sig-sub">${subjectName} · Complete Kundli, Transit (${y0}–${y2}) &amp; Remedial Dossier · Generated on ${escapeHtml(reportDateStr)}</div>
  </div>

</body>
</html>`;
}
