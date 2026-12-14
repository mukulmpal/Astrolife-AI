import assert from "node:assert/strict";
import { it } from "node:test";
import { calculateMilanPair, getMilanMoon, milanInputError, milanPersonFromChart } from "../kundali-milan";
import { calculateChart } from "../calculations";
import { generateMasterMarriageReport } from "../master-marriage-report";
import { compareMangalDoshaCharts } from "../mangal-dosha-adapter";

const person = (lon: number, gender?: string) => ({ name: "Test", ...getMilanMoon(lon)!, gender });
const pair = (a: number, b: number) => calculateMilanPair(person(a), person(b));
const koot = (a: number, b: number, name: string) => pair(a,b).koots.find(k => k.name === name)!;

it("corrects Bharani and Rohini and retains directional Gana scoring", () => {
  assert.equal(koot(15, 45, "Gana").points, 6);
  assert.equal(koot(5, 15, "Gana").points, 6);
  assert.equal(koot(15, 5, "Gana").points, 5);
  const a = person(5, "male"), b = person(15, "female");
  assert.deepEqual(calculateMilanPair(a,b).koots.map(k=>k.points), calculateMilanPair(b,a).koots.map(k=>k.points));
});

it("distinguishes Vashya at both 15 degree boundaries", () => {
  assert.equal(koot(254.999, 65, "Vashya").points, 2);
  assert.equal(koot(255, 65, "Vashya").points, 1);
  assert.equal(koot(284.999, 5, "Vashya").points, 2);
  assert.equal(koot(285, 5, "Vashya").points, 1);
  const ambiguous = { name: "A", nakIdx: 19, rashiIdx: 8 };
  assert.match(milanInputError(ambiguous)!, /15/);
  assert.equal(milanInputError({ ...ambiguous, signHalf: 2 }), null);
  assert.ok(milanInputError({ ...person(5), rashiIdx: 11 }));
  assert.ok(milanInputError({ ...person(5), pada: 9 }));
});

it("uses full Yoni scores including mild enmity and sworn enemies", () => {
  assert.equal(koot(5, 45, "Yoni").points, 3);
  assert.equal(koot(5, 150, "Yoni").points, 1);
  assert.equal(koot(5, 165, "Yoni").points, 0);
  assert.equal(koot(85, 135, "Yoni").points, 0);
});

it("keeps raw points when an exception is supported and requires evidence", () => {
  const sameSign = koot(31, 45, "Nadi");
  assert.equal(sameSign.points, 0);
  assert.equal(sameSign.hasDosha, false);
  assert.match(sameSign.parihara!, /different nakshatras/);
  const differentSigns = koot(28, 32, "Nadi");
  assert.equal(differentSigns.points, 0);
  assert.match(differentSigns.parihara!, /different Moon signs/);
  assert.ok(koot(2, 5, "Nadi").parihara);
  assert.equal(koot(2, 3, "Nadi").hasDosha, true);
  assert.equal(koot(5, 75, "Nadi").hasDosha, true);
  const bhakut = koot(5, 215, "Bhakut");
  assert.equal(bhakut.points, 0);
  assert.equal(bhakut.hasDosha, false);
  assert.match(bhakut.parihara!, /same lord/);
});

it("covers all 108 padas and preserves totals and symmetric koots for every pair", () => {
  for (let a=0; a<108; a++) for(let b=0; b<108; b++) {
    const x = (a+0.4)*360/108, y=(b+0.4)*360/108;
    const r=pair(x,y), reverse=pair(y,x);
    assert.equal(r.koots.length,8);
    assert.equal(r.totalScore,r.koots.reduce((n,k)=>n+k.points,0));
    assert.ok(r.totalScore>=0 && r.totalScore<=36);
    for(const k of r.koots) {
      assert.ok(k.points>=0 && k.points<=k.maxPoints);
      if (!["Varna","Vashya","Gana"].includes(k.name))
        assert.equal(k.points,reverse.koots.find(v=>v.name===k.name)!.points);
      if(k.parihara) assert.equal(k.hasDosha,false);
    }
  }
});

it("shares full precision and Mangal results with the master report", () => {
  const a = { ...calculateChart("A","1995-09-02","12:00","Delhi",28.61,77.21,5.5), gender:"female" };
  const b = { ...calculateChart("B","1990-01-01","12:00","Delhi",28.61,77.21,5.5), gender:"male" };
  const raw = calculateMilanPair(milanPersonFromChart(a),milanPersonFromChart(b));
  const report = generateMasterMarriageReport(a,b);
  assert.deepEqual(report.ashtakoot.koots,raw.koots);
  assert.deepEqual(report.ashtakoot.pariharas,raw.pariharas);
  assert.equal(report.ashtakoot.effectiveScore,raw.totalScore);
  const mangal=compareMangalDoshaCharts(a,b)!;
  assert.equal(report.mangalSamyam.partner1Paap,mangal.traditionalPaapBalance.personA);
  assert.equal(report.mangalSamyam.paapDifference,mangal.traditionalPaapBalance.difference);
  const incomplete={...a,planets:{...a.planets}};
  delete incomplete.planets.Mars;
  assert.throws(()=>generateMasterMarriageReport(incomplete,b),/Valid natal Mars/);
});
