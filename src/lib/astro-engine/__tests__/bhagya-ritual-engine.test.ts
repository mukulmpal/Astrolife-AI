import test from "node:test";
import assert from "node:assert/strict";
import { analyzeBhagyaRituals, NINTH_LORD_HOUSE_RULES } from "../bhagya-ritual-engine";
import { calculateChart, type ChartData } from "../calculations";
import {
  generateSimpleKundliDossierData,
  generateSimpleKundliDossierMarkdown,
} from "../simple-kundli-dossier-engine";

function makeChart(overrides: Partial<ChartData> = {}): ChartData {
  return {
    name: "Test Seeker",
    dob: "1995-05-15",
    tob: "10:30",
    city: "Delhi",
    lat: 28.61,
    lon: 77.2,
    tz: 5.5,
    jd: 2449852.7,
    lagnaLon: 30,
    lagnaRashi: "Taurus",
    lagnaNum: 1, // Taurus (0-based): 9th = Capricorn (Saturn), 8th = Sagittarius (Jupiter)
    planets: {
      Sun: { lon: 30, sign: "Taurus", signNum: 1, degree: 0, minutes: 0, house: 1, rashiHouse: 1, bhavaHouse: 1, bhavaShift: 0, bhavaNote: "", nakshatra: "Krittika", nakshatraLord: "Sun", pada: 2, retrograde: false, dignity: "Neutral", navamsha: "Capricorn" },
      Moon: { lon: 60, sign: "Gemini", signNum: 2, degree: 0, minutes: 0, house: 2, rashiHouse: 2, bhavaHouse: 2, bhavaShift: 0, bhavaNote: "", nakshatra: "Mrigashira", nakshatraLord: "Mars", pada: 3, retrograde: false, dignity: "Neutral", navamsha: "Libra" },
      Mars: { lon: 280, sign: "Capricorn", signNum: 9, degree: 10, minutes: 0, house: 9, rashiHouse: 9, bhavaHouse: 9, bhavaShift: 0, bhavaNote: "", nakshatra: "Shravana", nakshatraLord: "Moon", pada: 1, retrograde: false, dignity: "Exalted", navamsha: "Aries" },
      Mercury: { lon: 40, sign: "Taurus", signNum: 1, degree: 10, minutes: 0, house: 1, rashiHouse: 1, bhavaHouse: 1, bhavaShift: 0, bhavaNote: "", nakshatra: "Rohini", nakshatraLord: "Moon", pada: 1, retrograde: false, dignity: "Neutral", navamsha: "Aries" },
      Jupiter: { lon: 285, sign: "Capricorn", signNum: 9, degree: 15, minutes: 0, house: 9, rashiHouse: 9, bhavaHouse: 9, bhavaShift: 0, bhavaNote: "", nakshatra: "Shravana", nakshatraLord: "Moon", pada: 2, retrograde: false, dignity: "Debilitated", navamsha: "Taurus" },
      Venus: { lon: 15, sign: "Aries", signNum: 0, degree: 15, minutes: 0, house: 12, rashiHouse: 12, bhavaHouse: 12, bhavaShift: 0, bhavaNote: "", nakshatra: "Bharani", nakshatraLord: "Venus", pada: 1, retrograde: false, dignity: "Neutral", navamsha: "Leo" },
      Saturn: { lon: 245, sign: "Sagittarius", signNum: 8, degree: 5, minutes: 0, house: 8, rashiHouse: 8, bhavaHouse: 8, bhavaShift: 0, bhavaNote: "", nakshatra: "Mula", nakshatraLord: "Ketu", pada: 2, retrograde: false, dignity: "Neutral", navamsha: "Taurus" },
      Rahu: { lon: 95, sign: "Cancer", signNum: 3, degree: 5, minutes: 0, house: 3, rashiHouse: 3, bhavaHouse: 3, bhavaShift: 0, bhavaNote: "", nakshatra: "Pushya", nakshatraLord: "Saturn", pada: 1, retrograde: true, dignity: "Neutral", navamsha: "Leo" },
      Ketu: { lon: 275, sign: "Capricorn", signNum: 9, degree: 5, minutes: 0, house: 9, rashiHouse: 9, bhavaHouse: 9, bhavaShift: 0, bhavaNote: "", nakshatra: "Uttara Ashadha", nakshatraLord: "Sun", pada: 3, retrograde: true, dignity: "Neutral", navamsha: "Aquarius" },
    },
    houseCusps: [],
    houseSystem: "degree-equal-bhava",
    dashas: [],
    antardasha: [],
    ...overrides,
  };
}

test("Bhagya Ritual Engine — covers all 12 houses for 9th Lord", () => {
  for (let h = 1; h <= 12; h++) {
    const rule = NINTH_LORD_HOUSE_RULES[h as keyof typeof NINTH_LORD_HOUSE_RULES];
    assert.ok(rule, `Missing rule for house ${h}`);
    assert.ok(rule.themeTitle.length > 0);
    assert.ok(rule.ritualRemedy.length > 0);
    assert.ok(rule.shastricStoryline.length > 0);
  }
});

test("Bhagya Ritual Engine — detects 8th-9th exchange and Mars in 9th ritual deficit", () => {
  const chart = makeChart();
  const res = analyzeBhagyaRituals(chart);

  assert.equal(res.ninthHouseSign, "Capricorn");
  assert.equal(res.ninthLord, "Saturn");
  assert.equal(res.ninthLordHouse, 8);
  assert.equal(res.eighthHouseSign, "Sagittarius");
  assert.equal(res.eighthLord, "Jupiter");
  assert.equal(res.eighthLordHouse, 9);

  assert.equal(res.eighthNinthLink.hasExchange, true);
  assert.ok(res.eighthNinthLink.amavasyaPractice.includes("अमावस्या"));

  const marsRitual = res.planetsInNinth.find((p) => p.planet === "Mars");
  assert.ok(marsRitual);
  assert.ok(marsRitual.ritualAction.includes("मिठाई"));
});

