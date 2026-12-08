/* Shared deterministic rating and strict scanner matching. Historical samples must be independent of odds. */
(function(root){
const scanner=typeof module!=='undefined'?require('./pp47-scanner'):root.PP47;
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases={batter_hits:['hits'],batter_total_bases:['total bases'],batter_home_runs:['home runs'],pitcher_strikeouts:['strikeouts','pitcher strikeouts'],player_points:['points','pts'],player_rebounds:['rebounds','reb'],player_assists:['assists','ast'],player_shots:['shots'],player_shots_on_target:['shots on target','sot'],player_goals:['goals'],player_saves:['saves']};
const mlbMarkets=['batter_hits','batter_total_bases','batter_home_runs','pitcher_strikeouts'];
function parseTotalPick(pick){
 const bet=String(pick??'').trim().toLowerCase().replace(/\s+\(?[+-]\d{3,4}\)?$/,'');
 const total=bet.match(/^(over|under|o|u|more|less)\s*(\d+(?:\.\d+)?)\s+(.+)$/);
 if(total)return {side:/^(over|o|more)$/.test(total[1])?'over':'under',line:Number(total[2]),stat:total[3]};
 const milestone=bet.match(/^([1-9]\d*)\+\s+(.+)$/);
 if(milestone&&Number.isSafeInteger(Number(milestone[1])))return {
  side:'over',line:Number(milestone[1])-.5,stat:milestone[2]
 };
 return null;
}
function isMlbPropText(pick){
 const stat=parseTotalPick(pick)?.stat;
 return !!stat&&mlbMarkets.some(m=>[m,...aliases[m]].some(alias=>norm(alias)===norm(stat)));
}
function text(q){if(q.market==='h2h')return 'Moneyline';if(q.market==='spreads')return 'Spread '+(q.line>=0?'+':'')+q.line;return q.side+' '+q.line+' '+(q.market==='totals'?'game total':(aliases[q.market]?.[0]||q.market));}
function subject(q){return q.market==='totals'?q.match:q.subject;}
function eventIdentity(q){
 const time=Date.parse(q.start);
 const teams=String(q.match??'').split(/\s+@\s+/).map(norm);
 return Number.isFinite(time)&&teams.length===2&&teams.every(Boolean)?[time,...teams]:String(q.event);
}
function identity(q){
 const market=String(q.market).toLowerCase();
 return JSON.stringify([q.key,eventIdentity(q),market,
  market==='totals'?'':norm(q.subject),
  ['h2h','spreads'].includes(market)?'':String(q.side??'').trim().toLowerCase(),
  q.line??null,market==='h2h'&&q.threeWay===true]);
}
function scannerIdentity(ev){
 if(ev.extraQuote)return identity(ev.extraQuote);
 const market=String(ev.market).toLowerCase();
 const teamGame=!!ev.auditQuote;
 const subject=teamGame&&market==='total'?'':ev.player?.id??norm(ev.name);
 const event=ev.tennisMatch?.id??ev.auditQuote?.event??norm(ev.matchup);
 return JSON.stringify([ev.sport,String(event),market,subject,
  String(ev.side??'').trim().toLowerCase(),ev.line??null,ev.period??'FULL']);
}
function draftIdentity(name,bet,event){
 const pick=String(bet??'').normalize('NFKC').trim().toLowerCase()
  .replace(/[−–]/g,'-').replace(/\s+/g,' ');
 return JSON.stringify([norm(name),pick,event??null]);
}
function inspect(row,quotes,now=Date.now()){
 const bet=String(row.betMade||'').trim().replace(/[−–]/g,'-').replace(/\s+/g,' ').toLowerCase();
 const name=norm(row.playerName);
 const total=parseTotalPick(bet);
 const spread=bet.match(/^(?:(?:spread|run line|handicap) )?([+-]\d+(?:\.\d+)?)$/);
 const moneyline=/^(moneyline|ml|to win|winner)$/.test(bet);
 if(!name||!(total||spread||moneyline))return {options:[],reason:'Pick format or identity could not be matched.'};
 const named=quotes.filter(q=>(norm(subject(q))===name||
  (q.market==='totals'&&row.gameHint&&/\s+(?:@|at|vs\.?)\s+/i.test(row.playerName)))&&
  (!row.verifiedEvent||row.verifiedEvent===JSON.stringify([q.key,q.event]))&&
  scanner.matchupMatches(row.gameHint,q.match,q.start));
 const inMarket=q=>{
  if(q.market==='h2h')return moneyline;
  if(q.market==='spreads')return !!spread;
  return !!total&&(q.market==='totals'?['total','game total','total points','total goals','total runs'] :
   [q.market,...(aliases[q.market]||[])]).some(a=>norm(a)===norm(total.stat));
 };
 const markets=named.filter(inMarket);
 const exact=markets.filter(q=>{
  if(q.market==='h2h')return true;
  if(q.market==='spreads')return Number(spread[1])===q.line;
  return total.side===String(q.side).toLowerCase()&&total.line===q.line;
 });
 const upcoming=exact.filter(q=>Date.parse(q.start)>now);
 const fresh=upcoming.filter(q=>q.at<=now&&now-q.at<=86400000);
 const unique=new Map();
 for(const q of fresh){
  const id=identity(q);
  if(!unique.has(id)||unique.get(id).at<q.at)unique.set(id,q);
 }
 const choices=[...unique.values()];
 const possibleGames=new Set(exact.map(q=>JSON.stringify([q.key,eventIdentity(q)])));
 if(choices.length&&(possibleGames.size>1||choices.length>1))return {options:[],reason:'The screenshot does not identify one matching game.'};
 if(choices.length===1)return {quote:choices[0],options:[]};
 return {options:[],reason:
  upcoming.length?'The matching quote is stale.':
  exact.length?'The matching game has already started.':
  markets.length?'The exact side or line is missing from the odds cache.':
  named.length?'This market is missing from the odds cache.':
  'No matching player or team quote was found in the odds cache.'};
}
function match(row,quotes,now=Date.now()){return inspect(row,quotes,now).quote??null;}
function rate(q,history,now=Date.now()){const base={hitProb:null,rating:'UNRATED',detail:'Independent history unavailable or insufficient'};if(!q||!history||history.source!=='independent-results'||history.key!==q.key||history.event!==q.event||history.market!==q.market||history.subject!==q.subject||!Array.isArray(history.samples)||Date.parse(q.start)<=now)return base;const seen=new Set(),values=[];for(const s of history.samples){const t=Date.parse(s.date);if(!s.id||seen.has(s.id)||!Number.isFinite(s.value)||!Number.isFinite(t)||t>=now||t>=Date.parse(q.start))continue;seen.add(s.id);values.push(s.value);}if(!values.length||(['h2h','spreads','totals'].includes(q.market)&&values.length<20))return base;let win=0,push=0;for(const x of values){const delta=q.market==='h2h'?x:q.market==='spreads'?x+q.line:String(q.side).toLowerCase()==='under'?q.line-x:x-q.line;if(!Number.isFinite(delta))return base;if(delta>0)win++;else if(delta===0)push++;}const n=values.length,p=n<12?(win+4)/(n+8):(win+1)/(n+3),pp=n<12?push/(n+8):(push+1)/(n+3);const hitProb=Math.round(p*1000)/10;return {hitProb,pushProb:pp,rating:p>=.85?'ELITE':p>=.8?'EXCELLENT':p>=.7?'VERY GOOD':p>=.6?'GOOD':p>=.52?'RISKY':'BAD',detail:'Experimental historical baseline · '+n+' independent results',projection:values.reduce((a,b)=>a+b,0)/n};}
root.PP62ExtraRating={rate,match,inspect,text,subject,identity,scannerIdentity,draftIdentity,isMlbPropText};if(typeof module!=='undefined')module.exports=root.PP62ExtraRating;
})(typeof window==='undefined'?globalThis:window);
