import assert from 'node:assert/strict';
import {createLiveCache} from '../live-cache.mjs';
import {createApp} from '../server.mjs';
let now=1000000,calls=0,fail=false,final=false,active=0,peak=0;
const fetcher=async u=>{calls++;active++;peak=Math.max(peak,active);await new Promise(r=>setTimeout(r,10));active--;assert.equal(u.hostname,'site.api.espn.com');if(fail)return new Response(null,{status:503});return Response.json(u.pathname.endsWith('scoreboard')?{events:[{id:'1'}]}:{header:{competitions:[{id:u.searchParams.get('event'),competitors:[{score:'0'}],status:{type:{completed:final}}}]},boxscore:{players:[{team:{id:'1'}}],teams:[{secret:'unused'}]},plays:['unused']});};
const cache=createLiveCache({fetcher,clock:()=>now}),path='basketball/nba';
const board=()=>cache('scoreboard',path,'20261207'),summary=()=>cache('summary',path,'1');
assert.equal((await cache('summary','https://evil.test','1')).status,400);assert.equal((await cache('summary',path,'../1')).status,400);assert.equal(calls,0);
const batch=await Promise.all(Array.from({length:20},board));assert.equal(calls,1);assert.ok(batch.every(x=>x.status===200));await board();assert.equal(calls,1);
const s=await summary();assert.equal(s.data.payload.boxscore.teams,undefined);assert.equal(s.data.payload.plays,undefined);assert.equal(s.data.payload.header.competitions[0].competitors[0].score,'0');assert.equal(calls,2);
now+=20000;await summary();assert.equal(calls,3);await board();assert.equal(calls,3);now+=6000;fail=true;const stale=await board();assert.equal(stale.data.stale,true);assert.equal(stale.data.fetchedAt,1000000);await board();assert.equal(calls,4);
now+=31000;fail=false;final=true;await summary();const n=calls;now+=120000;await summary();assert.equal(calls,n);now+=500000;await summary();assert.equal(calls,n+1);
const burst=await Promise.all(Array.from({length:10},(_,i)=>cache('summary',path,String(i+100))));assert.equal(burst.filter(x=>x.status===200).length,4);assert.ok(peak<=4);
const mismatch=createLiveCache({fetcher:async()=>Response.json({header:{competitions:[{id:'wrong',competitors:[]}]}})});assert.equal((await mismatch('summary',path,'1')).status,503);
const server=createApp();await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const base='http://127.0.0.1:'+server.address().port;assert.equal((await fetch(base+'/api/live-summary?path=bad&event=1')).status,400);assert.equal((await fetch(base+'/live-cache.mjs')).status,404);}finally{server.close();}
console.log('V93 cache: deduplication, TTL, stale fallback, cooldown, final cache, concurrency, validation, HTTP routes passed');
