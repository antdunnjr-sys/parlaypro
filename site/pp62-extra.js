/* Read-only additional sport board. No model is inferred from sportsbook odds. */
(function(root){
const rating=()=>root.PP62ExtraRating??(typeof module!=='undefined'?require('./pp62-extra-rating'):null);
const norm=s=>String(s??'').trim().toLowerCase();
function family(k){return k==='baseball_mlb'?'MLB':k==='basketball_wnba'?'WNBA':k==='basketball_wncaab'?'NCAAW':/^soccer(?:_|$)/.test(k)?'Soccer':/^table_tennis(?:_|$)/.test(k)?'Table Tennis':null;}
function normalize(body,key,at,now=Date.now(),includeStale=false){
 if(!family(key)||!Number.isFinite(at)||at>now||now-at>86400000)return [];
 const events=Array.isArray(body)?body:body?.data??body?.events??(body?.sport_key===key?[body]:null);if(!Array.isArray(events))throw Error('Unknown event schema');const out=[];
 for(const e of events){if(e.sport_key!==key||!e.id||!e.home_team||!e.away_team||!(Date.parse(e.commence_time)>now)||e.live===true||e.status&&!['scheduled','upcoming','not_started','pregame'].includes(e.status))continue;
 for(const b of e.bookmakers||[])for(const m of b.markets||[]){const game=['h2h','spreads','totals'].includes(m.key);if(!game&&(key==='basketball_wncaab'||!/^(player_|batter_|pitcher_|anytime_goalscorer|first_goalscorer)/.test(m.key)))continue;const updated=Date.parse(m.last_update||b.last_update);if(Number.isFinite(updated)&&(updated>now||(!includeStale&&now-updated>86400000)))continue;const quoteAt=Number.isFinite(updated)?Math.min(at,updated):at;
 const threeWay=family(key)==='Soccer'&&m.key==='h2h'&&m.outcomes?.length===3&&[e.home_team,e.away_team,'Draw'].every(name=>m.outcomes.some(o=>norm(o.name)===norm(name)));
 for(const o of m.outcomes||[]){if(!b.key||!o.name||!Number.isFinite(o.price)||Math.abs(o.price)<100)continue;if(['spreads','totals'].includes(m.key)&&!Number.isFinite(o.point))continue;if(!game&&!o.description)continue;if(!game&&!Number.isFinite(o.point)&&!['anytime_goalscorer','first_goalscorer'].includes(m.key))continue;
 out.push({key,event:String(e.id),match:e.away_team+' @ '+e.home_team,...(family(key)==='Table Tennis'&&typeof (e.tournament||e.league_name)==='string'?{competition:e.tournament||e.league_name}:{}),start:e.commence_time,market:m.key,game,threeWay,subject:game?o.name:o.description,side:o.name,line:o.point??null,price:o.price,book:b.key,at:quoteAt,rating:'UNRATED',hitProb:null});}}}return out;}
function merge(rows){return [...new Map(rows.slice().sort((a,b)=>a.at-b.at).map(q=>[JSON.stringify([rating().identity(q),norm(q.book)]),q])).values()];}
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
const manifest=await (reader===read&&root.PP58?root.PP58.shared('manifest',()=>reader({action:'manifest'})):reader({action:'manifest'}));const rows=[],staleRows=[];let entries=0,incomplete=!!manifest.truncated;for(const e of manifest.entries||[]){let u;try{u=new URL(e.cache_key)}catch{continue}const m=u.pathname.match(/^\/v[14]\/sports\/([^/]+)\/odds$/)||(u.hostname==='api.the-odds-api.com'&&u.pathname.match(/^\/v4\/sports\/(baseball_mlb|table_tennis(?:_[a-z0-9_]+)?)\/events\/[a-zA-Z0-9_-]+\/odds$/));if(!m||family(m[1])!==group||!['api.prop-line.com','api.the-odds-api.com'].includes(u.hostname))continue;entries++;try{const now=Date.now();for(const row of normalize(await reader({url:e.cache_key,refresh:false}),m[1],Date.parse(e.fetched_at),now,true)){(now-row.at>86400000?staleRows:rows).push(row)}}catch{incomplete=true}}return {rows:merge(rows),staleRows:merge(staleRows),incomplete,...(group==='Table Tennis'?{entries}:{})};}
root.PP62Extra={family,normalize,merge,load};if(typeof module!=='undefined')module.exports=root.PP62Extra;
})(typeof window==='undefined'?globalThis:window);
