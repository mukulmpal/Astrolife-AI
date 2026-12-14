import { it } from "node:test";
import assert from "node:assert/strict";
import { calculateChart } from "../calculations";
import { observations, hybridScores } from "../marriage-hybrid";
import { createMarriageTimingBuilder } from "../marriage-window-scanner";

const chart = calculateChart("Fixture","1995-09-02","12:00","Delhi",28.61,77.21,5.5);
const day = { date:"2027-01-01", direct:4, met:6, gap:null, retro:true, signals:["P1","P2"] };

it("grades expansion at half of its incremental effect without changing the core", () => {
  const obs = observations({},chart);
  assert.deepEqual(obs,{o4:null,o5:null,o6:null,o7:null});
  const result = hybridScores(day,obs);
  assert.equal(result.direct,40);
  assert.equal(result.expanded,90);
  assert.equal(result.hybrid,65);
  assert.equal(result.dasha,73.75);
  assert.equal(result.o4,65);
  assert.equal(day.direct,4);
  assert.equal(hybridScores({...day,signals:[]},obs).dasha,48.75);
});

it("isolates each observation and ignores missing inputs", () => {
  const scores = hybridScores(day,{o4:true,o5:false,o6:null,o7:true});
  assert.equal(scores.o4,68.5);
  assert.equal(scores.o5,58.5);
  assert.equal(scores.o6,65);
  assert.equal(scores.o7,68.5);
});

it("evaluates PD, nakshatra, trine and UL links on real chart inputs", () => {
  const i = createMarriageTimingBuilder(chart,"female")(new Date("2027-01-15T06:30Z"));
  const hit = observations({...i,
    pratyantardasha:{ lord:"Moon",start:"",end:"",d9House:2 },
    d9Planets:{...i.d9Planets,Moon:{house:2,sign:"Taurus"}},
    transitPlanetHouses:Object.fromEntries(Object.keys(chart.planets).map(p=>[p,1])),
    transitVenus:{house:1,sign:i.natalPlanets![i.d1LagnaLord!].sign},
    upapadaSign:"Cancer",upapadaLord:"Moon",
  },chart);
  assert.deepEqual(hit,{o4:true,o5:true,o6:true,o7:true});
});
