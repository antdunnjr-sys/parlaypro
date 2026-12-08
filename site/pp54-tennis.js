/* Shared deterministic scanner adapter. Strict full-match identity and market matching. */
(function(root){
const norm=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function parse(text){let s=String(text||'').trim().replace(/[−–]/g,'-');if(/^(ml|moneyline|winner|to win)$/i.test(s))return {market:'winner',line:0,side:'over'};s=s.replace(/^(aces|double faults|games won|sets won|total games|total sets)\s*[:–-]?\s*(over|under|more|less|o|u)\s+(\d+(?:\.\d+)?)$/i,'$2 $3 $1');let m=s.match(/^(over|under|more|less|o|u)\s+(\d+(?:\.\d+)?)\s+(aces|double faults|games won|sets won|total games|total sets)$/i);if(m)return {market:({'aces':'aces','double faults':'doubleFaults','games won':'playerGames','sets won':'playerSets','total games':'totalGames','total sets':'totalSets'})[m[3].toLowerCase()],line:+m[2],side:/^(under|less|u)$/i.test(m[1])?'under':'over'};m=s.match(/^(game|set)\s+(?:spread|handicap)\s+([+-]\d+(?:\.\d+)?)$/i);return m?{market:m[1].toLowerCase()+'Spread',line:+m[2],side:'over'}:null;}
function scoreboard(body,tour){
 if(!Array.isArray(body?.events))throw Error('Invalid tennis schedule');
 const matches=new Map(),tournaments=[];
 for(const event of body.events){
  const title=event.name||event.shortName||'';
  if(title&&Number.isFinite(Date.parse(event.date)))tournaments.push({
   title,date:event.date,endDate:event.endDate,tour
  });
  for(const group of [{competitions:event.competitions},...(event.groupings||[])]){
   for(const match of group.competitions||[]){
    const names=(match.competitors||[]).map(p=>p.athlete?.displayName||p.displayName||p.team?.displayName);
    if(!match.id||names.length!==2||names.some(n=>!norm(n)||['tbd','tba','bye','qualifier'].includes(norm(n)))||
       !Number.isFinite(Date.parse(match.date))||match.timeValid===false)continue;
    const doubles=/doubles/i.test(match.type?.slug||match.type?.text||group.name||'');
    const state=match.status?.type?.state;
    if(!['pre','in','post'].includes(state))continue;
    const id=String(match.id);
    const row={id,tour,names,date:match.date,tournament:title,doubles,state,
     surface:match.surface?.name||event.surface?.name,best:Number(match.bestOf||event.bestOf),
     target:Number(match.tiebreakTarget||event.tiebreakTarget),
     finalTarget:Number(match.finalTiebreakTarget||event.finalTiebreakTarget),source:'ESPN'};
    if(!matches.has(id))matches.set(id,{...row,card:{id,date:match.date,name:title,
     status:match.status,competitions:[{...match,competitors:match.competitors.map((p,i)=>
      ({...p,team:{...p.team,displayName:names[i],abbreviation:p.team?.abbreviation||names[i]}}))}]}});
   }
  }
 }
 return {matches:[...matches.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)),tournaments};
}
function matches(body,tour){return scoreboard(body,tour).matches.filter(m=>m.state==='pre'&&Date.parse(m.date)>Date.now());}
function resolve(events,name){let found=[...new Map(events.filter(m=>m.names.some(n=>norm(n)===norm(name))).map(m=>[m.tour+':'+m.id,m])).values()];if(found.length!==1)return null;let m=found[0];return {...m,player:m.names.findIndex(n=>norm(n)===norm(name))};}
function shortFormat(m){return /nextgenatp|atpnextgen/.test(norm(m?.tournament));}
function verified(m){return !shortFormat(m)&&['Hard','Clay','Grass','Carpet'].includes(m.surface)&&[3,5].includes(m.best)&&[7,10].includes(m.target)&&[7,10].includes(m.finalTarget);}
root.PP54={parse,matches,scoreboard,resolve,verified,shortFormat};if(typeof module!=='undefined')module.exports=root.PP54;
})(typeof window==='undefined'?globalThis:window);
