import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createLiveCache} from '../site/live-cache.mjs';
import {createPointsCapture,responseDigest,extractPoints} from '../site/nba-points-ingest.mjs';
const fixtureFile=process.env.PP_NBA_TEST_SUMMARY;
if(!fixtureFile) throw Error('Set PP_NBA_TEST_SUMMARY to an authorized final NBA sample');
const buf=readFileSync(fixtureFile), sample=JSON.parse(buf);
const fixture=()=>structuredClone(sample);
const h=sample.header,c=h.competitions[0],id=String(c.id),start=Date.parse(c.date),now=start+3*3600000;
const sb={events:[{id,season:h.season,competitions:[c]}]};
const expect={start,seasonYear:h.season.year,seasonType:h.season.type,teams:Object.fromEntries(c.competitors.map(x=>[x.homeAway,{id:String(x.team.id),name:({NY:'NYK',SA:'SAS',GS:'GSW',NO:'NOP',UTAH:'UTA',WSH:'WAS',BRK:'BKN',PHO:'PHX',BK:'BKN'})[x.team.abbreviation]||x.team.abbreviation}]))};
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'mock-for-tests-only'};
const tick=()=>new Promise(r=>setImmediate(r));
test('narrow receipt, strict attempts and timestamp',()=>{
 const good=extractPoints(sample,id,expect,now,responseDigest(buf));
 assert.ok(good);assert.equal(good.observed_final_at,new Date(now).toISOString());assert.match(good.local_day,/^\d{4}-\d\d-\d\d$/);
 assert.equal(good.players.filter(x=>x.starter).length,10);assert.ok(good.players.every(x=>[x.fga,x.fta,x.points,x.minutes].every(Number.isFinite)));
 assert.doesNotMatch(JSON.stringify(good),/pickcenter|odds|publication/i);
 assert.equal(extractPoints(sample,id,expect,start+1000,responseDigest(buf)),null);
 assert.equal(extractPoints(sample,id,expect,now+3*86400000,responseDigest(buf)),null);
 const bad=fixture();bad.boxscore.players[0].statistics[0].athletes[0].starter=undefined;
 assert.equal(extractPoints(bad,id,expect,now,responseDigest(buf)),null);
 const wrong=structuredClone(expect);wrong.start+=60000;
 assert.equal(extractPoints(sample,id,wrong,now,responseDigest(buf)),null);
});
test('already-requested summary writes once; response and other sports unchanged',async()=>{
 const originals=[],writes=[];
 const fetcher=async(u,o={})=>{
  u=new URL(u);
  if(u.hostname.endsWith('supabase.co')){writes.push({u:String(u),body:JSON.parse(o.body),headers:o.headers});return new Response(null,{status:201});}
  originals.push(u.pathname);
  return u.pathname.endsWith('scoreboard')?new Response(JSON.stringify(sb)):new Response(buf);
 };
 const off=createLiveCache({fetcher,clock:()=>now});
 const points=createPointsCapture({env,fetcher,clock:()=>now});
 const live=createLiveCache({fetcher,pointsCapture:points,clock:()=>now});
 assert.deepEqual(await off('scoreboard','basketball/nba','20261210'),await live('scoreboard','basketball/nba','20261210'));
 const a=await off('summary','basketball/nba',id);
 assert.deepEqual(await live('summary','basketball/nba',id),a);
 assert.deepEqual(await live('summary','basketball/nba',id),a);
 assert.deepEqual(await live('summary','basketball/wnba',id),await off('summary','basketball/wnba',id));
 await tick();assert.equal(writes.length,1);
 assert.equal(originals.length,6); // Exactly the called feeds, excluding the shared NBA cache hit.
 assert.equal(writes[0].body.source_sha256,responseDigest(buf));
 assert.match(writes[0].headers.Prefer,/ignore-duplicates/);
 assert.equal(points.metrics().stored,1);
});
test('no separate scoreboard, disabled storage, or nonfinal row means no writes',async()=>{
 const fetcher=async()=>{throw Error('no write');};
 const p=createPointsCapture({env,fetcher,clock:()=>now});
 p.summary(sample,id,now,responseDigest(buf));assert.equal(p.metrics().pending,0);
 p.scoreboard(sb);const bad=fixture();bad.header.competitions[0].status.type.completed=false;
 p.summary(bad,id,now,responseDigest(buf));assert.equal(p.metrics().pending,0);
 const off=createPointsCapture({env:{...env,PP_NBA_POINTS_IMPORT:'false'},fetcher});
 assert.equal(off.enabled,false);
 p.summary(sample,id,now,responseDigest(buf));await tick();assert.equal(p.metrics().writeFailed,1);
});
