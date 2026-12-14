import fs from "fs";
import path from "path";
import { computeLagna, computePlanets, getJD, getNak } from "../src/lib/astro-engine/calculations";

const BANK_PATH = path.resolve(process.cwd(), "src/data/astroBank.json");
const INDEX_PATH = path.resolve(process.cwd(), "src/data/astroBankIndex.json");

const PLANET_ORDER = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu"] as const;

interface RawEntry {
  birthDate?: string;
  birthTime?: string;
  latitude?: number | null;
  longitude?: number | null;
  tz?: number | null;
  roddenRating?: string;
}

function norm360(x: number): number {
  const v = x % 360;
  return v < 0 ? v + 360 : v;
}

function signOf(lon: number): number {
  return Math.floor(norm360(lon) / 30);
}

function navamshaSignOf(lon: number): number {
  return Math.floor(norm360(lon) / (30 / 9)) % 12;
}

function main() {
  const t0 = Date.now();
  const bank = JSON.parse(fs.readFileSync(BANK_PATH, "utf8")) as RawEntry[];
  const index: (null | {
    l: number;
    ms: number;
    mn: string;
    p: [number, number, number][];
  })[] = new Array(bank.length).fill(null);

  let computed = 0;
  let skipped = 0;

  for (let i = 0; i < bank.length; i++) {
    const e = bank[i];
    if (
      !e.birthDate ||
      typeof e.latitude !== "number" ||
      typeof e.longitude !== "number" ||
      !Number.isFinite(e.latitude) ||
      !Number.isFinite(e.longitude)
    ) {
      skipped++;
      continue;
    }

    const tob = e.birthTime || "12:00:00";
    const tz = typeof e.tz === "number" && Number.isFinite(e.tz) ? e.tz : Math.round(e.longitude / 15);

    try {
      const jd = getJD(e.birthDate, tob, tz);
      const lagnaLon = computeLagna(jd, e.latitude, e.longitude);
      const lagnaNum = signOf(lagnaLon);
      const rawPlanets = computePlanets(jd);
      const moonLon = rawPlanets.Moon;
      const moonSign = signOf(moonLon);
      const moonNak = getNak(moonLon).name;

      const p: [number, number, number][] = PLANET_ORDER.map((name) => {
        const lon = rawPlanets[name];
        const s = signOf(lon);
        const h = ((s - lagnaNum + 12) % 12) + 1;
        const d9 = navamshaSignOf(lon);
        return [s, h, d9];
      });

      index[i] = { l: lagnaNum, ms: moonSign, mn: moonNak, p };
      computed++;
    } catch {
      skipped++;
    }
  }

  fs.writeFileSync(INDEX_PATH, JSON.stringify(index), "utf8");
  console.log(
    JSON.stringify({
      total: bank.length,
      computed,
      skipped,
      ms: Date.now() - t0,
    }),
  );
}

main();
