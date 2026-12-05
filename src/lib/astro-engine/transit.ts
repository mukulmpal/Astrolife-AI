// ══════════════════════════════════════════════════════════════
// ASTROLIFE — Transit Engine V1
// src/lib/astro-engine/transit.ts
// Full Gochar Engine — Canonical Moshier + Saha Lahiri Ayanamsha
// ══════════════════════════════════════════════════════════════

import {
  computePlanets as computeCanonicalPlanets,
  lahiri as canonicalLahiri,
} from "./calculations";

// ── Types ─────────────────────────────────────────────────────

export type PlanetName =
  | 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter'
  | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu' | 'Uranus'
  | 'Neptune' | 'Pluto';

export type TransitBase = 'lagna' | 'moon';

export interface NatalChartInput {
  lagR: number;                              // 0–11 lagna rashi
  tz: number;                                // timezone offset e.g. 5.5
  planets: Record<PlanetName, {
    rashi: number;
    house: number;
    lon: number;
    retrograde?: boolean;
    nakshatra?: string;
  }>;
}

export interface RawPlanetPositions {
  Sun: number;
  Moon: number;
  Mercury: number;
  Venus: number;
  Mars: number;
  Jupiter: number;
  Saturn: number;
  Rahu: number;
  Ketu: number;
  Uranus: number;
  Neptune: number;
  Pluto: number;
}

export interface RetroMap {
  Sun: boolean;
  Moon: boolean;
  Mars: boolean;
  Mercury: boolean;
  Jupiter: boolean;
  Venus: boolean;
  Saturn: boolean;
  Rahu: boolean;
  Ketu: boolean;
}

export interface TransitPlanetResult {
  planet: PlanetName;
  transitLon: number;       // sidereal longitude degrees
  transitRashi: number;     // 0–11
  transitRashiName: string;
  transitDeg: string;       // degrees within sign e.g. "14.3°"
  houseFromBase: number;    // 1–12 from lagna or moon
  isRetro: boolean;
  effect: 'favorable' | 'caution' | 'neutral';
  effectLabel: string;
  note: string;
  nakshatraName: string;
  color: string;
  emoji: string;
}

export interface SadeSatiInfo {
  active: boolean;
  type: 'sade-sati' | 'kantak' | 'clear';
  phase?: 'peak' | 'entry' | 'exit';
  satHouseFromLagna: number;
  satHouseFromMoon: number;
  description: string;
}

export interface TransitZoneAlert {
  type: 'sade_sati' | 'kantak' | 'opportunity' | 'mixed' | 'rahu_return' | 'active' | 'clear';
  severity: 'low' | 'medium' | 'high';
  level: '✅ Opportunity' | '✅ Clear' | '⚠️ Warning' | '⚠️ Caution' | '⚠️ Mixed' | 'ℹ️ Active' | '⚠️ High Alert';
  color: string;
  title: string;
  para: string;
  planet: string;
  planets: PlanetName[];
  house?: number;
}

export interface UpcomingIngress {
  planet: PlanetName;
  fromRashi: number;
  toRashi: number;
  toRashiName: string;
  daysAway: number;
  approxDate: string;
}

export interface DegreeConjunction {
  transitPlanet: PlanetName;
  natalPlanet: PlanetName;
  orbDeg: number;
  approxDate: string;
  daysAway: number;
  description: string;
}

export interface TransitEngineResult {
  date: string;
  base: TransitBase;
  baseRashi: number;
  planets: TransitPlanetResult[];
  sadeSati: SadeSatiInfo;
  zoneAlerts: TransitZoneAlert[];
  upcomingIngresses: UpcomingIngress[];
  degreeConjunctions: DegreeConjunction[];
  summary: string;
}

// ── Constants ─────────────────────────────────────────────────

export const PLANETS: PlanetName[] = [
  'Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'
];

export const RASHIS_EN = [
  'Aries','Taurus','Gemini','Cancer','Leo','Virgo',
  'Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'
];

