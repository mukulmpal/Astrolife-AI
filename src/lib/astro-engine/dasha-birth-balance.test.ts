import assert from "node:assert/strict";
import test from "node:test";
import { buildAntarDasha, buildDashaSeq, getMahadashaFullStart } from "./calculations";
import { getCurrentDashaHierarchy5Levels, getMahadashas, getAntardashas, getNakshatraFromLongitude } from "./dasha";

const year = 365.25 * 86400000;
const birth = new Date("2000-01-01T00:00:00Z");

test("halfway through Ashwini starts in Ketu-Rahu with the proper remaining time", () => {
  const nak = getNakshatraFromLongitude(360 / 27 / 2);
  const md = getMahadashas(birth, nak)[0];
  const children = getAntardashas(md, birth.getTime());
  assert.equal(children[0].lord, "Rahu");
  assert.equal(children[0].startDate.getTime(), birth.getTime());
  assert.ok(Math.abs(children[0].endDate.getTime() - (birth.getTime() + 7 * (68 / 120 - 0.5) * year)) <= 2);
  assert.equal(children.at(-1)?.endDate.getTime(), md.endDate.getTime());

  const active = getCurrentDashaHierarchy5Levels(birth, nak, birth);
  assert.equal(active.antardasha.lord, "Rahu");
  // Ketu-Rahu began after 50/120 of Ketu. Birth is 5/9 through
  // that subperiod, after Rahu, Jupiter and Saturn but before Mercury ends.
  assert.equal(active.pratyantardasha.lord, "Mercury");
  for (const period of Object.values(active)) {
    assert.equal(period.startDate.getTime(), birth.getTime());
    assert.ok(period.endDate.getTime() > birth.getTime());
  }
});

test("zero elapsed leaves all nine children, nearly complete keeps the remaining child", () => {
  for (const [lon, first, count] of [[0, "Ketu", 9], [360 / 27 * 0.999, "Mercury", 1]] as const) {
    const children = getAntardashas(getMahadashas(birth, getNakshatraFromLongitude(lon))[0]);
    assert.equal(children[0].lord, first);
    assert.equal(children.length, count);
    assert.equal(children[0].startDate.getTime(), birth.getTime());
  }
});

test("chart timeline and older serialized entries preserve the same birth Antardasha", () => {
  const md = buildDashaSeq(360 / 27 / 2, "2000-01-01", "00:00", 0)[0];
  const restored = { ...md, start: new Date(md.start), end: new Date(md.end), fullStartMs: undefined };
  for (const entry of [md, restored]) {
    const ads = buildAntarDasha(entry.planet, entry.start, entry.yrs, getMahadashaFullStart(entry));
    assert.equal(ads[0].planet, "Rahu");
    assert.equal(ads[0].start.getTime(), birth.getTime());
    assert.ok(Math.abs(ads[0].end.getTime() - (birth.getTime() + 7 * (68 / 120 - 0.5) * year)) <= 2);
  }
});
