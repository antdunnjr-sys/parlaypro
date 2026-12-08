// Archive observed game-log fields only; no missing values synthesized.
export function normalizeHistory(path,data,now=Date.now()) {
 const [,sport,player]=path.match(/^\/(basketball\/nba|football\/nfl|hockey\/nhl)\/athletes\/(\d+)\/gamelog$/)||[];
 if(!sport)return [];
 const rows=new Map();
 for(const season of data.seasonTypes||[])for(const cat of season.categories||[]){
 const labels=cat.labels?.length?cat.labels:data.labels;
 if(!Array.isArray(labels)||!labels.length)continue;
 const category=String(cat.name||cat.displayName||cat.type||'general').slice(0,100);
 for(const e of cat.events||[]){const id=String(e.eventId||''),date=Date.parse(data.events?.[id]?.gameDate);if(!/^\d+$/.test(id)||!Number.isFinite(date)||date>=now||!Array.isArray(e.stats)||e.stats.length!==labels.length)continue;
 const stats=Object.fromEntries(labels.flatMap((k,i)=>{const v=e.stats[i];return typeof k==='string'&&v!=null&&String(v).trim()!==''&&!['--','-'].includes(String(v))&&['string','number'].includes(typeof v)?[[k,v]]:[];}));
 if(!Object.keys(stats).length||Buffer.byteLength(JSON.stringify(stats))>16000)continue;
 rows.set(id+'|'+category,{sport,player_id:player,event_id:id,game_date:new Date(date).toISOString(),category,stats});if(rows.size>=200)return [...rows.values()];
 }}return [...rows.values()];
}
export async function archiveHistory(path,data,{env,fetcher,clock}){
 if(env.PP84_ARCHIVE_ENABLED!=='true'||!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY)return;
 const rows=normalizeHistory(path,data,clock());if(!rows.length)return;
 const url=new URL('/rest/v1/pp84_player_game_stats',env.SUPABASE_URL);if(url.protocol!=='https:')return;
 const secret=env.SUPABASE_SERVICE_ROLE_KEY;
 try{const r=await fetcher(url,{method:'POST',headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows.map(r=>({...r,updated_at:new Date(clock()).toISOString()}))),signal:AbortSignal.timeout(2500)});await r.body?.cancel();}catch{/* cache remains available */}
}

// Bounded archive recovery; observations are not a fresh provider game log.
export async function readArchive(path,{env,fetcher,boundedJson}) {
 const [,sport,player]=path.match(/^\/(basketball\/nba|football\/nfl|hockey\/nhl)\/athletes\/(\d+)\/gamelog$/)||[];
 if(!sport||env.PP84_ARCHIVE_ENABLED!=='true'||!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY)return null;
 try {
 const url=new URL('/rest/v1/pp84_player_game_stats',env.SUPABASE_URL);if(url.protocol!=='https:')return null;
 url.search=new URLSearchParams({sport:'eq.'+sport,player_id:'eq.'+player,select:'event_id,game_date,category,stats',order:'game_date.desc,event_id,category',limit:'200'});
 const secret=env.SUPABASE_SERVICE_ROLE_KEY;
 const r=await fetcher(url,{headers:{apikey:secret,Authorization:'Bearer '+secret},signal:AbortSignal.timeout(2500)});
 if(!r.ok)return null;const rows=await boundedJson(r,1000000);if(!Array.isArray(rows))return null;
 const groups=new Map(),events={};
 for(const row of rows){if(!/^\d+$/.test(row.event_id)||!Number.isFinite(Date.parse(row.game_date))||!row.stats||typeof row.stats!=='object'||Array.isArray(row.stats))continue;
 const labels=Object.keys(row.stats).sort();if(!labels.length)continue;
 const key=JSON.stringify([row.category,labels]);if(!groups.has(key))groups.set(key,{name:row.category,labels,events:[]});
 groups.get(key).events.push({eventId:row.event_id,stats:labels.map(k=>row.stats[k])});events[row.event_id]={gameDate:row.game_date};}
 return groups.size?{events,seasonTypes:[{categories:[...groups.values()]}]}:null;
 }catch{return null;}
}
