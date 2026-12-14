import type { ChartData } from "./calculations";
import type { MarriageTimingInput, MarriageTimingResult } from "./marriage-timing-kn-rao";
import { directTransitCount } from "./marriage-timing-kn-rao";

export type MonthDay = {
  date: string; met: number; direct: number; gap: number | null; retro: boolean;
  signals: string[];
};

// Smallest angular separation from Jupiter's conjunction or full aspects.
export function jupiterGap(lon?: number, target?: number) {
  if (!Number.isFinite(lon) || !Number.isFinite(target)) return null;
  return Math.min(...[0,120,180,240].map(angle =>
    Math.abs(((target! - lon! - angle + 540) % 360 + 360) % 360 - 180)));
}

export function monthDay(date: string, chart: ChartData, i: MarriageTimingInput, r: MarriageTimingResult): MonthDay {
  const ll = chart.planets[i.d1LagnaLord ?? ""]?.lon;
  const sl = chart.planets[i.d1SeventhLord ?? ""]?.lon;
  const karaka = i.gender === "female" ? "Mars" : i.gender === "male" ? "Venus" : undefined;
  const targets = [Number.isFinite(ll) && Number.isFinite(sl) ? ll! + sl! : undefined,
    karaka ? chart.planets[karaka]?.lon : undefined];
  const gaps = targets.map(t => jupiterGap(i.transitJupiter?.lon,t)).filter(g => g !== null);
  const signals = Object.values(r.parameters).filter(p => p.fulfilled).map(p => p.id.split("_")[0]);
  return { date, signals, met: signals.length, direct: directTransitCount(i,r.parameters),
    gap: gaps.length ? Math.min(...gaps) : null,
    retro: [i.transitJupiter,i.transitSaturn,i.transitLagnaLord,i.transitSeventhLord].some(p => p?.retrograde) };
}

export function gradedDailyScore(fulfilledCount: number): number {
  if (fulfilledCount >= 7) return 100;
  if (fulfilledCount === 6) return 90;
  if (fulfilledCount === 5) return 70;
  if (fulfilledCount === 4) return 40;
  if (fulfilledCount === 3) return 15;
  return 0;
}

export function coupleDailyScore(countA: number, countB: number): number {
  const sa = gradedDailyScore(countA);
  const sb = gradedDailyScore(countB);
  const lo = Math.min(sa, sb);
  const avg = (sa + sb) / 2;

  if (Math.min(countA, countB) >= 4) {
    return 0.6 * lo + 0.4 * avg;
  }
  return Math.min(25, 0.8 * lo + 0.2 * avg);
}

export function rankMarriageMonths(days: MonthDay[], partner?: MonthDay[]) {
  const other = partner && new Map(partner.map(d => [d.date,d]));
  const groups = new Map<string,(MonthDay & { dayScore: number })[]>();
  for (const d of days) {
    const b = other?.get(d.date);
    if (other && !b) continue;
    const key = d.date.slice(0,7);
    const rows = groups.get(key) ?? [];
    const dayScore = !b ? gradedDailyScore(d.direct) : coupleDailyScore(d.direct, b.direct);
    // Both partners are evaluated on the same local calendar date.
    rows.push(!b ? { ...d, dayScore } : { date:d.date, met:Math.min(d.met,b.met), direct:Math.min(d.direct,b.direct),
      gap:d.gap === null || b.gap === null ? null : Math.max(d.gap,b.gap), retro:d.retro || b.retro,
      signals:d.signals.filter(id => b.signals.includes(id)), dayScore });
    groups.set(key,rows);
  }
  const all = Array.from(groups, ([key, rows]) => {
    const [y,m] = key.split("-").map(Number);
    const total = new Date(Date.UTC(y,m,0)).getUTCDate();
    const n = rows.length;
    const strong = rows.filter(d => d.met >= 6).length;
    const direct = rows.filter(d => d.direct >= 6).length;
    const gaps = rows.flatMap(d => d.gap === null ? [] : [d.gap]);
    const gap = gaps.length === n ? gaps.reduce((s,g) => s+g,0)/n : null;
    const counts = new Map<string,number>();
    for (const row of rows) for (const id of row.signals) counts.set(id,(counts.get(id) ?? 0)+1);
    const index = rows.reduce((s,d) => s + d.dayScore, 0) / n;
    return { key, month:new Date(key+"-01").toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"}),
      n,total,strong,direct,gap,index,retro:rows.filter(d=>d.retro).length,
      reasons:[...counts].sort((a,b)=>b[1]-a[1]).slice(0,3), eligible:n === total };
  });
  const ranked = all.filter(m=>m.eligible && m.direct > 0).sort((a,b)=>
    b.index-a.index || (a.gap ?? Infinity)-(b.gap ?? Infinity) || a.key.localeCompare(b.key));
  return { all, ranked };
}
