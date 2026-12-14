import type { ChartPayload, PlanetName } from '../../lib/vedicEngine';

export const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
export const SANSKRIT = ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrishchika','Dhanu','Makara','Kumbha','Meena'];
export const NAKS = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishtha','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
export const LORDS = ['Ketu','Venus','Sun','Moon','Mars','Rahu','Jupiter','Saturn','Mercury'];
export const PLANETS: PlanetName[] = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Rahu','Ketu'];
const SIGN_LORDS = ['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
export type Kind = 'rashi' | 'nakshatra' | 'pada' | 'graha' | 'house' | 'person';
export const COLORS: Record<Kind,string> = {rashi:'#b8860b',nakshatra:'#8063b0',pada:'#8b8173',graha:'#237f69',house:'#3d79af',person:'#b05c7c'};
export interface CosmosChart {
  name?: string;
  lagnaNum: number;
  lagnaLon?: number;
  lagnaRashi?: string;
  planets: Record<string, {
    lon?: number;
    signNum?: number;
    sign?: string;
    house?: number;
    nakshatra?: string;
  }>;
}
export interface BankPerson {
  id: number;
  name: string;
  moonNakshatra?: string;
  moonSign?: string;
  lagna?: string;
  confidence: string;
  birthPlace: string;
}

// Older saved charts may contain only sign indices or sidereal longitudes.
export function planetSign(planet?: CosmosChart['planets'][string]) {
  if (planet?.sign && SIGNS.includes(planet.sign)) return planet.sign;
  if (planet?.signNum !== undefined && SIGNS[planet.signNum]) return SIGNS[planet.signNum];
  const lon = planet?.lon;
  if (typeof lon === 'number' && Number.isFinite(lon)) {
    return SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)];
  }
}

// Saved and inspected charts use signNum/lon. The insights engine uses rashiNum/longitude.
export function toChartPayload(chart: CosmosChart): ChartPayload {
  const planets: ChartPayload['planets'] = {};
  for (const key of PLANETS) {
    const p = chart.planets[key];
    const sign = planetSign(p);
    if (!sign) continue;
    planets[key] = {
      rashiNum: SIGNS.indexOf(sign),
      longitude: Number.isFinite(p.lon) ? p.lon : undefined,
    };
  }
  return {
    name: chart.name,
    lagnaNum: chart.lagnaNum,
    lagnaLongitude: Number.isFinite(chart.lagnaLon) ? chart.lagnaLon : undefined,
    planets,
  };
}

export function fromD9Chart(d9: ChartPayload): CosmosChart {
  const planets: CosmosChart['planets'] = {};
  for (const key of PLANETS) {
    const p = d9.planets[key];
    if (p) planets[key] = { signNum: p.rashiNum };
  }
  return { name: d9.name, lagnaNum: d9.lagnaNum, planets };
}
export interface GraphNode { id:string;label:string;subtitle:string;kind:Kind;position:[number,number,number];size:number;pattern?:string;personId?:number }
export interface GraphEdge { source:string;target:string;reason:string }
export interface CosmosGraph { nodes:GraphNode[];edges:GraphEdge[] }
function orbit(a:number,r:number,y:number):[number,number,number] { return [Math.cos(a)*r,y,Math.sin(a)*r]; }

