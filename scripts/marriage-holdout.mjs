// Blind runner. Forecasting has no outcome input. Keep all participant files outside the repo.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createJiti} from 'jiti';
import {calendarDay,reliableBirth} from '../src/lib/astro-bank-quality.mjs';

const load=createJiti(import.meta.url);
const lib=n=>load('../src/lib/astro-engine/'+n+'.ts');
const {calculateChart}=lib('calculations');
const {createMarriageTimingBuilder}=lib('marriage-window-scanner');
const {analyzeMarriageTimingKNRao}=lib('marriage-timing-kn-rao');
const {observations,hybridScores}=lib('marriage-hybrid');
const {monthDay}=lib('marriage-months');
const {weddingNoon}=lib('marriage-evidence');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const local=p=>new URL('../'+p,import.meta.url);
const digest=s=>createHash('sha256').update(s).digest('hex');
const excluded=new Set(read(local('docs/phase2j/exclusions.json')).ids);
const bank=read(local('src/data/astroBank.json'));
const key=p=>digest(p.name.trim().toLowerCase()+'|'+p.birthDate);
const dev=bank.filter(p=>excluded.has(key(p)));
const births=new Set(dev.map(p=>p.birthDate));
const norm=s=>s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const names=new Set(dev.map(p=>norm(p.name)));
const arms=['Previous graded','Hybrid + O4 + O5','Combined'];
const horizons=[24,36];
const valid=s=>typeof s==='string' && !!s.trim();
const check=(ok,msg)=>{if(!ok) throw Error(msg);};
check(excluded.size===105 && new Set(dev.map(key)).size===105,'Exclusion set mismatch');
const month=s=>Number(s.slice(0,4))*12+Number(s.slice(5,7))-1;
const iso=n=>new Date(Date.UTC(Math.floor(n/12),n%12,1)).toISOString().slice(0,7);
const fields='id name birthDate birthTime birthTimeConfirmed latitude longitude tz tzEstimated birthPlace roddenRating sourceCitation gender genderSource spouseName spouseBirthDate coupleId independentReview'.split(' ');
export function validatePeople(people){
  const seen=new Set();
  for(const p of people){
    check(Object.keys(p).every(k=>fields.includes(k)),'Unexpected field in blinded features');
    check(reliableBirth(p)&&['male','female'].includes(p.gender)&&valid(p.genderSource)&&valid(p.birthPlace),'Birth/P6 provenance required');
    check(p.independentReview===true && valid(p.id)&&valid(p.coupleId)&&valid(p.name)&&valid(p.spouseName)&&calendarDay(p.spouseBirthDate),'Independent couple review required');
    for(const person of [p,{name:p.spouseName,birthDate:p.spouseBirthDate}]){
      check(!excluded.has(key(person))&&!births.has(person.birthDate)&&!names.has(norm(person.name)),'Possible development overlap');
    }
    for(const k of ['id:'+p.id,'pair:'+p.coupleId,'person:'+norm(p.name)+p.birthDate,'person:'+norm(p.spouseName)+p.spouseBirthDate]){
      check(!seen.has(k),'Duplicate person or couple'); seen.add(k);
    }
  }
}

export function scores(day,obs){
  const s=hybridScores(day,obs);
  return [s.expanded,(s.o4+s.o5)/2,s.combined];
}

export function rolling(rows,width){
  const result=[];
  for(let i=0;i+width<=rows.length;i++){
    const choices=rows.slice(i,i+width).filter(r=>r.scores);
    const picks=arms.map((_,a)=>choices.filter(r=>r.scores[a]>0).sort((x,y)=>
      y.scores[a]-x.scores[a]||x.gap-y.gap||x.m-y.m)[0]?.m ?? null);
    result.push({start:rows[i].m,width,picks});
  }
  return result;
}

