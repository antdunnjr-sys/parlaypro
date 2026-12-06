import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const owner='61596ce6-5ca2-446c-a9e3-b6229aa17917';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Expose-Headers':'x-credits-remaining,x-result-has-more,x-result-truncated,x-result-degraded,x-next-offset,x-requests-remaining,x-pp-fetched-at'};
const respond=(body:unknown,status=200,h:Record<string,string>={})=>new Response(JSON.stringify(body),{status,headers:{...cors,...h,'Content-Type':'application/json','Cache-Control':'no-store'}});
async function handler(req:Request):Promise<Response>{try{
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});
 if(req.method!=='POST')return respond({error:'Method not allowed'},405);
 const raw=await req.text();if(raw.length>500000)return respond({error:'Request too large'},413);
 const {url,refresh,action,date,games}=JSON.parse(raw);
 if(action==='scheduled_refresh'||action==='initial_refresh'){
  const secret=Deno.env.get('PP_REFRESH_SECRET');
  if(!secret||req.headers.get('authorization')!=='Bearer '+secret)return respond({error:'Forbidden'},403);
  const slot=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())+':'+(Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',hourCycle:'h23'}).format(new Date()))>=16?'PM':'AM');
  if(action==='initial_refresh'){
   const {data,error}=await db.from('pp_odds_cache').select('body').eq('cache_key','pp-refresh-v20:'+slot).maybeSingle();if(error)throw error;
   if(data?.body?.ok===true)return respond({...data.body,reused:true});
  }
  const job=runRefresh();
  // Await completion; callers must handle timeouts and partial failures.
  const result=await job; if(result.ok){const {error}=await db.from("pp_odds_cache").upsert({cache_key:"pp-refresh-v20:"+slot,body:result,headers:{},fetched_at:new Date().toISOString()});if(error)throw error;}return respond(result);
 }
 if(action==='read_games'||action==='publish_games'){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return respond({error:'Invalid date'},400);
  const key='pp-games:'+date;
  if(action==='read_games'){const {data,error}=await db.from('pp_odds_cache').select('body,fetched_at').eq('cache_key',key).maybeSingle();if(error)throw error;if(!data||Date.now()-Date.parse(data.fetched_at)>86400000)return respond({error:'No shared game snapshot'},404);return respond(data.body);}
  const token=req.headers.get('authorization')?.replace(/^Bearer /i,'');if(!token)return respond({error:'Owner authentication required'},401);
  const {data:{user},error}=await db.auth.getUser(token);if(error||user?.id!==owner)return respond({error:'Forbidden'},403);
  if(!games||!['NBA','NFL','NHL'].every(s=>Array.isArray(games[s])&&games[s].length<=100))return respond({error:'Invalid game snapshot'},400);
  const {error:writeError}=await db.from('pp_odds_cache').upsert({cache_key:key,body:{games},headers:{},fetched_at:new Date().toISOString()});if(writeError)throw writeError;return respond({ok:true});
 }

 if(action==='manifest'){
 const {data,error}=await db.from('pp_odds_cache').select('cache_key,fetched_at').not('body','is',null).gte('fetched_at',new Date(Date.now()-86400000).toISOString()).order('fetched_at',{ascending:false}).limit(500);
 if(error)throw error;
 return respond({entries:(data||[]).filter(x=>{try{const u=new URL(x.cache_key);return ['parlay-api.com','api.sportsgameodds.com','api.the-odds-api.com'].includes(u.hostname)&&!u.searchParams.has('apiKey');}catch{return false;}})});
 }
 if(typeof url!=='string')return respond({error:'URL required'},400);let u:URL;try{u=new URL(url);}catch{return respond({error:'Invalid URL'},400);}if(u.protocol!=='https:'||u.username||u.password||u.port)return respond({error:'Invalid URL'},400);
 let secret='',header='';const q=u.searchParams;const path=u.pathname;
 const league='(basketball_nba|americanfootball_nfl|icehockey_nhl)';
 if(u.hostname==='parlay-api.com'&&new RegExp('^/v1/sports/'+league+'/props$').test(path)){
  if(q.get('limit')!=='10000'||!/^\d{1,7}$/.test(q.get('offset')||''))return respond({error:'Invalid pagination'},400);
  secret='PARLAY_API_KEY';header='X-API-Key';
 }else if(u.hostname==='api.sportsgameodds.com'&&path==='/v2/events'&&['NBA','NFL','NHL'].includes(q.get('leagueID')||'')){
  if(q.get('includeAltLines')!=='false'||Number(q.get('limit'))<1||Number(q.get('limit'))>100)return respond({error:'Invalid event query'},400);
  secret='SGO_API_KEY';header='x-api-key';
 }else if(u.hostname==='api.the-odds-api.com'&&new RegExp('^/v4/sports/'+league+'/events(?:/[a-zA-Z0-9_-]{1,80}/odds)?$').test(path)){
  secret='ODDS_API_KEY';q.delete('apiKey');
 }else return respond({error:'Unsupported provider request'},400);
 q.sort();const key=u.toString();
 const read=async()=>{const {data,error}=await db.from('pp_odds_cache').select('body,headers,fetched_at').eq('cache_key',key).maybeSingle();if(error)throw error;return data;};
 const cached=await read();const serve=(c:any)=>respond(c.body,200,{...c.headers,'x-pp-fetched-at':c.fetched_at});
 if(!refresh)return cached?.body!=null&&Date.now()-Date.parse(cached.fetched_at)<86400000?serve(cached):respond({error:'Shared cache not populated'},404);
 const token=req.headers.get('authorization')?.replace(/^Bearer /i,'');if(!token)return respond({error:'Owner authentication required'},401);
 if(!(Deno.env.get('PP_REFRESH_SECRET') && token===Deno.env.get('PP_REFRESH_SECRET'))){const {data:{user},error}=await db.auth.getUser(token);if(error||user?.id!==owner)return respond({error:'Forbidden'},403);}
 const value=Deno.env.get(secret);if(!value)return respond({error:'Provider secret not configured'},503);
 const headers:Record<string,string>={};if(header)headers[header]=value;else q.set('apiKey',value);
 const upstream=await fetch(u,{headers,redirect:'error',signal:AbortSignal.timeout(20000)});if(!upstream.ok)return respond({error:'Provider request failed: HTTP '+upstream.status},502);
 const body=await upstream.json();const saved:Record<string,string>={};for(const h of ['x-credits-remaining','x-result-has-more','x-result-truncated','x-result-degraded','x-next-offset','x-requests-remaining']){const v=upstream.headers.get(h);if(v!==null)saved[h]=v;}
 const fetched_at=new Date().toISOString();const {error:writeError}=await db.from('pp_odds_cache').upsert({cache_key:key,body,headers:saved,fetched_at});if(writeError)throw writeError;
 return serve({body,headers:saved,fetched_at});
 }catch(e){
 const err=e as {code?:string;message?:string;details?:string;hint?:string};
 console.error('odds-cache failure', JSON.stringify({code:err?.code,message:err?.message||String(e),details:err?.details,hint:err?.hint}));
 return respond({error:'Cache service unavailable'},503);
 }}