// Positions describe a knowledge map, not physical distances or a sky simulation.
export function buildCosmos(chart:CosmosChart|null, people:BankPerson[]=[]):CosmosGraph {
  const nodes:GraphNode[]=[],edges:GraphEdge[]=[];
  const add=(source:string,target:string,reason:string)=>edges.push({source,target,reason});
  SIGNS.forEach((label,i)=>{
    nodes.push({id:`r:${i}`,label,subtitle:SANSKRIT[i],kind:'rashi',position:orbit(i*Math.PI/6,25,0),size:0.72,pattern:`lagna:${i}`});
    add(`r:${i}`,`g:${SIGN_LORDS[i]}`,`${label} is ruled by ${SIGN_LORDS[i]} in the classical seven-planet rulership system.`);
  });
  NAKS.forEach((label,i)=>{
    const a=(i+0.5)*Math.PI*2/27,pos=orbit(a,37,Math.sin(a*3)*2.5);
    nodes.push({id:`n:${i}`,label,subtitle:`${LORDS[i%9]} · 4 padas`,kind:'nakshatra',position:pos,size:0.36,pattern:`nak:${label}`});
    add(`n:${i}`,`g:${LORDS[i%9]}`,`${LORDS[i%9]} is the Vimshottari lord of ${label}.`);
    for(let p=0;p<4;p++){
      const id=`p:${i}:${p}`,s=Math.floor((i*4+p)/9),t=p*Math.PI/2;
      nodes.push({id,label:`${label} · Pada ${p+1}`,subtitle:`${SIGNS[s]} · 3°20′ segment`,kind:'pada',position:[pos[0]+Math.cos(t)*1.8,pos[1]+1.3+(p%2)*1.2,pos[2]+Math.sin(t)*1.8],size:0.12});
      add(id,`n:${i}`,`Pada ${p+1} is one of the four 3°20′ divisions of ${label}.`);
      add(id,`r:${s}`,`${label}, pada ${p+1}, falls in ${SIGNS[s]}.`);
    }
  });
  PLANETS.forEach((label,i)=>{
    const p=chart?.planets[label];
    const subtitle = p ? [planetSign(p), p.nakshatra].filter(Boolean).join(' · ') || 'Placement unavailable'
      : 'Graha · select a chart for placement';
    nodes.push({id:`g:${label}`,label,subtitle,kind:'graha',position:orbit(i*Math.PI*2/9,11,5+Math.sin(i)*2),size:label==='Sun'?0.8:0.48});
    if (!chart || !p) return;
    const lon = typeof p.lon === 'number' && Number.isFinite(p.lon) ? ((p.lon % 360) + 360) % 360 : undefined;
    const sign = lon === undefined ? SIGNS.indexOf(planetSign(p) ?? '') : Math.floor(lon / 30);
    if (sign < 0) return;
    const placement = lon === undefined ? `${label} is in ${SIGNS[sign]}.`
      : `${label} is at ${lon.toFixed(2)}° sidereal longitude, in ${SIGNS[sign]}.`;
    add(`g:${label}`, `r:${sign}`, placement);
    if (lon !== undefined) {
      const nak = Math.floor(lon / (40 / 3));
      add(`g:${label}`,`n:${nak}`,`${label} occupies ${NAKS[nak]} in this chart.`);
    }
    const h = ((sign - chart.lagnaNum + 12) % 12) + 1;
    add(`g:${label}`,`h:${h}`,`${label} occupies whole-sign house ${h}, counted from ${SIGNS[chart.lagnaNum]} Lagna.`);
  });
  if(chart) for(let i=0;i<12;i++){
    const sign=(chart.lagnaNum+i)%12;
    nodes.push({id:`h:${i+1}`,label:i===0?'Lagna':`House ${i+1}`,subtitle:SIGNS[sign],kind:'house',position:orbit(i*Math.PI/6,18,-7),size:i===0?0.7:0.25});
    add(`h:${i+1}`,`r:${sign}`,`Whole-sign house ${i+1} corresponds to ${SIGNS[sign]} for this Lagna.`);
  }
  const groupCounts=new Map<number,number>();
  people.forEach(p=>{
    const n=NAKS.indexOf(p.moonNakshatra??''); if(n<0)return;
    const idx=groupCounts.get(n)??0;groupCounts.set(n,idx+1);
    const center=nodes.find(x=>x.id===`n:${n}`)!.position;
    const a=idx*2.39996,r=3+Math.sqrt(idx)*0.52;
    nodes.push({id:`b:${p.id}`,label:p.name,subtitle:`${p.birthPlace} · ${p.confidence}`,kind:'person',position:[center[0]+Math.cos(a)*r,center[1]+4+(idx%5)*0.7,center[2]+Math.sin(a)*r],size:0.14,personId:p.id});
    add(`b:${p.id}`,`n:${n}`,`${p.name}'s indexed Moon nakshatra is ${p.moonNakshatra}. Data confidence: ${p.confidence}.`);
  });
  return {nodes,edges};
}
