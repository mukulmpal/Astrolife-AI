import { marriageFromStatement, mergeEvents } from './marriage-events.mjs';
import fs from 'fs';
import path from 'path';

const BANK_PATH = path.resolve(process.cwd(), 'src/data/astroBank.json');
const SPARQL_URL = 'https://query.wikidata.org/sparql';

function escapeSparql(str) {
  return String(str).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function formatWikidataDate(val) {
  if (!val) return null;
  const m = String(val).match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

function parseWktPoint(val) {
  // "Point(77.209 28.6139)" -> lon, lat
  const m = String(val || '').match(/Point\(([-\d.]+)\s+([-\d.]+)\)/i);
  if (!m) return null;
  return { longitude: parseFloat(m[1]), latitude: parseFloat(m[2]) };
}

async function queryBatch(entries) {
  const valuesClause = entries
    .map((e) => `("${escapeSparql(e.name)}"@en "${e.birthDate}T00:00:00Z"^^xsd:dateTime)`)
    .join('\n    ');

  const sparql = `
SELECT ?name ?bdate ?pobLabel ?pobCoord ?deathDate ?spouseStart ?spouseStmt ?spousePrecision ?spouseCalendar ?awardLabel ?awardDate ?posLabel ?posStart WHERE {
  VALUES (?name ?bdate) {
    ${valuesClause}
  }
  ?person rdfs:label ?name ;
          wdt:P31 wd:Q5 ;
          wdt:P569 ?bdate .
  OPTIONAL {
    ?person wdt:P19 ?pob .
    ?pob rdfs:label ?pobLabel .
    FILTER(LANG(?pobLabel) = "en")
    OPTIONAL { ?pob wdt:P625 ?pobCoord . }
  }
  OPTIONAL { ?person wdt:P570 ?deathDate . }
  OPTIONAL {
    ?person p:P26 ?spouseStmt .
    ?spouseStmt pqv:P580 ?startNode .
    ?startNode wikibase:timeValue ?spouseStart ;
               wikibase:timePrecision ?spousePrecision ;
               wikibase:timeCalendarModel ?spouseCalendar .
    FILTER NOT EXISTS { ?spouseStmt wikibase:rank wikibase:DeprecatedRank }
  }
  OPTIONAL {
    ?person p:P166 ?awardStmt .
    ?awardStmt ps:P166 ?award ;
               pq:P585 ?awardDate .
    ?award rdfs:label ?awardLabel .
    FILTER(LANG(?awardLabel) = "en")
  }
  OPTIONAL {
    ?person p:P39 ?posStmt .
    ?posStmt ps:P39 ?pos ;
             pq:P580 ?posStart .
    ?pos rdfs:label ?posLabel .
    FILTER(LANG(?posLabel) = "en")
  }
}
`;

  const res = await fetch(SPARQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/sparql-results+json',
      'User-Agent': 'AstroLife-India-Enricher/1.0 (https://astrolife.in)',
    },
    body: new URLSearchParams({ query: sparql }).toString(),
  });

  if (!res.ok) throw new Error(`Wikidata HTTP ${res.status}`);
  const json = await res.json();
  return json?.results?.bindings || [];
}

async function main() {
  const bank = JSON.parse(fs.readFileSync(BANK_PATH, 'utf8'));
  const candidates = [];

  for (let i = 0; i < bank.length; i++) {
    const e = bank[i];
    const isIndia =
      String(e.country || '').toLowerCase().includes('india') ||
      String(e.birthPlace || '').toLowerCase().includes('india');
    if (isIndia && e.birthDate && (!e.roddenRating || e.roddenRating === 'Unverified')) {
      candidates.push({ idx: i, name: e.name, birthDate: e.birthDate });
    }
  }

  let matched = 0;
  let coordsUpdated = 0;
  let eventsAdded = 0;
  const batchSize = 20;

  for (let i = 0; i < candidates.length; i += batchSize) {
    const batch = candidates.slice(i, i + batchSize);
    try {
      const rows = await queryBatch(batch);
      const byKey = new Map();

      for (const r of rows) {
        const key = `${r.name?.value}|${formatWikidataDate(r.bdate?.value)}`;
        if (!byKey.has(key)) {
          byKey.set(key, { pobLabel: null, coords: null, events: new Map() });
        }
        const slot = byKey.get(key);
        if (!slot.pobLabel && r.pobLabel?.value) slot.pobLabel = r.pobLabel.value;
        if (!slot.coords && r.pobCoord?.value) slot.coords = parseWktPoint(r.pobCoord.value);

        const death = formatWikidataDate(r.deathDate?.value);
        if (death) slot.events.set(`death|${death}`, { type: 'death', date: death, label: 'Death' });

        const marriage = marriageFromStatement(r);
        if (marriage) slot.events.set(`marriage|${marriage.date}`, marriage);

        const awardDate = formatWikidataDate(r.awardDate?.value);
        const awardLabel = r.awardLabel?.value;
        if (awardDate && awardLabel) {
          slot.events.set(`award|${awardDate}|${awardLabel}`, { type: 'award', date: awardDate, label: awardLabel });
        }

        const posStart = formatWikidataDate(r.posStart?.value);
        const posLabel = r.posLabel?.value;
        if (posStart && posLabel) {
          slot.events.set(`career|${posStart}|${posLabel}`, { type: 'career', date: posStart, label: posLabel });
        }
      }

      for (const item of batch) {
        const key = `${item.name}|${item.birthDate}`;
        const slot = byKey.get(key);
        if (!slot) continue;
        matched++;
        const entry = bank[item.idx];

        if (slot.coords && (entry.latitude === null || entry.latitude === undefined)) {
          entry.latitude = slot.coords.latitude;
          entry.longitude = slot.coords.longitude;
          const inIndia =
            slot.coords.latitude >= 6 &&
            slot.coords.latitude <= 38 &&
            slot.coords.longitude >= 68 &&
            slot.coords.longitude <= 98;
          entry.tzEstimated = true;
          entry.tz = inIndia ? 5.5 : Math.round(slot.coords.longitude / 15);
          if (slot.pobLabel && (!entry.birthPlace || entry.birthPlace === 'India')) {
            entry.birthPlace = inIndia ? `${slot.pobLabel}, India` : slot.pobLabel;
          }
          coordsUpdated++;
        }

        if (slot.events.size > 0) {
          const evArr = Array.from(slot.events.values()).sort((a, b) => a.date.localeCompare(b.date));
          entry.lifeEvents = mergeEvents(entry.lifeEvents, evArr);
          eventsAdded += evArr.length;
        }
      }
    } catch (err) {
      console.error(`Batch ${i} error:`, err.message);
    }
    await new Promise((r) => setTimeout(r, 350));
  }

  fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({
    candidates: candidates.length,
    matched,
    coordsUpdated,
    eventsAdded,
  }, null, 2));
}

main();