test("Bhagya Ritual Engine — zero hardcoding: real multi-chart outputs differ dynamically", () => {
  const chartA = calculateChart("Chart A", "1991-04-12", "06:30", "Delhi", 28.6139, 77.209, 5.5);
  const chartB = calculateChart("Chart B", "1988-11-23", "18:45", "Mumbai", 19.076, 72.8777, 5.5);
  const chartC = calculateChart("Chart C", "1999-03-22", "10:35", "Delhi", 28.65195, 77.23149, 5.5);

  const resA = analyzeBhagyaRituals(chartA);
  const resB = analyzeBhagyaRituals(chartB);
  const resC = analyzeBhagyaRituals(chartC);

  // Different Lagnas -> different 9th house signs & lords
  const signs = new Set([resA.ninthHouseSign, resB.ninthHouseSign, resC.ninthHouseSign]);
  const lords = new Set([resA.ninthLord, resB.ninthLord, resC.ninthLord]);
  const houses = new Set([resA.ninthLordHouse, resB.ninthLordHouse, resC.ninthLordHouse]);

  assert.ok(signs.size >= 2, "9th house sign must vary dynamically by Lagna");
  assert.ok(lords.size >= 2, "9th lord must vary dynamically by 9th house sign");
  assert.ok(houses.size >= 2, "9th lord house placement must vary dynamically by chart");

  // Simple Kundli Dossier integration must also be strictly dynamic
  const dossierA = generateSimpleKundliDossierData(chartA);
  const dossierB = generateSimpleKundliDossierData(chartB);
  const mdA = generateSimpleKundliDossierMarkdown(chartA);
  const mdB = generateSimpleKundliDossierMarkdown(chartB);

  assert.notEqual(
    dossierA.bhagyaRitual.ninthLordRule.themeTitle,
    dossierB.bhagyaRitual.ninthLordRule.themeTitle
  );
  assert.ok(mdA.includes(dossierA.bhagyaRitual.ninthLordRule.ritualRemedy));
  assert.ok(mdB.includes(dossierB.bhagyaRitual.ninthLordRule.ritualRemedy));
  assert.notEqual(mdA, mdB);
});

test("Bhagya Ritual Engine — handles Aries lagna (0), empty 9th house, and no 8th-9th exchange", () => {
  const base = makeChart();
  const chart = makeChart({
    lagnaNum: 0,
    lagnaLon: 5,
    lagnaRashi: "Aries", // 9th = Sagittarius (Jupiter), 8th = Scorpio (Mars)
    planets: {
      ...base.planets,
      Mars: { ...base.planets.Mars, sign: "Taurus", signNum: 1, house: 2, rashiHouse: 2, bhavaHouse: 2 },
      Jupiter: { ...base.planets.Jupiter, sign: "Leo", signNum: 4, house: 5, rashiHouse: 5, bhavaHouse: 5 },
      Ketu: { ...base.planets.Ketu, sign: "Virgo", signNum: 5, house: 6, rashiHouse: 6, bhavaHouse: 6 },
      Rahu: { ...base.planets.Rahu, sign: "Pisces", signNum: 11, house: 12, rashiHouse: 12, bhavaHouse: 12 },
    },
  });

  const res = analyzeBhagyaRituals(chart);
  assert.equal(res.ninthHouseSign, "Sagittarius");
  assert.equal(res.ninthLord, "Jupiter");
  assert.equal(res.eighthHouseSign, "Scorpio");
  assert.equal(res.eighthLord, "Mars");
  assert.equal(res.eighthNinthLink.hasExchange, false);
  assert.equal(res.eighthNinthLink.hasLink, false);
  assert.equal(res.planetsInNinth.length, 0);
});

test("Bhagya Ritual Engine — supports one-way 8th lord in 9th without false exchange", () => {
  const base = makeChart();
  const chart = makeChart({
    planets: {
      ...base.planets,
      Saturn: { ...base.planets.Saturn, sign: "Aquarius", signNum: 10, house: 10, rashiHouse: 10, bhavaHouse: 10 },
    },
  });

  const res = analyzeBhagyaRituals(chart);
  assert.equal(res.eighthLordHouse, 9);
  assert.equal(res.ninthLordHouse, 10);
  assert.equal(res.eighthNinthLink.hasExchange, false);
  assert.equal(res.eighthNinthLink.hasLink, true);
  assert.equal(res.eighthNinthLink.eighthLordInNinth, true);
});

test("Bhagya Ritual Engine — covers all 9 grahas when placed in 9th house", () => {
  const base = makeChart();
  const grahas = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"] as const;

  for (const graha of grahas) {
    const chart = makeChart({
      planets: {
        ...base.planets,
        [graha]: { ...base.planets[graha], house: 9, rashiHouse: 9, bhavaHouse: 9 },
      },
    });
    const res = analyzeBhagyaRituals(chart);
    const entry = res.planetsInNinth.find((p) => p.planet === graha);
    assert.ok(entry, `Missing 9th house ritual entry for ${graha}`);
    assert.ok(entry.ritualTitle.length > 0);
    assert.ok(entry.deficitSign.length > 0);
    assert.ok(entry.ritualAction.length > 0);
  }
});
