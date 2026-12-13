/* V90: presentation only. No sportsbook requests or model changes. */
let pp90Status='active',pp90Group='props',pp90Watched=false;
const pp90Start=p=>Date.parse(liveData[p.sport]?.games?.find(g=>g.matchup===p.matchup)?.startsAt);
const pp96Game=p=>liveData[p.sport]?.games?.find(g=>g.matchup===p.matchup);
const pp91Status=p=>{const g=pp96Game(p),t=pp90Start(p);if(g?.statusName&&/POSTPONED|CANCEL|SUSPEND/i.test(g.statusName))return /CANCEL/i.test(g.statusName)?'final':'pending';if(g?.status==='post'&&g.completed===true)return 'final';if(g?.status==='in')return 'live';if(g?.status&&g.status!=='pre')return 'pending';return !Number.isFinite(t)?'unknown':t<=Date.now()?'pending':'upcoming'};
function pp90Accept(p){return (!pp90Watched||pp38Watch.includes(String(p.id)))&&PP107.accepts(pp96Game(p),PP107.get())}
const pp96Snapshots=new Map();let pp96Loaded=false;
function pp96Key(p,ev){const g=pp96Game(p);return g?.id?JSON.stringify([p.sport,String(g.id),String(p.id),ev.stat,ev.side]):null}
function pp96Load(){if(pp96Loaded)return;pp96Loaded=true;try{for(const [k,v] of JSON.parse(localStorage.getItem('pp96-pregame')||'[]').slice(-2000))if(v&&Date.now()-v.at<172800000&&v.at<=Date.now())pp96Snapshots.set(k,v)}catch{}}
let pp96Dirty=false;
function pp96Save(){if(!pp96Dirty)return;try{localStorage.setItem('pp96-pregame',JSON.stringify([...pp96Snapshots]));pp96Dirty=false}catch{}}
function pp96Snapshot(p,ev){pp96Load();const key=pp96Key(p,ev);if(!key)return null;const old=pp96Snapshots.get(key);if(old&&Date.now()-old.at<172800000)return old;const prefix=JSON.stringify([p.sport,String(pp96Game(p)?.id),String(p.id),ev.stat]).slice(0,-1)+',';const matches=[...pp96Snapshots].filter(([k,v])=>k.startsWith(prefix)&&Date.now()-v.at<172800000);return matches.length===1?matches[0][1]:null}
function pp96Remember(p,ev){const key=pp96Key(p,ev);if(pp91Status(p)!=='upcoming'||!key||!pp90Quote(p,ev)||!Number.isFinite(ev.line))return;pp96Load();const rated=pp91Rated(p,ev);const old=pp96Snapshots.get(key);if(old&&old.line===ev.line&&old.rating!=='UNRATED'&&!rated)return;if(old&&old.line===ev.line&&old.rating===(rated?ev.rating:'UNRATED')&&old.hitProb===(rated?ev.hitProb:null))return;pp96Snapshots.set(key,{at:Date.now(),line:ev.line,side:ev.side,rating:rated?ev.rating:'UNRATED',hitProb:rated?ev.hitProb:null,proj:rated?ev.proj:null,pushProb:rated?ev.pushProb:null,quote:pp90Quote(p,ev)});while(pp96Snapshots.size>2000)pp96Snapshots.delete(pp96Snapshots.keys().next().value);pp96Dirty=true}
const pp90Num=x=>Number.isFinite(x)?x.toFixed(1):'—';
const pp90Closed=(p,ev)=>String(ev.lineLabel).includes('CLOSED')||pp91Status(p)!=='upcoming';
function pp90Quote(p,ev){if(ev.pp96Pregame)return ev.quote||null;const g=pp96Game(p);return typeof pp110ExactQuote==='function'&&Number.isFinite(ev.line)?pp110ExactQuote(p,ev.stat,ev.line,ev.side,g):null}
function pp95Trackable(p,ev){return pp91Status(p)==='upcoming'&&!pp90Closed(p,ev)&&Number.isFinite(ev.line)&&['OVER','UNDER'].includes(ev.side)&&!!pp90Quote(p,ev)}
function pp91Rated(p,ev){if(ev.pp96Pregame)return Number.isFinite(ev.hitProb)&&ev.rating!=='UNRATED';return pp91Status(p)==='upcoming'&&!pp90Closed(p,ev)&&Number.isFinite(ev.line)&&['OVER','UNDER'].includes(ev.side)&&Number.isFinite(ev.hitProb)&&ev.hitProb>=0&&ev.hitProb<=100&&!!ev.rating&&ev.rating!=='UNRATED'&&!!pp90Quote(p,ev)}
function pp91Display(p,ev){if(ev.pp96Pregame)return ev;const st=pp91Status(p),q=pp90Quote(p,ev);if(st==='upcoming'&&q){pp96Remember(p,ev);if(pp91Rated(p,ev))return ev}const closed=pp90Closed(p,ev),snap=closed?pp96Snapshot(p,ev):null;if(snap)return {...ev,...snap,pp96Pregame:true,pp91Verified:false,lineLabel:'CLOSED · PREGAME SNAPSHOT'};return {...ev,pp91Verified:!!q,line:q?ev.line:'—',side:q?ev.side:'',lineLabel:closed?'CLOSED':q?ev.lineLabel:'Awaiting verified line',rating:'UNRATED',hitProb:null,proj:ev.proj,detail:ev.detail||'Insufficient Data'}}
function pp90HistoryStats(p,ev,m){const rows=pp81History(p,ev,m),valid=Number.isFinite(ev.line)&&['OVER','UNDER'].includes(ev.side),vals=rows.map(g=>Number(g[ev.stat]));return {n:vals.length,avg:vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null,hits:valid?vals.filter(v=>ev.side==='OVER'?v>ev.line:v<ev.line).length:null,push:valid?vals.filter(v=>v===ev.line).length:null}}
function pp90Metrics(p,ev){return `<span class="pp90-metrics">${[['Last 10','L10'],['Season logs','SEASON'],['VS OPP','OPP']].map(([l,m])=>{const h=pp90HistoryStats(p,ev,m);return `<span><small>${l}</small><strong>${pp90Num(h.avg)}</strong><small>${h.n?h.hits===null?h.n+' games':h.hits+'/'+h.n+' hits':'No sample'}</small></span>`}).join('')}</span>`}
// Recent game logs use the exact displayed threshold and chosen side.
function pp90Trend(p,ev){
 const code=x=>{const c=String(x??'').trim().toUpperCase().replace(/^@\s*/,'');return /^[A-Z]{2,4}$/.test(c)?c:null;};
 const rows=pp81History(p,ev,'L10').filter(g=>g[ev.stat]!=null&&g[ev.stat]!==''&&Number.isFinite(Number(g[ev.stat])))
  .map(g=>({opp:code(g.opp),v:Number(g[ev.stat])})).reverse();
 const n=rows.length,valid=Number.isFinite(ev.line)&&['OVER','UNDER'].includes(ev.side);
 if(!n)return '<span class="pp90-trend"><small>No recent game logs</small></span>';
 const selected=code(p.opp),unknown=rows.filter(x=>!x.opp).length,versus=selected?rows.filter(x=>x.opp===selected).length:0;
 const knownCount=selected?'vs '+selected+': '+versus+' of last '+n+(unknown?' · '+unknown+' opponent'+(unknown===1?'':'s')+' unknown':''):'Current opponent unavailable';
 const hit=v=>ev.side==='OVER'?v>ev.line:v<ev.line;
 const h=valid?rows.filter(x=>hit(x.v)).length:0,pushes=valid?rows.filter(x=>x.v===ev.line).length:0;
 const vals=rows.map(x=>x.v),lo=Math.min(0,...vals,valid?ev.line:0),hi=Math.max(1,...vals,valid?ev.line:0),span=hi-lo||1,y=v=>48-(v-lo)/span*39;
 const mark=v=>!valid?'ungraded':v===ev.line?'push':hit(v)?'hit':'miss';
 const plot=slice=>{
  const step=180/slice.length,width=Math.min(step-2,23);
  const bars=slice.map((x,i)=>{
   const v=x.v,tag=mark(v),y0=y(0),yv=y(v);
   return `<rect class="pp90-trend-${tag}" x="${i*step+(step-width)/2}" y="${Math.min(y0,yv)-(v===0?2:0)}" width="${width}" height="${Math.max(2,Math.abs(yv-y0))}" rx="2" />`;
  }).join('');
  const labels=slice.map(x=>{
   const name=x.opp||'—',spoken=(x.opp||'Unknown opponent')+' · '+x.v+' · '+mark(x.v);
   return `<span class="pp90-trend-cell" aria-label="${esc(spoken)}" title="${esc(spoken)}" data-opp="${esc(x.opp||'')}" data-val="${x.v}" data-result="${mark(x.v)}"><span>${esc(name)}</span><b>${x.v}</b></span>`;
  }).join('');
  return `<span class="pp90-trend-plot"><svg viewBox="0 0 180 52" preserveAspectRatio="none" class="pp90-trend-chart" aria-hidden="true">${bars}${valid?`<line x1="1" x2="179" y1="${y(ev.line)}" y2="${y(ev.line)}" class="pp90-trend-threshold" />`:''}</svg><span class="pp90-trend-cells" style="--pp90-n:${slice.length}">${labels}</span></span>`;
 };
 const stacks=n>5?`<span class="pp90-trend-narrow">${plot(rows.slice(0,5))}${plot(rows.slice(5))}</span>`:'';
 return `<span class="pp90-trend"><span class="pp90-trend-label">Last ${n} game logs ${valid?`<strong data-history-hits="${h}" data-history-count="${n}" data-history-pushes="${pushes}">${h}/${n} ${ev.side==='OVER'?'above':'below'}${pushes?' · '+pushes+' '+(pushes===1?'push':'pushes'):''}</strong>`:''}</span>
 <span class="pp90-trend-opponent" data-history-vs="${selected?versus:''}" data-history-unknown="${unknown}">${esc(knownCount)}</span>
 <span class="pp90-trend-wide${n>5?' pp90-trend-has-narrow':''}">${plot(rows)}</span>${stacks}
 <small class="pp90-trend-line">${valid?'Dashed = '+esc(String(ev.line))+' line':'No verified line for hit comparison'}</small><small class="pp90-trend-dates"><span>Older</span><span>Latest</span></small></span>`;
}
pp81Row=function(p,ev){const originalSide=ev.side;ev=pp91Display(p,ev);const closed=pp90Closed(p,ev),q=pp90Quote(p,ev),price=q?.[ev.side==='OVER'?'overOdds':'underOdds'],valid=Number.isFinite(ev.line)&&['OVER','UNDER'].includes(ev.side),rated=pp91Rated(p,ev),key=JSON.stringify([p.id,ev.stat,originalSide]);return `<button type="button" class="pp81-row pp90-card" data-pick="${esc(key)}" onclick="pp81Choose(this.dataset.pick)"><span class="pp90-head">${pp81Photo(p)}<span class="pp90-name"><strong>${esc(p.name)}</strong><small>${esc(p.team||'')} · ${esc(p.pos||'')}</small><small>${esc(p.matchup||'')} · ${esc(p.tip||'')}</small></span>${pp81Rating(ev)}</span><span class="pp90-market ${valid?'':'pp90-unavailable'}"><span><strong>${valid?esc(ev.side+' '+ev.line):'Line unavailable'}</strong><small>${esc(pp89Label(ev.stat))}</small></span><span>${ev.pp96Pregame&&rated?pp81Pct(ev.hitProb)+' · Pregame':closed?(pp91Status(p)==='live'?'LIVE · Pregame closed':pp91Status(p)==='final'?'Final · Market closed':'Market closed · status pending'):rated?pp81Pct(ev.hitProb)+' model estimate':esc(ev.detail||'Insufficient Data')}<small>${rated&&Number.isFinite(ev.proj)?esc(pp90Num(ev.proj)+' projected'):''}${price!=null?(rated&&Number.isFinite(ev.proj)?' · ':'')+esc(String(price)):''}</small></span></span>${pp90Trend(p,ev)}${ev.pp96Pregame?`<small>Saved pregame estimate: ${Number.isFinite(ev.hitProb)?ev.hitProb+'%':'unrated'}</small>`:''}${typeof pp96LiveLabel==='function'?pp96LiveLabel(p,ev):''}<span class="pp90-foot"><small>${q?esc(q.book||'Snapshot')+' · '+new Date(q.updatedAt).toLocaleString():closed?'Historical view':'Awaiting verified data'}</small><span>Full analysis ↗</span></span></button>`};
function pp90RenderRows(rows){if(pp90Group==='props')return rows.map(({p,ev})=>pp81Row(p,ev)).join('');const groups=new Map();for(const r of rows){const key=pp90Group==='player'?r.p.id:r.p.matchup;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}return [...groups.values()].map(rs=>`<h3 class="pp90-group">${esc(pp90Group==='player'?rs[0].p.name:rs[0].p.matchup)} · ${rs.length} props</h3>${rs.map(({p,ev})=>pp81Row(p,ev)).join('')}`).join('')}
pp81SyncDetail=function(rows){pp81Rows=rows};
pp81Choose=function(key){const r=pp81Rows.find(({p,ev})=>JSON.stringify([p.id,ev.stat,ev.side])===key);if(!r)return;pp81Selection=key;openPlayerPopup(r.p.id,r.ev.stat,r.ev.side||null)};
const pp90OldDetail=pp81Detail;
pp81Detail=function(p,ev,popup){if(!(popup&&popupCtx.scannerRowIdx!=null)&&pp91Status(p)!=='upcoming')ev=pp91Display(p,ev);const closed=pp90Closed(p,ev),rated=pp91Rated(p,ev),q=pp90Quote(p,ev),prob=Number.isFinite(ev.hitProb)&&Number.isFinite(ev.pushProb)&&ev.pushProb<100?100*ev.hitProb/(100-ev.pushProb):null, fair=rated&&prob>0&&prob<100?(prob>=50?'-'+Math.round(100*prob/(100-prob)):'+'+Math.round(100*(100-prob)/prob)):'—';const scanner=popup&&popupCtx.scannerRowIdx!=null,estimate=popup&&!scanner&&pp91Status(p)==='upcoming'&&popupCtx.customLines?.[ev.stat]!=null&&Number.isFinite(ev.hitProb)&&!rated;let safe=scanner||estimate?ev:pp91Display(p,ev);let html=pp90OldDetail(p,safe,popup);if(safe.pp96Pregame)html=html.replace('Predicted probability','Saved pregame probability (not live)');if(!scanner&&typeof pp96LiveLabel==='function')html=html.replace('<h3>Performance</h3>',pp96LiveLabel(p,safe)+'<h3>Performance</h3>');if(!scanner&&pp95Trackable(p,ev))html=html.replace(/(<button class="pp81-add"\s*)disabled/,'$1').replace('+ Add to Parlay',v29Building?'+ Add to Draft':'+ Add to Tracker');const extra=`${pp90Metrics(p,safe)}<div class="pp90-metrics pp90-secondary"><div><small>Fair odds (excl. pushes)</small><strong>${fair}</strong></div><div><small>Projection edge</small><strong>${rated&&Number.isFinite(ev.line)&&Number.isFinite(ev.proj)?pp90Num(ev.side==='OVER'?ev.proj-ev.line:ev.line-ev.proj):'—'}</strong></div><div data-pp-overview-quote data-book="${esc(q?.book||'')}" data-book-at="${esc(q?.bookAt||'')}"><small>Market</small><strong>${closed?'Closed':q?'Snapshot':'Unverified'}</strong></div></div><p class="pp81-muted">${q?esc(q.book||'')+' · '+esc(new Date(q.updatedAt).toLocaleString()):'No verified quote for this threshold.'} · Model estimates are not calibrated guarantees.</p><button class="v29-btn" data-player="${esc(String(p.id))}" onclick="pp38Toggle(this.dataset.player);this.textContent=pp38Watch.includes(this.dataset.player)?'★ Watching':'☆ Watch player';if(pp90Watched)renderDataDirectory()">${pp38Watch.includes(String(p.id))?'★ Watching':'☆ Watch player'}</button>`;html=html.replace('<h3>Performance</h3>',extra+'<h3>Performance</h3>');const cachedAlts=typeof pp110AlternateQuotes==='function'&&ev.side?pp110AlternateQuotes(p,ev.stat,ev.side).filter(x=>x!==ev.line):[];const altHtml=cachedAlts.length?'<h3>Cached alternate thresholds</h3>'+cachedAlts.map(x=>{const v=evaluatePlayerProp(p,ev.stat,x,ev.side);return '<p>'+esc(ev.side+' '+x+' · '+(v.hitProb==null?'Insufficient Data':v.hitProb+'% estimated'))+'</p>'}).join(''):'';const observed=altHtml+`<h3>Sample and variability</h3><div class="pp90-metrics"><div><small>Effective sample</small><strong>${pp90Num(pp81DataSupport(p,safe).ess)}</strong></div><div><small>Observed spread</small><strong>${pp90Num(ev.sd)}</strong></div><div><small>Availability</small><strong>${esc(ev.effStatus||'Unknown')}</strong></div></div>`;html=html.replace('<h3>Alternate lines</h3>',observed+'<h3>Alternate lines</h3>');if(estimate)html=html.replace('<button class="pp81-add"','<button disabled class="pp81-add"').replace('Predicted probability','Custom threshold estimate · not a verified sportsbook line');if((closed||!rated&&!estimate)&&!scanner)html=html.replace(/<h3>Alternate lines<\/h3>[\s\S]*?(?=<button class="pp81-add")/,'<p class="pp81-muted">Pregame market closed or unverified. Historical performance only.</p>');return html};
const pp90Controls=document.createElement('div');pp90Controls.id='pp90-controls';pp90Controls.innerHTML=`<label>Game status<select aria-label="Game status"><option value="active">Upcoming &amp; live</option><option value="upcoming">Upcoming</option><option value="live">Live</option><option value="final">Completed</option><option value="all">All games</option><option value="unknown">Unknown game time</option></select></label><label>Group by<select aria-label="Group by"><option value="props">Individual props</option><option value="player">Player</option><option value="game">Game</option><option value="best-alt">Best Alt Lines</option></select></label><label>Watchlist<select aria-label="Watchlist filter"><option value="all">All players</option><option value="watch">Watched players</option></select></label><label>Cards per row<select aria-label="Cards per row"><option>3</option><option>5</option></select></label>`;pp81Split.before(pp90Controls);const [st,gr,wa,co]=pp90Controls.querySelectorAll('select');try{co.value=localStorage.getItem('pp29cols')==='5'?'5':'3'}catch{co.value='3'};function pp90Cols(){pp81Grid.style.setProperty('--pp90-cols',co.value);v29Cols(Number(co.value))}pp90Cols();st.closest('label').hidden=true;gr.onchange=()=>{pp90Group=gr.value;renderDataDirectory()};wa.onchange=()=>{pp90Watched=wa.value==='watch';renderDataDirectory()};co.onchange=pp90Cols;
const pp90Sort=document.getElementById('data-sort-filter');if(pp90Sort&&!Array.from(pp90Sort.options).some(o=>o.value==='TIME_ASC'))pp90Sort.add(new Option('Game time','TIME_ASC'));
// Existing cache only. Only explicitly flagged alternate quotes can enter this board.
function pp90BestAltLines(){
 const sport=pp31League,bucket=liveData[sport],now=Date.now();
 const text=normalizeText(document.getElementById('data-search')?.value?.trim()||'');
 const stat=document.getElementById('data-stat-filter')?.value||'ALL';
 const rating=document.getElementById('data-rating-filter')?.value||'ALL';
 const injury=state.dataInjuryFilter||'ALL', direction=state.ppDirection||'ALL';
 const players=new Map((bucket?.players||[]).filter(p=>p.sport===sport&&pp90Accept(p)&&pp91Status(p)==='upcoming'&&
 (!text||normalizeText([p.name,p.team,p.pos,p.matchup].join(' ')).includes(text))&&(state.dataMatchup==='ALL'||state.dataMatchup===p.matchup)&&
 !['OUT','DOUBTFUL','QUESTIONABLE'].includes(getEffectiveStatus(p))).map(p=>[String(p.id),p]));
 const best=new Map(),estimates=new Map(),games=new Map(),resolvedQuotes=new Map();
 for(const q of pp110QuoteBoards.get(sport)||[]){
  if(q.alternate!==true||q.source!=='LIVE'||!q.book||!Number.isFinite(q.line)||!Number.isInteger(q.line*2)||
     !PP110.supported(sport,q.stat)||(!['ALL','BEST'].includes(stat)&&stat!==q.stat))continue;
  const id=String(q.playerId),p=players.get(id);if(!p)continue;
  if(!games.has(id)){
   const matches=(bucket.games||[]).filter(g=>g.matchup===p.matchup);
   games.set(id,matches.length===1?matches[0]:null);
  }
  const g=games.get(id),tip=Date.parse(g?.startsAt);
  const main=state.lines[p.id]?.[q.stat];
  if(!g?.id||String(q.eventId)!==String(g.id)||!(tip>now)||
     (String(main?.eventId)===String(g.id)&&main.line===q.line))continue;
  for(const side of ['OVER','UNDER']){
   if(direction!=='ALL'&&direction!==side)continue;
   if(!PP110.quoteValid(q,q.line,liveData.date,now,tip,side))continue;
   const evKey=JSON.stringify([id,q.stat,q.line,side]);
   // Only list the exact cached source that the existing player detail will use.
   if(!resolvedQuotes.has(evKey))resolvedQuotes.set(evKey,pp110ExactQuote(p,q.stat,q.line,side,g,now));
   if(resolvedQuotes.get(evKey)!==q)continue;
   if(!estimates.has(evKey))estimates.set(evKey,evaluatePlayerProp(p,q.stat,q.line,side));
   const ev=estimates.get(evKey);
   if(!Number.isFinite(ev.hitProb)||ev.hitProb<0||ev.hitProb>100||!ev.rating||ev.rating==='UNRATED'||
      ev.side!==side||ev.line!==q.line||(rating!=='ALL'&&ev.rating!==rating)||
      (injury==='BOOSTED'&&!(ev.tmDelta>=.3))||(injury==='HEALTHY'&&ev.effStatus!=='ACTIVE'))continue;
   const price=q[side==='OVER'?'overOdds':'underOdds'];
   const scoreKey=JSON.stringify([id,stat==='BEST'?'BEST':q.stat,side]);
   const old=best.get(scoreKey);
   const item={p,ev,q,side,price,evKey};
   if(!old||ev.hitProb>old.ev.hitProb||ev.hitProb===old.ev.hitProb&&
      (price>old.price||price===old.price&&(Date.parse(q.bookAt)>Date.parse(old.q.bookAt)||
      q.bookAt===old.q.bookAt&&q.book.localeCompare(old.q.book)<0)))best.set(scoreKey,item);
  }
 }
 return [...best.values()].sort((a,b)=>b.ev.hitProb-a.ev.hitProb||b.price-a.price||a.p.name.localeCompare(b.p.name)||a.evKey.localeCompare(b.evKey));
}
const pp90AltSource=({q,price})=>JSON.stringify([q.book,q.bookAt,q.updatedAt,price]);
function pp90OpenAltLine(button){
 const [id,stat,line,side]=JSON.parse(button.dataset.altPick);
 if(!pp90BestAltLines().some(z=>String(z.p.id)===id&&z.ev.stat===stat&&z.side===side&&z.ev.line===line&&pp90AltSource(z)===button.dataset.altSource)){
  showToast('This alternate quote is no longer verified.','error');renderDataDirectory();return;
 }
 openPlayerPopup(id,stat,side,null,line);
}
function pp90RenderBestAltLines(){
 const rows=pp90BestAltLines(),limit=window.pp112Page?.limit||60;
 const lead='<div class="pp90-group"><h3>Best Alt Lines</h3><p class="pp81-muted">Verified pregame alternate quotes already in the sportsbook snapshot. Ranked by estimated hit probability, not payout or value. Best line per player, market and side.</p></div>';
 pp81Grid.innerHTML=lead+(rows.length?rows.slice(0,limit).map(({p,ev,q,side,price,evKey})=>`
  <button type="button" class="pp81-row pp90-card" data-alt-pick="${esc(evKey)}" data-alt-source="${esc(pp90AltSource({q,price}))}" onclick="pp90OpenAltLine(this)">
   <span class="pp90-head">${pp81Photo(p)}<span class="pp90-name"><strong>${esc(p.name)}</strong><small>${esc(p.matchup||'')} · ${esc(p.tip||'')}</small></span>${pp81Rating(ev)}</span>
   <span class="pp90-market"><span><strong>${esc(side+' '+ev.line)}</strong><small>${esc(pp89Label(ev.stat))} · Alternate</small></span><span>${pp81Pct(ev.hitProb)} estimated<small>${esc((price>0?'+':'')+String(price))}</small></span></span>
   <span class="pp90-foot"><small>${esc(q.book)} · ${esc(new Date(q.bookAt).toLocaleString())}</small><span>Full analysis ↗</span></span>
  </button>`).join(''):'<p class="pp90-group pp81-muted">No verified, rated alternate lines match these filters in the current snapshot. Main lines and hypothetical thresholds aren’t included.</p>');
 if(rows.length>limit)pp81Grid.insertAdjacentHTML('beforeend',`<button type="button" class="glass-card p-4" onclick="window.pp112Page.limit+=60;renderDataDirectory()">Show more (${limit} of ${rows.length})</button>`);
}

