import { createJiti } from 'jiti';
const load = createJiti(import.meta.url);
const lib = name => load('../src/lib/astro-engine/'+name+'.ts');
const { observations, hybridScores } = lib('marriage-hybrid');
const { monthDay } = lib('marriage-months');
const { analyzeMarriageTimingKNRao } = lib('marriage-timing-kn-rao');
const { createMarriageTimingBuilder } = lib('marriage-window-scanner');
const { weddingNoon } = lib('marriage-evidence');

export function replay(chart,date) {
  const start = weddingNoon(date.slice(0,4)+'-01-01',chart.tz).getTime();
  const actual = Number(date.slice(5,7));
  const build = createMarriageTimingBuilder(chart,'male');
  const scenarios = [{},{}];
  const coverage = {};
  for (let n=0;n<366;n++) {
    const at = new Date(start+n*86400000);
    const key = new Date(at.getTime()+chart.tz*3600000).toISOString().slice(0,10);
    if (key.slice(0,4)!==date.slice(0,4)) break;
    const m = Number(key.slice(5,7));
    const input = build(at);
    const obs = observations(input,chart);
    for (const [id,hit] of Object.entries(obs)) {
      const totals = coverage[id] ??= [0,0,0];
      totals[hit === null ? 2 : Number(hit)]++;
    }
    for (const [j,gender] of ['male','female'].entries()) {
      const i = {...input,gender};
      const result = analyzeMarriageTimingKNRao(i);
      const params = Object.values(result.parameters);
      if (params.some(p=>/^P[1457]_/.test(p.id) && p.status==='unavailable')) continue;
      const day = monthDay(key,chart,i,result);
      const row = scenarios[j][m] ??= {n:0,gap:0,scores:{}};
      row.n++;
      row.gap += day.gap ?? Infinity;
      for (const [id,value] of Object.entries(hybridScores(day,obs))) row.scores[id]=(row.scores[id]??0)+value;
    }
  }
  const errors = scenarios.map(months => {
    const full = Object.keys(months).map(Number).filter(m=>months[m].n===new Date(Date.UTC(Number(date.slice(0,4)),m,0)).getUTCDate());
    const out = {};
    for (const id of Object.keys(months[full[0]]?.scores ?? {})) {
      const score = m=>months[m].scores[id]/months[m].n;
      const gap = m=>months[m].gap/months[m].n;
      const best = full.filter(m=>score(m)>0).sort((a,b)=>score(b)-score(a)||gap(a)-gap(b)||a-b)[0];
      out[id] = best ? Math.abs(best-actual) : Infinity;
    }
    return out;
  });
  return {errors,coverage};
}

export function summarize(rows) {
  for (const id of Object.keys(rows[0]?.coverage ?? {})) console.log(id,'miss/hit/missing',
    [0,1,2].map(j=>rows.reduce((s,r)=>s+r.coverage[id][j],0)));
  for (const id of Object.keys(rows[0]?.errors[0] ?? {})) {
    console.log(id,...[0,1].map(j=>[0,1,2,3].map(k=>rows.filter(r=>r.errors[j][id]<=k).length).join('/')));
  }
}
