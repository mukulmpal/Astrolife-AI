import {it} from 'node:test';
import assert from 'node:assert/strict';
import {validatePeople,rolling,report,scores} from './marriage-holdout.mjs';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
const excluded=new Set(read('docs/phase2j/exclusions.json').ids);
const old=read('src/data/astroBank.json').find(p=>excluded.has(createHash('sha256').update(p.name.trim().toLowerCase()+'|'+p.birthDate).digest('hex')));
const p={id:'fixture',name:'Test Subject',birthDate:'1998-12-31',birthTime:'01:30',birthPlace:'Delhi',
  latitude:28,longitude:77,tz:5.5,roddenRating:'A',sourceCitation:'fixture',gender:'male',genderSource:'fixture',
  independentReview:true,coupleId:'pair',spouseName:'Test Partner',spouseBirthDate:'1999-01-28'};
it('screens development members and spouses, duplicates and leakage',()=>{
  validatePeople([p]);
  assert.throws(()=>validatePeople([p,p]));
  for(const change of [{name:old.name,birthDate:old.birthDate},{spouseName:old.name},{gender:''},{ceremonyDate:'2020-01-01'},{genderSource:''}])
    assert.throws(()=>validatePeople([{...p,...change}]));
});
it('three arms and monthly origin boundaries, no lookahead',()=>{
  const d={direct:4,met:6,signals:['P1']};
  assert.deepEqual(scores(d,{o4:true,o5:false,o6:false,o7:true}),[90,63.5,59.75]);
  const rows=Array.from({length:37},(_,m)=>({m,gap:0,scores:[m,-m,1]}));
  for(const width of [24,36]){
    const windows=rolling(rows,width);
    assert.equal(windows.length,38-width);
    assert.deepEqual(windows[0].picks,[width-1,null,0]);
    assert.equal(windows.at(-1).picks[0],36);
  }
});
it('requires verified matched labels, counts abstentions and rejects empty estimates',()=>{
  const pred=[{id:'x',windows:[{start:24000,width:24,picks:[24000,24002,null]}]}];
  const label={id:'x',ceremonyVerified:true,datePrecision:'day',ceremonyDate:'2000-01-01',ceremonySource:'fixture',reviewer:'fixture'};
  assert.throws(()=>report(pred,[]));
  assert.throws(()=>report(pred,[{...label,ceremonyVerified:false}]));
  assert.match(report(pred,[label]),/Combined\|0.00%\|0.00%\|0.00%\|0.00%\|100.00%/);
  assert.match(report([],[]),/No estimate/);
});
