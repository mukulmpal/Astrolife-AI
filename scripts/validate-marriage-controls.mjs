// Exploratory paired comparison only. No profile data is written or printed.
import fs from 'node:fs';
import { createJiti } from 'jiti';
import { calendarDay, reliableBirth, marriageIssues } from '../src/lib/astro-bank-quality.mjs';

const load = createJiti(import.meta.url);
const { calculateChart } = load('../src/lib/astro-engine/calculations.ts');
const { createMarriageTimingBuilder } = load('../src/lib/astro-engine/marriage-window-scanner.ts');
const { analyzeMarriageTimingKNRao } = load('../src/lib/astro-engine/marriage-timing-kn-rao.ts');
const { weddingNoon } = load('../src/lib/astro-engine/marriage-evidence.ts');
const bank = JSON.parse(fs.readFileSync(new URL('../src/data/astroBank.json', import.meta.url)));
const groups = new Map();
const counts = { events: 0, eligible: 0, candidates: 0, incomplete: 0, paired: 0 };
for (const person of bank) {
  const events = (person.lifeEvents ?? []).filter(e => e.type === 'marriage');
  counts.events += events.length;
  counts.eligible += events.filter(e => !marriageIssues(person, e).length).length;
  if (!events.length) continue;
  const key = person.name.trim().toLowerCase() + '|' + person.birthDate;
  if (!groups.has(key)) groups.set(key, { known: new Set(), sample: new Map() });
  const { known, sample } = groups.get(key);
  for (const {date} of events) {
    if (!calendarDay(date)) continue;
    known.add(date);
    if (!reliableBirth(person) || date.endsWith('-01') || date > '2026-12-14') continue;
    if (date < (Number(person.birthDate.slice(0,4)) + 18) + person.birthDate.slice(4)) continue;
    if (!sample.has(date)) sample.set(date, person);
  }
}

const months = [0, 3, 6, 12];
function earlier(date, n) {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() - n, 1);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth()+1, 0));
  d.setUTCDate(Math.min(day, last.getUTCDate()));
  return d.toISOString().slice(0,10);
}
const monthly = process.argv.includes('--months');
const { scanMarriageWindows } = load('../src/lib/astro-engine/marriage-window-scanner.ts');
const { rankMarriageMonths } = load('../src/lib/astro-engine/marriage-months.ts');
const hybrid = process.argv.includes('--hybrid') ? await import('./marriage-hybrid-replay.mjs') : null;
const trials2i = [];
const comparisons = [];
const rows = [[], []];
for (const {known, sample} of groups.values()) {
  const date = [...sample.keys()].sort()[0];
  if (!date) continue;
  const dates = months.map(n => earlier(date,n));
  if (dates.slice(1).some(d => known.has(d))) continue;
  counts.candidates++;
  const p = sample.get(date);
  const chart = calculateChart('Sample', p.birthDate, p.birthTime, p.birthPlace, p.latitude, p.longitude, p.tz);
  const pair = ['male','female'].map(scenario => {
    const build = createMarriageTimingBuilder(chart, scenario);
    return dates.map(d => {
      const params = Object.values(analyzeMarriageTimingKNRao(build(weddingNoon(d,p.tz))).parameters);
      if (params.length !== 8 || params.some(r => r.status === 'unavailable')) return null;
      return Number(params.filter(r => r.fulfilled).length >= 6);
    });
  });
  if (pair.flat().includes(null)) { counts.incomplete++; continue; }
  counts.paired++;
  pair.forEach((values,i) => rows[i].push(values));
  if (hybrid) {
    trials2i.push(hybrid.replay(chart,date));
    if (trials2i.length % 10 === 0) console.log('Hybrid completed', trials2i.length);
  }
  if (monthly) {
    // Fixed Jan-Dec replay. The wedding year is given, the month is withheld.
    const start = weddingNoon(date.slice(0,4)+'-01-01',p.tz);
    const actual = Number(date.slice(5,7));
    const trials = ['male','female'].map(g => {
      const scan = scanMarriageWindows(chart,g,start,12);
      const old = scan.bestWindow?.date;
      const next = scan.monthly.ranked[0]?.key;
      const error = key => key ? Math.abs(Number(key.slice(5,7))-actual) : Infinity;
      const expanded = rankMarriageMonths(scan.monthSamples.map(d => ({...d, direct:d.met})));
      const noDegree = rankMarriageMonths(scan.monthSamples.map(d => ({...d, gap:null})));
      const previous = expanded.all.filter(m => m.eligible && m.index > 0).sort((a,b) =>
        b.index-a.index || (a.gap ?? Infinity)-(b.gap ?? Infinity) || a.key.localeCompare(b.key));
      return [old,next,expanded.ranked[0]?.key,noDegree.ranked[0]?.key,previous[0]?.key].map(error);
    });
    comparisons.push(trials);
    if (comparisons.length % 10 === 0) console.log('Completed',comparisons.length);
  }
}
console.log(counts);
for (const [i, sample] of rows.entries()) {
  if (!sample.length) continue;
  const mean = values => values.reduce((a,b) => a+b,0)/values.length;
  const rates = months.map((_,j) => mean(sample.map(r => r[j])));
  const diff = sample.map(([a,b,c,d]) => a-(b+c+d)/3);
  const gap = mean(diff);
  const pct = x => (100*x).toFixed(2);
  console.log(i ? 'Mars' : 'Venus', 'proxy % [event, -3m, -6m, -12m]', rates.map(pct),
    'paired gap pp', pct(gap), 'event only', sample.filter(([a,...rest]) => a && !rest.includes(1)).length);
}

if (monthly) for (const [i,name] of ['Venus','Mars'].entries()) {
  for (const [j,mode] of ['peak','monthly','expanded','no-degree','previous-graded'].entries()) {
    const errors = comparisons.map(row => row[i][j]);
    console.log(name,mode,errors.length,'abstain',errors.filter(e=>!Number.isFinite(e)).length,
      'within 0/1/2/3 months', [0,1,2,3].map(k=>errors.filter(e=>e<=k).length));
  }
}

if (hybrid) hybrid.summarize(trials2i);