export const RASHIS_HI = [
  'Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya',
  'Tula','Vrishchika','Dhanu','Makara','Kumbha','Meena'
];

export const HOUSE_THEMES: Record<number, string> = {
  1:  'Self & body',
  2:  'Wealth & speech',
  3:  'Courage & siblings',
  4:  'Home & mother',
  5:  'Children & romance',
  6:  'Enemies & health',
  7:  'Marriage & partners',
  8:  'Transformation & secrets',
  9:  'Fortune & dharma',
  10: 'Career & authority',
  11: 'Gains & network',
  12: 'Losses & foreign',
};

export const PLANET_COLORS: Record<PlanetName, string> = {
  Sun:     '#f97316',
  Moon:    '#c084fc',
  Mars:    '#ef4444',
  Mercury: '#22c55e',
  Jupiter: '#f59e0b',
  Venus:   '#ec4899',
  Saturn:  '#60a5fa',
  Rahu:    '#a78bfa',
  Ketu:    '#fb7185',
  Uranus:  '#67e8f9',
  Neptune: '#818cf8',
  Pluto:   '#d4d4d4',
};

export const PLANET_EMOJI: Record<PlanetName, string> = {
  Sun:     '☉',
  Moon:    '☽',
  Mars:    '♂',
  Mercury: '☿',
  Jupiter: '♃',
  Venus:   '♀',
  Saturn:  '♄',
  Rahu:    '☊',
  Ketu:    '☋',
  Uranus:  '⛢',
  Neptune: '♆',
  Pluto:   '♇',
};

// Classical transit rules: good/bad houses from lagna/moon
export const TR_RULES: Partial<Record<PlanetName, { good: number[]; bad: number[] }>> = {
  Sun:     { good: [3,6,10,11],         bad: [1,2,4,5,8,9,12] },
  Moon:    { good: [1,3,6,7,10,11],     bad: [2,4,5,8,9,12] },
  Mars:    { good: [3,6,11],            bad: [1,2,4,5,7,8,9,10,12] },
  Mercury: { good: [2,4,6,8,10,11],     bad: [1,3,5,7,9,12] },
  Jupiter: { good: [2,5,7,9,11],        bad: [1,3,4,6,8,10,12] },
  Venus:   { good: [1,2,3,4,5,8,9,11,12], bad: [6,7,10] },
  Saturn:  { good: [3,6,11],            bad: [1,2,4,5,7,8,9,10,12] },
};

// Detailed notes per planet per house
const TR_GOOD_NOTES: Partial<Record<PlanetName, Record<number, string>>> = {
  Jupiter: { 2:'Wealth & family harmony surge. Financial decisions favored.', 5:'Children, creativity, investments blessed. Speculative gains possible.', 7:'Partnership, marriage, business deals favored. Guru blessing on relationships.', 9:'Guru blessings at peak. Spiritual growth, long journeys, father support.', 11:'Desires fulfilled. Income rises. Network expands greatly.' },
  Saturn:  { 3:'Hard effort gets rewarded. Courage and persistence pay off. Sibling support.', 6:'Victory over all enemies and competition. Service work excels. Loans manageable.' },
  Sun:     { 3:'Travel active. Opponents defeated. Confidence in communication.', 6:'Government favor. Health improves. Legal matters resolve.', 10:'Career advancement and authority. Promotion period.', 11:'Recognition and income peak. Wishes come true.' },
  Mars:    { 3:'Courage at peak. Victory in competition. Bold action succeeds.', 6:'Enemy defeat. Health improves. Competitive drive high.', 11:'Land and property gains. Income from bold ventures.' },
  Moon:    { 1:'Mental clarity peaks. Self-confidence strong. Good health period.', 3:'Travel and short journeys active. Communication flows.', 7:'Partnerships and relationships harmonious. Social success.', 11:'Social gains. Network grows. Emotional satisfaction.' },
  Mercury: { 2:'Finance and speech improve. Family communication better.', 4:'Home and education matters go well. Property paperwork smooth.', 6:'Health analysis sharp. Debts manageable. Competition handled.', 10:'Career communication excellent. Writing and deals succeed.', 11:'Intellectual income. Network brings opportunities.' },
  Venus:   { 1:'Personal charm and magnetism high. New relationships form easily.', 2:'Family joy and harmony. Finances improve through luxuries.', 5:'Romance flourishes. Creative projects. Artistic success.', 11:'Social luxuries and pleasures. Gains from women or arts.' },
};

