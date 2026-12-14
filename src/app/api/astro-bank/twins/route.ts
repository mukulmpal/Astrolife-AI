import { researchRating } from "@/lib/astro-bank-quality.mjs";
import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

interface RawEntry {
  name: string;
  category?: string;
  roddenRating?: string;
}

interface IndexedChart {
  l: number;
  ms: number;
  mn: string;
}

const RASHIS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

const CONFIDENCE_MAP: Record<string, string[] | null> = {
  AA: ['AA'],
  AA_A: ['AA', 'A'],
  AA_A_B: ['AA', 'A', 'B'],
  ALL: null,
};

let cachedBank: RawEntry[] | null = null;
let cachedIndex: (IndexedChart | null)[] | null = null;

function getData() {
  if (!cachedBank) {
    cachedBank = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'src/data/astroBank.json'), 'utf8')
    ) as RawEntry[];
  }
  if (!cachedIndex) {
    cachedIndex = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'src/data/astroBankIndex.json'), 'utf8')
    ) as (IndexedChart | null)[];
  }
  return { bank: cachedBank, index: cachedIndex };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const lagna = String(body.lagna || '').trim();
    const moonSign = String(body.moonSign || '').trim();
    const moonNakshatra = String(body.moonNakshatra || '').trim();
    const ratings = CONFIDENCE_MAP[body.confidence ?? 'AA_A'] ?? ['AA', 'A'];

    if (!lagna && !moonNakshatra && !moonSign) {
      return NextResponse.json(
        { error: 'At least Lagna, Moon Sign, or Moon Nakshatra is required.' },
        { status: 400 }
      );
    }

    const { bank, index } = getData();
    const matches: {
      id: number;
      name: string;
      profession: string | null;
      rating: string | null;
      lagna: string;
      moonSign: string;
      moonNakshatra: string;
      score: number;
      reasons: string[];
    }[] = [];

    for (let i = 0; i < bank.length; i++) {
      const ch = index[i];
      if (!ch) continue;
      const entry = bank[i];
      const rating = researchRating(entry);
      if (ratings && !ratings.includes(rating)) continue;

      const cLagna = RASHIS[ch.l] || '';
      const cMoonSign = RASHIS[ch.ms] || '';
      const cNak = ch.mn || '';

      let score = 0;
      const reasons: string[] = [];

      if (lagna && cLagna.toLowerCase() === lagna.toLowerCase()) {
        score += 30;
        reasons.push(`Same Lagna (${cLagna})`);
      }
      if (moonNakshatra && cNak.toLowerCase() === moonNakshatra.toLowerCase()) {
        score += 30;
        reasons.push(`Same Janma Nakshatra (${cNak})`);
      } else if (moonSign && cMoonSign.toLowerCase() === moonSign.toLowerCase()) {
        score += 15;
        reasons.push(`Same Rashi (${cMoonSign})`);
      }

      if (score >= 30) {
        matches.push({
          id: i,
          name: entry.name,
          profession: entry.category || null,
          rating,
          lagna: cLagna,
          moonSign: cMoonSign,
          moonNakshatra: cNak,
          score,
          reasons,
        });
      }
    }

    matches.sort((a, b) => b.score - a.score || a.id - b.id);
    return NextResponse.json({ twins: matches.slice(0, 5) });
  } catch (err) {
    console.error('Cosmic twins error:', err);
    return NextResponse.json(
      { error: 'Could not find cosmic twins right now.' },
      { status: 500 }
    );
  }
}
