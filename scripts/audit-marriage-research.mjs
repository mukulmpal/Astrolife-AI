// Run with node scripts/audit-marriage-research.mjs
import fs from 'node:fs';
import { marriageIssues, researchRating } from '../src/lib/astro-bank-quality.mjs';
import { createJiti } from 'jiti';

const load = createJiti(import.meta.url);
const { calculateChart } = load('../src/lib/astro-engine/calculations.ts');
const { createMarriageTimingBuilder } = load('../src/lib/astro-engine/marriage-window-scanner.ts');
const { compareMarriageContacts } = load('../src/lib/astro-engine/marriage-research.ts');

const bank = JSON.parse(fs.readFileSync(new URL('../src/data/astroBank.json', import.meta.url), 'utf8'));
const counts = { entries: bank.length, suppressedRatings: 0, marriages: 0, birth: 0, gender: 0, event: 0, eligible: 0 };
for (const person of bank) {
  if (person.roddenRating === 'AA' && researchRating(person) !== 'AA') counts.suppressedRatings++;
  for (const event of person.lifeEvents ?? []) {
    if (event.type !== 'marriage') continue;
    counts.marriages++;
    const issues = marriageIssues(person, event);
    for (const reason of issues) counts[reason]++;
    if (!issues.length) counts.eligible++;
  }
}
console.log('Overlapping quality flags', counts);

// K.N. Rao case tables, printed pp. 94–95. All three have P3, P5 and P8 checked.
// City-centre coordinates, IST, local noon. No gender assumption is needed for these rules.
const examples = [
  [52, '1953-06-24', '04:20', 'Bulandshahr', 28.41, 77.85, '1979-12-09', 'Cancer'],
  [53, '1954-02-05', '04:45', 'Delhi', 28.614, 77.209, '1980-02-02', 'Aries'],
  [56, '1959-08-12', '23:05', 'Mumbai', 19.08, 72.88, '1980-04-18', 'Capricorn'],
];
for (const [id, dob, time, city, lat, lon, date, printedSaham] of examples) {
  const chart = calculateChart('Case '+id, dob, time, city, lat, lon, 5.5);
  const { selected, preceding } = compareMarriageContacts(createMarriageTimingBuilder(chart, null), date, 5.5, 30);
  console.log({ id, printedSaham, calculatedSaham: selected.saham, date });
  for (const rule of selected.contacts) {
    const prior = preceding.find(day => day.contacts.some(c => c.id === rule.id && c.status === 'fulfilled'));
    console.log(rule.id, rule.status, rule.evidence[0], 'latest prior hit', prior?.date ?? 'none in 30 days');
  }
}
