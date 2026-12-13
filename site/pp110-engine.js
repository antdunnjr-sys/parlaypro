/* V110 shared rating contract. Offline, no provider I/O. Provisional sport policies, not fitted R12/R13/R14. */
(function(root){
'use strict';
const profiles={NBA:{stats:'PTS REB AST 3PM STL BLK PRA PR PA RA DD TD3',half:15,prior:8,work:'minutes',floor:.65,min:8},NFL:{stats:'PASS_YDS PASS_TD COMP RUSH_YDS REC_YDS REC RUSH_REC ANY_TD',half:5,prior:10,work:'opportunity proxy',floor:.8,min:8},NHL:{stats:'SOG PTS GOALS AST BLOCKS SAVES',half:15,prior:8,work:'ice time',floor:.35,min:8}};
const extra={baseball_mlb:['batter_hits','batter_total_bases','batter_home_runs','pitcher_strikeouts'],basketball_wnba:[],basketball_wncaab:[]};
const finite=x=>x!==null&&x!==undefined&&x!==''&&Number.isFinite(Number(x));
const round=x=>Math.round(x*10)/10;
const grade=p=>!Number.isFinite(p)||p<0||p>100?'UNRATED':p>=85?'ELITE':p>=80?'EXCELLENT':p>=70?'VERY GOOD':p>=60?'GOOD':p>=52?'RISKY':'BAD';
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const cutoff=(g,now)=>{const d=Date.parse(g.date);return Number.isFinite(d)&&d+86400000<=now;};
function value(g,stat){if(['DD','TD3'].includes(stat)){const k=['PTS','REB','AST','STL','BLK'];return k.every(x=>finite(g[x]))?Number(k.filter(x=>+g[x]>=10).length>=(stat==='DD'?2:3)):null;}return finite(g[stat])?(stat==='ANY_TD'?Number(+g[stat]>0):+g[stat]):null;}
function history(player,stat,game,now){const seen=new Set();return (player.logs||[]).filter(g=>g.eid!=null&&String(g.eid)!==String(game?.id)&&cutoff(g,now)&&value(g,stat)!==null).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).filter(g=>{const k=String(g.eid);if(seen.has(k))return false;seen.add(k);return true;}).map(g=>({...g,[stat]:value(g,stat)}));}
function supported(sport,stat){return !!profiles[sport]?.stats.split(' ').includes(stat);}
function quoteValid(q,line,day,now,start,side){const b=Date.parse(q?.bookAt),a=q?.updatedAt;const price=s=>{const v=q?.[s==='OVER'?'overOdds':'underOdds'];return typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)>=100;};return q?.source==='LIVE'&&['V24','V25'].includes(q.validation)&&q.date===day&&typeof line==='number'&&Number.isFinite(line)&&q.line===line&&Number.isFinite(a)&&Number.isFinite(b)&&Math.max(a,b)<=now&&Math.min(a,b)>=now-86400000&&Math.max(a,b)<start&&(side?price(side):price('OVER')||price('UNDER'));}
// Historical support is independent of quote availability and model calibration.
function historyWeights(logs,player,p){return logs.map((g,i)=>Math.exp(-Math.LN2*i/p.half)*(g.opp&&g.opp===player.opp?1.2:1)*(typeof g.isHome==='boolean'&&g.isHome===player.isHome?1.1:1));}
function dataSupport(player,stat,period='FULL',game=null,now=Date.now()){
 const p=profiles[player.sport], unavailable=(reason)=>({level:'N/A',n:0,ess:0,reason,label:'N/A · '+reason});
 if(period!=='FULL'||!supported(player.sport,stat))return unavailable('Market not supported');
 const yard=stat.includes('YDS')||stat==='RUSH_REC';
 const logs=history(player,stat,game,now).filter(g=>Number.isInteger(g[stat])&&(yard||g[stat]>=0));
 const n=logs.length;if(!n)return unavailable('No valid completed-game history');
 const w=historyWeights(logs,player,p),sum=w.reduce((a,b)=>a+b,0),ess=sum*sum/w.reduce((a,b)=>a+b*b,0);
 const age=(now-Date.parse(logs[0].date))/86400000, maxAge=player.sport==='NFL'?21:14;
 const coverage=n/Math.max(n, new Set((player.logs||[]).filter(g=>g.eid!=null&&String(g.eid)!==String(game?.id)&&cutoff(g,now)).map(g=>String(g.eid))).size);
 const level=age>maxAge||coverage<.8||n<p.min||ess<8?'Limited':ess>=15?'Higher':'Moderate';
 const reason=age>maxAge?'Recent history unavailable':coverage<.8?'Incomplete stat coverage':'Historical sample support only';
 return {level,n,ess,ageDays:round(age),coverage,reason,label:level+' · '+n+' games · effective '+round(ess)+(age>maxAge?' · older history':coverage<.8?' · incomplete stats':'')};
}
function historicalProjection(player,stat,game,now=Date.now()){
 const p=profiles[player.sport];if(!p||!supported(player.sport,stat))return null;
 const logs=history(player,stat,game,now),yard=stat.includes('YDS')||stat==='RUSH_REC';
 if(logs.length<p.min||logs.some(g=>!Number.isInteger(g[stat])||!yard&&g[stat]<0))return null;
 const w=historyWeights(logs,player,p),total=w.reduce((a,b)=>a+b,0),ess=total*total/w.reduce((a,b)=>a+b*b,0);if(ess<5)return null;
 const usage=logs.filter(g=>finite(g.USAGE)&&+g.USAGE>0).map(g=>+g.USAGE),work=mean(usage),recent=mean(usage.slice(0,5));
 const role=!['DD','TD3','ANY_TD'].includes(stat)&&work&&usage.length>=5?Math.max(.85,Math.min(1.15,1+(recent/work-1)*5/13)):1;
 return round(logs.reduce((a,g,i)=>a+g[stat]*w[i],0)/total*role);
}
function distribution(player,stat,line,side,period,status,game,now=Date.now(),options=null){
 const p=profiles[player.sport];const requested=['OVER','UNDER'].includes(side)?side:null;const logs=history(player,stat,game,now);const n=logs.length;let selected=requested||'OVER';
 const empty=(reason)=>({n,ess:0,mu:null,sd:null,over:null,under:null,push:null,side:selected,hit:null,rating:'UNRATED',stress:[],work:null,confidence:'Insufficient Data',reason,model:'V110-'+(player.sport||'UNKNOWN')});
 if(!supported(player.sport,stat))return empty('Unsupported market');
 if(period!=='FULL'||!Number.isFinite(line)||!Number.isInteger(line*2)||side&&!requested||['DD','TD3','ANY_TD'].includes(stat)&&line!==.5)return empty('Unsupported period, side or threshold');
 if(!game?.id||!(Date.parse(game.startsAt)>now)||game.status&&game.status!=='pre'||/POSTPON|CANCEL|SUSPEND/i.test(game.statusName||''))return empty('Game not verified pregame');
 if(['OUT','DOUBTFUL','QUESTIONABLE'].includes(status))return empty('Player availability uncertain');
 const allowLimited=options?.allowLimitedNfl===true&&player.sport==='NFL'&&status==='ACTIVE';
 if(!n||(!allowLimited&&n<p.min))return empty('Insufficient independent history ('+n+'/'+p.min+')');
 const vals=logs.map(g=>g[stat]);const yard=stat.includes('YDS')||stat==='RUSH_REC';if(vals.some(x=>!Number.isInteger(x)||!yard&&x<0))return empty('Invalid history values');
 const w=historyWeights(logs,player,p);const total=w.reduce((a,b)=>a+b,0);const ess=total*total/w.reduce((a,b)=>a+b*b,0);if(ess<5&&!allowLimited)return empty('Insufficient effective sample');
 const limited=n<p.min||ess<5;
 const weighted=a=>a.reduce((s,x,i)=>s+x*w[i],0)/total;const mu=weighted(vals),sd=Math.sqrt(weighted(vals.map(x=>(x-mu)**2)));
 const usage=logs.filter(g=>finite(g.USAGE)&&+g.USAGE>0).map(g=>+g.USAGE);const work=mean(usage),recent=mean(usage.slice(0,5));const binary=['DD','TD3','ANY_TD'].includes(stat);const role=!binary&&work&&usage.length>=5?Math.max(.85,Math.min(1.15,1+(recent/work-1)*5/13)):1;
 const bw=Math.max(yard?Math.max(1,Math.abs(mu)*.08):p.floor,sd*.5,sd/Math.sqrt(ess));
 const cdf=x=>{const t=1/(1+.2316419*Math.abs(x));const z=1-.3989422804*Math.exp(-x*x/2)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>=0?z:1-z;};
 function probabilities(r){let o=0,u=0;for(let i=0;i<n;i++){const x=vals[i];if(binary){o+=w[i]*Number(x>line);u+=w[i]*Number(x<line);}else{const lo=Math.ceil(line)-.5,hi=Math.floor(line)+.5;u+=w[i]*(!yard&&lo<0?0:cdf((lo-x*r)/bw));o+=w[i]*(!yard&&hi<0?1:1-cdf((hi-x*r)/bw));}}o/=total;u/=total;const push=Math.max(0,1-o-u),a=ess/(ess+p.prior);o=a*o+(1-a)*(1-push)/2;u=a*u+(1-a)*(1-push)/2;return [100*o,100*u,100*push];}
 const [over,under,push]=probabilities(role);selected=requested||(over>=under?'OVER':'UNDER');const hit=round(selected==='OVER'?over:under);return {n,ess,mu:mu*role,sd,over,under,push,side:selected,hit,rating:limited?'LIMITED DATA':grade(hit),stress:[.9,1,1.1].map(x=>probabilities(role*x)[selected==='OVER'?0:1]),work:work===null?null:work*role,confidence:(ess>=15?'Higher':ess>=8?'Moderate':'Limited')+' data support · '+n+' games · effective '+round(ess),reason:limited?'Provisional estimate from '+n+(n===1?' verified game':' verified games')+'; not a high-confidence rating':'Provisional sport policy; prospective calibration pending',model:(limited?'V110-LIMITED-':'V110-')+player.sport+(binary?'-event-frequency':yard?'-yardage':'-count')};
}
function normalize(v,model){const hit=Number.isFinite(v?.hitProb)&&v.hitProb>=0&&v.hitProb<=100?round(v.hitProb):null;return {...v,hitProb:hit,rating:grade(hit),modelVersion:model,validationStatus:'UNVALIDATED',detail:v?.detail||'Insufficient Data'};}
function rateExtra(q,h,legacy,now=Date.now()) {const game=['h2h','spreads','totals'].includes(q?.market);const allowed=game||extra[q?.key]?.includes(q?.market);if(!allowed)return normalize({hitProb:null,detail:'Unsupported market: independent market-specific history unavailable'},'V110-EXTRA');if(!game&&(!h?.samples||new Set(h.samples.filter(s=>s.id&&finite(s.value)&&cutoff(s,now)).map(s=>s.id)).size<8))return normalize({hitProb:null,detail:'Insufficient Data: fewer than 8 independent results'},'V110-'+q.key);const clean=h?{...h,samples:(h.samples||[]).filter(s=>cutoff(s,now)&&String(s.id)!==String(q.event))}:h;return normalize(legacy(q,clean,now),'V110-'+q.key);}
function audit(rows){const counts={total:rows.length,rated:0,insufficient:0,unsupported:0,unmatched:0,excluded:0};for(const x of rows){const k=x.status;counts[Object.hasOwn(counts,k)&&k!=='total'?k:'excluded']++;}return counts;}
const api={profiles,extra,grade,history,dataSupport,historicalProjection,supported,quoteValid,distribution,normalize,rateExtra,audit};root.PP110=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
