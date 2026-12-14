import { it } from "node:test";
import assert from "node:assert/strict";
import { calculateChart, VEDIC_PLANETS } from "../calculations";
import { evaluateCoupleDay, generateMasterMarriageReport } from "../master-marriage-report";
import { coupleDailyScore } from "../marriage-months";

const miss = {
  currentMahadasha:"Sun", currentAntardasha:"Moon", d9MahadashaLordHouse:3, d9AntardashaLordHouse:3,
  transitJupiter:{house:2,sign:"Taurus"}, transitSaturn:{house:2,sign:"Taurus"},
  transitLagnaLord:{house:3,sign:"Gemini"}, transitSeventhLord:{house:4,sign:"Cancer"},
  transitPlanetHouses:Object.fromEntries(VEDIC_PLANETS.map(p=>[p,3])),
};
const hit = {...miss,transitJupiter:{house:1,sign:"Aries"},transitSaturn:{house:1,sign:"Aries"}};

it("requires two P4 hits in either order",()=>{
  assert.equal(evaluateCoupleDay([hit,miss]).isDoubleTransitActive,false);
  assert.equal(evaluateCoupleDay([miss,hit]).isDoubleTransitActive,false);
  assert.equal(evaluateCoupleDay([hit,hit]).isDoubleTransitActive,true);
});
it("distinguishes zero evidence from unavailable core data",()=>{
  const zero=evaluateCoupleDay([miss,miss]);
  assert.deepEqual(zero.directCounts,[0,0]);
  assert.equal(zero.timingScore,0);
  assert.equal(evaluateCoupleDay([{},hit]).timingScore,null);
});

const a=calculateChart("A","1995-09-02","12:00","Delhi",28.61,77.21,5.5);
const b=calculateChart("B","1990-01-01","09:00","Los Angeles",34.05,-118.24,-8);
const targetWeddingDate="2027-01-15";
it("preserves master and timing scores across partner order, offsets and directional roles",()=>{
  const c=structuredClone(a);
  c.planets.Mars.house=4;
  c.planets.Mars.sign="Cancer";
  for(const genders of [[undefined,undefined],["male","female"]] as const){
    const ab=generateMasterMarriageReport(c,b,{targetWeddingDate,partner1Gender:genders[0],partner2Gender:genders[1]});
    const ba=generateMasterMarriageReport(b,c,{targetWeddingDate,partner1Gender:genders[1],partner2Gender:genders[0]});
    assert.equal(ab.masterCompatibility.score,ba.masterCompatibility.score);
    assert.equal(ab.timingAndMuhurat.timingScore,ba.timingAndMuhurat.timingScore);
    const [x,y]=ab.timingAndMuhurat.directCounts;
    assert.equal(ab.timingAndMuhurat.timingScore,coupleDailyScore(x,y));
    assert.deepEqual(ba.timingAndMuhurat.directCounts,[y,x]);
  }
});
it("does not claim mitigation for unresolved Punarbu",()=>{
  const c=structuredClone(a);
  c.planets.Saturn.house=c.planets.Moon.house=1;
  c.planets.Jupiter.house=c.planets.Venus.house=2;
  const audit=generateMasterMarriageReport(c,b,{targetWeddingDate}).punarbuAudit;
  assert.equal(audit.partner1Detected,true);
  assert.equal(audit.isCancelled,false);
  assert.doesNotMatch(audit.psychologicalImpact,/सुरक्षित|गारंटी/);
  assert.match(audit.cancellationReason,/पुष्टि नहीं/);
});
