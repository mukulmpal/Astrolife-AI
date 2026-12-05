import fs from 'fs/promises';
import path from 'path';

interface AstroBankEntry {
  name: string;
  category: string;
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  latitude: number | null;
  longitude: number | null;
  tz: number | null;
}

type JsonRecord = Record<string, unknown>;

function isJsonRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function firstString(...values: unknown[]): string | undefined {
  return values.find((value): value is string => typeof value === 'string' && value.length > 0);
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Recursively reads the Astro Data Bank repository located in the user's Downloads folder.
 * Expected path: ~/Downloads/astro-data-bank-main/data/celebrities/
 * It walks through all country/category sub‑folders, loads each `*.json` file (excluding the
 * `*.astro.json` side‑car files), and returns a flat array of objects compatible with the
 * AstroBank UI (`name`, `category`, `birthDate`, `birthTime`, `birthPlace`, `latitude`,
 * `longitude`, `tz`).
 */
export async function fetchRepoAstroBank() {
  const baseDir = path.join(
    process.env.HOME ?? '/Users/mukulpal',
    'Downloads',
    'astro-data-bank-main',
    'data',
    'celebrities'
  );

  const results: AstroBankEntry[] = [];

  async function walk(dir: string) {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch (err) {
      console.error('Failed to read directory', dir, err);
      return;
    }
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (
        entry.isFile() &&
        entry.name.endsWith('.json') &&
        !entry.name.includes('.astro.json')
      ) {
        try {
          const raw = await fs.readFile(fullPath, 'utf8');
          const parsed: unknown = JSON.parse(raw);
          if (!isJsonRecord(parsed)) continue;
          const data = parsed;
          // Derive category from the folder name that directly contains the file
          const parts = fullPath.split(path.sep);
          const category = parts[parts.length - 2]; // e.g., "film_actor" or "politician"
          // Ensure required fields exist; if the source uses different keys, map them.
          const name = firstString(data.name);
          const birthDate = firstString(data.dateOfBirth, data.birthDate);
          if (!name || !birthDate) continue;
          const coordinates = isJsonRecord(data.birthCoordinates) ? data.birthCoordinates : {};
          const entryObj: AstroBankEntry = {
            name,
            category: category,
            birthDate,
            birthTime: firstString(data.birthTime) || '12:00:00',
            birthPlace: firstString(data.birthPlace, data.location) || 'Unknown',
            latitude: finiteNumber(coordinates.latitude) ?? finiteNumber(data.latitude),
            longitude: finiteNumber(coordinates.longitude) ?? finiteNumber(data.longitude),
            tz: finiteNumber(data.tz) ?? finiteNumber(data.timezone),
          };
          results.push(entryObj);
        } catch (e) {
          console.error('Failed to parse JSON file', fullPath, e);
        }
      }
    }
  }

  await walk(baseDir);
  return results;
}