const TR_BAD_NOTES: Partial<Record<PlanetName, Record<number, string>>> = {
  Saturn: { 8:'Ashtama Shani — major obstacles, health test, karmic clearing. Discipline is the only remedy.' },
  Jupiter:{ 4:'Property tensions and family disputes possible. Mother may need attention.', 8:'Hidden obstacles. Watch finances. Avoid risky investments.' },
};

// Nakshatra list
const NAKSHATRAS = [
  'Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra',
  'Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni',
  'Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha',
  'Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishtha','Shatabhisha',
  'Purva Bhadrapada','Uttara Bhadrapada','Revati'
];

// ── Math Helpers ──────────────────────────────────────────────

function md(n: number, m: number): number { return ((n % m) + m) % m; }
function r(d: number): number { return d * Math.PI / 180; }
function n(x: number): number { return ((x % 360) + 360) % 360; }
function dg(x: number): number { return x * 180 / Math.PI; }

// ── Julian Day ────────────────────────────────────────────────

export function getJD(date: string, time: string, tz: number): number {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mn] = time.split(':').map(Number);
  const utH = h + mn / 60 - tz;
  const a = Math.floor((14 - m) / 12);
  const yr = y + 4800 - a;
  const mo = m + 12 * a - 3;
  const jdn = d + Math.floor((153 * mo + 2) / 5) + 365 * yr
    + Math.floor(yr / 4) - Math.floor(yr / 100) + Math.floor(yr / 400) - 32045;
  return jdn + (utH - 12) / 24;
}

// ── Lahiri Ayanamsha ──────────────────────────────────────────

export function lahiri(jd: number): number {
  return canonicalLahiri(jd);
}

// ── Equation of Center ────────────────────────────────────────

function eqCenter(M: number, e: number): number {
  return (2 * e - (e * e * e) / 4) * Math.sin(r(M))
    + (5 * e * e / 4) * Math.sin(r(2 * M))
    + (13 * e * e * e / 12) * Math.sin(r(3 * M));
}

// ── Geocentric from Heliocentric ──────────────────────────────

function h2g(Lh: number, Rh: number, earthL: number, Re: number): number {
  const x = Rh * Math.cos(r(Lh)) - Re * Math.cos(r(earthL));
  const y = Rh * Math.sin(r(Lh)) - Re * Math.sin(r(earthL));
  return n(dg(Math.atan2(y, x)));
}

// ── Core Planet Positions (VSOP87 + ELP2000 + Meeus perturbations) ───

