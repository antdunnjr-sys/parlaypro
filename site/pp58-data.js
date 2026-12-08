/* Shared read-only feeds. No visitor-triggered paid refreshes. */
(function(root){
const norm=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const cache=new Map();function shared(key,fn,ttl=60000){const old=cache.get(key);if(old&&old.until>Date.now())return old.promise;const entry={until:Date.now()+ttl};entry.promise=Promise.resolve().then(fn).catch(e=>{if(cache.get(key)===entry)cache.delete(key);throw e});if(cache.size>=16)cache.delete(cache.keys().next().value);cache.set(key,entry);return entry.promise;}
function schedule(tour){if(!['ATP','WTA'].includes(tour))throw Error('Unsupported tour');const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]);const d=Object.fromEntries(day),date=d.year+d.month+d.day;return shared(tour+date,async()=>{const j=await read({action:'tennis_schedule',tour,date:d.year+'-'+d.month+'-'+d.day});if(!Array.isArray(j.matches))throw Error('Invalid shared schedule');return j.matches.filter(m=>m.tour===tour&&m.names?.length===2&&Date.parse(m.date)>Date.now());});}
const marketMap={h2h:'winner',spreads:'gameSpread',totals:'totalGames',player_aces:'aces',player_double_faults:'doubleFaults',player_games_won:'playerGames',player_sets_won:'playerSets',total_sets:'totalSets',set_spreads:'setSpread'};
function sameMatch(body,m,now=Date.now()){
 const start=Date.parse(m.date),listed=Date.parse(body?.commence_time);
 const actual=[body?.home_team,body?.away_team].map(norm).sort();
 const expected=(m.names||[]).map(norm).sort();
 return !!body&&!body.is_outright&&!body.live&&
  !['final','cancelled','postponed','in_progress','expired'].includes(body.status)&&
  start>now&&listed>now&&Math.abs(listed-start)<=900000&&expected.length===2&&
  !!expected[0]&&expected[0]!==expected[1]&&actual.every((name,i)=>name===expected[i]);
}
function quotes(body,m,at,now=Date.now()){
 if(!sameMatch(body,m,now)||!Number.isFinite(at)||at>now||now-at>86400000)return [];
 const out=[];for(const book of Array.isArray(body.bookmakers)?body.bookmakers:[])for(const mk of book.markets||[]){const market=marketMap[mk.key];const bookName=book.title||book.key;if(!market||!bookName||mk.period!=null||mk.team!=null||mk.suspended_at)continue;const updated=Date.parse(mk.last_update||book.last_update);if(Number.isFinite(updated)&&(updated>now||now-updated>86400000))continue;for(const o of mk.outcomes||[]){const player=m.names.findIndex(n=>norm(n)===norm(o.description||o.name));const total=['totalGames','totalSets'].includes(market);const named=['winner','gameSpread','setSpread'].includes(market);if(!total&&player<0)continue;const side=named?'over':String(o.name).toLowerCase();if(!['over','under'].includes(side))continue;const line=market==='winner'?0:o.point;if(typeof line!=='number'||!Number.isFinite(line)||!Number.isFinite(o.price)||Math.abs(o.price)<100)continue;out.push({market,player:total?0:player,line,side,book:bookName,price:o.price,at:Number.isFinite(updated)?Math.min(at,updated):at,playerId:o.player_id??null,eventId:body.id??null,tournament:body.tournament??null});}}return out;}
