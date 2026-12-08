/* Independent, deterministic preliminary models. No odds inputs. */
(function(root){
const norm=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const unrated=detail=>({hitProb:null,rating:'UNRATED',detail});
const poisson=(mu,k)=>{if(k<0)return 0;let p=Math.exp(-mu),s=p;for(let i=1;i<=k;i++){p*=mu/i;s+=p}return Math.min(1,s)};
function raw(q,h,now=Date.now()){
 if(q.key.startsWith('soccer_')&&q.market==='h2h'&&norm(q.subject)==='draw')return unrated('Independent draw model unavailable');
 if(!h||h.source!=='independent-results'||h.key!==q.key||h.event!==q.event||h.market!==q.market||h.subject!==q.subject||!(Date.parse(q.start)>now))return unrated('Independent statistics unavailable');
 const seen=new Set(),a=(h.samples||[]).filter(s=>{const t=Date.parse(s.date);if(!s.id||seen.has(s.id)||!Number.isFinite(s.value)||!(t<now)||t<now-730*86400000)return false;seen.add(s.id);return true});
 if(!a.length||(['h2h','spreads','totals'].includes(q.market)&&a.length<20))return unrated('Insufficient independent results');
 const mlbProp=q.key==='baseball_mlb'&&['batter_hits','batter_total_bases','batter_home_runs','pitcher_strikeouts'].includes(q.market);
 const w=a.map(s=>mlbProp?1:Math.exp(-(now-Date.parse(s.date))/(120*86400000))),sum=w.reduce((x,y)=>x+y,0),n=sum*sum/w.reduce((x,y)=>x+y*y,0);if(n<12&&['h2h','spreads','totals'].includes(q.market))return unrated('Insufficient effective sample');
 const mean=a.reduce((x,s,i)=>x+s.value*w[i],0)/sum;let p=0,push=0,model;
 const game=['h2h','spreads','totals'].includes(q.market),line=q.market==='h2h'?0:q.market==='spreads'?-q.line:q.line,under=String(q.side).toLowerCase()==='under';if(!Number.isFinite(line))return unrated('Unsupported threshold');
 if(mlbProp&&(!['over','under'].includes(String(q.side).toLowerCase())||line<0||!Number.isInteger(line*2)||a.some(s=>s.value<0||!Number.isInteger(s.value))))return unrated('Invalid MLB prop or count history');
 if(q.key.startsWith('soccer')&&q.market==='totals'){
 if(mean<0||mean>50||a.some(s=>s.value<0||!Number.isInteger(s.value)))return unrated('Invalid count history');const lo=poisson(mean,Math.ceil(line)-1),hi=poisson(mean,Math.floor(line));p=under?lo:1-hi;push=hi-lo;model='Count Poisson baseline';
 }else if(mlbProp||q.key==='basketball_wnba'||q.key==='basketball_wncaab'&&game||q.key==='baseball_mlb'&&game||q.key.startsWith('soccer')&&game||q.key.startsWith('table_tennis')&&game){
 for(let i=0;i<a.length;i++){const d=(a[i].value-line)*(under?-1:1);if(d>0)p+=w[i]/sum;else if(d===0)push+=w[i]/sum;}const prior=n<12?8:3; const pp=Number.isInteger(line)?1/3:0; if(n<12){p=(p*n+prior*(1-pp)/2)/(n+prior);push=(push*n+prior*pp)/(n+prior);}else{p=(p*n+1)/(n+3);push=(push*n+1)/(n+3);}model=mlbProp?'MLB player game-log baseline':q.key==='basketball_wnba'?'WNBA recency-weighted distribution':q.key==='basketball_wncaab'?'Women’s college basketball game-log baseline':q.key==='baseball_mlb'?'MLB run distribution':q.key.startsWith('soccer')?'Soccer result distribution':'Table tennis match distribution';
 }else return unrated('Market-specific model unavailable');
 return {hitProb:Math.round(p*1000)/10,pushProb:q.threeWay===true&&q.market==='h2h'?0:push,rating:p>=.85?'ELITE':p>=.8?'EXCELLENT':p>=.7?'VERY GOOD':p>=.6?'GOOD':p>=.52?'RISKY':'BAD',projection:mean,confidence:n<12?'Limited sample support':'Historical sample support',detail:model+' · experimental · '+a.length+' results',model};
}
const cache=new WeakMap();
function legacyRate(q,h,now=Date.now()){
 const v=raw(q,h,now);if(v.hitProb==null||!root.PP64Calibration)return v;
 let map=cache.get(h);if(!map){map=new Map();cache.set(h,map)}
 const k=JSON.stringify([q.key,q.event,q.market,q.subject,q.side,q.line,Math.floor(now/300000)]);
 if(!map.has(k)){if(map.size>=32)map.clear();map.set(k,root.PP64Calibration.replay(q,h,raw,now))}
 const audit=map.get(k);return {...v,calibration:audit,detail:v.detail+(audit?.accepted?' · historical threshold calibration candidate (not promoted)':' · calibration not validated')};
}
function rate(q,h,now=Date.now()){return root.PP110?root.PP110.rateExtra(q,h,legacyRate,now):legacyRate(q,h,now)}
root.PP63Models={rate,raw,norm};if(typeof module!=='undefined')module.exports=root.PP63Models;
})(typeof window==='undefined'?globalThis:window);
