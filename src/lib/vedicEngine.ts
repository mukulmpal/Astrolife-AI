export type PlanetName =
  | 'Sun' | 'Moon' | 'Mars' | 'Mercury'
  | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';

export interface PlanetPlacement {
  rashiNum: number;
  longitude?: number;
  pada?: number;
}

export interface ChartPayload {
  name?: string;
  lagnaNum: number;
  lagnaLongitude?: number;
  planets: Partial<Record<PlanetName, PlanetPlacement>>;
}

export interface DrishtiBeam {
  from: string;
  to: string;
  aspectHouse: number;
  nature: 'benefic' | 'malefic';
}

export interface GocharStatus {
  sadeSatiPhase: 'Rising (12th)' | 'Peak (1st)' | 'Setting (2nd)' | null;
  dhaiya: '4th House' | '8th (Ashtama Shani)' | null;
  guruBal: boolean;
  summary: string[];
}

const SPECIAL_ASPECTS: Partial<Record<PlanetName, number[]>> = {
  Mars: [4, 7, 8],
  Jupiter: [5, 7, 9],
  Saturn: [3, 7, 10],
};

const BENEFICS = new Set<PlanetName>(['Jupiter', 'Venus', 'Mercury', 'Moon']);

export function getNavamsaSign(p: PlanetPlacement): number {
  if (typeof p.longitude === 'number') {
    const padaIndex = Math.floor((((p.longitude % 360) + 360) % 360) / (30 / 9));
    return padaIndex % 12;
  }
  const padaOffset = Math.max(1, Math.min(4, p.pada ?? 1)) - 1;
  return (p.rashiNum * 4 + padaOffset) % 12;
}

export function buildD9Chart(d1: ChartPayload): {
  d9: ChartPayload;
  vargottama: PlanetName[];
} {
  const vargottama: PlanetName[] = [];
  const d9Planets: ChartPayload['planets'] = {};

  const d9Lagna =
    typeof d1.lagnaLongitude === 'number'
      ? getNavamsaSign({ rashiNum: d1.lagnaNum, longitude: d1.lagnaLongitude })
      : (d1.lagnaNum * 4) % 12;

  (Object.keys(d1.planets) as PlanetName[]).forEach((planet) => {
    const placement = d1.planets[planet];
    if (!placement) return;
    const d9Sign = getNavamsaSign(placement);
    d9Planets[planet] = { rashiNum: d9Sign };
    if (d9Sign === placement.rashiNum) {
      vargottama.push(planet);
    }
  });

  return {
    d9: { name: `${d1.name || 'Chart'} (D9 Navamsa)`, lagnaNum: d9Lagna, planets: d9Planets },
    vargottama,
  };
}

export function computeDrishtiBeams(
  chart: ChartPayload,
  selectedPlanet: PlanetName | null
): DrishtiBeam[] {
  const targets = selectedPlanet
    ? [selectedPlanet]
    : (Object.keys(chart.planets) as PlanetName[]);

  const beams: DrishtiBeam[] = [];

  for (const planet of targets) {
    const p = chart.planets[planet];
    if (!p) continue;

    const planetHouse = ((p.rashiNum - chart.lagnaNum + 12) % 12) + 1;
    const aspects = SPECIAL_ASPECTS[planet] ?? [7];
    const nature = BENEFICS.has(planet) ? 'benefic' : 'malefic';

    for (const asp of aspects) {
      const targetHouse = ((planetHouse - 1 + (asp - 1)) % 12) + 1;
      beams.push({
        from: `g:${planet}`,
        to: `h:${targetHouse}`,
        aspectHouse: asp,
        nature,
      });
    }
  }

  return beams;
}

export function computeGocharOverlay(
  userMoonSign: number,
  transits: { planet: string; signNum: number }[]
): GocharStatus {
  const saturn = transits.find((t) => t.planet === 'Saturn');
  const jupiter = transits.find((t) => t.planet === 'Jupiter');

  let sadeSatiPhase: GocharStatus['sadeSatiPhase'] = null;
  let dhaiya: GocharStatus['dhaiya'] = null;
  let guruBal = false;
  const summary: string[] = [];

  if (saturn) {
    const offset = (saturn.signNum - userMoonSign + 12) % 12;
    if (offset === 11) sadeSatiPhase = 'Rising (12th)';
    else if (offset === 0) sadeSatiPhase = 'Peak (1st)';
    else if (offset === 1) sadeSatiPhase = 'Setting (2nd)';
    else if (offset === 3) dhaiya = '4th House';
    else if (offset === 7) dhaiya = '8th (Ashtama Shani)';

    if (sadeSatiPhase) summary.push(`Sade Sati Active: ${sadeSatiPhase}`);
    if (dhaiya) summary.push(`Shani Dhaiya: ${dhaiya}`);
  }

  if (jupiter) {
    const offset = (jupiter.signNum - userMoonSign + 12) % 12;
    if ([1, 4, 6, 8, 10].includes(offset)) {
      guruBal = true;
      summary.push(`Guru-Bal Favorable (${offset + 1}th from Moon)`);
    }
  }

  if (summary.length === 0) {
    summary.push('Neutral major transit phase from Natal Moon');
  }

  return { sadeSatiPhase, dhaiya, guruBal, summary };
}
