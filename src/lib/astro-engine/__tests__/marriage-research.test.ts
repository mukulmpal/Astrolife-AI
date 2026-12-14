import assert from "node:assert/strict";
import { it } from "node:test";
import { marriageIssues, researchRating, reliableBirth, sourceGender } from "../../astro-bank-quality.mjs";
import { marriageFromStatement, mergeEvents } from "../../../../scripts/marriage-events.mjs";
import { calculateChart } from "../calculations";
import { compareMarriageContacts } from "../marriage-research";
import { createMarriageTimingBuilder, vivahSahamSignFor } from "../marriage-window-scanner";
import { analyzeMarriageTimingKNRao } from "../marriage-timing-kn-rao";

const birth = {
  birthDate: "1953-06-24", birthTime: "04:20:00", latitude: 28.41, longitude: 77.85,
  tz: 5.5, gender: "female", roddenRating: "AA", sourceCitation: "https://www.astro.com/astro-databank/example",
};
const statement = {
  spouseStart: { value: "1980-01-01T00:00:00Z" }, spousePrecision: { value: "11" },
  spouseCalendar: { value: "http://www.wikidata.org/entity/Q1985727" },
  spouseStmt: { value: "http://www.wikidata.org/entity/statement/example" },
};

it("requires Gregorian day precision even when an event looks like a complete date", () => {
  const event = marriageFromStatement(statement)!;
  assert.deepEqual(marriageIssues(birth, event), []);
  for (const value of ["9", "10", ""]) {
    assert.equal(marriageFromStatement({ ...statement, spousePrecision: { value } }), null);
  }
  assert.equal(marriageFromStatement({ ...statement, spouseCalendar: undefined }), null);
  assert.equal(marriageFromStatement({ ...statement, spouseStart: { value: "1981-02-29" } }), null);
  assert.deepEqual(marriageIssues(birth, { ...event, datePrecision: undefined }), ["event"]);
  assert.deepEqual(marriageIssues(birth, { ...event, date: birth.birthDate }), ["event"]);
  assert.deepEqual(marriageIssues({ ...birth, gender: undefined }, event), ["gender"]);
});

it("refreshing a matching event retains existing labels and other events", () => {
  const event = marriageFromStatement(statement)!;
  const old = { type: "marriage", label: "Original", date: event.date };
  const other = { type: "award", date: "1999-05-03", label: "Other" };
  const merged = mergeEvents([other, old], [event]);
  assert.deepEqual(merged, [{ ...event, label: old.label }, other]);
  assert.deepEqual(mergeEvents(merged, [event]), merged);
});

it("suppresses bulk ratings and checks time, offset, gender and coordinate quality", () => {
  const bulk = { ...birth, sourceCitation: "https://huggingface.co/datasets/vedastro-org/test" };
  assert.equal(researchRating(bulk), "Unverified");
  assert.equal(bulk.roddenRating, "AA");
  for (const patch of [bulk, { birthTime: "24:00" }, { birthTime: "12:00" }, { tz: null },
    { tzEstimated: true }, { latitude: NaN }, { longitude: 181 }, { sourceCitation: "" }]) {
    assert.equal(reliableBirth({ ...birth, ...patch }), false);
  }
  assert.equal(reliableBirth({ ...birth, birthTime: "12:00", birthTimeConfirmed: true }), true);
  assert.equal(sourceGender(" F "), "female");
  assert.equal(sourceGender("Unknown"), undefined);
});

it("P3 wraps the two lords' longitudes and preserves a valid zero", () => {
  assert.equal(vivahSahamSignFor(0, 0), "Aries");
  assert.equal(vivahSahamSignFor(330, 60), "Taurus");
  assert.equal(vivahSahamSignFor(90, 0), "Cancer");
  for (const bad of [NaN, Infinity, undefined]) assert.equal(vivahSahamSignFor(bad, 0), undefined);
});

it("keeps P5 and P8 prior contacts distinct from the selected date across leap day", () => {
  const times: string[] = [];
  const report = compareMarriageContacts(at => {
    times.push(at.toISOString());
    return { d1LagnaLord: "Moon", d1SeventhLord: "Saturn",
      transitLagnaLord: { sign: "Libra", house: 7 }, transitSeventhLord: { sign: "Aries", house: 1 } };
  }, "2024-03-01", 5.5, 1);
  assert.deepEqual(times, ["2024-03-01T06:30:00.000Z", "2024-02-29T06:30:00.000Z"]);
  assert.equal(report.preceding[0].date, "2024-02-29");
  assert.equal(report.selected.contacts[0].status, "unavailable");
  assert.throws(() => compareMarriageContacts(() => ({}), "2023-02-29", 0, 1), RangeError);
  assert.throws(() => compareMarriageContacts(() => ({}), "2024-02-29", 0, 31), RangeError);
});

it("case 52 reproduces Cancer Saham and earlier contacts without changing the wedding-day score", () => {
  const chart = calculateChart("Case 52", birth.birthDate, "04:20", "Bulandshahr", birth.latitude, birth.longitude, 5.5);
  const build = createMarriageTimingBuilder(chart, null);
  const evaluate = () => analyzeMarriageTimingKNRao(build(new Date("1979-12-09T06:30:00Z")));
  const before = evaluate();
  const report = compareMarriageContacts(build, "1979-12-09", 5.5, 17);
  assert.equal(report.selected.saham, "Cancer");
  assert.equal(report.selected.contacts[1].status, "not_met");
  assert.equal(report.selected.contacts[2].status, "partial");
  assert.equal(report.preceding.find(day => day.contacts[1].status === "fulfilled")?.date, "1979-11-24");
  assert.equal(report.preceding.find(day => day.contacts[2].status === "fulfilled")?.date, "1979-11-23");
  assert.equal(evaluate().timingScore, before.timingScore);
});
