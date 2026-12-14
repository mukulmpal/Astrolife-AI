// ============================================================
// ASTROLIFE KUNDALI MILAN ENGINE v2.0
// Ashtakoot 36-Point System — extracted from AstroLife legacy HTML
// 8 Koots: Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakut, Nadi
// ============================================================

import { resolveMarriageGender } from "./marriage-inputs";
import { classifyZodiacPada } from "./zodiac-pada";

export function getMilanMoon(longitude?: number) {
  if (longitude === undefined || !Number.isFinite(longitude)) return null;
  const { normalized, nakshatraIndex, padaIndex, pada } = classifyZodiacPada(longitude);
  const signHalf = Math.floor((normalized + 1e-9) / 15) % 2 === 0 ? 1 : 2;
  return { nakIdx: nakshatraIndex, rashiIdx: Math.floor(padaIndex / 9), pada, signHalf };
}

export const NAKSHATRAS_27 = [
  "Ashwini","Bharani","Krittika","Rohini","Mrigashira","Ardra",
  "Punarvasu","Pushya","Ashlesha","Magha","Purva Phalguni","Uttara Phalguni",
  "Hasta","Chitra","Swati","Vishakha","Anuradha","Jyeshtha",
  "Mula","Purva Ashadha","Uttara Ashadha","Shravana","Dhanishtha",
  "Shatabhisha","Purva Bhadra","Uttara Bhadra","Revati"
];

export const RASHIS_12 = [
  "Mesha","Vrishabha","Mithuna","Karka",
  "Simha","Kanya","Tula","Vrishchika",
  "Dhanu","Makara","Kumbha","Meena"
];

// Lunar classifications checked against https://www.vedicbirth.ai/learn/nakshatras
const NK_GANA:  string[] = ["Deva","Manushya","Rakshasa","Manushya","Deva","Manushya","Deva","Deva","Rakshasa","Rakshasa","Manushya","Manushya","Deva","Rakshasa","Deva","Rakshasa","Deva","Rakshasa","Rakshasa","Manushya","Manushya","Deva","Rakshasa","Rakshasa","Manushya","Manushya","Deva"];
const NK_NADI:  string[] = ["Aadi","Madhya","Antya","Antya","Madhya","Aadi","Aadi","Madhya","Antya","Antya","Madhya","Aadi","Aadi","Madhya","Antya","Antya","Madhya","Aadi","Aadi","Madhya","Antya","Antya","Madhya","Aadi","Aadi","Madhya","Antya"];
const NK_YONI:  string[] = ["Ashwa","Gaj","Mesh","Sarpa","Sarpa","Shwan","Marjaar","Mesh","Marjaar","Mushak","Mushak","Gau","Mahish","Vyaghra","Mahish","Vyaghra","Mrig","Mrig","Shwan","Vanar","Nakul","Vanar","Simha","Ashwa","Simha","Gau","Gaj"];
const RASHI_LORD: string[] = ["Mars","Venus","Mercury","Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn","Saturn","Jupiter"];
// Rashi Varna (Classical Standard: Water=Brahmin(3), Fire=Kshatriya(2), Earth=Vaishya(1), Air=Shudra(0))
// Mesha(0)=Kshatriya, Vrishabha(1)=Vaishya, Mithuna(2)=Shudra, Karka(3)=Brahmin,
// Simha(4)=Kshatriya, Kanya(5)=Vaishya, Tula(6)=Shudra, Vrishchika(7)=Brahmin,
// Dhanu(8)=Kshatriya, Makara(9)=Vaishya, Kumbha(10)=Shudra, Meena(11)=Brahmin
const RASHI_VARNA_ORDER: number[] = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3];
const RASHI_VARNA_NAMES: string[] = [
  "Kshatriya", "Vaishya", "Shudra", "Brahmin",
  "Kshatriya", "Vaishya", "Shudra", "Brahmin",
  "Kshatriya", "Vaishya", "Shudra", "Brahmin"
];

