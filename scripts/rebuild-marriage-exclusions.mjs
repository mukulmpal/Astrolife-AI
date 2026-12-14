// Frozen Phase 2D–2I inclusion rules. Only digests are exported.
import { createHash } from 'node:crypto';
const digest = s => createHash('sha256').update(s).digest('hex');
const ids = [];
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

  ids.push(digest(p.name.trim().toLowerCase()+'|'+p.birthDate));
}
if (counts.paired !== 105 || counts.candidates !== 106) throw Error('Development cohort drift');
console.log(JSON.stringify({counts, ids:ids.sort()},null,2));
