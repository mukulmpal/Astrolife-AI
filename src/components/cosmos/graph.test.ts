import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCosmos, fromD9Chart, planetSign, toChartPayload, type CosmosChart } from './graph';
import { buildD9Chart, computeDrishtiBeams, computeGocharOverlay } from '../../lib/vedicEngine';

test('saved Moon signs resolve from a label, a zero-based index or longitude without a default Aries', () => {
  assert.equal(planetSign({ sign: 'Virgo' }), 'Virgo');
  assert.equal(planetSign({ signNum: 0 }), 'Aries');
  assert.equal(planetSign({ lon: 359.99 }), 'Pisces');
  assert.equal(planetSign({ signNum: 12, lon: NaN }), undefined);
  assert.equal(planetSign(undefined), undefined);
  const incomplete = toChartPayload({ lagnaNum: 2, planets: { Moon: { lon: NaN } } });
  assert.equal(incomplete.planets.Moon, undefined);
  assert.equal(incomplete.lagnaLongitude, undefined);
});

test('Cosmos converts the chart API fields for Gochar, Drishti and D9 without borrowing D1 nakshatras', () => {
  const chart: CosmosChart = {
    lagnaNum: 0, lagnaRashi: 'Aries', lagnaLon: 0,
    planets: { Moon: { sign: 'Taurus', signNum: 1, lon: 35, nakshatra: 'Krittika' } },
  };
  const input = toChartPayload(chart);
  assert.equal(input.lagnaLongitude, 0);
  assert.deepEqual(input.planets.Moon, { rashiNum: 1, longitude: 35 });
  const gochar = computeGocharOverlay(input.planets.Moon!.rashiNum, [{ planet: 'Saturn', signNum: 1 }]);
  assert.equal(gochar.sadeSatiPhase, 'Peak (1st)');
  assert.equal(computeDrishtiBeams(input, 'Moon')[0].to, 'h:8');
  const { d9 } = buildD9Chart(input);
  const graph = buildCosmos(fromD9Chart(d9));
  const links = graph.edges.filter(edge => edge.source === 'g:Moon');
  assert.ok(links.some(edge => edge.target === 'r:10'));
  assert.ok(links.some(edge => edge.target === 'h:11'));
  assert.ok(!links.some(edge => edge.target.startsWith('n:')));
  assert.equal(computeDrishtiBeams(d9, 'Moon')[0].to, 'h:5');
});

test('Krittika spans Aries and Taurus; padas connect to their actual signs',()=>{
 const g=buildCosmos(null);
 assert.ok(g.edges.some(e=>e.source==='p:2:0'&&e.target==='r:0'));
 for(const p of [1,2,3])assert.ok(g.edges.some(e=>e.source===`p:2:${p}`&&e.target==='r:1'));
 assert.ok(g.edges.some(e=>e.source==='p:26:3'&&e.target==='r:11'));
 const ids=new Set(g.nodes.map(n=>n.id));assert.equal(ids.size,g.nodes.length);
 assert.ok(g.edges.every(e=>ids.has(e.source)&&ids.has(e.target)&&e.reason.length>0));
});
test('chart placement links use longitude and count whole-sign houses across Aries boundary',()=>{
 const g=buildCosmos({lagnaNum:11,planets:{Moon:{lon:0,signNum:0},Sun:{lon:359.99,signNum:11}}});
 assert.ok(g.edges.some(e=>e.source==='g:Moon'&&e.target==='h:2'));
 assert.ok(g.edges.some(e=>e.source==='g:Moon'&&e.target==='n:0'));
 assert.ok(g.edges.some(e=>e.source==='g:Sun'&&e.target==='n:26'));
 assert.ok(g.edges.some(e=>e.source==='g:Sun'&&e.target==='h:1'));
});
test('profile relationships require an indexed nakshatra and stable profile ids',()=>{
 const g=buildCosmos(null,[{id:42,name:'Test profile',moonNakshatra:'Rohini',birthPlace:'Delhi',confidence:'Exact'},{id:99,name:'Unknown',birthPlace:'',confidence:'Unknown'}]);
 assert.ok(g.edges.some(e=>e.source==='b:42'&&e.target==='n:3'));
 assert.ok(!g.nodes.some(n=>n.id==='b:99'));
});
