import { it } from "node:test";
import assert from "node:assert/strict";
import { jupiterGap, rankMarriageMonths, type MonthDay } from "../marriage-months";
import { directTransitCount, analyzeMarriageTimingKNRao } from "../marriage-timing-kn-rao";

const month = (key: string, count: number, direct: number, gap = 5): MonthDay[] =>
  Array.from({ length: count }, (_, i) => ({
    date: key + "-" + String(i+1).padStart(2,"0"), direct, met:direct, gap, retro:false, signals:[],
  }));

it("monthly consistency beats one peak and partial months cannot win", () => {
  const jan = month("2028-01",31,4);
  jan[0].direct = jan[0].met = 8;
  const r = rankMarriageMonths([...jan, ...month("2028-02",29,6), ...month("2028-03",30,8)]);
  assert.deepEqual(r.ranked.map(m=>m.key),["2028-02","2028-01"]);
  assert.equal(r.all[2].eligible,false);
});

it("couple overlap requires same calendar days and keeps missing days out", () => {
  const a = month("2027-02",28,4), b = month("2027-02",28,4);
  a[0].direct = a[0].met = b[1].direct = b[1].met = 7;
  assert.equal(rankMarriageMonths(a,b).ranked.length,0);
  b[0].direct = b[0].met = 6;
  assert.equal(rankMarriageMonths(a,b).ranked[0].direct,1);
  assert.equal(rankMarriageMonths(a,b.slice(0,27)).ranked.length,0);
});

it("degree tie-break wraps longitude and respects missing targets", () => {
  assert.equal(jupiterGap(359,1),2);
  assert.equal(jupiterGap(355,115),0);
  assert.equal(jupiterGap(10,250),0);
  assert.equal(jupiterGap(0,NaN),null);
  const r=rankMarriageMonths([...month("2027-01",31,6),...month("2027-02",28,6,1)]);
  assert.equal(r.ranked[0].key,"2027-02");
});

it("retrograde or sandhi-only contacts stay visible but cannot win a month", () => {
  for (const [retrograde,lon] of [[true,42],[false,31]] as const) {
    const input = { transitJupiter:{sign:"Taurus",house:2,lon,retrograde}, vivahSahamSign:"Aries" };
    const p = analyzeMarriageTimingKNRao(input).parameters.P3_vivah_saham;
    assert.equal(p.fulfilled,true);
    assert.equal(directTransitCount(input,{[p.id]:p}),0);
  }
  const r = rankMarriageMonths(month("2027-02",28,5).map(d=>({...d,met:6})));
  assert.equal(r.all[0].strong,28);
  assert.equal(r.ranked.length,0);
});

it("expansion cannot inflate a qualifying month or its couple grade", () => {
  const a = month("2027-02",28,6).map(d=>({...d,met:8}));
  const b = month("2027-02",28,7);
  assert.equal(rankMarriageMonths(a).ranked[0].index,90);
  assert.equal(rankMarriageMonths(a,b).ranked[0].index,92);
  assert.equal(rankMarriageMonths(b,a).ranked[0].index,92);
});

it("same-target P4 earns direct specificity independent of explanation text", () => {
  const result = analyzeMarriageTimingKNRao({ d1LagnaSign:"Aries",
    transitJupiter:{sign:"Aries",house:1}, transitSaturn:{sign:"Aries",house:1} });
  assert.equal(result.parameters.P4_double_transit.specificity,2);
});
