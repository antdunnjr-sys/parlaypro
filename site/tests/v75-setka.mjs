import assert from 'node:assert/strict';
import {parseSetka,setkaHistory} from '../netlify/lib/setka-cup.mjs';
import {createHandler} from '../netlify/functions/table-tennis-matches.mjs';

const now=Date.parse('2026-12-07T11:00:00Z'),start=new Date(now+3600000).toISOString();
const one={id:1,firstName:'Jane',lastName:'Player'},two={id:2,firstName:'Alex',lastName:'Test'};
const row={id:101,player1:one,player2:two,player1Score:'0',player2Score:'0',statusId:1,startDate:start,technicalResult:0};
const final={...row,id:102,statusId:3,winner:one,player1Score:'3',player2Score:'1',
  startDate:new Date(now-86400000).toISOString()};
const bad={...final,id:103,winner:two};
const technical={...final,id:104,technicalResult:1};
const parsed=parseSetka([{matches:[row,row,final,bad,technical,{...row,id:105,statusId:2}]}]);
assert.equal(parsed.length,4);
assert.equal(parsed.find(m=>m.id==='setka:101').sides[0].score,null);
assert.equal(parsed.find(m=>m.id==='setka:105').sides[0].score,0);
const q={key:'table_tennis_setka_cup',event:'original-quote',market:'h2h',match:'Alex Test @ Jane Player',
  subject:'Jane Player',start};
const load=async date=>date==='2026-12-07'?parsed.filter(m=>m.status==='scheduled'):parsed;
const history=await setkaHistory(q,load,now);
assert.deepEqual(history.samples,[{id:'setka:102',date:final.startDate,value:1}]);
assert.equal(await setkaHistory({...q,market:'totals'},load,now),null);
assert.equal(await setkaHistory(q,async()=>parseSetka([{matches:[row,{...row,id:11}]}]),now),null);
const handler=createHandler({key:()=>'',now:()=>now,publicFeed:async()=>parsed});
const response=await handler({});
assert.equal(response.statusCode,200);
assert.equal(JSON.parse(response.body).source,'Setka Cup');
assert.equal(JSON.parse(response.body).matches.length,4);
let t=now,offline=false;
const cached=createHandler({key:()=>'',now:()=>t,publicFeed:async()=>{
 if(offline)throw Error('Feed offline');
 return parsed;
}});
assert.equal(JSON.parse((await cached({})).body).stale,false);
offline=true;t+=60000;
assert.equal(JSON.parse((await cached({})).body).stale,true);
t+=900001;
assert.equal((await cached({})).statusCode,502);
console.log('V75 public Setka scores, strict upcoming match identity and independent history passed');
