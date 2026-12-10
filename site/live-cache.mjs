import { boundedJson } from './history-cache.mjs';
import { responseDigest } from './nba-points-ingest.mjs';
const paths = new Set('basketball/nba basketball/wnba basketball/mens-college-basketball basketball/womens-college-basketball football/nfl football/college-football hockey/nhl baseball/mlb tennis/atp tennis/wta soccer/eng.1 soccer/usa.1 soccer/usa.nwsl soccer/uefa.champions soccer/eng.w.1 soccer/esp.1 soccer/ger.1 soccer/ita.1 soccer/fra.1 soccer/uefa.europa soccer/esp.w.1 soccer/uefa.wchampions'.split(' '));
export function createLiveCache({fetcher=fetch,clock=Date.now,pointsCapture=null,teamCapture=null}={}) {
 const cache=new Map(), pending=new Map(), failures=new Map(); let bytes=0;
 const maxBytes=8*1024*1024, maxEntries=32;
 function remember(key,row){if(cache.has(key)){bytes-=cache.get(key).size;cache.delete(key);}while(cache.size>=maxEntries||bytes+row.size>maxBytes){const k=cache.keys().next().value;bytes-=cache.get(k).size;cache.delete(k);}cache.set(key,row);bytes+=row.size;}
 const result=(row,stale=false)=>({status:200,data:{payload:row.payload,fetchedAt:row.fetchedAt,stale}});
 const get=async (kind,path,id)=>{
  if(!paths.has(path)||!['scoreboard','summary','news'].includes(kind)||(kind!=='news'&&!(kind==='scoreboard'?/^\d{8}$/:/^\d{1,20}$/).test(id)))return {status:400,data:{error:'Invalid live request'}};
  const key=[kind,path,id].join('|'), old=cache.get(key), now=clock();
  const fallback=()=>old&&clock()-old.fetchedAt<15*60000?result(old,true):{status:503,data:{error:'Live feed unavailable'}};
  if(old&&now<old.until)return result(old);
  if(pending.has(key))return pending.get(key);
  if((failures.get(key)||0)>now||pending.size>=4||(kind==='news'&&[...pending.keys()].filter(k=>k.startsWith('news|')).length>=1))return fallback();
  const job=(async()=>{try{
   const url=new URL('https://site.api.espn.com/apis/site/v2/sports/'+path+'/'+kind);if(kind==='news')url.searchParams.set('limit','4');else {url.searchParams.set(kind==='scoreboard'?'dates':'event',id);if(kind==='scoreboard')url.searchParams.set('limit','1000');}
   const r=await fetcher(url,{signal:AbortSignal.timeout(8000),redirect:'error'});if(!r.ok){await r.body?.cancel();throw Error('upstream');}
   let digest=null;
   const nba=path==='basketball/nba'&&pointsCapture?.enabled, hash=nba&&kind==='summary';
   const raw=await boundedJson(r,2*1024*1024,hash?(b,d)=>{if(d?.header?.competitions?.[0]?.status?.type?.completed===true)digest=responseDigest(b);}:null);let payload,ttl=25000;
   if(kind==='scoreboard'){if(!Array.isArray(raw?.events))throw Error('invalid scoreboard');payload={events:raw.events,partial:raw.events.length>=1000||!!raw.next||!!raw.pagination?.next||Number(raw.count)>raw.events.length};}
   else if(kind==='news'){if(!Array.isArray(raw?.articles))throw Error('invalid news');payload={articles:raw.articles.slice(0,4).map(a=>({headline:String(a.headline||'').slice(0,300),published:a.published}))};ttl=300000;}
   else {const comp=raw?.header?.competitions?.[0];if(!comp||!Array.isArray(comp.competitors)||String(comp.id??raw.header.id??'')!==id)throw Error('invalid event');payload={header:{competitions:[comp]},boxscore:{players:Array.isArray(raw.boxscore?.players)?raw.boxscore.players:[]}};ttl=comp.status?.type?.completed===true?600000:18000;}
   const fetchedAt=clock(),size=Buffer.byteLength(JSON.stringify(payload));const row={payload,fetchedAt,until:fetchedAt+ttl,size};if(size>maxBytes)throw Error("cache size");remember(key,row);failures.delete(key);
   if(nba){try{if(kind==='scoreboard')pointsCapture.scoreboard(raw);if(kind==='summary'&&digest)pointsCapture.summary(raw,id,fetchedAt,digest);}catch{/* importer cannot affect existing results */}}
   if(nba&&digest&&teamCapture?.enabled){try{teamCapture.summary(raw,id,pointsCapture.fixture(id),fetchedAt,digest);}catch{/* preserve the site response */}}
   return result(row);
  }catch{if(failures.size>=128)failures.delete(failures.keys().next().value);failures.set(key,clock()+30000);return fallback();}})();
  pending.set(key,job);try{return await job;}finally{pending.delete(key);}
 };
 get.nbaFixture=id=>{
  const now=clock();
  for(const [key,row] of cache){
   if(!key.startsWith('scoreboard|basketball/nba|')||now-row.fetchedAt>15*60000)continue;
   const e=row.payload.events?.find(z=>String(z.id)===id);if(!e)continue;
   const c=e.competitions?.[0],start=e.date||c?.date,st=e.status?.type||c?.status?.type;
   if(!c||String(c.id)!==id||!Number.isFinite(Date.parse(start))||st?.state!=='pre'||st.completed)return null;
   return {id,startsAt:new Date(start).toISOString(),status:'pre',statusName:st.name};
  }
  return null;
 };
 get.metrics=()=>({entries:cache.size,bytes,pending:pending.size});return get;
}