export function computePlanets(jd: number): RawPlanetPositions {
  const T = (jd - 2451545) / 36525;
  const T2 = T * T;
  const ay = lahiri(jd);
  const s = (l: number) => md(l - ay, 360); // tropical → sidereal
  const canonical = computeCanonicalPlanets(jd);

  // ── SUN (Meeus Ch.25) ────────────────────────────────────
  const g  = n(357.52911 + 35999.05029 * T - 0.0001537 * T2);
  const L0 = n(280.46646 + 36000.76983 * T + 0.0003032 * T2);
  const C  = (1.914602 - 0.004817 * T - 0.000014 * T2) * Math.sin(r(g))
           + (0.019993 - 0.000101 * T) * Math.sin(r(2 * g))
           + 0.000289 * Math.sin(r(3 * g));
  const sunTrop = n(L0 + C);
  const earthL  = n(sunTrop - 180);
  const Re      = 1.000140 - 0.016708 * Math.cos(r(g)) - 0.000141 * Math.cos(r(2 * g));

  // Canonical ephemeris supplies the classical planets, Moon, and lunar nodes.

  // ── URANUS (simplified) ───────────────────────────────────
  const Mura = n(314.0550 + 429.8703 * T);
  const wura = 96.6612;
  const uraL = n(Mura + 0.7718 * Math.sin(r(n(Mura - wura))));
  const Rura = 19.2184 * (1 - 0.0457 * Math.cos(r(n(Mura - wura))));

  // ── NEPTUNE (simplified) ──────────────────────────────────
  const Mnep = n(304.8800 + 218.4600 * T);
  const wnep = 272.8461;
  const nepL = n(Mnep + 0.3044 * Math.sin(r(n(Mnep - wnep))));
  const Rnep = 30.0700 * (1 - 0.0113 * Math.cos(r(n(Mnep - wnep))));

  // ── PLUTO (simplified) ────────────────────────────────────
  const Lplu = n(238.958116 + 145.20780515 * T);
  const wplu = 113.771 + 1.5029 * T;
  const Mplu = n(Lplu - wplu);
  const eplu = 0.24880766 - 0.00004306 * T;
  const pluL = n(Mplu + eqCenter(Mplu, eplu) * 180 / Math.PI + wplu);
  const Rplu = 39.543 * (1 - eplu * Math.cos(r(Mplu)));

  return {
    Sun:     canonical.Sun,
    Moon:    canonical.Moon,
    Mercury: canonical.Mercury,
    Venus:   canonical.Venus,
    Mars:    canonical.Mars,
    Jupiter: canonical.Jupiter,
    Saturn:  canonical.Saturn,
    Rahu:    canonical.Rahu,
    Ketu:    canonical.Ketu,
    Uranus:  s(h2g(uraL, Rura, earthL, Re)),
    Neptune: s(h2g(nepL, Rnep, earthL, Re)),
    Pluto:   s(h2g(pluL, Rplu, earthL, Re)),
  };
}

// ── Retrograde Detection ──────────────────────────────────────

