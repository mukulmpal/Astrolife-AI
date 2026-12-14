import { it } from "node:test";
import assert from "node:assert/strict";
import { calculateChart } from "../calculations";
import { analyzeMarriageTimingKNRao as evaluate } from "../marriage-timing-kn-rao";
import { buildTimingEvidence, priorContacts, timingLocalDate, weddingNoon } from "../marriage-evidence";
import { createMarriageTimingBuilder } from "../marriage-window-scanner";
import { generateMasterMarriageReport } from "../master-marriage-report";

const direct = { transitLagnaLord: { sign: "Libra", house: 7 }, transitSeventhLord: { sign: "Aries", house: 1 } };
const adjacent = { transitLagnaLord: { sign: "Virgo", house: 6 }, transitSeventhLord: { sign: "Taurus", house: 2 } };
const missed = { transitLagnaLord: { sign: "Leo", house: 5 }, transitSeventhLord: { sign: "Gemini", house: 3 } };

it("isolates all three history windows and keeps earlier hits out of the selected score", () => {
  const at = weddingNoon("2024-03-01", 5.5);
  const current = evaluate(adjacent);
  const before = structuredClone(current);
  let samples = 0;
  const data = buildTimingEvidence(day => {
    samples++;
    const delta = (+at - +day) / 86400000;
    if (delta === 2) return {};
    if (delta === 3) return adjacent;
    return [1, 7, 8, 15, 16, 30].includes(delta) ? direct : missed;
  }, current.parameters, at, 5.5);
  const p8 = data.rules.find(r => r.id === "P8_ll_near_7h")!;
  assert.equal(p8.status, "partial");
  assert.match(p8.evidence.join(" "), /adjacent/);
  assert.deepEqual(priorContacts(p8, 7), {
    fulfilled: ["2024-02-29", "2024-02-23"], partial: ["2024-02-27"], unavailable: ["2024-02-28"],
  });
  assert.deepEqual(priorContacts(p8, 15).fulfilled, ["2024-02-29", "2024-02-23", "2024-02-22", "2024-02-15"]);
  assert.deepEqual(priorContacts(p8, 30).fulfilled.slice(4), ["2024-02-14", "2024-01-31"]);
  assert.equal(samples, 30);
  assert.equal(data.rules.length, 8);
  assert.deepEqual(current, before);
});

it("preserves live time, samples earlier days at chart noon and handles date-line offsets", () => {
  const at = new Date("2026-12-31T10:30:00Z");
  const prior: string[] = [];
  const data = buildTimingEvidence(date => {
    prior.push(date.toISOString());
    return {};
  }, evaluate(direct).parameters, at, 14);
  assert.equal(data.date, "2027-01-01");
  assert.equal(data.time, "00:30");
  assert.equal(prior[0], "2026-12-30T22:00:00.000Z");
  assert.equal(data.rules[7].status, "fulfilled");
  assert.equal(priorContacts(data.rules[7], 30).unavailable.length, 30);
  assert.equal(priorContacts(data.rules[7], 30).fulfilled.length, 0);
  assert.equal(timingLocalDate(at, -12), "2026-12-30");
  assert.equal(weddingNoon("2026-12-31", -12).toISOString(), "2027-01-01T00:00:00.000Z");
  assert.throws(() => weddingNoon("2026-02-29", 5.5), RangeError);
  assert.throws(() => weddingNoon("2026-12-31", NaN), RangeError);
});

it("uses local noon on the same date for both partners, preserving their independent placements and P6 settings", () => {
  const a = calculateChart("A", "1995-09-02", "12:00", "Delhi", 28.61, 77.21, 5.5);
  const b = calculateChart("B", "1990-01-01", "09:00", "Los Angeles", 34.05, -118.24, -8);
  const targetWeddingDate = "2027-01-15";
  const { partnerEvidence } = generateMasterMarriageReport(a, b, {
    targetWeddingDate, partner1Gender: "male", partner2Gender: "female",
  }).timingAndMuhurat;

  assert.equal(partnerEvidence.length, 2);
  for (const [i, chart] of [a,b].entries()) {
    const at = weddingNoon(targetWeddingDate, chart.tz);
    const data = partnerEvidence[i];
    const build = createMarriageTimingBuilder(chart, i === 0 ? "male" : "female");
    const selected = evaluate(build(at));
    const previous = evaluate(build(new Date(+at - 86400000)));
    assert.equal(data.date, targetWeddingDate);
    assert.equal(data.offsetHours, chart.tz);
    assert.equal(data.rules.filter(r => r.status === "fulfilled").length, selected.activeParameterCount);
    for (const rule of data.rules) {
      assert.equal(rule.status, selected.parameters[rule.id].status);
      assert.deepEqual(rule.evidence, selected.parameters[rule.id].evidence);
      assert.deepEqual(rule.history[0], { date: "2027-01-14", status: previous.parameters[rule.id].status });
    }
  }
});