let activeReads=0;
const readQueue=[];
function pumpReads(){
 while(activeReads<2&&readQueue.length){
  const {task,resolve,reject}=readQueue.shift();
  activeReads++;
  task().then(resolve,reject).finally(()=>{activeReads--;pumpReads()});
 }
}
function cacheFetch(url,options={},fetcher=fetch){
 let body;
 try{body=JSON.parse(options.body);}catch{return fetcher(url,options)}
 const cacheOnly=body?.refresh!==true&&(body?.action==='manifest'||body?.action==='read_games'||
  body?.action==='tennis_schedule'||body?.action==='tennis_extended_schedule'||
  body?.action==='market_coverage'||(!body?.action&&typeof body?.url==='string'));
 if(!cacheOnly)return fetcher(url,options);
 return new Promise((resolve,reject)=>{
  readQueue.push({resolve,reject,task:async()=>{
   let response;
   for(let attempt=0;attempt<3;attempt++){
    options.signal?.throwIfAborted();
    response=await fetcher(url,options);
    if(attempt===2||![429,503].includes(response.status))return response;
    const raw=response.headers?.get('retry-after');
    const delay=raw&&/^\d+$/.test(raw)?Math.min(3000,Number(raw)*1000):500*(attempt+1);
    await response.body?.cancel();
    await new Promise(done=>setTimeout(done,delay));
   }
   return response;
  }});
  pumpReads();
 });
}
const endpoint='https://kwbvjtifadalztgaylcv.supabase.co/functions/v1/odds-cache';
const tennisBulk='https://api.prop-line.com/v1/sports/tennis/odds?markets='+[
 'h2h','player_aces','player_double_faults','player_games_won','player_sets_won','set_spreads','spreads','total_sets','totals'
].join('%2C')+'&oddsFormat=american';
async function read(body,withTime=false){
 const r=await cacheFetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_y-e3XLuMMiYIxI_fGPxFmw_LioA9jLM'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Object.assign(Error('Saved quotes unavailable'),{status:r.status});
 const data=await r.json();
 return withTime?{data,at:Date.parse(r.headers?.get('x-pp-fetched-at'))}:data;
}
function tennisOdds(key){
 try{
  const u=new URL(key);
  return u.protocol==='https:'&&(
   u.hostname==='api.prop-line.com'&&/^\/v1\/sports\/tennis(?:\/events\/[a-zA-Z0-9_-]+)?\/odds$/.test(u.pathname)||
   u.hostname==='api.the-odds-api.com'&&/^\/v4\/sports\/tennis(?:_[a-z0-9_]+)?(?:\/events\/[a-zA-Z0-9_-]+)?\/odds$/.test(u.pathname)
  );
 }catch{return false;}
}
async function quoteBoard(m){
 let manifest;
 try{manifest=await shared('manifest',()=>read({action:'manifest'}));}catch{}
 const entries=new Map((manifest?.entries||[]).filter(e=>tennisOdds(e.cache_key)).map(e=>[e.cache_key,e]));
 if(!entries.has(tennisBulk))entries.set(tennisBulk,{cache_key:tennisBulk});
 const out=[];
 let available=false, matched=false, incomplete=!manifest||!!manifest.truncated;
 for(const [key,entry] of entries){
  try{
   const {data,at}=await shared('tennis-odds:'+key,()=>read({url:key,refresh:false},true));
   const fetchedAt=Number.isFinite(at)?at:Date.parse(entry.fetched_at);
   if(!Number.isFinite(fetchedAt)||fetchedAt>Date.now()||Date.now()-fetchedAt>86400000){incomplete=true;continue;}
   const parse=new URL(key).hostname==='api.prop-line.com'?providerQuotes:quotes;
   const events=Array.isArray(data)?data:Array.isArray(data?.data)?data.data:Array.isArray(data?.events)?data.events:[data];
   available=true;
   for(const event of events){
    if(!sameMatch(event,m))continue;
    if(parse===providerQuotes&&!sameProviderMatch(event,m))continue;
    matched=true;
    out.push(...parse(event,m,fetchedAt));
   }
  }catch(error){if(error?.status!==404)incomplete=true;}
 }
 const unique=new Map(out.sort((a,b)=>a.at-b.at).map(q=>[JSON.stringify([q.market,q.player,q.line,q.side,norm(q.book)]),q]));
 return {quotes:[...unique.values()],available,matched,incomplete};
}
async function saved(m){
 const board=await quoteBoard(m);
 if(board.incomplete)throw Error('Incomplete cached tennis coverage');
 return board.quotes;
}
function sameProviderMatch(body,m){
 if(body?.sport_key&&body.sport_key!=='tennis')return false;
 if(['ATP','WTA'].includes(body?.tour)&&m.tour&&body.tour!==m.tour)return false;
 if(Boolean(body?.doubles)!==Boolean(m.doubles))return false;
 return !(m.tournament&&body?.tournament&&m.source==='PropLine'&&norm(m.tournament)!==norm(body.tournament));
}
function providerQuotes(body,m,at,now=Date.now()){
 return sameProviderMatch(body,m)?quotes(body,m,at,now):[];
}
async function extended(){return shared('extended',async()=>{const j=await read({action:'tennis_extended_schedule'});if(!Array.isArray(j.matches))throw Error('Invalid extended schedule');return j.matches.filter(m=>m.names?.length===2&&Date.parse(m.date)>Date.now());});}
async function publicSchedule(tour,days=14,now=Date.now(),fetcher=fetch){
 if(!['ATP','WTA'].includes(tour))throw Error('Unsupported tour');
 const format=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
 const date=time=>format.format(new Date(time)).replaceAll('-','');
 return shared('espn-tennis:'+tour+':'+date(now)+':'+days,async()=>{
  const res=await fetcher('https://site.api.espn.com/apis/site/v2/sports/tennis/'+tour.toLowerCase()+
   '/scoreboard?limit=1000&dates='+date(now)+(days?'-'+date(now+days*86400000):''),
   {signal:AbortSignal.timeout(8000)});
  if(!res.ok)throw Error('Public tennis schedule unavailable');
  const parser=root.PP54??(typeof module!=='undefined'?require('./pp54-tennis'):null);
  return parser.scoreboard(await res.json(),tour);
 });
}
async function upcoming(tour){
 const [cached,catalog,espn]=await Promise.allSettled([schedule(tour),extended(),publicSchedule(tour)]);
 if([cached,catalog,espn].every(result=>result.status==='rejected'))throw Error('Tennis schedule unavailable');
 const value=result=>result.status==='fulfilled'?result.value:null;
 const other=value(catalog)||[],data=value(espn);
 const rows=new Map(),matchKey=m=>JSON.stringify([m.names.map(norm).sort(),Date.parse(m.date),!!m.doubles]);
 for(const m of [...(value(cached)||[]),...(data?.matches||[]),...other]){
  if(m.tour!==tour||m.state&&m.state!=='pre'||!(Date.parse(m.date)>Date.now())||
     !m.names?.every(n=>norm(n)&&!['tbd','tba','bye','qualifier'].includes(norm(n))))continue;
  const key=matchKey(m);
  if(!rows.has(key))rows.set(key,m);
 }
 return {matches:[...rows.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)),
  tournaments:data?.tournaments||[],partial:!data&&cached.status!=='fulfilled'};
}
function marketMode(q){return ['winner','gameSpread','totalGames','totalSets','setSpread'].includes(q.market)?'games':'props';}
function matchingQuote(quotes,pick,player){
 return quotes.find(q=>q.market===pick.market&&q.line===pick.line&&q.side===pick.side&&
  (['totalGames','totalSets'].includes(q.market)||q.player===player));
}
root.PP58={schedule,extended,quotes,saved,quoteBoard,shared,providerQuotes,publicSchedule,upcoming,marketMode,matchingQuote,cacheFetch};if(typeof module!=='undefined')module.exports=root.PP58;
})(typeof window==='undefined'?globalThis:window);
