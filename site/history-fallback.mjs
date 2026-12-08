// Public ESPN overview -> completed game box scores. No odds providers.
export function createHistoryFallback({fetcher,clock,boundedJson}) {
 const cache=new Map(), pending=new Map(); let active=0; const queue=[];
 async function get(url,deadline){
  const old=cache.get(url);if(old&&old.until>clock())return old.data;
  if(pending.has(url))return pending.get(url);
  if(queue.length>=32)throw Error('fallback busy');
  const task=new Promise((resolve,reject)=>{const start=async()=>{active++;try{
   const remaining=deadline-Date.now();if(remaining<=0)throw Error('fallback deadline');
   const r=await fetcher(url,{signal:AbortSignal.timeout(Math.min(3500,remaining))});if(!r.ok){await r.body?.cancel();throw Error('fallback HTTP '+r.status);}
   let data=await boundedJson(r,2000000);if(url.includes("/summary?"))data={header:data.header,boxscore:{players:data.boxscore?.players}};if(cache.size>=8)cache.delete(cache.keys().next().value);cache.set(url,{data,until:clock()+300000});resolve(data);
  }catch(e){reject(e);}finally{active--;queue.shift()?.();}};if(active<4)start();else queue.push(start);});
  pending.set(url,task);try{return await task;}finally{pending.delete(url);}
 }
 return async path=>{
  const [,sport,player]=path.match(/^\/(basketball\/nba|hockey\/nhl)\/athletes\/(\d+)\/gamelog$/)||[];if(!sport)return null;
  const deadline=Date.now()+8500;
  const overview=await get('https://site.web.api.espn.com/apis/common/v3/sports'+path.replace(/gamelog$/,'overview'),deadline);
  const log=overview.gameLog;const candidates=Array.isArray(log?.events)?log.events:[];
  const ids=[...new Set(candidates.map(e=>String(e.id??e.eventId??'')).filter(id=>/^\d{1,15}$/.test(id)))].slice(0,12);
  const events={}, groups=new Map();let failed=0;
  // Only final games, explicit athlete ID, known season type, observed statistics.
  await Promise.all(ids.map(async id=>{try{
   const data=await get('https://site.api.espn.com/apis/site/v2/sports/'+sport+'/summary?event='+id,deadline);
   const comp=data.header?.competitions?.find(c=>String(c.id)===id);const date=Date.parse(comp?.date);const type=Number(data.header?.season?.type);
   if(!comp?.status?.type?.completed||!Number.isFinite(date)||date>=clock()||![2,3].includes(type))return;
   if(sport==='basketball/nba'&&type!==2)return;
   for(const team of data.boxscore?.players||[]){const tid=String(team.team?.id??'');const own=comp.competitors?.find(c=>String(c.team?.id??c.id)===tid);const opp=comp.competitors?.find(c=>String(c.team?.id??c.id)!==tid);if(!tid||!own||!opp||!['home','away'].includes(own.homeAway))continue;
    for(const cat of team.statistics||[]){const labels=cat.labels;if(!Array.isArray(labels)||!labels.length)continue;
     const row=cat.athletes?.find(a=>String(a.athlete?.id)===player);if(!row||row.didNotPlay||row.inactive||!Array.isArray(row.stats)||row.stats.length!==labels.length)continue;
     const L=labels.map(x=>String(x).toUpperCase());if(sport==='basketball/nba'&&!['MIN','PTS','REB','AST'].every(x=>L.includes(x)))continue;
     if(sport==='hockey/nhl'&&!L.some(x=>['G','A','SOG','S','SV','SAVES','BS','BLK'].includes(x)))continue;
     const stats=row.stats.map(v=>v==null||String(v).trim()===''||['--','-'].includes(String(v))?null:v);
     if(!stats.some(v=>v!==null))continue;
     const key=JSON.stringify([type,cat.name||'general',L]);if(!groups.has(key))groups.set(key,{type,name:cat.name||'general',labels:L,events:[]});
     groups.get(key).events.push({eventId:id,stats});events[id]={gameDate:new Date(date).toISOString(),opponent:{abbreviation:opp.team?.abbreviation||opp.abbreviation||''},atVs:own.homeAway==='home'?'vs':'at'};
    }
   }
  }catch{failed++;}}));
  if(!groups.size)return null;
  const seasonTypes=[2,3].map(type=>({displayName:type===2?'Regular Season':'Postseason',categories:[...groups.values()].filter(g=>g.type===type).map(({type,...g})=>g)})).filter(s=>s.categories.length);
  return {events,seasonTypes,labels:seasonTypes[0].categories[0].labels,historySource:'espn-boxscore',historyPartial:true,historyRequested:ids.length,historyFailed:failed};
 };
}