// North Indian table convention used here: https://kundliscore.com/methodology
// Rows are the groom position for Gana, the bride position for Vashya.
const GANA = ["Deva", "Manushya", "Rakshasa"];
const GANA_POINTS = [[6,6,0], [5,6,0], [1,0,6]];
const VASHYA = ["Chatushpada", "Manava", "Jalachara", "Vanachara", "Keeta"];
const VASHYA_POINTS = [
  [2,1,1,0,1], [1,2,0.5,0,1], [1,0.5,2,1,1], [0,0,1,2,0], [1,0,1,0,2],
];
const YONI = ["Ashwa","Gaj","Mesh","Sarpa","Shwan","Marjaar","Mushak",
  "Gau","Mahish","Vyaghra","Mrig","Vanar","Nakul","Simha"];
const YONI_POINTS = [
  [4,2,2,3,2,2,2,1,0,1,1,3,2,1],
  [2,4,3,3,2,2,2,2,3,1,2,3,2,0],
  [2,3,4,2,1,2,1,3,3,1,2,0,3,1],
  [3,3,2,4,2,1,1,1,1,2,2,2,0,2],
  [2,2,1,2,4,2,1,2,2,1,0,2,1,1],
  [2,2,2,1,2,4,0,2,2,1,3,3,2,1],
  [2,2,1,1,1,0,4,2,2,2,2,2,1,2],
  [1,2,3,1,2,2,2,4,3,0,3,2,2,1],
  [0,3,3,1,2,2,2,3,4,1,2,2,2,1],
  [1,1,1,2,1,1,2,0,1,4,1,1,2,1],
  [1,2,2,2,0,3,2,3,2,1,4,2,2,1],
  [3,3,0,2,2,3,2,2,2,1,2,4,3,2],
  [2,2,3,0,1,2,1,2,2,2,2,3,4,2],
  [1,0,1,2,1,1,2,1,1,1,1,2,2,4],
];

export interface MilanPerson {
  name: string;
  nakIdx: number;
  rashiIdx: number;
  pada?: number;
  signHalf?: number;
  gender?: string;
}

// Integer arcminutes keep sign, half-sign and pada boundaries exact.
export function milanInputError({ nakIdx: n, rashiIdx: r, pada, signHalf }: MilanPerson) {
  if (!Number.isInteger(n) || n < 0 || n >= 27 || !Number.isInteger(r) || r < 0 || r >= 12)
    return "Choose a valid Moon nakshatra and rashi.";
  if (pada !== undefined && ![1,2,3,4].includes(pada)) return "Choose a pada from 1 to 4.";
  if (signHalf !== undefined && ![1,2].includes(signHalf)) return "Choose the Moon’s half of the sign.";
  const left = n * 800 + (pada ? (pada - 1) * 200 : 0);
  const start = Math.max(left, r * 1800);
  const end = Math.min(left + (pada ? 200 : 800), (r + 1) * 1800);
  const middle = r * 1800 + 900;
  if (start >= end || (signHalf === 1 && start >= middle) || (signHalf === 2 && end <= middle))
    return "These Moon details do not overlap. Check the nakshatra, rashi and pada.";
  if ((r === 8 || r === 9) && !signHalf && start < middle && end > middle)
    return "Select whether the Moon is below 15° or at least 15° in this sign.";
  return null;
}

function vashyaGroup({ nakIdx, rashiIdx, signHalf, pada }: MilanPerson) {
  const second = signHalf ? signHalf === 2 :
    nakIdx * 800 + (pada ? (pada - 1) * 200 : 0) >= rashiIdx * 1800 + 900;
  if (rashiIdx === 8) return second ? 0 : 1;
  if (rashiIdx === 9) return second ? 2 : 0;
  return [0,0,1,2,3,1,1,4,1,0,1,2][rashiIdx];
}

