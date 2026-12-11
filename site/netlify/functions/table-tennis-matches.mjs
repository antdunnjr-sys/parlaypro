import {sportsFeed,combineSports} from '../lib/sportsapi-tt.mjs';
import {store,coverage,createQuota} from '../lib/tt-store.mjs';
import {detail} from '../lib/tt-detail.mjs';
import {setkaBoard,setkaDate} from '../lib/setka-cup.mjs';
// Independent scores. The credential stays in the function environment.
const endpoint = 'https://api.tabletennisapi.com/v1/matches';
const allowed = new Set(['scheduled', 'live', 'finished', 'unconfirmed']);
const cache = new Map();

export function parseMatches(body) {
  if (!Array.isArray(body?.data)) throw Error('Unsupported score feed response');
  const matches = new Map();
  for (const match of body.data) {
    const sides = [match.sides?.find(s => s.side === 'a'), match.sides?.find(s => s.side === 'b')];
    if (!match.id || !allowed.has(match.status) || !Number.isFinite(Date.parse(match.start_time)) ||
        !sides.every(side => typeof side?.name === 'string' && side.name.trim() &&
          !/^(?:tbd|tba|bye)$/i.test(side.name.trim()))) continue;
    const row = {
      id: String(match.id), tournament: match.event?.name ?? '', date: match.start_time,
      discipline: match.discipline ?? '', status: match.status,
      ...([3,5,7].includes(match.best_of)?{bestOf:match.best_of}:{}),
      sides: sides.map((side, i) => {
        const score = match.score?.[i === 0 ? 'a' : 'b'];
        return { name: side.name, ...(typeof side.id==='string'||Number.isSafeInteger(side.id)?{id:'premium:'+side.id}:{}), score: Number.isSafeInteger(score) && score >= 0 ? score : null };
      })
    };
    Object.assign(row,detail({setScores:match.set_scores??(Array.isArray(match.games)?match.games.map(g=>Array.isArray(g)?g:[g.a??g.score?.a,g.b??g.score?.b]):undefined),completedAt:match.completed_at??match.end_time,durationSeconds:match.duration_seconds??match.duration_s,actualStartedAt:match.actual_start_time},row.sides,row.date,row.status));
    if(row.status==='finished'&&row.sides.every(s=>s.id!=null&&s.score!=null)&&row.sides[0].score!==row.sides[1].score){const winner=match.winner_side??match.winner?.side;if(winner==='a'||winner==='b'){const i=winner==='a'?0:1;if(row.sides[i].score>row.sides[1-i].score&&match.technical_result===false)row.winnerId=row.sides[i].id;}}
    matches.set(String(match.id),row);
  }
  return { matches: [...matches.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)),
    partial: !!body.meta?.next_page || !!body.meta?.next_cursor };
}

