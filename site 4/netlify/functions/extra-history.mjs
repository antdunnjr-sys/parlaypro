import { setkaHistory } from '../lib/setka-cup.mjs';
import { mlbHistory, supportsMlbProp } from '../lib/mlb-prop-data.mjs';
// Independent ESPN team results and MLB player logs. Unsupported markets fail closed.
const leagues={baseball_mlb:'baseball/mlb',basketball_wnba:'basketball/wnba',basketball_wncaab:'basketball/womens-college-basketball',soccer_epl:'soccer/eng.1',soccer_spain_la_liga:'soccer/esp.1',soccer_usa_mls:'soccer/usa.1',soccer_germany_bundesliga:'soccer/ger.1',soccer_italy_serie_a:'soccer/ita.1',soccer_france_ligue_one:'soccer/fra.1'};
const norm=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const cache=new Map();
async function board(path,fetcher){const old=cache.get(path);if(old&&old.until>Date.now())return old.p;const p=(async()=>{const end=new Date(),start=new Date(end-365*86400000),fmt=d=>d.toISOString().slice(0,10).replaceAll('-','');const r=await fetcher('https://site.api.espn.com/apis/site/v2/sports/'+path+'/scoreboard?limit=1000&dates='+fmt(start)+'-'+fmt(end),{signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error('feed unavailable');return (await r.json()).events||[]})();cache.set(path,{p,until:Date.now()+300000});return p;}
export function extract(events,q,now=Date.now()){const teams=q.match.split(' @ ').map(norm);if(teams.length!==2||teams.some(x=>!x))return [];const subject=norm(q.subject);if(q.market!=='totals'&&!teams.includes(subject))return [];const out=[];for(const e of events){if(!e.id||!e.status?.type?.completed||!(Date.parse(e.date)<now))continue;const c=e.competitions?.[0]?.competitors;if(c?.length!==2||c.some(x=>x.score==null||x.score===''||!Number.isFinite(Number(x.score))))continue;const names=c.map(x=>[x.team?.displayName,x.team?.shortDisplayName,x.team?.name].map(norm));const idx=names.findIndex(ns=>ns.includes(subject));if(q.market==='totals'){if(!names.some(ns=>teams.some(t=>ns.includes(t))))continue;out.push({id:e.id,date:e.date,value:Number(c[0].score)+Number(c[1].score)});}else if(idx>=0)out.push({id:e.id,date:e.date,value:Number(c[idx].score)-Number(c[1-idx].score)});}return out;}
export async function handler(event){const q=event.queryStringParameters||{},path=leagues[q.key];const response=(statusCode,data)=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':statusCode===200?'public, max-age=300':'no-store'},body:JSON.stringify(data)});if(supportsMlbProp(q)){
  if(!q.subject||!q.match||q.subject.length>150||q.match.length>250||!q.event||q.event.length>150)
    return response(404,{error:'Invalid MLB prop'});
  try {
    const history=await mlbHistory(q);
    return history?response(200,history):response(404,{error:'MLB player or event unavailable'});
  } catch {
    return response(503,{error:'MLB player history unavailable'});
  }
}if(/^table_tennis(?:_[a-z0-9_]+)?$/.test(q.key??'')&&q.market==='h2h'){
  if(!q.subject||!q.match||q.subject.length>150||q.match.length>250||!q.event||q.event.length>150)
    return response(404,{error:'Invalid table tennis pick'});
  try{
    const h=await setkaHistory(q);
    return h?response(200,h):response(404,{error:'Setka Cup match could not be verified'});
  }catch{return response(503,{error:'Independent Setka Cup history unavailable'});}
}if(!path||!['h2h','spreads','totals'].includes(q.market)||!q.event||!q.subject||!q.match||q.match.length>250||q.subject.length>150||!(Date.parse(q.start)>Date.now()))return response(404,{error:'Unsupported independent history'});try{return response(200,{source:'independent-results',key:q.key,event:q.event,market:q.market,subject:q.subject,samples:extract(await board(path,fetch),q)});}catch{return response(503,{error:'Independent feed unavailable'});}}
