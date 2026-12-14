import { researchRating } from "@/lib/astro-bank-quality.mjs";
import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

interface RawEntry {
  category?: string;
  roddenRating?: string;
}

interface IndexedChart {
  l: number;
  ms: number;
  mn: string;
  p: [number, number, number][];
}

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
    const { action } = body;
    const { bank, index } = getData();

    if (action === 'rarity') {
      const lagnaNum = Number(body.lagna);
      const moonSignNum = Number(body.moonSign);
      const moonNak = String(body.moonNakshatra || '').trim().toLowerCase();

      let totalChecked = 0;
      let exactMatches = 0;
      let bigThreeMatches = 0;

      for (let i = 0; i < bank.length; i++) {
        const ch = index[i];
        if (!ch) continue;
        const r = researchRating(bank[i]);
        if (r !== 'AA' && r !== 'A') continue;
        totalChecked++;

        const sameLagna = Number.isInteger(lagnaNum) && ch.l === lagnaNum;
        const sameMoon = Number.isInteger(moonSignNum) && ch.ms === moonSignNum;
        const sameNak = moonNak && ch.mn.toLowerCase() === moonNak;

        if (sameLagna && (sameNak || (!moonNak && sameMoon))) {
          exactMatches++;
        }
        if (sameLagna && sameMoon) {
          bigThreeMatches++;
        }
      }

      const rarityPct = Number(((exactMatches / Math.max(1, totalChecked)) * 100).toFixed(2));
      return NextResponse.json({ totalChecked, exactMatches, bigThreeMatches, rarityPct });
    }

    if (action === 'compare_professions') {
      const profA = String(body.profA || '').trim().toLowerCase();
      const profB = String(body.profB || '').trim().toLowerCase();
      if (!profA || !profB) {
        return NextResponse.json({ error: 'Both professions required.' }, { status: 400 });
      }

      const countsA = new Map<string, number>();
      const countsB = new Map<string, number>();
      let totA = 0;
      let totB = 0;

      for (let i = 0; i < bank.length; i++) {
        const ch = index[i];
        if (!ch?.mn) continue;
        const cat = (bank[i].category || '').toLowerCase();
        if (cat.includes(profA)) {
          totA++;
          countsA.set(ch.mn, (countsA.get(ch.mn) || 0) + 1);
        }
        if (cat.includes(profB)) {
          totB++;
          countsB.set(ch.mn, (countsB.get(ch.mn) || 0) + 1);
        }
      }

      const toTop = (m: Map<string, number>, tot: number) =>
        Array.from(m.entries())
          .map(([nakshatra, cnt]) => ({
            nakshatra,
            pct: Number(((cnt / Math.max(1, tot)) * 100).toFixed(1)),
          }))
          .sort((a, b) => b.pct - a.pct)
          .slice(0, 6);

      return NextResponse.json({
        groupA: toTop(countsA, totA),
        groupB: toTop(countsB, totB),
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('Insights API error:', err);
    return NextResponse.json({ error: 'Failed to compute insights.' }, { status: 500 });
  }
}
