import {detail} from './tt-detail.mjs';
import {createStore,coverage} from './tt-store.mjs';
const base='https://api.sportsapi.app/v2/';
const score=x=>Number.isSafeInteger(x)&&x>=0&&x<=7?x:null;
const point=x=>Number.isSafeInteger(x)&&x>=0&&x<=200;
export function parseSports(body){
 if(!Array.isArray(body?.data))throw Error('Invalid SportsAPI envelope');
 const rows=new Map();
 for(const f of body.data){
  if(f.sport!=='table-tennis'||!Number.isSafeInteger(f.id)||!Number.isFinite(Date.parse(f.startTime))||f.stale||f.homeMembers?.length||f.awayMembers?.length||['doubles','team'].includes(f.discipline))continue;
  const status={notstarted:'scheduled',inprogress:'live',finished:'finished'}[f.status?.type];
  if(!status||!f.league?.name||![f.home,f.away].every(s=>Number.isSafeInteger(s?.id)&&typeof s.name==='string'&&s.name.trim()&&(!s.kind||s.kind==='individual')))continue;
  const sides=[f.home,f.away].map((s,i)=>({id:'sportsapi:'+s.id,name:s.name,score:score((i?f.awayScore:f.homeScore)?.current)}));
  if(sides[0].id===sides[1].id)continue;
  const m={id:'sportsapi:'+f.id,source:'SportsAPI',tournament:f.league.name,date:f.startTime,discipline:'singles',status,sides};
  const n=sides.every(s=>s.score!==null)?sides[0].score+sides[1].score:0;
  const pair=i=>[f.homeScore?.periods?.['period'+i],f.awayScore?.periods?.['period'+i]];
  const sets=Array.from({length:Math.min(n,7)},(_,i)=>pair(i+1));
  if(status==='finished'&&f.status.finish==='regular'){
   const w=f.winner==='home'?0:f.winner==='away'?1:-1;
   if(w>=0&&sides.every(s=>s.score!==null)&&sides[w].score>sides[1-w].score){m.winnerId=sides[w].id;Object.assign(m,detail({setScores:sets},sides,m.date,status));}
  }
  if(status==='live'&&n>0){const checked=detail({setScores:sets},sides,m.date,'finished');if(checked.setScores)m.setScores=checked.setScores;}
  if(status==='live'&&n<7&&f.status.period==='period'+(n+1)){const p=pair(n+1);if(p.every(point))m.livePoints=p;}
  if([3,5,7].includes(f.clock?.periodCount))m.bestOf=f.clock.periodCount;
  rows.set(m.id,m);
 }
 return [...rows.values()];
}
export function createSportsFeed({env=process.env,fetcher=fetch,now=Date.now,archive=createStore({env,fetcher,now,reserveRpc:'pp101_tt_reserve'})}={}){
 const configured=!!env.SPORTSAPI_KEY;const raw=Number(env.PP101_SPORTSAPI_DAILY_LIMIT??1000);const limit=Number.isSafeInteger(raw)?Math.max(0,Math.min(1000,raw)):1000;
 let day='',used=0,historyUsed=0,blockedUntil=0,liveAt=0,live=null,livePending=null,historyPending=null,historyAt=0,historyRows=new Map(),state='idle',partial=true;const cursors=new Map();
 const reset=()=>{const d=new Date(now()).toISOString().slice(0,10);if(d!==day){day=d;used=0;historyUsed=0;}};
 async function get(path,history=false){reset();if(!configured||now()<blockedUntil||used>=limit||(history&&historyUsed>=Math.floor(limit*.25)))throw Error('SportsAPI quota unavailable');used++;if(history)historyUsed++;if(await archive.reserve(limit)!==true){state='quota unavailable';blockedUntil=now()+60000;throw Error('SportsAPI quota unavailable');}
  const r=await fetcher(base+path,{headers:{Authorization:'Bearer '+env.SPORTSAPI_KEY},signal:AbortSignal.timeout(3000),redirect:'error'});
  if(!r.ok){state='HTTP '+r.status;if([401,403,429].includes(r.status))blockedUntil=now()+3600000;throw Error('SportsAPI unavailable');}
  const reader=r.body?.getReader();if(!reader)throw Error('Missing body');let bytes=0,txt='';const decoder=new TextDecoder();try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>4000000)throw Error('Response too large');txt+=decoder.decode(value,{stream:true});}txt+=decoder.decode();}finally{await reader.cancel().catch(()=>{});}const body=JSON.parse(txt);state='ok';return body;
 }
 async function snapshot(){if(!configured||!limit)return null;if(livePending)return livePending;if(now()<liveAt)return live&&now()-live.at<180000?live:null;
  liveAt=now()+Math.max(120000,Math.ceil(86400000/Math.max(1,Math.floor(limit*.75))));
  livePending=(async()=>{try{const rows=parseSports(await get('livescores?sport=table-tennis'));live={rows,at:now()};void archive.save(rows);return live;}catch{return null;}})().finally(()=>livePending=null);return livePending;
 }
 function refreshHistory(){if(!configured||!limit||historyPending||now()<historyAt)return;historyAt=now()+900000;
  historyPending=(async()=>{let complete=true;for(let i=0;i<7;i++){const date=new Date(now()-i*86400000).toISOString().slice(0,10);if(i>1&&historyRows.has('done:'+date))continue;let cursor=cursors.get(date)??null,done=false;for(let page=0;page<4;page++){const q=new URLSearchParams({date,sport:'table-tennis'});if(cursor)q.set('cursor',cursor);const body=await get('fixtures?'+q,true);const rows=parseSports(body);await archive.save(rows);for(const m of rows)historyRows.set(m.id,m);if(body.meta?.complete===false)complete=false;if(body.meta?.hasNextPage===false||body.meta?.nextCursor===null){done=body.meta?.complete!==false;break;}if(typeof body.meta?.nextCursor!=='string'||body.meta.nextCursor===cursor)break;cursor=body.meta.nextCursor;cursors.set(date,cursor);}if(done)cursors.delete(date);if(done&&i>1)historyRows.set('done:'+date,true);if(!done)complete=false;}partial=!complete;for(const date of cursors.keys())if(Date.parse(date)<now()-8*86400000)cursors.delete(date);})().catch(()=>{partial=true;}).finally(()=>{historyPending=null;for(const [k,v] of historyRows)if(v===true?!k.endsWith(day)&&historyRows.size>5000:Date.parse(v.date)<now()-7*86400000)historyRows.delete(k);while(historyRows.size>5000)historyRows.delete(historyRows.keys().next().value);});
 }
 return {snapshot,refreshHistory,history:()=>[...historyRows.values()].filter(x=>x!==true),metrics(){reset();return {configured,state,limit,attemptedThisProcess:used,historyAttempts:historyUsed,partial,coverage:coverage([...historyRows.values()].filter(x=>x!==true))};}};
}
export const sportsFeed=createSportsFeed();
// Exact cross-source match only; do not rewrite provider player identities.
export function combineSports(existing,sports){
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const key=m=>JSON.stringify([norm(m.tournament),Date.parse(m.date),m.sides.map(s=>norm(s.name)).sort()]);
 const rows=new Map(existing.map(m=>[key(m),m]));
 for(const m of sports){const k=key(m),old=rows.get(k);if(old){if(old.status==='finished'&&m.status!=='finished'||old.status==='live'&&m.status==='scheduled')continue;if(old.status==='finished'&&m.status==='finished'){const winner=x=>norm(x.sides.find(s=>s.id===x.winnerId)?.name);if(old.winnerId&&(!m.winnerId||winner(old)!==winner(m)))continue;}}rows.set(k,m);}
 return [...rows.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
}
