import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateChart, RASHIS } from "../calculations";
import { doesSignAspect } from "../jaimini";
import { calculateMilan, getMilanMoon } from "../kundali-milan";
import { navamshaIndex } from "../marriage-inputs";
import { analyzeMarriageTimingKNRao as evaluate } from "../marriage-timing-kn-rao";
import { createMarriageTimingBuilder, scanMarriageWindows } from "../marriage-window-scanner";
import {
  detectPunarbuYoga, evaluateMarriageIntelligence, evaluateSeventhHouseOccupantsNL,
} from "../marriage-intelligence";
import { generateMasterMarriageReport } from "../master-marriage-report";

const chart = calculateChart("A", "1995-09-02", "12:00", "Delhi", 28.61, 77.21, 5.5);
const instant = new Date("2027-01-15T06:30:00Z");
const build = createMarriageTimingBuilder(chart, "female");

describe("Marriage timing foundation", () => {
  it("uses the Jaimini engine for all rashi pairs alongside conjunction and opposition", () => {
    RASHIS.forEach((a, i) => RASHIS.forEach((b, j) => {
      const result = evaluate({ charaAntardashaSign: a, darakarakaSign: b });
      assert.equal(result.parameters.P2_chara_antardasha.fulfilled,
        i === j || Math.abs(i - j) === 6 || doesSignAspect(i, j), a + " / " + b);
    }));
    assert.equal(evaluate({ charaDashaSign: "Aries", darakarakaSign: "Aries" })
      .parameters.P2_chara_antardasha.status, "unavailable");
  });

  it("does not invent evidence from empty lord names or H1 placeholders", () => {
    const empty = { sign: "", house: 1 };
    const r = evaluate({ transitLagnaLord: empty, transitSeventhLord: empty });
    assert.equal(r.adjustedScore, 0);
    assert.ok(Object.values(r.parameters).every(p => !p.isActive && p.status === "unavailable"));
    assert.deepEqual(r.backendJson.missingInputs, r.missingInputs);
    assert.equal(evaluate({ transitSaturn: { sign: "Leo", house: 13 },
      transitJupiter: { sign: "Leo", house: 1 } }).parameters.P4_double_transit.status, "unavailable");
  });

  it("counts both zones and requires all nine transit houses", () => {
    const houses = { Sun: 1, Moon: 6, Mars: 7, Mercury: 8, Jupiter: 7, Saturn: 4, Venus: 5, Rahu: 3, Ketu: 9 };
    const status = (transitPlanetHouses: Record<string, number>) =>
      evaluate({ transitPlanetHouses }).parameters.P7_sun_cluster.status;
    assert.equal(status(houses), "fulfilled");
    assert.equal(status({ ...houses, Sun: 7 }), "fulfilled");
    assert.equal(status({ ...houses, Moon: 3, Mars: 4 }), "partial");
    assert.equal(status({ Sun: 1, Mars: 2, Jupiter: 12, Venus: 1 }), "unavailable");
  });

  it("uses chart gender, explicit override and an explicit opt-out", () => {
    const female = { ...chart, gender: "Female" };
    const get = (gender?: "male" | "female" | null) =>
      evaluate(createMarriageTimingBuilder(female, gender)(instant)).parameters.P6_jupiter_karaka;
    assert.deepEqual(get(), get("female"));
    assert.match(get().evidence.join(" "), /Mars/);
    assert.match(get("male").evidence.join(" "), /Venus/);
    assert.notEqual(get().fulfilled, get("male").fulfilled);
    assert.equal(get(null).status, "unavailable");
    assert.equal(evaluate(createMarriageTimingBuilder(chart)(instant)).parameters.P6_jupiter_karaka.status, "unavailable");
  });

  it("never uses an absent Saham longitude as zero, but accepts exactly zero", () => {
    const input = build(instant);
    const ll = input.d1LagnaLord!, sl = input.d1SeventhLord!;
    const apply = (lon: number) => createMarriageTimingBuilder({ ...chart, planets: {
      ...chart.planets, [ll]: { ...chart.planets[ll], lon }, [sl]: { ...chart.planets[sl], lon: 0 },
    }})(instant);
    assert.equal(apply(0).vivahSahamSign, "Aries");
    assert.equal(apply(NaN).vivahSahamSign, undefined);
    assert.equal(evaluate(apply(NaN)).parameters.P3_vivah_saham.status, "unavailable");
  });

  it("agrees across current input, API serialization, PDF and monthly scoring", () => {
    const result = scanMarriageWindows({ ...chart, gender: "female" }, undefined, instant);
    assert.equal(result.windows.length, 9);
    assert.equal(result.windows.filter(w => w.isBest).length, 1);
    for (const w of result.windows) {
      const direct = evaluate(JSON.parse(JSON.stringify(build(new Date(w.sampledAt)))));
      assert.equal(w.score, direct.backendJson.timingScore);
      assert.equal(w.adjustedScore, direct.adjustedScore);
      assert.equal(w.activeParameterCount, w.parameters.filter(p => p.fulfilled).length);
      assert.equal(w.activeParameterCount, direct.activeParameterCount);
      assert.equal(w.score, Math.round(w.activeParameterCount * 100 / 8));
      assert.equal(w.partialParameterCount, w.parameters.filter(p => p.status === "partial").length);
      assert.deepEqual(w.parameters.map(p => p.status), direct.pdfSection.parameters.map(p => p.status));
      assert.deepEqual(w.activeParams, w.parameters.filter(p => p.fulfilled).map(p => p.name));
    }
  });

  it("recomputes stale D9 placements and skips a missing dasha longitude", () => {
    const name = build(instant).currentMahadasha!;
    const planet = chart.planets[name];
    const run = (lon: number) => createMarriageTimingBuilder({
      ...chart, planets: { ...chart.planets, [name]: { ...planet, lon, navamsha: "Invalid" } },
    })(instant);
    assert.equal(run(planet.lon).d9MahadashaLordHouse, build(instant).d9MahadashaLordHouse);
    assert.equal(evaluate(run(NaN)).parameters.P1_vimshottari.status, "unavailable");
  });

  it("keeps monthly samples in the chart zone and never ranks a past snapshot", () => {
    const late = scanMarriageWindows(chart, "female", new Date("2027-01-21T08:00:00Z"));
    assert.equal(late.startDate, "2027-01-21");
    assert.ok(late.bestWindow && late.bestWindow.date >= "2027-01-21");
    const next = scanMarriageWindows(chart, "female", new Date("2026-12-31T20:00:00Z"));
    assert.equal(next.startDate, "2027-01-01");
    assert.match(next.windows[0].date, /^2027-01-/);
    const missing = scanMarriageWindows({ ...chart, dashas: [] }, "female", instant);
    assert.equal(missing.bestWindow, null);
    assert.ok(missing.windows.every(w => !w.isBest && !w.canRank));
  });

  it("keeps D9 boundaries consistent across all 108 padas and rejects missing Lagna", () => {
    for (let i = 0; i < 108; i++) {
      const lon = i * 360 / 108;
      assert.equal(navamshaIndex(lon), i % 12);
      assert.equal(getMilanMoon(lon)?.nakIdx, Math.floor(i / 4));
      assert.equal(getMilanMoon(lon)?.rashiIdx, Math.floor(i / 9));
      assert.equal(getMilanMoon(lon)?.pada, i % 4 + 1);
    }
    assert.throws(() => navamshaIndex(NaN), RangeError);
    assert.throws(() => createMarriageTimingBuilder({ ...chart, lagnaLon: NaN }), RangeError);
    assert.throws(() => evaluateMarriageIntelligence({ ...chart, lagnaLon: NaN }), RangeError);
  });

  it("keeps each whole-sign occupant's own star lord and counts opposition once", () => {
    const planets = structuredClone(chart.planets);
    for (const p of Object.values(planets)) p.house = 3;
    planets.Moon.house = planets.Mars.house = 7;
    planets.Moon.nakshatraLord = "Mercury";
    planets.Mars.nakshatraLord = "Venus";
    planets.Saturn.house = 1;
    const testChart = { ...chart, planets };
    const result = evaluateSeventhHouseOccupantsNL(testChart);
    assert.equal(result.occupants.length, 2);
    assert.match(result.synthesisHinglish, /Mercury/);
    assert.match(result.synthesisHinglish, /Venus/);
    assert.equal(detectPunarbuYoga(testChart).conditions.filter(c => /opposition|special 7th/.test(c)).length, 1);
  });

  it("rejects invalid Milan indices while preserving all valid boundaries", () => {
    for (const value of [-1, NaN, Infinity, 0.5, 27]) {
      assert.throws(() => calculateMilan("A", value, 0, "B", 0, 0), RangeError);
      assert.throws(() => calculateMilan("A", 0, 0, "B", 0, value), RangeError);
    }
    assert.throws(() => calculateMilan("A", 0, 12, "B", 0, 0), RangeError);
    assert.equal(getMilanMoon(undefined), null);
    assert.equal(calculateMilan("A", 0, 0, "B", 26, 11).koots.length, 8);
  });

  it("keeps raw Milan and master report totals in sync", () => {
    const b = calculateChart("B", "1990-01-01", "12:00", "Delhi", 28.61, 77.21, 5.5);
    const aMoon = getMilanMoon(chart.planets.Moon.lon)!;
    const bMoon = getMilanMoon(b.planets.Moon.lon)!;
    const raw = calculateMilan("A", aMoon.nakIdx, aMoon.rashiIdx, "B", bMoon.nakIdx, bMoon.rashiIdx);
    const report = generateMasterMarriageReport({ ...chart, gender: "female" }, b);
    assert.equal(report.couple.partner1.gender, "female");
    assert.equal(report.couple.partner2.gender, undefined);
    assert.equal(report.ashtakoot.totalScore, raw.totalScore);
    assert.ok(report.ashtakoot.effectiveScore >= raw.totalScore && report.ashtakoot.effectiveScore <= 36);
    assert.equal(evaluateMarriageIntelligence(b).marriageDirection.primaryDirection, "Unavailable");
  });
});
