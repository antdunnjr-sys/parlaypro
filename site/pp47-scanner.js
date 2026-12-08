/* Conservative extraction: never inherit a previous player's identity. */
(function(root){
const clean=s=>String(s||'').trim();
const norm=s=>clean(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const market=/\b(?:over|under|more|less|moneyline|spread|handicap|run line|puck line|to win|winner|aces|double faults|break points|games won|sets won|points|rebounds|assists|yards|touchdowns|shots|saves|hits|strikeouts|total bases|nrfi|yrfi|pra|pts|reb|ast|sog|ml)\b|(?:^|\s)[+−-]\d+(?:\.\d+)?(?:\s|$)|\d+\+/i;
const start=/(?:\b(?:over|under|more(?: than)?|less(?: than)?|moneyline|spread|handicap|run line|puck line|to win|winner|ml|nrfi|yrfi)\b|(?:^|\s)[+−-]\d{1,2}(?:\.\d+)?(?=\s|$)|\b\d+\+)/i;
const noise=/^(?:[+-]\d{3,4}|\$[\d.,]+|cash out|same game parlay|parlay|odds|stake|payout|share|open bets|my bets|leg \d+)$/i;
function extract(text,roster=[]){const names=[...new Set(roster.map(x=>x.name).filter(Boolean))].sort((a,b)=>b.length-a.length);let subject='',pending='',out=[];const flush=()=>{if(pending)out.push({playerName:subject,betMade:pending});else if(subject)out.push({playerName:subject,betMade:''});subject='';pending='';};for(const raw of String(text).split(/\n+/)){const l=clean(raw.replace(/^[✓✔●•|\s]+/,''));if(!l||noise.test(l))continue;const n=names.find(n=>norm(l)===norm(n)||l.toLowerCase().startsWith(n.toLowerCase()+' '));if(n){flush();subject=l.slice(0,n.length);pending=clean(l.slice(n.length));continue;}const m=start.exec(l);if(m&&m.index>0&&!market.test(l.slice(0,m.index))){flush();subject=clean(l.slice(0,m.index));pending=clean(l.slice(m.index));continue;}if(market.test(l)){if(pending&&start.test(l))flush();pending=clean(pending+' '+l);continue;}if(pending){if(/^\d+(?:\.\d+)?$/.test(l)){pending+=' '+l;continue;}flush();}else if(subject)flush();subject=l;}flush();return out;}
// Match explicit team pairs and start times. A time without a timezone is ignored.
const zones={ET:'America/New_York',CT:'America/Chicago',MT:'America/Denver',PT:'America/Los_Angeles',UTC:'UTC'};
function gameTime(text){
 const value=text?.trim();
 if(!value)return {};
 if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/i.test(value))return {start:value};
 const m=value.match(/^(?:(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?[, ]+)?(\d{1,2}):(\d{2})\s*(AM|PM)\s*(ET|CT|MT|PT|UTC)$/i);
 if(!m||+m[4]<1||+m[4]>12||+m[5]>59)return null;
 return {localTime:{month:+m[1]||null,day:+m[2]||null,year:+m[3]||null,
  hour:+m[4]%12+(m[6].toUpperCase()==='PM'?12:0),minute:+m[5],zone:zones[m[7].toUpperCase()]}};
}
function matchupMatches(hint,match,start){
 if(!hint)return true;
 const teams=String(match??'').split(/\s+(?:@|at|vs\.?)\s+/i);
 if(teams.length!==2)return false;
 const sameTeam=(full, short)=>{
  if(!short)return false;
  if(norm(full)===norm(short))return true;
  const words=full.trim().split(/\s+/);
  return norm(short).length>=4&&words.some((_,i)=>i>0&&norm(words.slice(i).join(' '))===norm(short));
 };
 const same=sameTeam(teams[0],hint.first)&&sameTeam(teams[1],hint.second);
 const reversed=hint.unordered&&sameTeam(teams[1],hint.first)&&sameTeam(teams[0],hint.second);
 if(!(same||reversed))return false;
 if(hint.start){
  const precision=/T\d{2}:\d{2}(?:Z|[+-])/.test(hint.start)?60000:1000;
  return Math.floor(Date.parse(start)/precision)===Math.floor(Date.parse(hint.start)/precision);
 }
 const local=hint.localTime;
 if(!local)return true;
 if(!Number.isFinite(Date.parse(start))||!Object.values(zones).includes(local.zone))return false;
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:local.zone,month:'numeric',day:'numeric',
  year:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date(start));
 const clock=Object.fromEntries(parts.map(part=>[part.type,Number(part.value)]));
 return ['month','day','year','hour','minute'].every(field=>local[field]==null||local[field]===clock[field]);
}
function extractWithGames(text,roster){
 const rows=[];
 let hint=null,lines=[];
 function flush(){
  for(const row of extract(lines.join('\n'),roster)){
   if(row.playerName&&row.betMade)rows.push(hint?{...row,gameHint:hint}:row);
  }
  lines=[];
 }
 for(const raw of String(text).split(/\n/)){
  const line=raw.trim();
  const header=line.match(/^([\p{L}\p{N} .’'-]+?)\s+(@|at|vs\.?)\s+([\p{L}\p{N} .’'-]+?)(?:\s+[·|]\s+(.+))?$/iu);
  if(header&&!/\b(?:over|under|moneyline|spread|total|to win)\b/i.test(line)){
   // An event followed by a standalone total can also be the total's subject.
   flush();
   hint={first:header[1],second:header[3],unordered:/^vs/i.test(header[2]),...gameTime(header[4])};
   lines.push(header[1]+' '+header[2]+' '+header[3]);
   continue;
  }
  const time=hint&&lines.length===1&&line?gameTime(line):null;
  if(time){Object.assign(hint,time);continue;}
  lines.push(line);
 }
 flush();
 return rows;
}
function partial(s){const m=String(s||'').match(/\b(?:[1-4][QHP]|Q[1-4]|H[12]|P[123]|(?:first|second|third|fourth|[1-9](?:st|nd|rd|th))\s+(?:quarter|half|period|inning|set)|(?:quarter|half|period|inning|set)\s+[1-9]|first five|F5|NRFI|YRFI|first set)\b/i);return m?m[0].toUpperCase():null}
function duplicates(rows){let seen=new Set();return rows.some(r=>{let k=String(r.playerName).trim().toLowerCase()+'|'+String(r.betMade).trim().toLowerCase().replace(/[−–]/g,'-').replace(/\s+/g,' ');if(seen.has(k))return true;seen.add(k);return false})}
function conflict(legs){return legs.some((a,i)=>legs.slice(i+1).some(b=>a.playerId&&a.playerId===b.playerId&&a.matchup&&a.matchup===b.matchup&&a.market===b.market&&a.period===b.period&&a.period==='FULL'&&((a.side==='OVER'&&b.side==='UNDER'&&Number(a.line)>=Number(b.line))||(b.side==='OVER'&&a.side==='UNDER'&&Number(b.line)>=Number(a.line)))))}
root.PP47={extract,extractWithGames,gameTime,matchupMatches,partial,duplicates,conflict};if(typeof module!=='undefined')module.exports=root.PP47;
})(typeof window==='undefined'?globalThis:window);
