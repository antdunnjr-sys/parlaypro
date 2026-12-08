/* Read-only additional sport board. No model is inferred from sportsbook odds. */
(function(root){
const rating=()=>root.PP62ExtraRating??(typeof module!=='undefined'?require('./pp62-extra-rating'):null);
const norm=s=>String(s??'').trim().toLowerCase();
function family(k){return k==='baseball_mlb'?'MLB':k==='basketball_wnba'?'WNBA':k==='basketball_wncaab'?'NCAAW':/^soccer(?:_|$)/.test(k)?'Soccer':/^table_tennis(?:_|$)/.test(k)?'Table Tennis':null;}
function normalize(body,key,at,now=Date.now(),includeStale=false,scoped=false){
 if(!family(key)||!Number.isFinite(at)||at>now||now-at>86400000)return [];
 const events=Array.isArray(body)?body:body?.data??body?.events??(body&&(body.sport_key===key||scoped&&body.id)?[body]:null);if(!Array.isArray(events))throw Error('Unknown event schema');const out=[];
 for(const e of events){if((e.sport_key??(scoped?key:null))!==key||!e.id||!e.home_team||!e.away_team||!(Date.parse(e.commence_time)>now)||e.live===true||e.status&&!['scheduled','upcoming','not_started','pregame'].includes(e.status))continue;
 for(const b of e.bookmakers||[])for(const m of b.markets||[]){const game=['h2h','spreads','totals'].includes(m.key);if(!game&&(key==='basketball_wncaab'||!/^(player_|batter_|pitcher_|anytime_goalscorer|first_goalscorer)/.test(m.key)))continue;const updated=Date.parse(m.last_update||b.last_update);if(Number.isFinite(updated)&&(updated>now||(!includeStale&&now-updated>86400000)))continue;const quoteAt=Number.isFinite(updated)?Math.min(at,updated):at;
 const threeWay=family(key)==='Soccer'&&m.key==='h2h'&&m.outcomes?.length===3&&[e.home_team,e.away_team,'Draw'].every(name=>m.outcomes.some(o=>norm(o.name)===norm(name)));
 for(const o of m.outcomes||[]){if(!b.key||!o.name||!Number.isFinite(o.price)||Math.abs(o.price)<100)continue;if(['spreads','totals'].includes(m.key)&&!Number.isFinite(o.point))continue;if(!game&&!o.description)continue;if(!game&&!Number.isFinite(o.point)&&!['anytime_goalscorer','first_goalscorer'].includes(m.key))continue;
 out.push({key,event:String(e.id),match:e.away_team+' @ '+e.home_team,...(family(key)==='Table Tennis'&&typeof (e.tournament||e.league_name)==='string'?{competition:e.tournament||e.league_name}:{}),start:e.commence_time,market:m.key,game,threeWay,subject:game?o.name:o.description,side:o.name,line:o.point??null,price:o.price,book:b.key,at:quoteAt,rating:'UNRATED',hitProb:null});}}}return out;}
function merge(rows){return [...new Map(rows.slice().sort((a,b)=>a.at-b.at).map(q=>[JSON.stringify([rating().identity(q),norm(q.book)]),q])).values()];}
const soccer={
 men:[
  ['Premier League','soccer_epl','eng.1'],['MLS','soccer_usa_mls','usa.1'],
  ['La Liga','soccer_spain_la_liga','esp.1'],['Bundesliga','soccer_germany_bundesliga','ger.1'],
  ['Serie A','soccer_italy_serie_a','ita.1'],['Ligue 1','soccer_france_ligue_one','fra.1'],
  ['Champions League','soccer_uefa_champs_league','uefa.champions'],
  ['Europa League','soccer_uefa_europa_league','uefa.europa'],
 ],
 women:[
  ['NWSL','soccer_usa_nwsl','usa.nwsl'],['Women’s Super League','soccer_england_wsl','eng.w.1'],
  ['Liga F','soccer_spain_liga_f','esp.w.1'],
  ['Women’s Champions League','soccer_uefa_womens_champions_league','uefa.wchampions'],
 ]
};
function competitions(league){
 return soccer[league.startsWith('Women')?'women':'men'].map(([name,key,score])=>({name,key,score}));
}
// Use only known league names, as the provider also includes youth and reserve leagues.
const moviLeagues=new Map([
 ['England Premier League','soccer_epl'],['USA MLS','soccer_usa_mls'],
 ['USA Major League Soccer','soccer_usa_mls'],['Spain La Liga','soccer_spain_la_liga'],
 ['Germany Bundesliga','soccer_germany_bundesliga'],['Italy Serie A','soccer_italy_serie_a'],
 ['France Ligue 1','soccer_france_ligue_one'],['UEFA Champions League','soccer_uefa_champs_league'],
 ['UEFA Europa League','soccer_uefa_europa_league'],['USA NWSL','soccer_usa_nwsl'],
 ['England FA WSL','soccer_england_wsl'],['Spain Liga F','soccer_spain_liga_f'],
 ['UEFA Women’s Champions League','soccer_uefa_womens_champions_league'],
].map(([name,key])=>[norm(name).replace(/’/g,"'"),key]));
function moviRows(body,at,now){
 if(!Array.isArray(body?.matches))throw Error('Invalid MoviOdds board');
 const rows=[];
 for(const match of body.matches){
  const key=moviLeagues.get(norm(match.league).replace(/’/g,"'"));
  if(!key||match.in_play!==false||!Array.isArray(match.quotes))continue;
  const labels=[match.home,match.away,'Draw'];
  if(!labels.every(label=>typeof label==='string'&&label.trim())||new Set(labels.map(norm)).size!==3)continue;
  const outcomes=labels.map(name=>{
   const quotes=match.quotes.filter(q=>String(q.group_id)==='40'&&norm(q.label)===norm(name)&&
    q.suspended!==true&&q.available!==false&&(!q.phase||q.phase==='prematch'));
   if(quotes.length!==1)return null;
   const odds=quotes[0].odds_dec;
   if(!Number.isFinite(odds)||odds<=1)return null;
   return {name,price:Math.round(odds>=2?(odds-1)*100:-100/(odds-1))};
  });
  if(outcomes.some(outcome=>outcome===null))continue;
  rows.push(...normalize([{
   id:match.id,sport_key:key,home_team:match.home,away_team:match.away,commence_time:match.kickoff_utc,
   bookmakers:[{key:'bet365',markets:[{key:'h2h',outcomes}]}],
  }],key,at,now));
 }
 return rows;
}
async function scoreboards(league,competition,fetcher=fetch,now=new Date()){
 const feeds=league==='MLB'?[{name:'MLB',path:'baseball/mlb'}]:
  competitions(league).filter(c=>competition==='All competitions'||c.name===competition)
    .map(c=>({name:c.name,path:'soccer/'+c.score}));
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(now).replaceAll('-','');
 const results=await Promise.allSettled(feeds.map(async({name,path})=>{
  const res=await fetcher('https://site.api.espn.com/apis/site/v2/sports/'+path+'/scoreboard?dates='+day,{signal:AbortSignal.timeout(6000)});
  if(!res.ok)throw Error('Schedule unavailable');
  const data=await res.json();
  if(!Array.isArray(data.events))throw Error('Invalid schedule');
  return data.events.flatMap(event=>{
   const teams=event.competitions?.[0]?.competitors?.map(team=>team.team?.displayName);
   if(teams?.length!==2||!teams.every(Boolean)||!Number.isFinite(Date.parse(event.date)))return [];
   return [{name,match:teams.join(' vs '),date:event.date,state:event.status?.type?.state,completed:event.status?.type?.completed,status:event.status?.type?.shortDetail}];
  });
 }));
 return {matches:results.flatMap(result=>result.status==='fulfilled'?result.value:[]).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)),
  available:results.some(result=>result.status==='fulfilled'),
  partial:results.some(result=>result.status==='rejected')};
}
const endpoint='https://kwbvjtifadalztgaylcv.supabase.co/functions/v1/odds-cache';async function read(body,withTime=false){const r=await (root.PP58?.cacheFetch??fetch)(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_y-e3XLuMMiYIxI_fGPxFmw_LioA9jLM'},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});if(!r.ok)throw Object.assign(Error('Cached feed unavailable'),{status:r.status});const data=await r.json();return withTime?{body:data,at:Date.parse(r.headers.get('x-pp-fetched-at'))}:data;}
async function load(group,reader=read){if(group==='NCAAW'){
 const key='basketball_wncaab';
 const url='https://api.the-odds-api.com/v4/sports/'+key+'/odds?markets=h2h%2Cspreads%2Ctotals&oddsFormat=american&regions=us';
 try{
  const received=await reader({url,refresh:false},true);
  const payload=received.body??received;
  if(!Array.isArray(payload))throw Error('College game-line board unavailable');
  const rows=payload.map(e=>({...e,id:e.id??JSON.stringify([e.away_team,e.home_team,e.commence_time]),sport_key:e.sport_key??key}));
  return {rows:merge(normalize(rows,key,received.at??Date.now())),staleRows:[],incomplete:false};
 }catch(e){
  if(e.status===404)return {rows:[],staleRows:[],incomplete:false};
  throw e;
 }
}
const manifest=await (reader===read&&root.PP58?root.PP58.shared('manifest',()=>reader({action:'manifest'})):reader({action:'manifest'}));
 const rows=[],staleRows=[];
 const seen=new Set();
 let entries=0,incomplete=!!manifest.truncated;
 for(const e of manifest.entries||[]){
  let u;
  try{u=new URL(e.cache_key)}catch{continue}
  if(u.protocol!=='https:')continue;
  const movi=group==='Soccer'&&u.hostname==='moviodds.com'&&u.pathname==='/odds'&&
   u.searchParams.get('sport')==='soccer'&&u.searchParams.get('groups')==='40';
  if(!movi&&!['api.prop-line.com','api.the-odds-api.com'].includes(u.hostname))continue;
  const match=u.pathname.match(/^\/v[14]\/sports\/([^/]+)\/(?:events\/[a-zA-Z0-9_-]+\/)?odds$/);
  if((!movi&&(!match||family(match[1])!==group))||seen.has(e.cache_key))continue;
  seen.add(e.cache_key);
  entries++;
  try{
   const now=Date.now();
   const received=await reader({url:e.cache_key,refresh:false},true);
   const body=received.body??received;
   const at=Number.isFinite(received.at)?received.at:Date.parse(e.fetched_at);
   for(const row of (movi?moviRows(body,at,now):normalize(body,match[1],at,now,true,true))){
    (now-row.at>86400000?staleRows:rows).push(row);
   }
  }catch(error){if(error?.status!==404)incomplete=true;}
 }
 // The merged MLB game-line cache also contains normalized SportsGameOdds pages.
 // Its internal key is omitted from the URL-only manifest.
 if(group==='MLB'&&!rows.some(row=>row.game)){
  const key='baseball_mlb';
  const url='https://api.the-odds-api.com/v4/sports/'+key+'/odds?markets=h2h%2Cspreads%2Ctotals&oddsFormat=american&regions=us';
  if(!seen.has(url))try{
   const received=await reader({url,refresh:false},true);
   if(Number.isFinite(received.at))rows.push(...normalize(received.body,key,received.at));
  }catch(error){if(error?.status!==404)incomplete=true;}
 }
 return {rows:merge(rows),staleRows:merge(staleRows),incomplete,...(group==='Table Tennis'?{entries}:{})};
}
root.PP62Extra={family,normalize,merge,load,competitions,scoreboards};if(typeof module!=='undefined')module.exports=root.PP62Extra;
})(typeof window==='undefined'?globalThis:window);
