import assert from "node:assert/strict";
import test from "node:test";
import {
  getAntardashas,
  getCurrentDashaHierarchy5Levels,
  getMahadashas,
  getNakshatraFromLongitude,
  getPranadashas,
  getPratyantardashas,
  getSookshmadashas,
} from "./dasha";

const birth = new Date("1992-01-14T06:30:00Z");
const nak = getNakshatraFromLongitude(25);
const mds = getMahadashas(birth, nak);

test("requested date controls activity and progress at every level", () => {
  const asOf = new Date((mds[1].startDate.getTime() + mds[1].endDate.getTime()) / 2);
  const hierarchy = getCurrentDashaHierarchy5Levels(birth, nak, asOf);
  for (const period of Object.values(hierarchy)) {
    assert.equal(period.isActive, true);
    assert.ok(period.startDate.getTime() <= asOf.getTime() && asOf.getTime() < period.endDate.getTime());
    assert.ok(period.progressPercent >= 0 && period.progressPercent <= 100);
    assert.equal(period.daysRemaining, Math.ceil((period.endDate.getTime() - asOf.getTime()) / 86400000));
  }
});

test("birth and each hierarchy transition use inclusive start and exclusive end", () => {
  const start = getCurrentDashaHierarchy5Levels(birth, nak, birth);
  for (const period of Object.values(start)) assert.equal(period.isActive, true);
  const at = birth.getTime();
  const md = mds[1];
  const ad = getAntardashas(md, at)[1];
  const pd = getPratyantardashas(ad, md, at)[1];
  const sd = getSookshmadashas(pd, ad, md, at)[1];
  const prana = getPranadashas(sd, pd, ad, md, at)[1];
  for (const [key, period] of Object.entries({ mahadasha: md, antardasha: ad, pratyantardasha: pd, sookshma: sd, prana })) {
    const boundary = period.startDate.getTime();
    const before = getCurrentDashaHierarchy5Levels(birth, nak, new Date(boundary - 1));
    const after = getCurrentDashaHierarchy5Levels(birth, nak, new Date(boundary));
    assert.notEqual(before[key as keyof typeof before].lord, period.lord, key);
    assert.equal(after[key as keyof typeof after].lord, period.lord, key);
    assert.equal(after[key as keyof typeof after].isActive, true, key);
  }
});

test("dates outside the represented timeline do not invent an active period", () => {
  for (const date of [new Date(birth.getTime() - 1), mds[mds.length - 1].endDate, new Date(NaN)]) {
    assert.throws(() => getCurrentDashaHierarchy5Levels(birth, nak, date), RangeError);
  }
});
