import { coupleDailyScore } from "../marriage-months";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calculateChart, RASHIS, VEDIC_PLANETS } from "../calculations";
import { createMarriageTimingBuilder } from "../marriage-window-scanner";
import {
  analyzeMarriageTimingKNRao as evaluate, detectConditionalDashas,
  type MarriageTimingInput, type MarriageTimingResult,
} from "../marriage-timing-kn-rao";
import {
  evaluateMarriageIntelligence, evaluateBarrenSigns, evaluateSeparativeInfluences,
} from "../marriage-intelligence";
import { buildMarriageIntelligenceV2, buildMarriageDivisionalIntelligence } from "../marriage-intelligence-v2";
import { generateMasterMarriageReport } from "../master-marriage-report";
import { calculateDivisional } from "../divisional";
import { runKPEngine } from "../kp";
import { calculateEventRadarReport } from "../event-radar";
import { normalizeChartForTransit } from "../chart-normalize";

const pos = (sign: string, house: number, retrograde = false) => ({ sign, house, retrograde });
const natal = (house: number) => ({ house, sign: RASHIS[house - 1], nakshatraLord: "" });
const houses = (...values: number[]) => {
  assert.equal(values.length, 9);
  return Object.fromEntries(VEDIC_PLANETS.map((name, i) => [name, values[i]]));
};

function observation(result: MarriageTimingResult, id: string) {
  const layer = result.bonusLayers.find(item => item.id === id);
  assert.ok(layer);
  return layer;
}

