import {createHash} from 'node:crypto';
const day=86400000;
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const num=x=>(typeof x==='string'||typeof x==='number')&&/^\d{1,3}$/.test(String(x))?Number(x):NaN;
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const iso=n=>new Date(n).toISOString();
const parse=x=>typeof x==='string'&&/(?:Z|[+-]\d{2}:\d{2})$/.test(x)?Date.parse(x):NaN;
const idok=x=>/^[1-9]\d{0,13}$/.test(x);
function shooting(x){if(typeof x!=='string'||!/^\d{1,3}-\d{1,3}$/.test(x))return null;const [made,attempts]=x.split('-').map(Number);return made<=attempts&&attempts>0?[made,attempts]:null;}
export function extractTeamInputs(raw,id,verified,observed,hash){
 const h=raw?.header,c=h?.competitions?.[0],t=parse(c?.date),st=c?.status?.type;
 if(!verified||h?.competitions?.length!==1||h.league?.id!=='46'||h.league?.abbreviation!=='NBA'||
    !idok(id)||String(h.id)!==id||String(c.id)!==id||!Number.isFinite(t)||t!==verified.start||
    h.season?.year!==verified.seasonYear||h.season?.type!==verified.seasonType||!Number.isInteger(h.season?.year)||![2,3].includes(h.season?.type)||
    st?.completed!==true||st.state!=='post'||!['STATUS_FINAL','STATUS_FINAL_OVERTIME'].includes(st.name)||
    !Number.isFinite(observed)||observed<t+90*60000||observed-t>3*day||!/^[0-9a-f]{64}$/.test(hash||'')||
    typeof c.neutralSite!=='boolean'||c.competitors?.length!==2||raw.boxscore?.teams?.length!==2)return null;
 const output={};
 const period=Array.isArray(raw.plays)?raw.plays.at(-1):null;
 if(period?.type?.text!=='End Game'||!Number.isInteger(period.period?.number)||period.period.number<4||period.period.number>12)return null;
 const endAt=parse(period.wallclock);
 if(!Number.isFinite(endAt)||endAt<t+90*60000||endAt>observed)return null;
 for(const side of ['home','away']){
  const comp=c.competitors.filter(x=>x.homeAway===side);if(comp.length!==1)return null;
  const ev=comp[0],team=verified.teams[side],rows=raw.boxscore.teams.filter(b=>b.homeAway===side&&String(b.team?.id)===team.id);
  if(String(ev.id)!==team.id||String(ev.team?.id)!==team.id||rows.length!==1||!Array.isArray(rows[0].statistics)||!Array.isArray(ev.linescores)||ev.linescores.length!==period.period.number)return null;
  const s=new Map();
  for(const x of rows[0].statistics){if(s.has(x.name))return null;s.set(x.name,x.displayValue);}
  const fg=shooting(s.get('fieldGoalsMade-fieldGoalsAttempted')),ft=shooting(s.get('freeThrowsMade-freeThrowsAttempted')),
        th=shooting(s.get('threePointFieldGoalsMade-threePointFieldGoalsAttempted'));
  if(!fg||!ft||!th||th[0]>fg[0]||th[1]>fg[1])return null;
  const pts=num(ev.score),lineScores=ev.linescores.map(x=>num(x.displayValue??x.value));
  const o={team_id:team.id,team:team.name,points:pts,fgm:fg[0],fga:fg[1],ftm:ft[0],fta:ft[1],three_m:th[0],three_a:th[1],
   oreb:num(s.get('offensiveRebounds')),dreb:num(s.get('defensiveRebounds')),ast:num(s.get('assists')),
   player_to:num(s.get('turnovers')),total_to:num(s.get('totalTurnovers')),line_scores:lineScores};
  if(![pts,...lineScores,o.oreb,o.dreb,o.ast,o.player_to,o.total_to].every(Number.isFinite)||pts<=0||
     pts!==2*fg[0]+th[0]+ft[0]||lineScores.reduce((a,b)=>a+b,0)!==pts||
     o.ast>o.fgm||o.total_to<o.player_to)return null;
  output[side]=o;
 }
 if(output.home.points===output.away.points)return null;
 const sides=[output.home,output.away], estimated=sides.map((x,i)=>{
  const opp=sides[1-i],miss=x.fga-x.fgm, rebound=x.oreb+opp.dreb;
  return x.fga+.4*x.fta-1.07*(rebound?x.oreb/rebound:0)*miss+x.player_to;
 });
 const possessions=(estimated[0]+estimated[1])/2;if(!Number.isFinite(possessions)||possessions<60||possessions>180)return null;
 const rec={event_id:id,league:'NBA',scheduled_tip:iso(t),local_day:fmt.format(t),season_year:h.season.year,season_type:h.season.type,
 observed_final_at:iso(observed),end_event_at:iso(endAt),source_sha256:hash,
 team_box:{home:output.home,away:output.away,neutral_site:c.neutralSite,periods:period.period.number,minutes:48+5*(period.period.number-4),possessions_estimate:possessions,possessions_method:'team-box-estimate-player-turnovers-v1'}};
 return {...rec,receipt_sha256:sha(rec)};
}
export function createTeamCapture({env=process.env,fetcher=fetch,clock=Date.now}={}){
 const key=env.SUPABASE_SERVICE_ROLE_KEY;
 let url=null;
 try{const u=new URL(env.SUPABASE_URL);if(u.protocol==='https:'&&/^[a-z0-9]+\.supabase\.co$/.test(u.hostname)&&key&&env.PP_NBA_TEAM_INPUTS!=='false')
  url=new URL('/rest/v1/pp_nba_team_input_receipts?on_conflict=event_id',u);}catch{}
 const attempts=new Map();let pending=false;
 const stats={status:url?'ready':'storage-unconfigured',stored:0,rejected:0,writeFailed:0};
 function summary(raw,id,fixture,observed,hash){
   if(!url||pending||!fixture||raw?.header?.competitions?.[0]?.status?.type?.completed!==true||(attempts.get(id)||0)>clock())return;
   const row=extractTeamInputs(raw,id,fixture,observed,hash);
   if(attempts.size>=192&&!attempts.has(id))attempts.delete(attempts.keys().next().value);
   attempts.set(id,clock()+10*60000);
   if(!row){stats.rejected++;return;}
   pending=true;
   void (async()=>{try{
     const res=await fetcher(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(2200),
      headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify(row)});
     await res.body?.cancel();if(!res.ok)throw Error('write failed');
     stats.stored++;attempts.set(id,clock()+3*day);
   }catch{stats.writeFailed++;}finally{pending=false;}})();
 }
 return {enabled:!!url,summary,metrics:()=>({...stats,pending:Number(pending)})};
}
