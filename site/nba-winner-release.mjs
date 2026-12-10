import {boundedJson} from './history-cache.mjs';
const model='9d9ea2025b5670ca145d7852411e900168d03cb41cfcc2dd18c6dbf0fa2310b7';
const teams={GS:'GSW',NO:'NOP',NY:'NYK',SA:'SAS',UTAH:'UTA',WSH:'WAS',BRK:'BKN',PHO:'PHX',BK:'BKN'};
const ab=x=>teams[x]||x, ts=x=>typeof x==='string'?Date.parse(x):NaN;
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export function bindWinnerRatings(payload,picks,now){
 const e=Array.isArray(payload?.events)?payload.events:[];
 let n=0;const idx=new Map(picks.map(p=>[p.fixture_id,p]));
 const events=e.map(g=>{
  const p=idx.get(String(g.id)),c=g.competitions?.[0],st=g.status?.type||c?.status?.type;
  const t=ts(g.date),co=ts(p?.cutoff_at),gen=ts(p?.feature_at),ob=ts(p?.archived_observed_at),write=ts(p?.accepted_at);
  if(!p||p.evidence_mode!=='verified-bootstrap-observed-v1'||p.model_sha256!==model||
     ![p.scoreboard_sha256,p.live_page_sha256,p.archive_manifest_sha256,p.exact_vector_sha256].every(hash)||
     g.season?.type!==2||String(c?.id)!==String(g.id)||st?.state!=='pre'||st.completed||
     /POSTPON|CANCEL|SUSPEND|DELAY/i.test(st.name||'')||t!==ts(p.tip)||now>=t||now-co>4*3600000||now<write||
     !(ob<=gen&&gen<=co&&co<=write&&write<t)||fmt.format(t)!==p.local_day||c.neutralSite!==p.neutral||
     !Number.isFinite(p.v150_home)||p.v150_home<0||p.v150_home>1||Math.max(p.v150_home,1-p.v150_home)<.8)return g;
  const home=c.competitors?.find(x=>x.homeAway==='home'),away=c.competitors?.find(x=>x.homeAway==='away');
  if(ab(home?.team?.abbreviation)!==p.home||ab(away?.team?.abbreviation)!==p.away||p.home===p.away)return g;
  n++;
  return {...g,ppV150:{model:'V150',id:String(g.id),home:p.home,away:p.away,tip:t,homeProbability:p.v150_home,
    evaluatedAt:co,validUntil:Math.min(t,co+4*3600000),basis:'pregame-archive-bootstrap'}};
 });
 return {n,data:n?{...payload,events}:payload};
}
export function createWinnerRelease({env=process.env,fetcher=fetch,clock=Date.now}={}){
 const key=env.SUPABASE_SERVICE_ROLE_KEY;let origin=null;
 try{const u=new URL(env.SUPABASE_URL);if(u.protocol==='https:'&&/^[a-z0-9]+\.supabase\.co$/.test(u.hostname)&&key&&env.PP_NBA_V150_WINNERS!=='false')origin=u.origin;}catch{}
 const cache=new Map(),pending=new Map();const stats={status:origin?'configured':'disabled',matched:0,failures:0};
 async function picks(day){
  if(!origin||!/^\d{8}$/.test(day))return [];
  const dt=new Date(clock()),today=fmt.format(dt).replaceAll('-','');
  if(day!==today)return [];
  const hit=cache.get(day);if(hit&&hit.until>clock())return hit.rows;
  if(pending.has(day))return pending.get(day);
  if(pending.size>=1)return [];
  const p=(async()=>{try{
   const r=await fetcher(origin+'/rest/v1/rpc/pp_nba_get_v150_winners',{method:'POST',redirect:'error',signal:AbortSignal.timeout(1500),
    headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({requested_day:day.slice(0,4)+'-'+day.slice(4,6)+'-'+day.slice(6,8)})});
   if(!r.ok){await r.body?.cancel();throw Error('unavailable');}
   const rows=await boundedJson(r,50000);if(!Array.isArray(rows)||rows.length>30)throw Error('bad slate');
   cache.clear();cache.set(day,{until:clock()+60000,rows});stats.status='ready';return rows;
  }catch{stats.failures++;stats.status='inputs-unavailable';cache.clear();cache.set(day,{until:clock()+30000,rows:[]});return [];}
  finally{pending.delete(day);}})();
  pending.set(day,p);return p;
 }
 return {scoreboard:async(data,day)=>{
    if(!origin||data?.stale||data?.payload?.partial)return data;
    const ps=await picks(day);
    const out=bindWinnerRatings(data?.payload,ps,clock());
    stats.matched+=out.n;
    return out.n?{...data,payload:out.data}:data;
 },metrics:()=>({...stats})};
}
