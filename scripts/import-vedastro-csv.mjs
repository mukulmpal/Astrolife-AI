import { calendarDay, validClock, sourceGender } from '../src/lib/astro-bank-quality.mjs';
import fs from 'fs';
import path from 'path';

const BANK_PATH = path.resolve(process.cwd(), 'src/data/astroBank.json');

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function parseStdTime(stdTime) {
  // Format: "19:55 26/06/1954 +01:00"
  const m = String(stdTime || '').trim().match(/^(\d{2}):(\d{2})\s+(\d{2})\/(\d{2})\/(\d{4})\s+([+-]\d{2}):(\d{2})$/);
  if (!m) return null;
  const [, hh, mm, dd, mo, yyyy, tzH, tzM] = m;
  const birthDate = `${yyyy}-${mo}-${dd}`;
  const birthTime = `${hh}:${mm}:00`;
  const sign = tzH.startsWith('-') ? -1 : 1;
  const tz = sign * (Math.abs(parseInt(tzH, 10)) + parseInt(tzM, 10) / 60);
  if (!calendarDay(birthDate) || !validClock(birthTime) || Number(tzM) >= 60 || tz < -12 || tz > 14) return null;
  return { birthDate, birthTime, tz };
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const csvPath = args.find((a) => !a.startsWith('--')) || '/tmp/adb_export/PersonList-15k.csv';

  if (!fs.existsSync(csvPath)) {
    console.error(`CSV file not found: ${csvPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(csvPath, 'utf8');
  const rows = parseCSV(raw);
  const header = rows[0] || [];
  const idxBirthTime = header.indexOf('BirthTime');
  const idxGender = header.indexOf('Gender');
  const idxName = header.indexOf('Name');

  if (idxBirthTime === -1 || idxName === -1) {
    console.error('Invalid CSV header:', header);
    process.exit(1);
  }

  const bank = JSON.parse(fs.readFileSync(BANK_PATH, 'utf8'));
  const indexMap = new Map();
  bank.forEach((entry, idx) => {
    const key = `${String(entry.name || '').trim().toLowerCase()}|${String(entry.birthDate || '').trim()}`;
    indexMap.set(key, idx);
  });

  let totalParsed = 0;
  let skipped = 0;
  let added = 0;
  let updated = 0;
  const sourceCitation = 'https://huggingface.co/datasets/vedastro-org/15000-Famous-People-Birth-Date-Location';

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length <= Math.max(idxBirthTime, idxName)) continue;

    const name = String(r[idxName] || '').trim();
    if (!name) {
      skipped++;
      continue;
    }

    let bt;
    try {
      bt = JSON.parse(r[idxBirthTime]);
    } catch {
      skipped++;
      continue;
    }

    const gender = sourceGender(r[idxGender]);
    const parsedTime = parseStdTime(bt?.StdTime);
    const lat = Number(bt?.Location?.Latitude);
    const lon = Number(bt?.Location?.Longitude);
    const place = String(bt?.Location?.Name || '').trim();

    if (!parsedTime || !String(bt?.Location?.Latitude ?? '').trim() || !String(bt?.Location?.Longitude ?? '').trim() ||
        !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      skipped++;
      continue;
    }

    totalParsed++;
    const parts = place.split(',').map((s) => s.trim()).filter(Boolean);
    const country = parts.length > 1 ? parts[parts.length - 1] : '';

    const key = `${name.toLowerCase()}|${parsedTime.birthDate}`;
    const existingIdx = indexMap.get(key);

    if (existingIdx !== undefined) {
      const existing = bank[existingIdx];
      if (!existing.gender && gender && existing.birthTime === parsedTime.birthTime) {
        existing.gender = gender;
        updated++;
      }
    } else {
      const newEntry = {
        name,
        country,
        category: 'Famous Personalities',
        birthDate: parsedTime.birthDate,
        birthTime: parsedTime.birthTime,
        birthPlace: place,
        latitude: lat,
        longitude: lon,
        tz: parsedTime.tz,
        roddenRating: 'Unverified',
        ...(gender ? { gender } : {}),
        sourceCitation,
      };
      indexMap.set(key, bank.length);
      bank.push(newEntry);
      added++;
    }
  }

  if (!dryRun) {
    fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2) + '\n', 'utf8');
  }

  console.log(JSON.stringify({ totalParsed, skipped, added, updated, totalEntries: bank.length, dryRun }, null, 2));
}

main();
