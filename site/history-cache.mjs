import {archiveHistory,readArchive} from "./history-archive.mjs";
// Bounded shared history cache. Stale records are retained for recovery only.
const pattern=/^\/(basketball\/nba|football\/nfl|hockey\/nhl)\/athletes\/(\d{1,12})\/gamelog$/;
export async function boundedJson(r,limit=1000000){
 if(!r.body)throw Error('empty response');const reader=r.body.getReader();let size=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit)throw Error('oversize');chunks.push(Buffer.from(value));}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
export function createHistory({fetcher=fetch,env=process.env,clock=Date.now}={}){
 const pending=new Map(),hot=new Map();let active=0,bytes=0;const queue=[];const ttl=6*3600000,max=24,budget=8*1024*1024;
 const valid=x=>Array.isArray(x?.seasonTypes)&&x.seasonTypes.some(s=>s.categories?.some(c=>c.events?.length));
 function remember(key,data,until){const size=Buffer.byteLength(JSON.stringify(data));if(size>budget)return;if(hot.has(key)){bytes-=hot.get(key).size;hot.delete(key);}while(hot.size>=max||bytes+size>budget){const k=hot.keys().next().value;bytes-=hot.get(k).size;hot.delete(k);}hot.set(key,{data,until,size});bytes+=size;}
 async function db(key,value){try{if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY)return null;const url=new URL('/rest/v1/pp_history_cache',env.SUPABASE_URL);if(url.protocol!=='https:')return null;const secret=env.SUPABASE_SERVICE_ROLE_KEY;const headers={apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json'};
 if(value){const r=await fetcher(url,{method:'POST',headers:{...headers,Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({cache_key:key,payload:value,expires_at:new Date(clock()+ttl).toISOString()}),signal:AbortSignal.timeout(2500)});return r.ok;}
 url.search=new URLSearchParams({cache_key:'eq.'+key,expires_at:'gt.'+new Date(clock()-7*86400000).toISOString(),select:'payload,expires_at',limit:'1'});const r=await fetcher(url,{headers,signal:AbortSignal.timeout(2500)});return r.ok?(await boundedJson(r,1100000))[0]:null;}catch{return null;}}
 async function work(path){let stale;try{const row=await db(path);if(valid(row?.payload)){if(Date.parse(row.expires_at)>clock()){remember(path,row.payload,Math.min(clock()+300000,Date.parse(row.expires_at)));return {status:200,data:row.payload};}stale=row.payload;}
 const r=await fetcher('https://site.web.api.espn.com/apis/common/v3/sports'+path,{signal:AbortSignal.timeout(6500)});if(!r.ok)throw Error('upstream');const data=await boundedJson(r);if(!valid(data))throw Error('no history');await db(path,data);await archiveHistory(path,data,{env,fetcher,clock});remember(path,data,clock()+300000);return {status:200,data};}catch{if(stale)return {status:200,data:stale,stale:true};const archived=await readArchive(path,{env,fetcher,boundedJson});return valid(archived)?{status:200,data:archived,stale:true,source:"archive"}:{status:503,data:{error:'History unavailable'}};}}
 return async path=>{if(!pattern.test(path))return {status:400,data:{error:'Invalid history path'}};const old=hot.get(path);if(old&&old.until>clock())return {status:200,data:old.data};if(pending.has(path))return pending.get(path);if(active>=8&&queue.length>=16)return {status:503,data:{error:'History service busy'}};
 const job=new Promise(resolve=>{const start=()=>{active++;work(path).then(resolve).finally(()=>{active--;pending.delete(path);queue.shift()?.();});};if(active<8)start();else queue.push(start);});pending.set(path,job);return job;};
}
