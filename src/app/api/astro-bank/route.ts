import { researchRating } from "@/lib/astro-bank-quality.mjs";
import { NextRequest, NextResponse } from "next/server";
import astroBankData from "@/data/astroBank.json";

interface RawEntry {
  name: string;
  country: string;
  category: string;
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  latitude: number | null;
  longitude: number | null;
  tz: number | null;
  roddenRating?: "AA" | "A" | "B" | "C" | "DD" | "Unverified" | string;
  sourceCitation?: string;
}

const entries: RawEntry[] = (astroBankData as RawEntry[]).map(entry => ({ ...entry, roddenRating: researchRating(entry) }));

// Precompute metadata once in memory
const countryCountMap = new Map<string, number>();
const catCountMap = new Map<string, Map<string, number>>();

for (const p of entries) {
  const c = p.country || "other";
  countryCountMap.set(c, (countryCountMap.get(c) ?? 0) + 1);

  if (!catCountMap.has(c)) {
    catCountMap.set(c, new Map());
  }
  const innerMap = catCountMap.get(c)!;
  const cat = p.category || "other";
  innerMap.set(cat, (innerMap.get(cat) ?? 0) + 1);
}

const countries = Array.from(countryCountMap.entries())
  .map(([name, count]) => ({ name, count }))
  .sort((a, b) => b.count - a.count);

const categoriesByCountry: Record<string, Array<{ name: string; count: number }>> = {};
for (const [c, map] of catCountMap.entries()) {
  categoriesByCountry[c] = Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

const roddenCountMap = new Map<string, number>();
for (const p of entries) {
  const r = p.roddenRating || "Unverified";
  roddenCountMap.set(r, (roddenCountMap.get(r) ?? 0) + 1);
}

const roddenRatings = Array.from(roddenCountMap.entries())
  .map(([name, count]) => ({ name, count }))
  .sort((a, b) => b.count - a.count);

const cachedMeta = {
  countries,
  categoriesByCountry,
  roddenRatings,
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    if (type === "meta") {
      return NextResponse.json(
        { ok: true, data: cachedMeta },
        {
          headers: {
            "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200",
          },
        }
      );
    }

    const country = searchParams.get("country");
    const category = searchParams.get("category");
    const roddenRating = searchParams.get("roddenRating")?.trim();
    const search = searchParams.get("search")?.trim().toLowerCase();

    if (!country && !category && !search && !roddenRating) {
      return NextResponse.json({ ok: true, data: [] });
    }

    let filtered = entries;

    if (country) {
      filtered = filtered.filter((p) => p.country === country);
    }

    if (category) {
      filtered = filtered.filter((p) => p.category === category);
    }

    if (roddenRating) {
      if (roddenRating === "AA_A") {
        filtered = filtered.filter((p) => p.roddenRating === "AA" || p.roddenRating === "A");
      } else {
        filtered = filtered.filter((p) => (p.roddenRating || "Unverified") === roddenRating);
      }
    }

    if (search) {
      // Intelligent multi-field search and relevance ranking
      const searchTerms = search.split(/\s+/).filter(Boolean);
      
      filtered = filtered.filter((p) => {
        const name = p.name.toLowerCase();
        const place = (p.birthPlace || "").toLowerCase();
        const cat = (p.category || "").toLowerCase();
        const cntry = (p.country || "").toLowerCase();
        const full = `${name} ${place} ${cat} ${cntry}`;
        return searchTerms.every((term) => full.includes(term));
      });

      // Rank exact & prefix matches on name higher
      filtered.sort((a, b) => {
        const aName = a.name.toLowerCase();
        const bName = b.name.toLowerCase();
        const aExact = aName === search ? 1 : 0;
        const bExact = bName === search ? 1 : 0;
        if (aExact !== bExact) return bExact - aExact;

        const aStarts = aName.startsWith(search) ? 1 : 0;
        const bStarts = bName.startsWith(search) ? 1 : 0;
        if (aStarts !== bStarts) return bStarts - aStarts;

        return a.name.localeCompare(b.name);
      });

      // Sort alphabetically if not search-ranked
      if (!search) {
        filtered.sort((a, b) => a.name.localeCompare(b.name));
      }
    }

    // Enforce safety limit and optional pagination across all queries to prevent memory bloat
    const limitParam = parseInt(searchParams.get("limit") || "60", 10);
    const safeLimit = Math.min(Math.max(isNaN(limitParam) ? 60 : limitParam, 1), 100);
    const offsetParam = parseInt(searchParams.get("offset") || "0", 10);
    const safeOffset = Math.max(isNaN(offsetParam) ? 0 : offsetParam, 0);

    const paginated = filtered.slice(safeOffset, safeOffset + safeLimit);

    return NextResponse.json(
      { ok: true, data: paginated, total: filtered.length, limit: safeLimit, offset: safeOffset },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=1800",
        },
      }
    );
  } catch (error) {
    console.error("Error in /api/astro-bank route:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch astro bank data" },
      { status: 500 }
    );
  }
}