// Parashara Natural Relationship Matrix for Graha Maitri (5, 4, 3, 1, 0.5, 0)
const PARASHARA_RELATIONS: Record<string, { friends: string[]; neutrals: string[]; enemies: string[] }> = {
  Sun:     { friends: ["Moon", "Mars", "Jupiter"], neutrals: ["Mercury"], enemies: ["Venus", "Saturn"] },
  Moon:    { friends: ["Sun", "Mercury"], neutrals: ["Mars", "Jupiter", "Venus", "Saturn"], enemies: [] },
  Mars:    { friends: ["Sun", "Moon", "Jupiter"], neutrals: ["Venus", "Saturn"], enemies: ["Mercury"] },
  Mercury: { friends: ["Sun", "Venus"], neutrals: ["Mars", "Jupiter", "Saturn"], enemies: ["Moon"] },
  Jupiter: { friends: ["Sun", "Moon", "Mars"], neutrals: ["Saturn"], enemies: ["Mercury", "Venus"] },
  Venus:   { friends: ["Mercury", "Saturn"], neutrals: ["Mars", "Jupiter"], enemies: ["Sun", "Moon"] },
  Saturn:  { friends: ["Mercury", "Venus"], neutrals: ["Jupiter"], enemies: ["Sun", "Moon", "Mars"] },
};

export interface KootScore {
  name:        string;
  hindiName:   string;
  points:      number;
  maxPoints:   number;
  percentage:  number;
  status:      "Excellent" | "Good" | "Average" | "Poor";
  color:       string;
  meaning:     string;
  detail:      string;
  hasDosha:    boolean;
  doshaText:   string;
  parihara?: string;
}

export interface MilanResult {
  person1Name:    string;
  person2Name:    string;
  person1Nak:     string;
  person2Nak:     string;
  person1Rashi:   string;
  person2Rashi:   string;
  koots:          KootScore[];
  totalScore:     number;
  maxScore:       36;
  percentage:     number;
  verdict:        string;
  verdictColor:   string;
  verdictIcon:    string;
  recommendation: string;
  doshas:         string[];
  pariharas: string[];
  scoringOrder: string;
  psychologicalInsight: string;
}

function kootStatus(pct: number): "Excellent"|"Good"|"Average"|"Poor" {
  if (pct >= 75) return "Excellent";
  if (pct >= 50) return "Good";
  if (pct >= 25) return "Average";
  return "Poor";
}
function kootColor(pct: number): string {
  if (pct >= 75) return "#22c55e";
  if (pct >= 50) return "#c8a030";
  if (pct >= 25) return "#f97316";
  return "#ef4444";
}

export function calculateMilan(
  name1: string, nak1Raw: number, rashi1Raw: number,
  name2: string, nak2Raw: number, rashi2Raw: number
): MilanResult {
  return calculateMilanPair(
    { name: name1, nakIdx: nak1Raw, rashiIdx: rashi1Raw },
    { name: name2, nakIdx: nak2Raw, rashiIdx: rashi2Raw },
  );
}