const pp90Render=renderDataDirectory;renderDataDirectory=function(){pp90Render();pp96Save();pp90Controls.hidden=pp81Split.hidden;if(!pp81Split.hidden&&pp90Group==='best-alt')pp90RenderBestAltLines()};pp90Controls.hidden=pp81Split.hidden;
const pp90Style=document.createElement('style');pp90Style.textContent=`#pp90-controls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}#pp90-controls[hidden]{display:none!important}#pp90-controls label{font-size:11px;color:#a9b3bf;min-width:0}#pp90-controls select{display:block;width:100%;background:#171d24;border:1px solid #46515b;border-radius:7px;padding:8px;color:white}#pp81-split{grid-template-columns:minmax(0,1fr)!important}#pp81-desktop{display:none!important}#pp81-split #data-cards-grid{grid-template-columns:repeat(var(--pp90-cols,3),minmax(0,1fr))!important}#pp81-split #data-cards-grid>.pp90-card{background:#171b20;border-radius:12px;padding:12px!important;gap:9px} .pp90-head,.pp90-market,.pp90-foot{display:flex;align-items:center;gap:7px;justify-content:space-between;min-width:0}.pp90-head img{width:38px;height:38px;flex:none}.pp90-name{flex:1;min-width:0;overflow-wrap:anywhere}.pp90-head .pp81-rating{flex:none;font-size:9px;padding:4px}.pp90-market{background:#263140;padding:8px;border-radius:7px;align-items:start;color:#69e8b3;font-size:12px}.pp90-market.pp90-unavailable{color:#a9b3bf}.pp90-market>span{min-width:0;overflow-wrap:anywhere}.pp90-market>span:last-child{text-align:right;color:#e2e8f0}.pp90-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:#263140;padding:7px;border-radius:7px;text-align:center}.pp90-metrics>*{min-width:0;overflow-wrap:anywhere}.pp90-metrics strong{display:block;font-size:14px}.pp90-metrics small{display:block!important;font-size:10px;color:#b6c1ce}.pp90-secondary{background:transparent}.pp90-secondary strong{font-size:12px}.pp90-foot{font-size:10px;color:#69e8b3;flex-wrap:wrap}.pp90-foot small{flex:1;min-width:0;overflow-wrap:anywhere}.pp90-group{grid-column:1/-1;font-weight:700;padding:8px 0}.pp81-detail .pp90-metrics{margin:8px 0}#pp90-controls [aria-label="Cards per row"]{display:block!important}@media(max-width:1050px){#pp81-split #data-cards-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media(max-width:620px){#pp81-split #data-cards-grid{grid-template-columns:1fr!important}#pp90-controls{grid-template-columns:repeat(2,minmax(0,1fr))}#pp90-controls label:last-child{display:none}}`;document.head.append(pp90Style);
const pp90TrendStyle=document.createElement('style');pp90TrendStyle.textContent=`
#pp81-split #data-cards-grid>.pp90-card{grid-template-columns:minmax(0,1fr);align-items:stretch}
.pp90-trend{display:block;min-width:0;background:#232637;border:1px solid #41465d;border-radius:7px;padding:6px;text-align:left;color:#e8e7f5}
.pp90-trend-label,#data-cards-grid .pp90-trend-dates{display:flex!important;gap:4px;justify-content:space-between;flex-wrap:wrap;font-size:10px;line-height:1.2}
.pp90-trend-label strong{font-size:10px!important;color:#eeeaff}.pp90-trend-chart{display:block;width:100%;height:42px;margin:2px 0}
.pp90-trend-hit{fill:#b1a6f9}.pp90-trend-miss{fill:#566078}.pp90-trend-push{fill:#8f94a4;stroke:#e2e8f0;stroke-width:1}
.pp90-trend{container-type:inline-size}
.pp90-trend-opponent{display:block;font-size:10px;line-height:1.2;color:#e5dbff;margin:1px 0}
.pp90-trend-wide,.pp90-trend-plot{display:block}
.pp90-trend-narrow{display:none}
.pp90-trend-cells{display:grid;grid-template-columns:repeat(var(--pp90-n),minmax(0,1fr));gap:0}
.pp90-trend-cell{text-align:center;font-size:10px;line-height:1.1;min-width:0;font-variant-numeric:tabular-nums}
.pp90-trend-cell span,.pp90-trend-cell b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pp90-trend-cell span{color:#c6c1d8}
.pp90-trend-cell b{color:#f4f2fd}
.pp90-trend-ungraded{fill:#80869b}
@container(max-width:199px){.pp90-trend-narrow{display:block}.pp90-trend-has-narrow{display:none}.pp90-trend-narrow .pp90-trend-chart{height:25px}.pp90-trend-narrow .pp90-trend-plot + .pp90-trend-plot{border-top:1px solid #41465d;margin-top:3px}}
.pp90-trend-threshold{stroke:#f8fafc;stroke-width:.85;stroke-dasharray:3 2;vector-effect:non-scaling-stroke}
.pp90-trend-line{display:block!important;text-align:center;font-size:9px}.pp90-trend>small:not(.pp90-trend-dates){display:block!important;font-size:10px}
@media(max-width:620px){#pp81-split #data-cards-grid>.pp90-card{gap:5px;padding:8px!important}.pp90-trend-chart{height:36px}#data-cards-grid .pp90-trend-dates{display:none!important}}
`;document.head.append(pp90TrendStyle);
if(state.activeTab==='data')renderDataDirectory();

function pp91Add(button){const [id,stat,side,line]=JSON.parse(button.dataset.pick);const p=findProPlayerById(id);if(!p)return;const ev=evaluatePlayerProp(p,stat,null,side);if(!pp95Trackable(p,ev)||ev.line!==line){showToast('Market no longer verified','error');return}addLegToTracker(id,stat,side,line)}
