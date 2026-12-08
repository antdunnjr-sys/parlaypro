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
    matches.set(String(match.id), {
      id: String(match.id), tournament: match.event?.name ?? '', date: match.start_time,
      discipline: match.discipline ?? '', status: match.status,
      sides: sides.map((side, i) => {
        const score = match.score?.[i === 0 ? 'a' : 'b'];
        return { name: side.name, score: Number.isSafeInteger(score) && score >= 0 ? score : null };
      })
    });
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
export function createHandler({key = () => process.env.TABLE_TENNIS_API_KEY,
  fetcher = fetch, now = () => Date.now(), memo = new Map(), publicFeed = setkaBoard} = {}) {
  const response = (statusCode, data) => ({
    statusCode, headers: {'Content-Type': 'application/json',
      'Cache-Control': statusCode === 200 ? 'public, max-age=30' : 'no-store'},
    body: JSON.stringify(data)
  });
  let previousPublic;
  async function publicSnapshot() {
    const date=setkaDate(now());
    try{
      const matches=await publicFeed(date);
      previousPublic={date,matches,fetchedAt:new Date(now()).toISOString()};
      return {...previousPublic,stale:false};
    }catch(error){
      if(previousPublic?.date===date&&now()-Date.parse(previousPublic.fetchedAt)<=900000)
        return {...previousPublic,stale:true};
      throw error;
    }
  }
  return async function handler(event) {
    if (event.httpMethod && event.httpMethod !== 'GET') return response(405,{status:'method-not-allowed'});
    const credential = key();
    async function publicScores() {
      try {
        const {matches,fetchedAt,stale}=await publicSnapshot();
        return response(200,{status:'ok',source:'Setka Cup',matches,fetchedAt,stale});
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
        const params = new URLSearchParams({ date, per_page: '100' });
        const result = await fetcher(endpoint+'?'+params,{
          headers:{Authorization:'Bearer '+credential},signal:AbortSignal.timeout(6000)
        });
        if(!result.ok)throw Error('Score feed unavailable');
        return parseMatches(await result.json());
      })();
      memo.clear();
      memo.set(date,{until:now()+30000,request});
    }
    try {
      const [premium,publicData]=await Promise.allSettled([
        memo.get(date).request,publicSnapshot()
      ]);
      if(premium.status!=='fulfilled'&&publicData.status!=='fulfilled')return response(502,{status:'unavailable'});
      return response(200,{status:'ok',
        source:premium.status==='fulfilled'?(publicData.status==='fulfilled'?'Table Tennis API and Setka Cup':'Table Tennis API'):'Setka Cup',
        matches:mergeMatches(publicData.value?.matches??[],premium.value?.matches??[]),
        partial:!!premium.value?.partial,stale:!!publicData.value?.stale,fetchedAt:publicData.value?.fetchedAt});
    } catch {
      return response(502,{status:'unavailable'});
    }
  };
}

export const handler = createHandler({memo:cache});
