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

async function queryBatch(entries) {
  const valuesClause = entries
    .map((e) => `("${escapeSparql(e.name)}"@en "${e.birthDate}T00:00:00Z"^^xsd:dateTime)`)
    .join('\n    ');

  const sparql = `
SELECT ?name ?bdate ?deathDate ?spouseStart ?spouseStmt ?spousePrecision ?spouseCalendar ?awardLabel ?awardDate ?posLabel ?posStart WHERE {
  VALUES (?name ?bdate) {
    ${valuesClause}
  }
  ?person rdfs:label ?name ;
          wdt:P31 wd:Q5 ;
          wdt:P569 ?bdate .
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
      'User-Agent': 'AstroLife-Research-Enricher/1.0 (https://astrolife.in)',
    },
    body: new URLSearchParams({ query: sparql }).toString(),
  });

  if (!res.ok) {
    throw new Error(`Wikidata HTTP ${res.status}`);
  }
  const json = await res.json();
  return json?.results?.bindings || [];
}

async function main() {
  const args = process.argv.slice(2);
  const limitArg = args.find((a) => a.startsWith('--limit='));
  const offsetArg = args.find((a) => a.startsWith('--offset='));
  const limit = limitArg ? parseInt(limitArg.split('=')[1], 10) : 100;
  const offset = offsetArg ? parseInt(offsetArg.split('=')[1], 10) : 0;

  const bank = JSON.parse(fs.readFileSync(BANK_PATH, 'utf8'));
  const candidates = [];
  for (let i = 0; i < bank.length; i++) {
    const e = bank[i];
    const refresh = args.includes('--refresh-marriages') &&
      e.lifeEvents?.some(ev => ev.type === 'marriage' && ev.datePrecision !== 'day');
    const newEntry = !e.lifeEvents && (['AA', 'A'].includes(e.roddenRating) ||
      e.sourceCitation?.includes('huggingface.co/datasets/vedastro-org/'));
    if (e.birthDate && (refresh || newEntry)) {
      candidates.push({ idx: i, name: e.name, birthDate: e.birthDate });
    }
  }

  const slice = candidates.slice(offset, offset + limit);
  let enrichedCount = 0;
  let totalEventsAdded = 0;
  const batchSize = 20;

  for (let i = 0; i < slice.length; i += batchSize) {
    const batch = slice.slice(i, i + batchSize);
    try {
      const rows = await queryBatch(batch);
      const eventsByKey = new Map();

      for (const r of rows) {
        const key = `${r.name?.value}|${formatWikidataDate(r.bdate?.value)}`;
        if (!eventsByKey.has(key)) eventsByKey.set(key, new Map());
        const evMap = eventsByKey.get(key);

        const death = formatWikidataDate(r.deathDate?.value);
        if (death) evMap.set(`death|${death}`, { type: 'death', date: death, label: 'Death' });

        const marriage = marriageFromStatement(r);
        if (marriage) evMap.set(`marriage|${marriage.date}`, marriage);

        const awardDate = formatWikidataDate(r.awardDate?.value);
        const awardLabel = r.awardLabel?.value;
        if (awardDate && awardLabel) {
          evMap.set(`award|${awardDate}|${awardLabel}`, { type: 'award', date: awardDate, label: awardLabel });
        }

        const posStart = formatWikidataDate(r.posStart?.value);
        const posLabel = r.posLabel?.value;
        if (posStart && posLabel) {
          evMap.set(`career|${posStart}|${posLabel}`, { type: 'career', date: posStart, label: posLabel });
        }
      }

      for (const item of batch) {
        const key = `${item.name}|${item.birthDate}`;
        const evMap = eventsByKey.get(key);
        if (evMap && evMap.size > 0) {
          const events = Array.from(evMap.values()).sort((a, b) => a.date.localeCompare(b.date));
          bank[item.idx].lifeEvents = mergeEvents(bank[item.idx].lifeEvents, events);
          enrichedCount++;
          totalEventsAdded += events.length;
        }
      }
    } catch (err) {
      console.error(`Batch ${i} error:`, err.message);
    }
    await new Promise((r) => setTimeout(r, 400));
  }

  fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({
    processed: slice.length,
    remainingCandidates: Math.max(0, candidates.length - (offset + slice.length)),
    enrichedCount,
    totalEventsAdded,
  }, null, 2));
}

main();