// Merge exact normalized participants, competition and start time only.
export function mergeMatches(publicRows,premiumRows){
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const key=m=>JSON.stringify([norm(m.tournament),Date.parse(m.date),m.sides.map(x=>norm(x.name)).sort()]);
 const rows=new Map();for(const m of [...publicRows,...premiumRows]){const k=key(m),old=rows.get(k);if(!old||(['scheduled','unconfirmed'].includes(old.status)&&['live','finished'].includes(m.status))||(old.status===m.status&&m.sides.every(x=>x.score!==null)))rows.set(k,m);}return [...rows.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
}
// Setka's tournament calendar date is not the wall-clock date of every match.
const kyivHour=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',hour:'2-digit',hourCycle:'h23'});
export function carryDay(now) {
  return Number(kyivHour.format(now))<10?setkaDate(now-86400000):null;
}
const loadSetka=(date,activeCarry,at)=>setkaBoard(date,fetch,at,activeCarry);
export function createHandler({key = () => process.env.TABLE_TENNIS_API_KEY,
  fetcher = fetch, now = () => Date.now(), memo = new Map(), publicFeed = loadSetka, archive=store, quota=createQuota({now,archive})} = {}) {
  const response = (statusCode, data) => ({
    statusCode, headers: {'Content-Type': 'application/json',
      'Cache-Control': statusCode === 200 ? 'public, max-age=30' : 'no-store'},
    body: JSON.stringify(data)
  });
  let previousPublic, publicPending;
  async function publicSnapshot() {
    const date=setkaDate(now());
    if(previousPublic?.date===date&&now()-Date.parse(previousPublic.fetchedAt)<15000)return {...previousPublic,stale:false};
    if(publicPending)return publicPending;
    publicPending=(async()=>{try{
      const at=now(),prior=carryDay(at);
      const readings=await Promise.allSettled([publicFeed(date,false,at),...(prior?[publicFeed(prior,true,at)]:[])]);
      if(readings.every(r=>r.status==='rejected'))throw Error('Schedule unavailable');
      const byId=new Map();
      // Today's tournament entries take precedence if the organizer repeats an ID.
      for(const m of readings[1]?.value??[]){
        const start=Date.parse(m.date);
        const carry=m.status==='live'&&start>at-6*3600000||
          m.status==='scheduled'&&start>=at-45*60000||
          m.status==='finished'&&start>at-6*3600000;
        if(Number.isFinite(start)&&carry)byId.set(m.id,m);
      }
      for(const m of readings[0]?.value??[])byId.set(m.id,m);
      const matches=[...byId.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
      void archive.save(matches);
      previousPublic={date,matches,fetchedAt:new Date(at).toISOString(),partial:readings.some(r=>r.status==='rejected')};
      return {...previousPublic,stale:false};
    }catch(error){
      if(previousPublic?.date===date&&now()-Date.parse(previousPublic.fetchedAt)<=900000)
        return {...previousPublic,stale:true};
      throw error;
    }})().finally(()=>{publicPending=null});return publicPending;
  }
  return async function handler(event) {
    if (event.httpMethod && event.httpMethod !== 'GET') return response(405,{status:'method-not-allowed'});
    const credential = key();
    async function publicScores() {
      try {
        const {matches,fetchedAt,stale,partial}=await publicSnapshot();
        return response(200,{status:'ok',source:'Setka Cup',matches,fetchedAt,stale,partial,coverage:coverage(matches),archive:archive.metrics(),quota:quota.metrics()});
      } catch {
        return response(502,{status:'unavailable'});
      }
    }
    if (!credential) return publicScores();
    const date = new Intl.DateTimeFormat('en-CA',{
      timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'
    }).format(now());
    if (!memo.has(date) || memo.get(date).until <= now()) {
      const request = (async () => {
        if(!await quota.take())throw Error('Daily quota unavailable');
        const params = new URLSearchParams({ date, per_page: '100' });
        const result = await fetcher(endpoint+'?'+params,{
          headers:{Authorization:'Bearer '+credential},signal:AbortSignal.timeout(6000)
        });
        if(!result.ok)throw Error('Score feed unavailable');
        const parsed=parseMatches(await result.json());void archive.save(parsed.matches);return {...parsed,fetchedAt:new Date(now()).toISOString()};
      })();
      memo.clear();
      memo.set(date,{until:now()+quota.interval(),request});
    }
    try {
      const [premium,publicData]=await Promise.allSettled([
        memo.get(date).request,publicSnapshot()
      ]);
      if(premium.status!=='fulfilled'&&publicData.status!=='fulfilled')return response(502,{status:'unavailable'});
      return response(200,{status:'ok',
        source:premium.status==='fulfilled'?(publicData.status==='fulfilled'?'Table Tennis API and Setka Cup':'Table Tennis API'):'Setka Cup',
        matches:mergeMatches(publicData.value?.matches??[],premium.value?.matches??[]),
        coverage:coverage(mergeMatches(publicData.value?.matches??[],premium.value?.matches??[])),archive:archive.metrics(),quota:quota.metrics(),partial:!!premium.value?.partial||!!publicData.value?.partial,stale:!!publicData.value?.stale||(premium.status==='fulfilled'&&now()-Date.parse(premium.value.fetchedAt)>60000),fetchedAt:publicData.value?.fetchedAt??premium.value?.fetchedAt});
    } catch {
      return response(502,{status:'unavailable'});
    }
  };
}

const originalHandler=createHandler({memo:cache});
export function withSports(original=originalHandler,feed=sportsFeed){return async event=>{
 if(event.httpMethod&&event.httpMethod!=='GET')return original(event);
 if(!feed.metrics().configured)return original(event);
 const [old,live]=await Promise.all([original(event),feed.snapshot()]);feed.refreshHistory();
 const data=JSON.parse(old.body);const historical=feed.history().filter(m=>m.status==='finished'||(m.status==='scheduled'&&Date.parse(m.date)>Date.now()));
 const sports=combineSports(historical,live?.rows??[]);
 if(!sports.length&&old.statusCode!==200)return old;
 const matches=combineSports(data.matches??[],sports).filter(m=>m.source!=='SportsAPI'||m.status!=='finished'||Date.parse(m.date)>Date.now()-86400000);
 return {...old,statusCode:200,body:JSON.stringify({...data,status:'ok',source:old.statusCode===200?data.source+' + SportsAPI':'SportsAPI',matches,coverage:coverage(matches),sportsapi:feed.metrics(),partial:!!data.partial||feed.metrics().partial,stale:!!data.stale||(!live&&old.statusCode!==200),fetchedAt:data.fetchedAt??(live?new Date(live.at).toISOString():undefined)})};
};}
export const handler=withSports();