// Astrology and Timing of Marriage, pp. 21, 24, 43, 45–46, 56–57.
// These are rule-level examples. Where a case uses a different day's Moon,
// evaluate that placement separately from the wedding-day observations.
describe("Marriage timing case studies", () => {
  it("1 · Clinton · Rahu/Saturn, axis, Venus, KL and the reported six-planet cluster", () => {
    const chart = calculateChart("Case 1", "1946-08-19", "08:30", "Hope", 33.667, -93.59, -6);
    const input = createMarriageTimingBuilder(chart, "male")(new Date("1975-10-11T17:00:00Z"));
    const result = evaluate(input);
    const p = result.parameters;
    assert.equal(p.P1_vimshottari.fulfilled, true);
    assert.match(p.P1_vimshottari.evidence.join(" "), /Rahu .*Venus sign Taurus/);
    assert.match(p.P1_vimshottari.evidence.join(" "), /Saturn .*conjunct Mercury/);
    assert.equal(p.P4_double_transit.fulfilled, true);
    assert.match(p.P4_double_transit.evidence.join(" "), /Jupiter .*H7 .*Saturn .*H1 \(Lagna/);
    assert.equal(p.P6_jupiter_karaka.fulfilled, true);
    assert.match(p.P6_jupiter_karaka.evidence[0], /7th aspect on natal Venus/);
    assert.equal(observation(result, "O1_moon_day").points, 1);
    assert.match(observation(result, "O1_moon_day").evidence[0], /Karakamsha/);
    assert.equal(observation(result, "O2_saturn_dk").points, 0);
    assert.equal(p.P7_sun_cluster.fulfilled, true);
    // The local ephemeris places the nodes in H3/H9. Exercise the published
    // aggregate separately using a synthetic H2/H8 axis, without changing the chart.
    const six = evaluate({ transitPlanetHouses: houses(1, 4, 10, 1, 7, 12, 11, 2, 8) });
    assert.equal(six.parameters.P7_sun_cluster.fulfilled, true);
    assert.match(six.parameters.P7_sun_cluster.evidence[0], /6\/9/);
  });

  it("3 · Jodhpur · previous Cancer, split contacts, earlier Capricorn Moon and 2/9", () => {
    const input = {
      d1LagnaSign: "Capricorn", d1LagnaLord: "Saturn", d1SeventhLord: "Moon",
      transitJupiter: pos("Leo", 8, true), transitSaturn: pos("Scorpio", 11, true),
      vivahSahamSign: "Cancer", gender: "male", natalVenusSign: "Scorpio",
      transitPlanetHouses: houses(4, 3, 6, 4, 8, 4, 11, 10, 4),
    } satisfies MarriageTimingInput;
    const p = evaluate(input).parameters;
    assert.equal(p.P3_vivah_saham.fulfilled, true);
    assert.match(p.P3_vivah_saham.evidence[0], /Cancer .*preceding/);
    assert.equal(p.P4_double_transit.fulfilled, true);
    assert.equal(p.P6_jupiter_karaka.fulfilled, true);
    assert.match(p.P6_jupiter_karaka.evidence[0], /Cancer .*5th aspect/);
    assert.equal(p.P7_sun_cluster.fulfilled, false);
    assert.match(p.P7_sun_cluster.evidence[0], /2\/9/);
    const earlier = evaluate({ ...input, transitLagnaLord: input.transitSaturn, transitSeventhLord: pos("Capricorn", 1) });
    assert.equal(earlier.parameters.P5_piya_milan.fulfilled, true);
    assert.match(earlier.parameters.P5_piya_milan.evidence[0], /LL aspects 7L/);
  });

  it("7 · Venus and Jupiter both link to the D1 axis without a D9 PAC hit", () => {
    // Rule-level fixture. Jupiter in H3 supplies a fifth aspect to Moon in H7.
    const cancer = { ...natal(7), sign: "Cancer" };
    const natalPlanets = { Venus: cancer, Moon: cancer, Jupiter: { ...natal(3), sign: "Pisces" } };
    const input = {
      currentMahadasha: "Venus", currentAntardasha: "Jupiter",
      d1LagnaSign: "Capricorn", d9LagnaSign: "Capricorn", natalPlanets,
      d9Planets: { Venus: pos("Scorpio", 11), Jupiter: pos("Aquarius", 2),
        Moon: pos("Aries", 4), Saturn: pos("Pisces", 3) },
    } satisfies MarriageTimingInput;
    const result = evaluate(input);
    const p1 = result.parameters.P1_vimshottari;
    assert.equal(p1.fulfilled, true);
    assert.equal(p1.score, 100);
    assert.match(p1.evidence[0], /H7 occupant.*conjunct Moon.*D9 H11 no axis link.*paired MD\/AD on D1 axis/);
    assert.match(p1.evidence[1], /aspects H7.*aspects Moon.*D9 H2 no axis link/);
    assert.equal(observation(result, "O3_d9_511").points, 1);

    const offAxis = { ...natal(4), sign: "Aries" };
    for (const change of [
      { natalPlanets: { ...natalPlanets, Jupiter: offAxis } },
      { natalPlanets: { ...natalPlanets, Venus: offAxis } },
      { currentAntardasha: "Venus" },
    ]) {
      const partial = evaluate({ ...input, ...change }).parameters.P1_vimshottari;
      assert.equal(partial.fulfilled, false);
      assert.equal(partial.score, 55);
    }
  });

  it("16 · Amritsar · misses Saham and double transit, hits Mars, Moon and DK", () => {
    const input = {
      d1LagnaSign: "Cancer", d1LagnaLord: "Moon", d1SeventhLord: "Saturn",
      transitJupiter: pos("Aries", 10), transitSaturn: pos("Sagittarius", 6),
      transitMoon: pos("Pisces", 9), natalMoonSign: "Pisces", darakarakaSign: "Virgo",
      vivahSahamSign: "Capricorn", gender: "female", natalMarsSign: "Libra",
    } satisfies MarriageTimingInput;
    const result = evaluate(input);
    assert.equal(result.parameters.P3_vivah_saham.fulfilled, false);
    assert.equal(result.parameters.P4_double_transit.status, "not_met");
    assert.equal(result.parameters.P6_jupiter_karaka.fulfilled, true);
    assert.match(observation(result, "O1_moon_day").evidence[0], /natal Moon/);
    assert.equal(observation(result, "O2_saturn_dk").points, 1);
    const previousDay = evaluate({ ...input, transitLagnaLord: pos("Aquarius", 8), transitSeventhLord: input.transitSaturn });
    assert.equal(previousDay.parameters.P5_piya_milan.fulfilled, true);
    assert.match(previousDay.parameters.P5_piya_milan.evidence[0], /7L aspects LL/);
  });

  it("18 · Jammu · retrograde Saturn opposite Sun, exactly 4/9, no P8", () => {
    const p = evaluate({
      d1LagnaLord: "Saturn", d1SeventhLord: "Sun",
      transitLagnaLord: pos("Capricorn", 12, true), transitSeventhLord: pos("Gemini", 5),
      transitPlanetHouses: houses(5, 8, 3, 6, 7, 5, 12, 11, 5),
    }).parameters;
    assert.equal(p.P5_piya_milan.fulfilled, true);
    assert.match(p.P5_piya_milan.evidence[0], /Sagittarius .*preceding.*mutual aspect/);
    assert.equal(p.P7_sun_cluster.fulfilled, true);
    assert.match(p.P7_sun_cluster.evidence[0], /4\/9/);
    assert.equal(p.P8_ll_near_7h.fulfilled, false);
  });

  it("25 · Kanpur · Chara AD misses, preceding Libra connects Saturn to DK Venus", () => {
    const input = {
      charaAntardashaSign: "Scorpio", darakarakaSign: "Libra", darakarakaNavamsha: "Libra",
      upapadaSign: "Libra", daraPadaSign: "Pisces", transitSaturn: pos("Scorpio", 1),
    };
    assert.equal(observation(evaluate(input), "O2_saturn_dk").points, 0);
    const result = evaluate({ ...input, transitSaturn: pos("Scorpio", 1, true) });
    assert.equal(result.parameters.P2_chara_antardasha.status, "not_met");
    assert.equal(observation(result, "O2_saturn_dk").points, 1);
    assert.match(observation(result, "O2_saturn_dk").evidence[0], /Libra .*preceding/);
  });
});

describe("Evidence boundaries", () => {
  it("requires real node links, and combines only MD/AD PAC across charts", () => {
    const planets = { Rahu: natal(3), Ketu: natal(9), Mercury: natal(10), Jupiter: natal(6), Mars: natal(5), Venus: natal(11) };
    const input = {
      currentMahadasha: "Rahu", currentAntardasha: "Ketu",
      d1LagnaLord: "Mars", d1SeventhLord: "Venus", d9LagnaSign: "Aries", d9SeventhLord: "Venus",
      natalPlanets: planets, d9Planets: planets, mahadashaVargottama: true,
    };
    const p1 = (overrides: MarriageTimingInput) => evaluate({ ...input, ...overrides }).parameters.P1_vimshottari;
    assert.equal(p1({}).status, "not_met");
    const viaMercury = { ...planets, Mercury: natal(7) };
    assert.equal(p1({ natalPlanets: viaMercury }).fulfilled, false);
    const paired = p1({ natalPlanets: viaMercury, d9Planets: { ...planets, Ketu: natal(7) } });
    assert.equal(paired.fulfilled, true);
    assert.match(paired.evidence.join(" "), /dispositor Mercury.*paired MD\/AD/);
    assert.equal(p1({ currentMahadasha: "Mercury", d1SecondLord: "Mercury",
      d9Planets: { ...planets, Mercury: natal(7) } }).fulfilled, false);
  });

  it("uses actual D9 aspects and explicit D1 conjunctions", () => {
    const input = {
      currentMahadasha: "Mars", currentAntardasha: "Rahu", d1SeventhLord: "Sun",
      natalPlanets: { Mars: natal(4), Sun: natal(4), Venus: natal(4), Rahu: natal(4) },
      d9Planets: { Mars: natal(12), Rahu: natal(7) },
    };
    const p1 = evaluate(input).parameters.P1_vimshottari;
    assert.equal(p1.fulfilled, true);
    assert.match(p1.evidence[0], /conjunct Sun.*conjunct Venus.*D9 H12 aspects H7/);
    assert.match(p1.evidence[1], /H7 occupant/);
  });

  it("checks every Jupiter aspect and prioritizes a preceding-sign hit over soft evidence", () => {
    for (const sign of ["Aries", "Leo", "Libra", "Sagittarius"]) {
      for (const transit of [pos("Aries", 1), pos("Taurus", 2, true), { ...pos("Taurus", 2), lon: 30.5 }]) {
        const p = evaluate({ transitJupiter: transit, vivahSahamSign: sign, natalVenusSign: sign, gender: "male" }).parameters;
        for (const rule of [p.P3_vivah_saham, p.P6_jupiter_karaka]) {
          assert.equal(rule.fulfilled, true);
          assert.equal(rule.score, 100);
        }
      }
    }
  });

  it("P4 requires both transits and can use Saham as the only Jupiter target", () => {
    const input = { d1LagnaSign: "Aries", transitSaturn: pos("Aquarius", 11), transitJupiter: pos("Taurus", 2) };
    assert.equal(evaluate(input).parameters.P4_double_transit.fulfilled, false);
    const hit = evaluate({ ...input, vivahSahamSign: "Virgo" }).parameters.P4_double_transit;
    assert.equal(hit.fulfilled, true);
    assert.match(hit.evidence.join(" "), /separate.*Vivah Saham/);
  });

  it("evaluates one-way Mars and Jupiter aspects and the second lord's entry sandhi", () => {
    for (const [lord, house] of [["Mars", 4], ["Mars", 8], ["Jupiter", 5], ["Jupiter", 9]] as const) {
      const p = evaluate({ d1LagnaLord: lord, d1SeventhLord: "Moon",
        transitLagnaLord: natal(1), transitSeventhLord: natal(house) }).parameters.P5_piya_milan;
      assert.equal(p.fulfilled, true);
      assert.match(p.evidence[0], /LL aspects 7L/);
    }
    const near = evaluate({ d1LagnaLord: "Moon", d1SeventhLord: "Saturn",
      transitLagnaLord: natal(3), transitSeventhLord: { ...natal(2), lon: 30.3 } });
    assert.match(near.parameters.P5_piya_milan.evidence[0], /preceding.*7L aspects LL/);
  });

  it("counts nodes across both zones, rejects 3/9 and checks H1/H7 Moon independently", () => {
    const three = houses(3, 7, 4, 9, 5, 11, 10, 2, 8);
    const p7 = evaluate({ transitPlanetHouses: three }).parameters.P7_sun_cluster;
    assert.equal(p7.fulfilled, false);
    assert.match(p7.evidence[0], /3\/9/);
    assert.equal(evaluate({ transitPlanetHouses: { ...three, Mars: 12 } }).parameters.P7_sun_cluster.fulfilled, true);
    for (const house of [1, 7]) {
      assert.equal(observation(evaluate({ transitMoon: natal(house) }), "O1_moon_day").points, 1);
    }
  });
});

describe("Intelligence and score integrity", () => {
  const chart = calculateChart("Fixture", "1995-09-02", "12:00", "Delhi", 28.61, 77.21, 5.5);
  const asOf = new Date("2027-01-15T06:30:00Z");
  const divs = calculateDivisional(chart.planets, chart.lagnaNum, chart.lagnaLon);
  const d9 = divs.find(d => d.key === "D9")!;

  it("guards missing/non-finite longitudes while preserving zero", () => {
    const conditions = (lagnaLon?: number, sun?: number, moon?: number) => detectConditionalDashas({
      lagnaRashi: "Aries", lagnaLon, planets: { Sun: { ...natal(1), lon: sun }, Moon: { ...natal(1), lon: moon } },
    }).filter(c => [112, 116, 100].includes(c.cycleYears));
    for (const bad of [undefined, NaN, Infinity]) {
      assert.ok(conditions(bad, 0, 0).every(c => !c.isApplicable && /unavailable/.test(c.conditionDescription)));
      for (const [sun, moon] of [[bad, 0], [0, bad]]) {
        const results = conditions(0, sun, moon);
        assert.deepEqual(results.map(c => c.isApplicable), [false, false, true]);
        assert.deepEqual(results.filter(c => /unavailable/.test(c.conditionDescription)).map(c => c.cycleYears), [116]);
        assert.deepEqual(conditions(4, sun, moon).map(c => c.isApplicable), [true, false, false]);
      }
      for (const name of ["Sun", "Mercury", "Venus"]) {
        const invalid = structuredClone(chart);
        if (bad === undefined) Reflect.deleteProperty(invalid.planets[name], "lon");
        else invalid.planets[name].lon = bad;
        assert.throws(() => evaluateMarriageIntelligence(invalid, "female", asOf), /longitudes/);
      }
    }
    assert.deepEqual(conditions(0, 0, 0).map(c => c.isApplicable), [false, true, true]);
    assert.equal(conditions(4, 0, 0)[0].isApplicable, true);
  });

  it("uses a valid supplied D9 only when Lagna longitude is unavailable", () => {
    const active = (d9LagnaSign: string, lagnaLon?: number) => detectConditionalDashas({
      lagnaRashi: "Aries", lagnaLon, d9LagnaSign, planets: {},
    }).filter(c => c.isApplicable).map(c => c.cycleYears);
    assert.deepEqual(active("Libra"), [112]);
    assert.deepEqual(active("Taurus", NaN), [112]);
    assert.deepEqual(active("Aries", Infinity), [100]);
    assert.deepEqual(active("Taurus", 0), [100]);
    assert.deepEqual(active("invalid"), []);
  });

  it("rejects invalid natal Lagna before looking up derived lords", () => {
    const results = detectConditionalDashas({
      lagnaRashi: "invalid", lagnaLon: 4, d9LagnaSign: "Taurus",
      planets: { Mercury: natal(1), Jupiter: natal(10), Sun: { ...natal(1), lon: 0 }, Moon: { ...natal(1), lon: 0 } },
    });
    assert.equal(results.length, 6);
    assert.ok(results.every(c => !c.isApplicable && /Lagna sign unavailable/.test(c.conditionDescription)));
  });

  it("uses the requested date for the active dasha and derives missing cusp signs", () => {
    for (const name of ["Saturn", "Venus"]) {
      const period = chart.dashas.find(d => d.planet === name)!;
      const report = evaluateMarriageIntelligence(chart, "male", new Date(period.start));
      assert.equal(report.sanyasDenial.activeSanyasDasha, name === "Saturn");
    }
    const empty = { ...chart, lagnaNum: 8, lagnaRashi: "Sagittarius", houseCusps: [] };
    const explicit = { ...empty, houseCusps: [{ ...chart.houseCusps[6], sign: "Gemini" }, { ...chart.houseCusps[11], sign: "Scorpio" }] };
    assert.equal(evaluateBarrenSigns(empty).seventhCuspInBarrenSign, true);
    assert.deepEqual(evaluateSeparativeInfluences(empty), evaluateSeparativeInfluences(explicit));
  });

  it("derives the dual sign from the sign name when an index is missing", () => {
    const copy = structuredClone(chart);
    const lord = evaluateMarriageIntelligence(copy, "male", asOf).dualMarriage.seventhSubLord;
    copy.planets[lord].sign = "Gemini";
    Reflect.deleteProperty(copy.planets[lord], "signNum");
    assert.equal(evaluateMarriageIntelligence(copy, "male", asOf).dualMarriage.subLordInDualSign, true);
  });

  it("keeps the master report on the same P4 and Moon rules at local noon", () => {
    const input = createMarriageTimingBuilder(chart)(new Date("2027-07-15T06:30:00Z"));
    const single = evaluate(input);
    assert.equal(single.parameters.P4_double_transit.specificity, 0);
    assert.match(single.parameters.P4_double_transit.evidence[0], /separate marriage targets/);
    assert.equal(observation(single, "O1_moon_day").points, 1);
    const report = generateMasterMarriageReport(chart, chart, { targetWeddingDate: "2027-07-15" });
    assert.equal(report.timingAndMuhurat.isDoubleTransitActive, true);
    const [a,b] = report.timingAndMuhurat.directCounts;
    assert.equal(report.timingAndMuhurat.timingScore, coupleDailyScore(a,b));
  });

  it("assigns H1 to delivery and H12 to continuity only, including Venus dignity", () => {
    const score = (house: number) => buildMarriageDivisionalIntelligence([{ ...d9,
      planets: [{ ...d9.planets[0], planet: "Venus", house, dignity: "Own" }],
    }]);
    const base = buildMarriageDivisionalIntelligence([]);
    assert.equal(score(1).d9ContinuityCare.score, base.d9ContinuityCare.score);
    assert.ok(score(1).d9MarriageDelivery.score > score(3).d9MarriageDelivery.score);
    assert.equal(score(12).d9MarriageDelivery.score, base.d9MarriageDelivery.score);
    assert.ok(score(12).d9ContinuityCare.score > base.d9ContinuityCare.score);
  });

  it("weights five core layers, excludes daily radar, and renormalizes only available scores", () => {
    const knRaoTiming = createMarriageTimingBuilder(chart, "female")(asOf);
    const kp = runKPEngine(chart);
    const radar = calculateEventRadarReport({ chart: normalizeChartForTransit(chart), startDate: asOf, days: 7 });
    const r = buildMarriageIntelligenceV2({ divs, knRaoTiming, kp, radar });
    const d = r.divisional;
    assert.ok(r.eventRadar);
    assert.equal(r.overallScore, Math.round((d.d9MarriageDelivery.score * 30 + r.knRaoTiming!.timingScore * 30 +
      r.kp!.score * 20 + d.d9ContinuityCare.score * 15 + d.d7ChildrenAwareness.score * 5) / 100));
    assert.equal(r.overallScore, buildMarriageIntelligenceV2({ divs, knRaoTiming, kp }).overallScore);
    const partial = buildMarriageIntelligenceV2({ divs: [d9, { ...d9, key: "D5", planets: [] }],
      kp: { ...kp, significators: [] }, knRaoTiming: {}, radar });
    assert.deepEqual(partial.shodashvargaWisdom.map(v => v.key), ["D9"]);
    assert.equal(partial.overallScore, Math.round((d.d9MarriageDelivery.score * 30 + d.d9ContinuityCare.score * 15) / 45));
    assert.equal(buildMarriageIntelligenceV2({ radar }).overallScoreAvailable, false);
  });
});

// Synthetic isolates of the review's rule descriptions, not reconstructed charts.
it("Case 12 · Chara AD can reach either seventh lord's placement alone", () => {
  for (const input of [
    { d1SeventhLord: "Sun", natalPlanets: { Sun: natal(5) } },
    { d9SeventhLord: "Sun", d9Planets: { Sun: natal(5) } },
  ]) {
    assert.equal(evaluate({ ...input, charaAntardashaSign: "Leo" }).parameters.P2_chara_antardasha.fulfilled, true);
  }
});

it("Case 13 · adjacent and future visits never confirm P8, earlier exact visits stay separate", () => {
  const input = { transitLagnaLord: pos("Virgo", 6), transitSeventhLord: pos("Pisces", 12) };
  for (const daysBefore of [-1, 0, 1, 60, 61]) {
    const p = evaluate({ ...input, recentTransits: [{ daysBefore, transitLagnaLord: pos("Libra", 7),
      transitSeventhLord: pos("Aries", 1) }] }).parameters.P8_ll_near_7h;
    assert.equal(p.fulfilled, false);
    assert.equal(p.priorHitDaysBefore, [1, 60].includes(daysBefore) ? daysBefore : undefined);
  }
});

it("prior Jupiter and lord contacts use inclusive limits and leave the selected score intact", () => {
  const input = { gender: "male", natalVenusSign: "Aries", vivahSahamSign: "Aries",
    d1LagnaLord: "Mars", d1SeventhLord: "Venus", transitJupiter: pos("Taurus", 2),
    transitLagnaLord: pos("Aries", 1), transitSeventhLord: pos("Taurus", 2) } satisfies MarriageTimingInput;
  for (const daysBefore of [180,181,365,366]) {
    const result = evaluate({ ...input, recentTransits: [{ daysBefore, transitJupiter: pos("Aries", 1),
      transitLagnaLord: pos("Aries", 1), transitSeventhLord: pos("Aries", 1) }] });
    assert.equal(result.timingScore, evaluate(input).timingScore);
    for (const [id, limit] of Object.entries({ P3_vivah_saham:365, P5_piya_milan:180, P6_jupiter_karaka:180 })) {
      assert.equal(result.parameters[id].priorHitDaysBefore, daysBefore <= limit ? daysBefore : undefined);
    }
  }
});

it("O3 supports PD lordship or a special aspect without stacking points", () => {
  for (const lord of ["Sun", "Jupiter"]) {
    const result = evaluate({ d9LagnaSign: "Aries", pratyantardasha: { lord, start:"", end:"", d9House:1 } });
    assert.equal(observation(result, "O3_d9_511").points, 1);
  }
});
