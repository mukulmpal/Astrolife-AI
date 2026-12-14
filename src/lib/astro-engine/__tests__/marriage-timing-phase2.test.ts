import { it } from "node:test";
import assert from "node:assert/strict";
import { calculateDivisional } from "../divisional";
import { buildMarriageIntelligenceV2 } from "../marriage-intelligence-v2";
import { calculateChart } from "../calculations";
import { analyzeMarriageTimingKNRao as evaluate } from "../marriage-timing-kn-rao";
import { createMarriageTimingBuilder, resolveMarriageDashas, scanMarriageWindows } from "../marriage-window-scanner";

const chart = calculateChart("Test", "1995-09-02", "12:00", "Delhi", 28.61, 77.21, 5.5);
const at = new Date("2027-01-15T06:30:00Z");
const pair = {
  currentMahadasha: "Venus", currentAntardasha: "Mercury",
  d9MahadashaLordHouse: 6, d9AntardashaLordHouse: 5,
};

it("resolves birth balance and half-open PD, AD and MD boundaries", () => {
  const first = chart.dashas[0];
  const birth = new Date(first.start);
  const pd = resolveMarriageDashas(chart, birth).pratyantardasha!;
  assert.equal(pd.start, birth.toISOString());
  assert.equal(resolveMarriageDashas(chart, new Date(birth.getTime() - 1)).pratyantardasha, undefined);
  const end = Date.parse(pd.end);
  assert.equal(resolveMarriageDashas(chart, new Date(end - 1)).pratyantardasha?.lord, pd.lord);
  assert.equal(resolveMarriageDashas(chart, new Date(end)).pratyantardasha?.start, pd.end);
  const adEnd = chart.antardasha[0].end;
  const before = resolveMarriageDashas(chart, new Date(adEnd.getTime() - 1));
  const after = resolveMarriageDashas(chart, adEnd);
  assert.notEqual(before.antardasha, after.antardasha);
  assert.equal(after.pratyantardasha?.start, adEnd.toISOString());
  assert.equal(resolveMarriageDashas(chart, first.end).mahadasha, chart.dashas[1].planet);
  assert.equal(resolveMarriageDashas({ ...chart, dashas: [first, first] }, birth).pratyantardasha, undefined);
});

it("P1 keeps legacy H5 support with its own lord and avoids reusing it for O3", () => {
  assert.equal(evaluate(pair).parameters.P1_vimshottari.status, "partial");
  const hit = evaluate({ ...pair, d9MahadashaLordHouse: 5, d9AntardashaLordHouse: 6 });
  assert.equal(hit.parameters.P1_vimshottari.status, "fulfilled");
  assert.equal(hit.bonusLayers.find(l => l.id === "O3_d9_511")?.points, 0);
});

it("PD provides independent support without inflating the score", () => {
  const pd = { lord: "Jupiter", d9House: 7, start: at.toISOString(), end: "2027-02-01T00:00:00Z" };
  const r = evaluate({ ...pair, pratyantardasha: pd });
  assert.equal(r.pdSupport, true);
  assert.equal(r.adjustedScore, evaluate(pair).adjustedScore);
  assert.equal(evaluate({ ...pair, pratyantardasha: { ...pd, lord: "Venus" } }).pdSupport, false);
});

it("P2 groups co-located DK, A7 and UL by sign", () => {
  const p = evaluate({ charaAntardashaSign: "Aries", darakarakaSign: "Leo",
    daraPadaSign: "Leo", upapadaSign: "Leo" }).parameters.P2_chara_antardasha;
  assert.equal(p.fulfilled, true);
  assert.equal(p.evidence.length, 1);
  assert.match(p.evidence[0], /Darakaraka.*A7.*UL/);
});

it("double transit allows separate targets and reports shared houses", () => {
  const split = { transitJupiter: { sign: "Leo", house: 5 }, transitSaturn: { sign: "Virgo", house: 6 } };
  // Jupiter H5 reaches H1. Saturn H6 reaches H6, H8, H12 and H3.
  const withLord = { ...split, d1SeventhLord: "Venus",
    natalPlanets: { Venus: { house: 8, sign: "Scorpio", nakshatraLord: "Mercury" } } };
  assert.equal(evaluate(split).parameters.P4_double_transit.status, "partial");
  assert.equal(evaluate(withLord).parameters.P4_double_transit.status, "fulfilled");
  const common = evaluate({ ...withLord, transitJupiter: { sign: "Cancer", house: 4 } });
  assert.equal(common.parameters.P4_double_transit.status, "fulfilled");
  assert.match(common.parameters.P4_double_transit.evidence[0], /H8/);
});

it("a lone house visit activates P8 without duplicating P5", () => {
  const r = evaluate({ transitLagnaLord: { sign: "Libra", house: 7 }, transitSeventhLord: { sign: "Virgo", house: 6 } });
  assert.equal(r.parameters.P8_ll_near_7h.fulfilled, true);
  assert.equal(r.parameters.P5_piya_milan.fulfilled, false);
});

it("Punarbu evidence survives serialization and remains separate from monthly scores", () => {
  const input = createMarriageTimingBuilder(chart, "female")(at);
  const result = evaluate(JSON.parse(JSON.stringify(input)));
  assert.ok(input.delay);
  assert.deepEqual(result.backendJson.delay, input.delay);
  assert.match(result.pdfSection.narrative, /Punarbu/);
  assert.equal(result.timingScore, evaluate({ ...input, delay: undefined }).timingScore);
  const scan = scanMarriageWindows(chart, "female", at);
  assert.deepEqual(scan.windows[0].pratyantardasha,
    createMarriageTimingBuilder(chart, "female")(new Date(scan.windows[0].sampledAt)).pratyantardasha);
  assert.ok(scan.windows.every(w => w.pratyantardasha));
});

it("uses real D1/D9 indicators and excludes omitted D7 placeholder scores", () => {
  const knRaoTiming = createMarriageTimingBuilder(chart, "female")(at);
  const divs = calculateDivisional(chart.planets, chart.lagnaNum, chart.lagnaLon)
    .filter(d => ["D1", "D9"].includes(d.key) && d.planets.length >= 9);
  assert.equal(divs.length, 2);
  const timingOnly = buildMarriageIntelligenceV2({ knRaoTiming });
  assert.equal(timingOnly.overallScore, timingOnly.knRaoTiming?.timingScore);
  const r = buildMarriageIntelligenceV2({ knRaoTiming, divs });
  assert.equal(r.overallScore, Math.round((30 * r.knRaoTiming!.timingScore +
    30 * r.divisional.d9MarriageDelivery.score + 15 * r.divisional.d9ContinuityCare.score) / 75));
  for (const d of divs) assert.ok(r.shodashvargaWisdom.find(layer => layer.key === d.key)?.indicators.length);
});
