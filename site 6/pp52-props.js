/* Deterministic conditional opportunity approximation. No random draws. */
function propMarginal(rows,profile,market,player){
 const p=[profile.a,profile.b][player],r=profile.propRates?.[player];
 const rate=market==='aces'?r?.acePerPoint:market==='doubleFaults'?r?.doubleFaultPerPoint:NaN;
 if(!Number.isFinite(rate)||rate<0||rate>(market==='aces'?p:1-p)||!Number.isFinite(p)||p<=0||p>=1)throw Error('Missing or inconsistent prop statistics');
 // Expected points in an advantage game: finite pre-deuce paths plus geometric deuce cycles.
 const q=1-p, ep=4*(p**4+q**4)+5*4*(p**4*q+q**4*p)+6*10*(p**4*q*q+q**4*p*p)+20*p**3*q**3*(6+2/(p*p+q*q));
 const opportunities=new Map();
 for(const row of rows){const games=row.serviceGames?.[player];if(!Number.isFinite(games))throw Error("Service opportunities unavailable");const n=games*ep+row.tbs*6;const lo=Math.floor(n),f=n-lo;for(const [k,w] of [[lo,1-f],[lo+1,f]])opportunities.set(k,(opportunities.get(k)||0)+row.p*w);}
 const out=[];for(const [n,w] of opportunities){if(n>512)throw Error('Opportunity limit exceeded');let mass=[1];for(let i=0;i<n;i++){mass.push(0);for(let j=i+1;j>=0;j--)mass[j]=(mass[j]||0)*(1-rate)+(j?mass[j-1]*rate:0);}for(let k=0;k<mass.length;k++)out[k]=(out[k]||0)+w*mass[k];}
 return out.map((p,k)=>({p,[market]:player===0?[k,0]:[0,k]}));
}
if(typeof module!=='undefined')module.exports={propMarginal};