export function computeRetro(jd: number): RetroMap {
  const p1 = computePlanets(jd - 1);
  const p2 = computePlanets(jd + 1);
  const res: RetroMap = { Sun: false, Moon: false, Mars: false, Mercury: false, Jupiter: false, Venus: false, Saturn: false, Rahu: false, Ketu: false };
  const retroPlanets: Array<keyof RetroMap> = ["Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
  retroPlanets.forEach((p) => {
    let d = p2[p] - p1[p];
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    res[p] = d < 0;
  });
  return res;
}

// ── Nakshatra from longitude ──────────────────────────────────

export function getNakshatra(lon: number): string {
  const idx = Math.floor(md(lon, 360) / (360 / 27));
  return NAKSHATRAS[idx] ?? 'Unknown';
}

// ── Transit Note Builder ──────────────────────────────────────

function getTrNote(planet: PlanetName, house: number, type: 'good' | 'bad'): string {
  if (type === 'good') {
    const note = TR_GOOD_NOTES[planet]?.[house];
    return note ? note + ' — classical favorable transit.' : `${planet} in H${house} — favorable period. Traditional remedies strengthen results.`;
  }
  const note = TR_BAD_NOTES[planet]?.[house];
  return note ?? `${planet} in H${house} — Vedic caution advised. Patience and discipline reduce obstacles.`;
}

// ── Sade Sati Analysis ────────────────────────────────────────

export function analyzeSadeSati(
  satLon: number,
  moonLon: number,
  lagR: number,
): SadeSatiInfo {
  const satR      = Math.floor(satLon / 30);
  const satH      = ((satR - lagR + 12) % 12) + 1;
  const moonRashi = Math.floor(moonLon / 30);
  const satFromMoon = ((satR - moonRashi + 12) % 12) + 1;

  const isSadeSati = [moonRashi, (moonRashi + 11) % 12, (moonRashi + 1) % 12].includes(satR);
  const isKantak   = [4, 7, 10].includes(satFromMoon);

  if (isSadeSati) {
    const phase = satR === moonRashi ? 'peak' : satR === (moonRashi + 11) % 12 ? 'entry' : 'exit';
    return {
      active: true,
      type: 'sade-sati',
      phase,
      satHouseFromLagna: satH,
      satHouseFromMoon: satFromMoon,
      description: phase === 'peak'
        ? `Sade Sati Peak Phase — Saturn is directly on your natal Moon sign (${RASHIS_EN[moonRashi]}). Mental pressure, identity restructuring, and karmic clearing are at peak. Acceptance and sustained effort bring gradual relief. Daily Om Sham Shanaishcharaya Namah (108x) is advised.`
        : `Sade Sati ${phase === 'entry' ? 'Entry' : 'Exit'} Phase — Saturn is in the sign adjacent to your natal Moon. The 7.5-year cycle is ${phase === 'entry' ? 'beginning — prepare mentally and financially' : 'winding down — consolidate gains and close old chapters'}. Serve elders and maintain discipline.`,
    };
  }

  if (isKantak) {
    return {
      active: true,
      type: 'kantak',
      satHouseFromLagna: satH,
      satHouseFromMoon: satFromMoon,
      description: `Kantak Shani — Saturn is in the ${satFromMoon}th position from your natal Moon (4th, 7th, or 10th). This creates friction in ${HOUSE_THEMES[satH]?.toLowerCase() ?? 'life'} matters. Less intense than Sade Sati but demands discipline, patience, and avoiding shortcuts. ${satFromMoon === 4 ? 'Home and property need careful attention.' : satFromMoon === 7 ? 'Relationships face tests of commitment.' : 'Career requires sustained effort — recognition is delayed but comes.'}`,
    };
  }

  return {
    active: false,
    type: 'clear',
    satHouseFromLagna: satH,
    satHouseFromMoon: satFromMoon,
    description: [3,6,11].includes(satH)
      ? `Saturn in H${satH} — Upachaya position. Saturn actually builds strength here through consistent effort. No Sade Sati or Kantak active.`
      : `Saturn in H${satH} (${HOUSE_THEMES[satH]}) — No Sade Sati or Kantak active. Slow, durable progress through patience and structure.`,
  };
}

// ── Zone Alerts ───────────────────────────────────────────────

export function buildZoneAlerts(
  curPos: RawPlanetPositions,
  natal: NatalChartInput,
  base: TransitBase = 'lagna',
): TransitZoneAlert[] {
  const alerts: TransitZoneAlert[] = [];
  const { lagR, planets } = natal;
  const moonRashi = Math.floor(planets.Moon.lon / 30);
  const refRashi = base === 'moon' ? moonRashi : lagR;

  // Saturn
  const satR    = Math.floor(curPos.Saturn / 30);
  const satH    = ((satR - refRashi + 12) % 12) + 1;
  const satFromMoon = ((satR - moonRashi + 12) % 12) + 1;
  const sadeSati = analyzeSadeSati(curPos.Saturn, planets.Moon.lon, lagR);

  if (sadeSati.type === 'sade-sati') {
    alerts.push({
      type: 'sade_sati',
      severity: 'high',
      level: '⚠️ Warning',
      color: '#ef4444',
      planet: 'Saturn',
      planets: ['Saturn', 'Moon'],
      house: satFromMoon,
      title: `Sade Sati — ${sadeSati.phase === 'peak' ? 'Peak' : sadeSati.phase === 'entry' ? 'Entry' : 'Exit'} Phase Active`,
      para: sadeSati.description,
    });
  } else if (sadeSati.type === 'kantak') {
    alerts.push({
      type: 'kantak',
      severity: 'medium',
      level: '⚠️ Caution',
      color: '#f97316',
      planet: 'Saturn',
      planets: ['Saturn', 'Moon'],
      house: satFromMoon,
      title: `Kantak Shani — Saturn H${satFromMoon} from Moon`,
      para: sadeSati.description,
    });
  } else {
    alerts.push({
      type: 'clear',
      severity: 'low',
      level: '✅ Clear',
      color: '#22c55e',
      planet: 'Saturn',
      planets: ['Saturn'],
      house: satH,
      title: `Saturn Transit — H${satH} (${HOUSE_THEMES[satH]})`,
      para: sadeSati.description,
    });
  }

  // Jupiter
  const jupR    = Math.floor(curPos.Jupiter / 30);
  const jupH    = ((jupR - refRashi + 12) % 12) + 1;
  const jupFromMoon = ((jupR - moonRashi + 12) % 12) + 1;
  const jupGurubala = [2, 5, 7, 9, 11].includes(jupFromMoon);

  alerts.push({
    type: jupGurubala ? 'opportunity' : 'mixed',
    severity: jupGurubala ? 'low' : 'medium',
    level: jupGurubala ? '✅ Opportunity' : '⚠️ Mixed',
    color: jupGurubala ? '#22c55e' : '#f97316',
    planet: 'Jupiter',
    planets: ['Jupiter'],
    house: jupH,
    title: `Jupiter Transit — H${jupH} (${HOUSE_THEMES[jupH]})`,
    para: jupGurubala
      ? `Jupiter is in a Guru-Bala position (${jupFromMoon}th from Moon). This coincides with opportunities in ${HOUSE_THEMES[jupH]?.toLowerCase() ?? 'life'} — marriages, financial windfalls, spiritual breakthroughs are possible. Jupiter transits a sign in ~12 months, so this window is precious.`
      : `Jupiter is in the ${jupFromMoon}th position from Moon — not a classic Guru-Bala placement. Expansion is still possible but may come with misjudgement or excess. Stay realistic, avoid over-extending, and do not rely solely on luck.`,
  });

  // Rahu-Ketu
  const rahuR     = Math.floor(curPos.Rahu / 30);
  const rahuH     = ((rahuR - refRashi + 12) % 12) + 1;
  const ketuH     = ((rahuH + 5) % 12) + 1;
  const natalRahuH = planets.Rahu.house;
  const rahuReturn = rahuH === natalRahuH;

  alerts.push({
    type: rahuReturn ? 'rahu_return' : 'active',
    severity: rahuReturn ? 'high' : 'medium',
    level: rahuReturn ? '⚠️ High Alert' : 'ℹ️ Active',
    color: rahuReturn ? '#ef4444' : '#60a5fa',
    planet: 'Rahu',
    planets: ['Rahu', 'Ketu'],
    house: rahuH,
    title: `Rahu-Ketu Axis — H${rahuH}/H${ketuH}${rahuReturn ? ' (Rahu Return)' : ''}`,
    para: rahuReturn
      ? `Rahu Return is active — transit Rahu matches your natal Rahu position. This ~18-year cycle marks intense karmic acceleration. Events from 18 years ago may replay, complete, or transform. Sudden changes, unusual opportunities, and identity shifts are possible.`
      : `Transit Rahu in H${rahuH} is amplifying ${HOUSE_THEMES[rahuH]?.toLowerCase() ?? 'life'} themes — unusual opportunities mixed with confusion. Ketu in H${ketuH} brings detachment and completion in ${HOUSE_THEMES[ketuH]?.toLowerCase() ?? 'life'} matters. The axis activates most intensely when triggered by Saturn or Jupiter transits.`,
  });

  return alerts;
}

// ── Upcoming Ingresses (next sign change per planet) ──────────

export function computeUpcomingIngresses(
  jdNow: number,
  tz: number,
  lagR: number,
): UpcomingIngress[] {
  const slowPlanets: PlanetName[] = ['Jupiter','Saturn','Rahu','Mars'];
  const results: UpcomingIngress[] = [];
  const curPos = computePlanets(jdNow);

  slowPlanets.forEach(planet => {
    const curR = Math.floor(curPos[planet] / 30);
    // Coarse scan in 5-day intervals, then refine to exact day
    for (let d = 5; d <= 400; d += 5) {
      const futPos = computePlanets(jdNow + d);
      const futR   = Math.floor(futPos[planet] / 30);
      if (futR !== curR) {
        // Refine to exact single day within the 5-day window
        let exactDay = d;
        for (let step = d - 4; step <= d; step++) {
          const stepPos = computePlanets(jdNow + step);
          const stepR = Math.floor(stepPos[planet] / 30);
          if (stepR !== curR) {
            exactDay = step;
            break;
          }
        }
        const exactPos = computePlanets(jdNow + exactDay);
        const exactR = Math.floor(exactPos[planet] / 30);
        const futDate = new Date(Date.now() + exactDay * 86400000);
        const houseFromLagna = ((exactR - lagR + 12) % 12) + 1;
        results.push({
          planet,
          fromRashi: curR,
          toRashi: exactR,
          toRashiName: `${RASHIS_EN[exactR]} (H${houseFromLagna})`,
          daysAway: exactDay,
          approxDate: futDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        });
        break;
      }
    }
  });

  return results.sort((a, b) => a.daysAway - b.daysAway);
}

// ── Degree Conjunctions (transit hitting natal planet within 2°) ──

export function computeDegreeConjunctions(
  jdNow: number,
  natal: NatalChartInput,
): DegreeConjunction[] {
  const slowTransits: PlanetName[] = ['Jupiter','Saturn','Rahu','Mars'];
  const natalPlanets: PlanetName[] = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
  const results: DegreeConjunction[] = [];

  const activeNatal: Array<{ planet: PlanetName; lon: number }> = [];
  natalPlanets.forEach(np => {
    const natalLon = natal.planets[np]?.lon;
    if (natalLon !== undefined) activeNatal.push({ planet: np, lon: natalLon });
  });
  if (activeNatal.length === 0) return [];

  // Pre-calculate daily positions for the 60-day window ONCE instead of 36 times
  const dailyPos: RawPlanetPositions[] = new Array(61);
  for (let d = 0; d <= 60; d++) {
    dailyPos[d] = computePlanets(jdNow + d);
  }

  slowTransits.forEach(tp => {
    activeNatal.forEach(({ planet: np, lon: natalLon }) => {
      for (let d = 0; d <= 60; d++) {
        const pos  = dailyPos[d];
        const tLon = pos[tp];
        if (tLon === undefined) continue;
        let orb    = Math.abs(tLon - natalLon);
        if (orb > 180) orb = 360 - orb;
        if (orb <= 2) {
          const approxDate = new Date(Date.now() + d * 86400000);
          results.push({
            transitPlanet: tp,
            natalPlanet: np,
            orbDeg: Math.round(orb * 10) / 10,
            approxDate: approxDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
            daysAway: d,
            description: `Transit ${tp} conjuncts natal ${np} within ${orb.toFixed(1)}°. ${tp === 'Jupiter' ? 'Expansion and blessings for ' + np + ' matters.' : tp === 'Saturn' ? 'Karmic activation and discipline required for ' + np + ' themes.' : tp === 'Rahu' ? 'Unusual events and sudden changes around ' + np + ' matters.' : 'Energetic activation of ' + np + ' themes.'}`,
          });
          break;
        }
      }
    });
  });

  return results.sort((a, b) => a.daysAway - b.daysAway).slice(0, 6);
}

// ── Summary Builder ───────────────────────────────────────────

function buildSummary(
  planets: TransitPlanetResult[],
  sadeSati: SadeSatiInfo,
  base: TransitBase,
): string {
  const favorable = planets.filter(p => p.effect === 'favorable').map(p => p.planet);
  const caution   = planets.filter(p => p.effect === 'caution').map(p => p.planet);
  let summary = '';
  if (sadeSati.active) summary += `⚠️ ${sadeSati.type === 'sade-sati' ? 'Sade Sati' : 'Kantak Shani'} active. `;
  if (favorable.length) summary += `✅ Favorable: ${favorable.slice(0, 4).join(', ')}. `;
  if (caution.length)   summary += `⚠️ Caution: ${caution.slice(0, 3).join(', ')}. `;
  summary += `Counted from ${base === 'lagna' ? 'Lagna (Parashari)' : 'Moon (Chandra Lagna)'}.`;
  return summary.trim();
}

// ── Master Run Function ───────────────────────────────────────

export interface TransitEngineOptions {
  includeIngresses?: boolean;
  includeConjunctions?: boolean;
  sharedConjunctions?: DegreeConjunction[];
}

export function runTransitEngine(
  natal: NatalChartInput,
  base: TransitBase = 'lagna',
  dateStr?: string,
  options?: TransitEngineOptions,
): TransitEngineResult {
  const tz     = natal.tz ?? 5.5;
  const today  = dateStr ?? new Date().toISOString().split('T')[0];
  const jdNow  = getJD(today, '12:00', tz);
  const curPos = computePlanets(jdNow);
  const retro  = computeRetro(jdNow);
  const retroMap = retro as Partial<Record<PlanetName, boolean>>;
  const moonLon = natal.planets.Moon?.lon ?? ((natal.planets.Moon?.rashi ?? 0) * 30);
  const baseRashi = base === 'lagna' ? natal.lagR : Math.floor(moonLon / 30);

  const planetResults: TransitPlanetResult[] = PLANETS.map(planet => {
    const tLon  = curPos[planet] ?? 0;
    const tR    = Math.floor(tLon / 30);
    const tDeg  = (tLon % 30).toFixed(1);
    const house = ((tR - baseRashi + 12) % 12) + 1;
    const isRetro = retroMap[planet] ?? false;
    const rules = TR_RULES[planet];
    let effect: TransitPlanetResult['effect'] = 'neutral';
    let effectLabel = '~ Neutral';
    let note = 'No classical rule applies directly to this planet.';

    if (rules) {
      if (rules.good.includes(house)) {
        effect = 'favorable'; effectLabel = '✨ Favorable';
        note = getTrNote(planet, house, 'good');
      } else if (rules.bad.includes(house)) {
        effect = 'caution'; effectLabel = '⚠ Caution';
        note = getTrNote(planet, house, 'bad');
      }
    }

    return {
      planet,
      transitLon: tLon,
      transitRashi: tR,
      transitRashiName: RASHIS_EN[tR] ?? '—',
      transitDeg: `${tDeg}°`,
      houseFromBase: house,
      isRetro,
      effect,
      effectLabel,
      note,
      nakshatraName: getNakshatra(tLon),
      color: PLANET_COLORS[planet],
      emoji: PLANET_EMOJI[planet],
    };
  });

  const sadeSati = analyzeSadeSati(curPos.Saturn, moonLon, natal.lagR);
  const zoneAlerts = buildZoneAlerts(curPos, natal, base);
  // Ingresses only computed when explicitly requested (e.g. detailed report generation)
  const upcomingIngresses = options?.includeIngresses !== false && options?.includeIngresses === true
    ? computeUpcomingIngresses(jdNow, tz, natal.lagR)
    : [];
  // Conjunctions can be provided from a shared scan or computed using 61-day precomputed positions
  const degreeConjunctions = options?.sharedConjunctions
    ? options.sharedConjunctions
    : options?.includeConjunctions === false
      ? []
      : computeDegreeConjunctions(jdNow, natal);
  const summary = buildSummary(planetResults, sadeSati, base);

  return {
    date: new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    base,
    baseRashi,
    planets: planetResults,
    sadeSati,
    zoneAlerts,
    upcomingIngresses,
    degreeConjunctions,
    summary,
  };
}
// Core transit calculation engine consumed by `transits.ts`.
// Keep this file as the low-level module; UI pages should import from `transits.ts`.
