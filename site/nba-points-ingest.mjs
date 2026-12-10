// Capture already-fetched ESPN NBA final boxes. No polling, odds, or rating changes.
import {createHash} from 'node:crypto';
const DAY=86400000;
const ID=/^[1-9]\d{0,13}$/;
const teams=new Set('ATL BOS BKN CHA CHI CLE DAL DEN DET GSW HOU IND LAC LAL MEM MIA MIL MIN NOP NYK OKC ORL PHI PHX POR SAC SAS TOR UTA WAS'.split(' '));
const aliases={NY:'NYK',SA:'SAS',GS:'GSW',NO:'NOP',UTAH:'UTA',WSH:'WAS',BRK:'BKN',PHO:'PHX',BK:'BKN'};
const abbr=x=>teams.has(aliases[x]||x)?aliases[x]||x:null;
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const iso=n=>new Date(n).toISOString();
const zoned=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d\d:\d\d)$/.test(x)?Date.parse(x):NaN;
const num=x=>(typeof x==='string'||typeof x==='number')&&/^\d{1,3}$/.test(String(x))?Number(x):NaN;
const sha=x=>createHash('sha256').update(x).digest('hex');
const final=s=>s?.type?.completed===true&&s.type.state==='post'&&['STATUS_FINAL','STATUS_FINAL_OVERTIME'].includes(s.type.name);
function kickoff(r){
 if(!Array.isArray(r?.competitors)||r.competitors.length!==2||!Number.isFinite(zoned(r.date)))return null;
 const teams={};
 for(const c of r.competitors){
  const k=c.homeAway,id=String(c.team?.id||''),name=abbr(c.team?.abbreviation);
  if(!['home','away'].includes(k)||teams[k]||!ID.test(id)||String(c.id)!==id||!name)return null;
  teams[k]={id,name,score:num(c.score)};
 }
 if(!teams.home||!teams.away||teams.home.id===teams.away.id||teams.home.name===teams.away.name)return null;
 return {start:zoned(r.date),teams};
}
function attempts(v){
 if(typeof v!=='string'||!/^\d{1,3}-\d{1,3}$/.test(v))throw Error('shooting pair');
 const [m,a]=v.split('-').map(Number);if(m>a)throw Error('shooting totals');return [m,a];
}
function minutes(v){
 if(typeof v!=='string'||!/^\d{1,2}(?::[0-5]\d)?$/.test(v))throw Error('minutes');
 const [mi,se=0]=v.split(':').map(Number),n=mi+se/60;if(n>65)throw Error('minutes');return n;
}
export function extractPoints(raw,id,fixture,observed,sourceHash){
 const h=raw?.header,c=h?.competitions?.[0],k=kickoff(c);
 if(!fixture||!/^[a-f0-9]{64}$/.test(sourceHash||'')||!Number.isFinite(observed)||
    !ID.test(id)||h?.competitions?.length!==1||String(h.id)!==id||String(c?.id)!==id||
    h.league?.id!=='46'||h.league?.abbreviation!=='NBA'||!final(c.status)||!k||
    !Number.isInteger(h.season?.year)||h.season.year<1947||h.season.year>2100||![2,3].includes(h.season?.type)||
    fixture.start!==k.start||fixture.seasonYear!==h.season.year||fixture.seasonType!==h.season.type||
    observed<k.start+90*60000||observed-k.start>3*DAY)return null;
 const groups=raw.boxscore?.players,box=raw.boxscore?.teams;
 if(!Array.isArray(groups)||groups.length!==2||!Array.isArray(box)||box.length!==2||
    !['home','away'].every(s=>k.teams[s].id===fixture.teams[s].id&&k.teams[s].name===fixture.teams[s].name&&k.teams[s].score>0)||
    k.teams.home.score===k.teams.away.score)return null;
 const byId=new Map(Object.values(k.teams).map(x=>[x.id,x])), seen=new Set(), groupIds=new Set(), rows=[];
 try{
  for(const g of groups){
   const tid=String(g.team?.id||''),t=byId.get(tid),block=g.statistics?.[0];
   if(!t||groupIds.has(tid)||abbr(g.team?.abbreviation)!==t.name||g.statistics?.length!==1||!Array.isArray(block?.keys)||
       block.keys.length!==new Set(block.keys).size||!Array.isArray(block.athletes)||block.athletes.length>26) return null;
   groupIds.add(tid);
   const indexes=['minutes','points','fieldGoalsMade-fieldGoalsAttempted','freeThrowsMade-freeThrowsAttempted'].map(x=>block.keys.indexOf(x));
   if(indexes.includes(-1))return null;
   const eligible=[];
   for(const a of block.athletes){
    const pid=String(a.athlete?.id||'');if(!ID.test(pid)||seen.has(pid)||typeof a.didNotPlay!=='boolean')return null;
    seen.add(pid);if(a.didNotPlay)continue;
    if(typeof a.starter!=='boolean'||!Array.isArray(a.stats)||a.stats.length!==block.keys.length)return null;
    const [v,p,f,g]=indexes.map(i=>a.stats[i]);
    const min=minutes(v),pts=num(p),[fg,fga]=attempts(f),[ft,fta]=attempts(g);
    if(!Number.isFinite(pts)||pts<2*fg+ft||pts>3*fg+ft||min===0&&(pts||fga||fta||a.starter))return null;
    if(min===0)continue;
    eligible.push({player_id:pid,team:t.name,starter:a.starter,minutes:min,points:pts,fga,fta});
   }
   const teamBox=box.filter(a=>String(a.team?.id||'')===tid);
   if(teamBox.length!==1)return null;
   const ss=teamBox[0].statistics||[], get=name=>{const v=ss.filter(x=>x.name===name);return v.length===1?v[0].displayValue:null;};
   const [,fga]=attempts(get('fieldGoalsMade-fieldGoalsAttempted')),[,fta]=attempts(get('freeThrowsMade-freeThrowsAttempted'));
   const sum=name=>eligible.reduce((s,x)=>s+x[name],0);
   if(eligible.length<5||eligible.filter(x=>x.starter).length!==5||sum('points')!==t.score||sum('fga')!==fga||sum('fta')!==fta)return null;
   rows.push(...eligible);
  }
 }catch{return null;}
 rows.sort((a,b)=>a.player_id.localeCompare(b.player_id));
 const rec={event_id:id,league:'NBA',scheduled_tip:iso(k.start),local_day:fmt.format(k.start),season_year:h.season.year,
  season_type:h.season.type,observed_final_at:iso(observed),source_sha256:sourceHash,players:rows};
 return {...rec,receipt_sha256:sha(JSON.stringify(rec))};
}
export function createPointsCapture({env=process.env,fetcher=fetch,clock=Date.now}={}){
 const api=env.SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
 let url=null;
 try{const origin=new URL(api);if(origin.protocol==='https:'&&/^[a-z0-9]+\.supabase\.co$/.test(origin.hostname)&&key&&env.PP_NBA_POINTS_IMPORT!=='false')
  url=new URL('/rest/v1/pp_nba_points_history_receipts?on_conflict=event_id',origin);}catch{}
 const known=new Map(), attempts=new Map(), pending=new Set();
 const metrics={status:url?'ready':'storage-unconfigured',stored:0,writeFailed:0,rejected:0};
 function scoreboard(raw){
  if(!url)return;
  for(const e of (raw.events||[]).slice(0,60)){
   const c=e.competitions?.[0],k=kickoff(c), id=String(e.id||'');
   if(!k||!ID.test(id)||String(c.id)!==id||![2,3].includes(e.season?.type)||!Number.isInteger(e.season?.year)||Math.abs(k.start-clock())>3*DAY)continue;
   if(known.size>=128&&!known.has(id))known.delete(known.keys().next().value);
   known.set(id,{...k,seasonYear:e.season.year,seasonType:e.season.type});
  }
 }
 function summary(raw,id,at,sourceHash){
  if(!url||!final(raw?.header?.competitions?.[0]?.status)||!known.has(id)||pending.size>=2||pending.has(id)||(attempts.get(id)||0)>clock())return;
  const row=extractPoints(raw,id,known.get(id),at,sourceHash);
  if(attempts.size>=192&&!attempts.has(id))attempts.delete(attempts.keys().next().value);
  attempts.set(id,clock()+10*60000);
  if(!row){metrics.rejected++;return;}
  pending.add(id);
  void (async()=>{try{
   const resp=await fetcher(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(2200),
    headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates,return=minimal'},
    body:JSON.stringify(row)});
   await resp.body?.cancel();if(!resp.ok)throw Error('storage');
   metrics.stored++;attempts.set(id,clock()+3*DAY);
  }catch{metrics.writeFailed++;}finally{pending.delete(id);}})();
 }
 return {enabled:!!url,scoreboard,summary,fixture:id=>known.get(id)||null,metrics:()=>({...metrics,pending:pending.size})};
}
export const responseDigest=sha;