export function calculateMilanPair(first: MilanPerson, second: MilanPerson): MilanResult {
  const error = milanInputError(first) ?? milanInputError(second);
  if (error) throw new RangeError(error);
  const { name: name1, nakIdx: nak1, rashiIdx: rashi1 } = first;
  const { name: name2, nakIdx: nak2, rashiIdx: rashi2 } = second;
  const a = resolveMarriageGender(first.gender), b = resolveMarriageGender(second.gender);
  const reverse = a === "female" && b === "male";
  const scoringOrder = reverse ? "Groom position uses person 2." :
    a === "male" && b === "female" ? "Groom position uses person 1." :
    "Using input order for directional rules. Person 1 occupies the groom position by convention.";

  // 1. VARNA (max 1) — Based on Moon Rashi (Parashara Standard)
  const v1 = RASHI_VARNA_ORDER[rashi1 % 12];
  const v2 = RASHI_VARNA_ORDER[rashi2 % 12];
  const varnaScore = (reverse ? v2 >= v1 : v1 >= v2) ? 1 : 0;

  const vg1 = vashyaGroup(first), vg2 = vashyaGroup(second);
  const vashyaScore = reverse ? VASHYA_POINTS[vg1][vg2] : VASHYA_POINTS[vg2][vg1];

  // 3. TARA (max 3) — Bidirectional classical counting (Boy->Girl + Girl->Boy)
  // 1-indexed count % 9: 3 (Vipat), 5 (Pratyak), 7 (Naidhana) are inauspicious (0 pts); others are auspicious (1.5 pts)
  const count1to2 = ((nak2 - nak1 + 27) % 27) + 1;
  const count2to1 = ((nak1 - nak2 + 27) % 27) + 1;
  const tara1 = count1to2 % 9;
  const tara2 = count2to1 % 9;
  const t1Score = [3, 5, 7].includes(tara1) ? 0 : 1.5;
  const t2Score = [3, 5, 7].includes(tara2) ? 0 : 1.5;
  const taraScore = t1Score + t2Score;

  // 4. YONI (max 4) — 14 Animal Matrix
  const y1 = NK_YONI[nak1];
  const y2 = NK_YONI[nak2];
  const yoniScore = YONI_POINTS[YONI.indexOf(y1)][YONI.indexOf(y2)];

  // 5. GRAHA MAITRI (max 5) — Parashara Natural Relationship
  const lord1 = RASHI_LORD[rashi1 % 12];
  const lord2 = RASHI_LORD[rashi2 % 12];
  let maitriScore = 1;
  if (lord1 === lord2) {
    maitriScore = 5;
  } else {
    const rel12 = PARASHARA_RELATIONS[lord1]?.friends.includes(lord2) ? "friend" : PARASHARA_RELATIONS[lord1]?.neutrals.includes(lord2) ? "neutral" : "enemy";
    const rel21 = PARASHARA_RELATIONS[lord2]?.friends.includes(lord1) ? "friend" : PARASHARA_RELATIONS[lord2]?.neutrals.includes(lord1) ? "neutral" : "enemy";
    if (rel12 === "friend" && rel21 === "friend") maitriScore = 5;
    else if ((rel12 === "friend" && rel21 === "neutral") || (rel12 === "neutral" && rel21 === "friend")) maitriScore = 4;
    else if (rel12 === "neutral" && rel21 === "neutral") maitriScore = 3;
    else if ((rel12 === "friend" && rel21 === "enemy") || (rel12 === "enemy" && rel21 === "friend")) maitriScore = 1;
    else if ((rel12 === "neutral" && rel21 === "enemy") || (rel12 === "enemy" && rel21 === "neutral")) maitriScore = 0.5;
    else maitriScore = 0;
  }

  // 6. GANA (max 6) — temperament
  const g1 = NK_GANA[nak1], g2 = NK_GANA[nak2];
  const gi1 = GANA.indexOf(g1), gi2 = GANA.indexOf(g2);
  const ganaScore = reverse ? GANA_POINTS[gi2][gi1] : GANA_POINTS[gi1][gi2];

  // Keep the raw 36-point scale intact. Parihara only clears the corresponding flag.
  const lordException = lord1 === lord2 ? "The Moon signs share the same lord, " + lord1 + "." :
    maitriScore === 5 ? lord1 + " and " + lord2 + " are mutual friends." : undefined;
  const ganaException = ganaScore <= 1 ? lordException : undefined;
  const rashiDiff = ((rashi2 - rashi1 + 12) % 12) + 1;
  const bhakutScore = [2,12,5,9,6,8].includes(rashiDiff) ? 0 : 7;
  const bhakutException = bhakutScore === 0 ? lordException : undefined;
  const nadiScore = NK_NADI[nak1] === NK_NADI[nak2] ? 0 : 8;
  let nadiException: string | undefined;
  if (!nadiScore) {
    if (rashi1 === rashi2 && nak1 !== nak2) nadiException = "Same Moon sign, different nakshatras.";
    else if (nak1 === nak2 && rashi1 !== rashi2) nadiException = "Same nakshatra, different Moon signs.";
    else if (nak1 === nak2 && first.pada && second.pada && first.pada !== second.pada)
      nadiException = "Same nakshatra and Moon sign, different verified padas.";
  }

  const total = varnaScore + vashyaScore + taraScore + yoniScore + maitriScore + ganaScore + bhakutScore + nadiScore;
  const pct   = Math.round(total / 36 * 100);

  const koots: KootScore[] = [
    {
      name:"Varna", hindiName:"वर्ण", points:varnaScore, maxPoints:1,
      percentage:varnaScore*100,
      meaning:"Value System & Spiritual Hierarchy",
      detail:`${name1}'s varna: ${RASHI_VARNA_NAMES[rashi1 % 12]} | ${name2}'s varna: ${RASHI_VARNA_NAMES[rashi2 % 12]}. ${varnaScore === 1 ? "Harmonious value compatibility." : "Requires mutual respect for different spiritual temperaments."}`,
      hasDosha:false, doshaText:"",
      status:kootStatus(varnaScore*100), color:kootColor(varnaScore*100),
    },
    {
      name:"Vashya", hindiName:"वश्य", points:vashyaScore, maxPoints:2,
      percentage:Math.round(vashyaScore/2*100),
      meaning:"Mutual Attraction & Control Dynamics",
      detail: VASHYA[vg1] + " / " + VASHYA[vg2] + " · " + vashyaScore + " of 2 points.",
      hasDosha:false, doshaText:"",
      status:kootStatus(Math.round(vashyaScore/2*100)), color:kootColor(Math.round(vashyaScore/2*100)),
    },
    {
      name:"Tara", hindiName:"तारा", points:taraScore, maxPoints:3,
      percentage:Math.round(taraScore/3*100),
      meaning:"Luck Harmony & Star Compatibility",
      detail:`Bidirectional Tara: ${taraScore === 3 ? "Auspicious stars in both directions — mutual fortune aligned." : taraScore === 1.5 ? "Partially supportive star alignment — stable with mutual care." : "Inauspicious stars — recurring karmic hurdles possible."}`,
      hasDosha:taraScore===0, doshaText:taraScore===0?"Tara indicates recurring karmic friction.":"",
      status:kootStatus(Math.round(taraScore/3*100)), color:kootColor(Math.round(taraScore/3*100)),
    },
    {
      name:"Yoni", hindiName:"योनि", points:yoniScore, maxPoints:4,
      percentage:Math.round(yoniScore/4*100),
      meaning:"Instinct & Physical Compatibility",
      detail:`${name1}'s yoni: ${y1} | ${name2}'s yoni: ${y2}. ${yoniScore===4?"Same yoni — deep instinctual harmony and physical compatibility.":yoniScore===3?"Friendly yoni — strong mutual comfort.":yoniScore===2?"Neutral yoni — balanced instinctual dynamic.":yoniScore===1?"Inimical yoni — requires conscious emotional patience.":"Sworn enemy yoni — instinctive friction."}`,
      hasDosha:yoniScore<=1, doshaText:yoniScore===0?"Yoni Vaira Dosha — sworn instinctual opposition.":yoniScore===1?"Yoni Shatru — instinctual friction.":"",
      status:kootStatus(Math.round(yoniScore/4*100)), color:kootColor(Math.round(yoniScore/4*100)),
    },
    {
      name:"Graha Maitri", hindiName:"ग्रह मैत्री", points:maitriScore, maxPoints:5,
      percentage:Math.round(maitriScore/5*100),
      meaning:"Mental Friendship & Intellectual Bond",
      detail: lord1 + " / " + lord2 + " · " + (lord1 === lord2 ? "Same lord" :
        [lord1, lord2].map((lord, i) => {
          const rel = PARASHARA_RELATIONS[lord], other = i ? lord1 : lord2;
          return rel.friends.includes(other) ? "friend" : rel.neutrals.includes(other) ? "neutral" : "enemy";
        }).join(" / ")),
      hasDosha:maitriScore<=1, doshaText:maitriScore<=1?"Graha Maitri Dosha — mental wavelength gap.":"",
      status:kootStatus(Math.round(maitriScore/5*100)), color:kootColor(Math.round(maitriScore/5*100)),
    },
    {
      name:"Gana", hindiName:"गण", points:ganaScore, maxPoints:6,
      percentage:Math.round(ganaScore/6*100),
      meaning:"Temperament & Nature Compatibility",
      detail: g1 + " / " + g2 + " · " + (ganaException ?? "Directional Gana table."),
      parihara:ganaException, hasDosha:ganaScore <= 1 && !ganaException,
      doshaText:ganaScore <= 1 && !ganaException ? "Gana Dosha — review differences in temperament." : "",
      status:kootStatus(Math.round(ganaScore/6*100)), color:kootColor(Math.round(ganaScore/6*100)),
    },
    {
      name:"Bhakut", hindiName:"भकूट", points:bhakutScore, maxPoints:7,
      percentage:Math.round(bhakutScore/7*100),
      meaning:"Emotional Direction & Life Flow",
      detail: "Sign distance " + rashiDiff + "/" + ((rashi1 - rashi2 + 12) % 12 + 1) +
        " · " + (bhakutException ?? (bhakutScore ? "Favorable pairing." : "Flagged pairing.")),
      parihara:bhakutException, hasDosha:!bhakutScore && !bhakutException,
      doshaText:!bhakutScore && !bhakutException ? "Bhakut Dosha — review the Moon-sign pairing." : "",
      status:kootStatus(Math.round(bhakutScore/7*100)), color:kootColor(Math.round(bhakutScore/7*100)),
    },
    {
      name:"Nadi", hindiName:"नाड़ी", points:nadiScore, maxPoints:8,
      percentage:Math.round(nadiScore/8*100),
      meaning:"Traditional Nadi classification",
      detail: NK_NADI[nak1] + " / " + NK_NADI[nak2] + " · " +
        (nadiException ?? (nadiScore ? "Different Nadi." : "Same Nadi. No verified exception.")),
      parihara:nadiException, hasDosha:!nadiScore && !nadiException,
      doshaText:!nadiScore && !nadiException ? "Nadi Dosha — both charts share the same Nadi." : "",
      status:kootStatus(Math.round(nadiScore/8*100)), color:kootColor(Math.round(nadiScore/8*100)),
    },
  ];

  const doshas = koots.filter(k=>k.hasDosha).map(k=>k.doshaText);

  let verdict="", verdictColor="", verdictIcon="", recommendation="";
  if (total >= 28) {
    verdict="Excellent Match"; verdictColor="#22c55e"; verdictIcon="✅";
    recommendation="High compatibility under the selected Ashtakoot rules. Review the individual factors and discuss your expectations together.";
  } else if (total >= 21) {
    verdict="Good Match"; verdictColor="#84cc16"; verdictIcon="👍";
    recommendation="Good support under the selected Ashtakoot rules. Review any flagged factors alongside your expectations and circumstances.";
  } else if (total >= 18) {
    verdict="Average Match"; verdictColor="#f59e0b"; verdictIcon="⚡";
    recommendation="Mixed support under the selected Ashtakoot rules. Review individual factors and discuss practical compatibility.";
  } else {
    verdict="Careful Needed"; verdictColor="#ef4444"; verdictIcon="⚠️";
    recommendation="Limited support under the selected Ashtakoot rules. A complete assessment should include both charts and your actual relationship.";
  }

  const ganaMap: Record<string,string> = { Deva:"spiritual, gentle, idealistic", Manushya:"practical, balanced, worldly", Rakshasa:"intense, passionate, fierce" };
  const psychologicalInsight = `${name1} (${g1} gana — ${ganaMap[g1]}) meets ${name2} (${g2} gana — ${ganaMap[g2]}). `+
    `Their rashi lords ${lord1} & ${lord2} ${lord1===lord2?"are the same — shared mental wavelength":"show "+(maitriScore>=4?"mutual":maitriScore>=1?"partial":"minimal")+" planetary friendship"}. `+
    `${doshas.length===0?"No major doshas — a clean compatibility profile.":doshas.length===1?"One active traditional flag requires review.":"Multiple doshas — careful analysis needed before commitment."}`;

  return {
    person1Name:name1, person2Name:name2,
    person1Nak:NAKSHATRAS_27[nak1], person2Nak:NAKSHATRAS_27[nak2],
    person1Rashi:RASHIS_12[rashi1], person2Rashi:RASHIS_12[rashi2],
    scoringOrder, pariharas: koots.flatMap(k => k.parihara ? [k.name + " · " + k.parihara] : []),
    koots, totalScore:total, maxScore:36, percentage:pct,
    verdict, verdictColor, verdictIcon, recommendation, doshas, psychologicalInsight,
  };
}


export function milanPersonFromChart(chart: { name: string; gender?: string; planets: Record<string, { lon: number }> }): MilanPerson {
  const moon = getMilanMoon(chart.planets.Moon?.lon);
  if (!moon) throw new RangeError("A valid Moon longitude is required.");
  return { name: chart.name, gender: chart.gender, ...moon };
}