function forecast(p){
  const chart=calculateChart('Holdout',p.birthDate,p.birthTime,p.birthPlace,p.latitude,p.longitude,p.tz);
  const build=createMarriageTimingBuilder(chart,p.gender);
  const rows=[];
  // Fixed origin after the 18th birthday. Last complete data month November 2026.
  for(let m=month(p.birthDate)+217;m<=month('2026-11');m++){
    const count=new Date(Date.UTC(Math.floor(m/12),m%12+1,0)).getUTCDate();
    const sums=[0,0,0];
    let gap=0, complete=true;
    for(let n=1;n<=count;n++){
      const date=iso(m)+'-'+String(n).padStart(2,'0');
      const input=build(weddingNoon(date,p.tz));
      const r=analyzeMarriageTimingKNRao(input);
      if(Object.values(r.parameters).some(v=>v.status==='unavailable')){complete=false;break;}
      const d=monthDay(date,chart,input,r);
      gap+=d.gap??Infinity;
      scores(d,observations(input,chart)).forEach((s,j)=>sums[j]+=s);
    }
    rows.push({m,gap:gap/count,scores:complete?sums.map(s=>s/count):null});
  }
  return {id:p.id,windows:horizons.flatMap(h=>rolling(rows,h))};
}

export function report(predictions,labels){
  const outcomes=new Map(labels.map(l=>[l.id,l]));
  check(outcomes.size===labels.length&&labels.length===predictions.length,'Unpaired outcomes');
  const lines=['# Phase 2J · Blind out-of-sample report','',
    'Development exclusions: 105 reconstructed profile keys. Both partners screened.','',
    'Verified holdout couples: '+labels.length+'.',''];
  if(!labels.length) return lines.concat('**No estimate available.** No verified independent ceremony labels supplied. Neither horizon was evaluated. No development or synthetic data substituted.','').join('\n');
  for(const h of horizons){
    const groups=predictions.map(p=>{
      const l=outcomes.get(p.id);
      check(l?.ceremonyVerified===true&&l.datePrecision==='day'&&calendarDay(l.ceremonyDate)&&valid(l.ceremonySource)&&valid(l.reviewer)&&l.ceremonyDate<'2026-12-01','Unverified ceremony');
      const target=month(l.ceremonyDate);
      return p.windows.filter(w=>w.width===h&&w.start<=target&&target<w.start+h).map(w=>
        w.picks.map(v=>v===null?Infinity:Math.abs(v-target)));
    }).filter(g=>g.length);
    lines.push('## '+h+' months','',groups.length+' couples with event-containing windows. '+(labels.length-groups.length)+' outside coverage.','');
    if(!groups.length) continue;
    lines.push('|Arm|Exact|±1|±2|±3|Abstain|','|---|---:|---:|---:|---:|---:|');
    arms.forEach((name,a)=>{
      const rates=[0,1,2,3,null].map(k=>(100*groups.reduce((s,g)=>s+g.filter(e=>k===null?!Number.isFinite(e[a]):e[a]<=k).length/g.length,0)/groups.length).toFixed(2)+'%');
      lines.push('|'+[name,...rates].join('|')+'|');
    });
    lines.push('');
  }
  return lines.concat('Conditional month localization only. One vote per couple per horizon. Abstentions count as misses. No event-occurrence accuracy inferred.','').join('\n');
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [, ,mode,file,out,hash]=process.argv;
  if(mode==='predict'){
    const people=read(file);
    validatePeople(people);
    const data=JSON.stringify(people.map(forecast));
    fs.writeFileSync(out,data,{flag:'wx',mode:0o600});
    console.log(digest(data));
  }else if(mode==='score'){
    const data=fs.readFileSync(file,'utf8');
    check(valid(hash)&&digest(data)===hash,'Prediction digest mismatch');
    console.log(report(JSON.parse(data),read(out)));
  }else throw Error('Use predict profiles.json forecasts.json or score forecasts.json labels.json sealedDigest');
}