async function runRefresh(){
 const token=Deno.env.get('PP_REFRESH_SECRET')!;
 const day=(t:Date)=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(t);
 const today=day(new Date());const results:{provider:string,status:number}[]=[];
 async function get(url:string){const r=await handler(new Request('https://internal.invalid',{method:'POST',headers:{authorization:'Bearer '+token},body:JSON.stringify({url,refresh:true})}));results.push({provider:new URL(url).hostname,status:r.status});return r;}
 const configs=[['NBA','basketball_nba','player_points,player_rebounds,player_assists,player_threes,player_steals,player_blocks,player_points_rebounds_assists,player_points_rebounds,player_points_assists,player_rebounds_assists'],['NFL','americanfootball_nfl','player_pass_yds,player_pass_tds,player_pass_completions,player_rush_yds,player_reception_yds,player_receptions,player_rush_reception_yds,player_anytime_td'],['NHL','icehockey_nhl','player_shots_on_goal,player_goals,player_assists,player_points,player_blocked_shots,player_total_saves']];
 await Promise.all(configs.map(async ([sport,league,markets])=>{
  const base='https://api.the-odds-api.com/v4/sports/'+league+'/events';
  const settled=await Promise.allSettled([
   (async()=>{let offset=0;const seen=new Set<number>();while(!seen.has(offset)){seen.add(offset);const r=await get('https://parlay-api.com/v1/sports/'+league+'/props?limit=10000&offset='+offset);if(!r.ok||r.headers.get('x-result-has-more')!=='true')break;const n=Number(r.headers.get('x-next-offset'));if(!Number.isFinite(n)||n<=offset)throw Error('Invalid pagination');offset=n;}})(),
   (async()=>{const q=new URLSearchParams({leagueID:sport,type:'match',oddsAvailable:'true',started:'false',includeAltLines:'false',limit:'100',startsAfter:new Date(Date.now()-86400000).toISOString(),startsBefore:new Date(Date.now()+86400000).toISOString()});const seen=new Set<string>();while(true){const r=await get('https://api.sportsgameodds.com/v2/events?'+q);if(!r.ok)break;const b=await r.json();if(!Array.isArray(b.data))throw Error('Invalid SGO response');if(!b.nextCursor)break;if(seen.has(b.nextCursor))throw Error('Repeated cursor');seen.add(b.nextCursor);q.set('cursor',b.nextCursor);}})(),
   (async()=>{const r=await get(base);if(!r.ok)return;const events=await r.json();if(!Array.isArray(events))throw Error('Invalid event list');for(const e of events){const t=new Date(e.commence_time);if(!Number.isFinite(+t)||day(t)!==today||+t<=Date.now())continue;await get(base+'/'+encodeURIComponent(e.id)+'/odds?regions=us&oddsFormat=american&markets='+markets);}})()
  ]);
  for(const r of settled)if(r.status==='rejected')results.push({provider:sport+':task',status:500});
 }));
 return {ok:results.length>0&&results.every(r=>r.status===200),results};
}
Deno.serve(handler);
