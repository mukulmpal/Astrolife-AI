import assert from "node:assert/strict";
import { it } from "node:test";
import { calculateChart, computePlanets, getJD, RASHIS } from "../calculations";
import { analyzeMarriageTimingKNRao } from "../marriage-timing-kn-rao";
import {
  createMarriageTimingBuilder, formatMarriageRange, resolveMarriageDashas,
  scanMarriageWindows, scanMarriageWindowsAsync,
} from "../marriage-window-scanner";

const chart = calculateChart("A", "1995-09-02", "12:00", "Delhi", 28.61, 77.21, 5.5);
const at = new Date("2027-01-15T06:30:00Z");
const build = createMarriageTimingBuilder(chart, "female");
const scan = scanMarriageWindows(chart, "female", at);
const day = 86400000;

it("matches the full chart ephemeris, including retrograde and natal-relative houses", () => {
  for (const date of ["2027-01-25", "2027-05-01", "2027-09-30"]) {
    const full = calculateChart("Transit", date, "12:00", "Delhi", chart.lat, chart.lon, chart.tz);
    const input = build(new Date(date + "T06:30:00Z"));
    for (const name of ["Saturn", "Jupiter"] as const) {
      const planet = full.planets[name];
      const transit = name === "Saturn" ? input.transitSaturn : input.transitJupiter;
      assert.equal(transit?.sign, planet.sign);
      assert.equal(transit?.lon, planet.lon);
      assert.equal(transit?.retrograde, planet.retrograde);
      assert.equal(transit?.house, (Math.floor(planet.lon / 30) - chart.lagnaNum + 12) % 12 + 1);
    }
  }
});

it("covers every eligible day exactly once and preserves short windows between midpoints", () => {
  assert.equal(scan.startDate, "2027-01-15");
  assert.equal(scan.endDate, "2027-09-30");
  assert.equal(scan.daysScanned, 259);
  assert.equal(scan.daysRanked, scan.daysScanned);
  assert.ok(scan.ranges.some(r => r.start > "2027-01-15" && r.end < "2027-02-15"));
  let instant = +at, total = 0, low = Infinity;
  const monthly = Array<number>(9).fill(-1);
  for (const range of scan.ranges) {
    assert.equal(new Date(instant).toISOString().slice(0, 10), range.start);
    assert.ok(range.start <= range.peak.date && range.peak.date <= range.end);
    let bestAdjusted = -1;
    while (instant <= Date.parse(range.end + "T06:30:00Z")) {
      const time = new Date(instant);
      const result = analyzeMarriageTimingKNRao(build(time));
      const fulfilled = Object.values(result.parameters).filter(p => p.fulfilled).map(p => p.name);
      assert.deepEqual(range.peak.activeParams, fulfilled);
      assert.equal(range.peak.score, result.timingScore);
      bestAdjusted = Math.max(bestAdjusted, result.adjustedScore);
      monthly[time.getUTCMonth()] = Math.max(monthly[time.getUTCMonth()], result.timingScore);
      total += result.timingScore;
      low = Math.min(low, result.timingScore);
      instant += day;
    }
    assert.equal(range.peak.adjustedScore, bestAdjusted);
  }
  assert.equal(instant, +at + scan.daysRanked * day);
  assert.deepEqual(scan.windows.map(w => w.score), monthly);
  assert.equal(scan.peakScore, Math.max(...monthly));
  assert.equal(scan.averageScore, Math.round(total / scan.daysRanked));
  assert.equal(scan.lowestScore, low);
  assert.equal(scan.bestRange?.peak, scan.bestWindow);
  assert.ok(scan.bestRange && scan.dailyDiagnostic.includes(formatMarriageRange(scan.bestRange)));
  assert.equal(scan.strongestMonth, scan.monthly.ranked[0]?.month ?? "");
  assert.ok(scan.overallOutlook.includes(scan.strongestMonth || "No qualifying full month"));
});

it("dates sign and dasha changes on the local day of the change, including afternoon crossings", () => {
  const dates = scan.transitions.map(t => t.date);
  assert.deepEqual(dates, [...dates].sort());
  const kinds = new Set(scan.transitions.map(t => t.kind));
  for (const kind of ["Venus", "Mars", "Saturn", "Jupiter", "Pratyantardasha"] as const) assert.ok(kinds.has(kind));
  let afternoon = false;
  for (const event of scan.transitions) {
    const value = (time: string) => {
      const jd = getJD(event.date, time, chart.tz);
      const periods = resolveMarriageDashas(chart, new Date(event.date + "T" + time + "+05:30"));
      switch (event.kind) {
        case "Mahadasha": return periods.mahadasha;
        case "Antardasha": return periods.antardasha;
        case "Pratyantardasha": return periods.pratyantardasha?.lord;
        default: return RASHIS[Math.floor(computePlanets(jd)[event.kind] / 30)];
      }
    };
    assert.equal(value("00:00:00"), event.from);
    assert.equal(value("23:59:59"), event.to);
    if (value("12:00:00") === event.from) afternoon = true;
  }
  assert.ok(afternoon);
});

it("includes leap day and never backdates a late first sample across a UTC year boundary", () => {
  const asOf = new Date("2028-01-01T03:15:00Z");
  const result = scanMarriageWindows({ ...chart, tz: -5 }, "female", asOf);
  assert.equal(result.startDate, "2027-12-31");
  assert.equal(result.endDate, "2028-08-31");
  assert.equal(result.daysScanned, 245);
  assert.equal(result.windows[0].sampledAt, asOf.toISOString());
  assert.ok(result.windows.slice(1).every(w => w.sampledAt.endsWith("T17:00:00.000Z")));
  assert.throws(() => scanMarriageWindows({ ...chart, tz: NaN }), RangeError);
});

it("omits unrankable days and reports no fictitious dasha shifts", () => {
  const missing = scanMarriageWindows({ ...chart, dashas: [] }, "female", at);
  assert.equal(missing.daysRanked, 0);
  assert.deepEqual(missing.ranges, []);
  assert.equal(missing.bestRange, null);
  assert.ok(!missing.transitions.some(t => t.kind.endsWith("dasha")));
});

it("gives the dashboard identical results and stops cancelled scans", async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(scanMarriageWindowsAsync(chart, "female", at, controller.signal), { name: "AbortError" });
  assert.deepEqual(await scanMarriageWindowsAsync(chart, "female", at), scan);
});

it("assigns a midnight MD change to the new date and breaks ranges across an ambiguous day", () => {
  const change = new Date("2027-02-01T00:00:00+05:30");
  const periods = [
    { planet: "Sun", start: new Date(+change - 6 * 365.25 * day), end: change, yrs: 6 },
    { planet: "Moon", start: change, end: new Date(+change + 10 * 365.25 * day), yrs: 10 },
    { planet: "Mars", start: new Date(+change + 4 * day), end: new Date(+change + 5 * day), yrs: 7 },
  ];
  const result = scanMarriageWindows({ ...chart, dashas: periods }, "female", at);
  assert.deepEqual(result.transitions.filter(t => t.kind === "Mahadasha"),
    [{ kind: "Mahadasha", date: "2027-02-01", from: "Sun", to: "Moon" }]);
  assert.equal(result.daysRanked, result.daysScanned - 1);
  assert.ok(result.ranges.some(r => r.end === "2027-02-04"));
  assert.ok(result.ranges.some(r => r.start === "2027-02-06"));
});
