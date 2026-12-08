(function(root){
const tt=typeof module!=='undefined'?require('./pp97-tt.js'):root.PP97TT;
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function grade(l,rows){const q=l.extraQuote;if(!q||!/^table_tennis(?:_|$)/.test(q.key)||l.period!=='FULL'||q.market!=='h2h'||q.threeWay||!q.event||!q.competition)return null;
 const matches=[...new Map(rows.filter(m=>tt.quoteMatches(m,q)).map(m=>[m.id,m])).values()];if(matches.length!==1)return null;
 const m=matches[0];if(m.status!=='finished'||m.winnerId==null||!m.sides.some(s=>s.id===m.winnerId))return null;
 const picks=m.sides.filter(s=>norm(s.name)===norm(q.subject));if(picks.length!==1||norm(l.name)!==norm(q.subject))return null;
 if(!m.sides.every(s=>Number.isInteger(s.score)&&s.score>=0)||m.sides[0].score===m.sides[1].score||m.sides.find(s=>s.id===m.winnerId).score!==Math.max(...m.sides.map(s=>s.score)))return null;
 return picks[0].id===m.winnerId?'WON':'LOST';}
function settleBoard(rows){let changed=false;for(const s of state.slips||[])if(!s.outcome||['ACTIVE','PENDING'].includes(s.outcome))for(const l of s.legs||[]){if(['WON','LOST','PUSH','VOID'].includes(l.legOutcome))continue;const result=grade(l,rows);if(result){l.legOutcome=result;l.settlementSource='Verified table tennis final result';changed=true}}if(changed){saveState();if(state.activeTab==='tracker')renderTracker()}}
if(typeof module!=='undefined'){module.exports={grade};return}root.PP98TT={grade,settleBoard};let busy=false;setInterval(async()=>{if(busy||document.hidden)return;if(state.activeTab==='live'&&v29League==='Table Tennis'){busy=true;try{await v29Live()}finally{busy=false}}},15000);
let settling=false;setInterval(async()=>{if(settling||document.hidden||state.activeTab!=='tracker'||!(state.slips||[]).some(s=>(s.legs||[]).some(l=>/^table_tennis/.test(l.extraQuote?.key||'')&&!['WON','LOST','PUSH','VOID'].includes(l.legOutcome))))return;settling=true;try{const [data,h]=await Promise.all([PP74TableTennis.load(fetch,async()=>({rows:[]})),PP74TableTennis.history()]);if(data.scores.status==='ok'&&!data.scores.stale)settleBoard([...h,...data.scores.matches])}finally{settling=false}},60000);
})(typeof window==='undefined'?globalThis:window);
