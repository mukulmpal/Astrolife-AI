// Phase 2I research only. Operational definitions from the supplied sheet,
// not independently verified book rules. Never feed these into P1–P8.
import { getNak, RASHIS, type ChartData } from "./calculations";
import { doesSignAspect } from "./jaimini";
import type { MarriageTimingInput } from "./marriage-timing-kn-rao";
import { gradedDailyScore, type MonthDay } from "./marriage-months";

const house = (h?: number): h is number => Number.isInteger(h) && h! >= 1 && h! <= 12;
const validSign = (s?:string) => (RASHIS as readonly string[]).indexOf(s ?? "");
function axis(lord: string, h: number) {
  const aspects = lord === "Saturn" ? [3,10] : lord === "Mars" ? [4,8] : lord === "Jupiter" ? [5,9] : [];
  return [1,7].some(target => target === h || aspects.includes((target-h+12)%12+1));
}

export function observations(i: MarriageTimingInput, chart: ChartData) {
  const pd = i.pratyantardasha?.lord;
  const h1 = i.natalPlanets?.[pd ?? ""]?.house;
  const h9 = i.d9Planets?.[pd ?? ""]?.house;
  const o4 = !pd || !house(h1) || !house(h9) ? null :
    [h1,h9].some(h => axis(pd,h) || [12,2,6,8].includes(h));
  const ll = chart.planets[i.d1LagnaLord ?? ""]?.lon;
  const sl = chart.planets[i.d1SeventhLord ?? ""]?.lon;
  const stars = [ll,sl,ll!+sl!].map(lon => Number.isFinite(lon) ? getNak(lon!).lord : "");
  const o5 = stars.every(lord => lord && house(i.transitPlanetHouses?.[lord])) ?
    stars.some(lord => axis(lord,i.transitPlanetHouses![lord])) : null;
  const transits = [i.transitSeventhLord?.sign,i.transitVenus?.sign].map(validSign);
  const natal = [i.natalPlanets?.[i.d1LagnaLord ?? ""]?.sign,
    i.d9Planets?.[i.d1LagnaLord ?? ""]?.sign].map(validSign);
  const o6 = [...transits,...natal].includes(-1) ? null :
    transits.some(t => natal.some(n => (t-n)%4 === 0));
  const ul = validSign(i.upapadaSign);
  const lords = [i.currentMahadasha,i.currentAntardasha,pd];
  const o7 = ul < 0 || !i.upapadaLord || !lords.every(l => l && validSign(i.natalPlanets?.[l]?.sign)>=0)
    ? null : lords.some(l => l === i.upapadaLord || doesSignAspect(ul,validSign(i.natalPlanets?.[l!]?.sign)));
  return { o4,o5,o6,o7 };
}

export function hybridScores(day: MonthDay, obs: ReturnType<typeof observations>) {
  const expanded = gradedDailyScore(day.met);
  const direct = gradedDailyScore(day.direct);
  const hybrid = (direct + expanded)/2;
  const dasha = 50 * Number(day.signals.includes("P1")) + 50 * Number(day.signals.includes("P2"));
  const boost = (value: boolean | null) => value === null ? hybrid : 0.9*hybrid + (value ? 10 : 0);
  const values = Object.values(obs).filter(v => v !== null);
  const support = values.length ? 100*values.filter(Boolean).length/values.length : hybrid;
  return { expanded, direct, hybrid, dasha:0.75*hybrid+0.25*dasha,
    o4:boost(obs.o4),o5:boost(obs.o5),o6:boost(obs.o6),o7:boost(obs.o7),
    combined:0.65*hybrid+0.25*dasha+0.1*support };
}
