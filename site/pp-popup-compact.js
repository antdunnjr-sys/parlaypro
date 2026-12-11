/* Presentation only: existing selection, models and actions stay authoritative. */
(function(){
 'use strict';
 const modal=document.getElementById('modal-player-popup'),body=document.getElementById('pop-body'),original=renderPlayerPopup;
 // Make the overflowing Details area the browser's native keyboard scroll target.
 const panel=modal.firstElementChild;
 const isCompact=()=>modal.classList.contains('pp-compact-prop-open');
 const canScroll=()=>!!body.querySelector('.pp-compact-prop-disclosure[open]')&&body.scrollHeight>body.clientHeight+1;
 const isControl=target=>{
  const control=target instanceof Element&&target.closest('button,a,input,select,textarea,summary,label,[contenteditable],[role="button"],[role="slider"],[tabindex]:not(#pop-body)');
  return !!control&&panel.contains(control);
 };
 panel.addEventListener('click',event=>{
  if(!isCompact()||!canScroll()||isControl(event.target))return;
  body.tabIndex=-1;
  body.focus({preventScroll:true});
 });
 // If Overview already fits, these keys must not scroll the page behind it.
 modal.addEventListener('keydown',event=>{
  if(isCompact()&&!canScroll()&&!isControl(event.target)&&
     !event.altKey&&!event.ctrlKey&&!event.metaKey&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(event.key))event.preventDefault();
 });
 const sheet=document.createElement('style');
 sheet.textContent=`
#modal-player-popup.pp-compact-prop-open>div{width:min(100%,780px)!important;max-width:780px!important;height:auto!important;max-height:min(82dvh,690px)!important;border-radius:14px!important}
#modal-player-popup.pp-compact-prop-open #pop-body{min-height:0;flex:0 1 auto!important;padding:10px!important;overscroll-behavior:contain}
#modal-player-popup.pp-compact-prop-open>div>div:first-child{padding:7px 11px}
#modal-player-popup.pp-compact-prop-open #pop-tabs-bar{padding:5px 10px}
#modal-player-popup.pp-compact-prop-open #pop-tabs-bar select{padding:6px;min-height:34px}
#modal-player-popup.pp-compact-prop-open>div>div:last-child{padding:7px 10px}
#modal-player-popup.pp-compact-prop-open button[aria-label="Close dialog"]{min-width:44px;min-height:44px;display:grid;place-items:center}
.pp-compact-prop-overview{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:9px;padding:6px 9px;border:1px solid #46515b;border-radius:9px;background:#202832}
.pp-overview-identity,.pp-overview-quote{color:#cbd5e1;font-size:11px;line-height:1.2;overflow-wrap:anywhere}
.pp-overview-identity{margin-top:2px}
#modal-player-popup.pp-compact-prop-open #pop-team-pos{display:none!important}
#modal-player-popup:not(.pp-compact-prop-open) .pp-overview-identity{display:none}
.pp-overview-identity [data-status=attention]{color:#ffce83;font-weight:700}
.pp-overview-quote{grid-column:1/-1}
.pp-overview-quote strong{color:#e7edf5}
.pp-compact-prop-overview h2{margin:0!important;font-size:clamp(15px,4.7vw,21px)!important;font-weight:800;overflow-wrap:anywhere}
.pp-compact-prop-estimate{text-align:right;font-size:11px;color:#cbd5e1;max-width:18ch}
.pp-compact-prop-estimate strong{display:block;color:#6ee7b7;font-size:16px;font-weight:800}
.pp-compact-prop-estimate .pp81-rating{display:inline-block;font-size:9px;margin-top:3px;padding:2px 5px}
.pp-compact-prop-disclosure{margin-top:6px;color:#e3e9ef}
.pp-compact-prop-disclosure>summary{cursor:pointer;padding:8px;border:1px solid #46515b;border-radius:8px;background:#161c23;font-size:12px;font-weight:700}
.pp-compact-prop-disclosure>summary:focus-visible{outline:2px solid #eee;outline-offset:2px}
.pp-compact-prop-disclosure>div{margin-top:7px}
 .pp-rich-preview-grid{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(0,1fr);gap:8px;margin-top:6px}
 .pp-rich-preview-history{display:grid;gap:5px;min-width:0}
 .pp-rich-preview-history .pp90-metrics{padding:4px;background:#222838}
 .pp-rich-preview-history .pp90-metrics strong{font-size:13px}
 .pp-rich-preview-history .pp90-metrics small{font-size:10px}
 .pp-rich-preview-history .pp90-trend{padding:5px 7px}
 .pp-rich-preview-history .pp90-trend-chart{height:55px}
 .pp-rich-preview-history .pp90-trend-dates{display:none!important}
 .pp-rich-preview-context.pp81-context{margin:0;grid-template-columns:1fr;align-content:start;gap:5px}
 .pp-rich-preview-context.pp81-context>div{padding:7px 8px;font-size:11px;line-height:1.3;background:#171d27;border:1px solid #3e485a}
 .pp-rich-preview-context strong{display:block;margin-bottom:2px;color:#eeeafc}
 .pp-rich-preview-project{display:block;margin-top:3px;color:#ced5df;font-size:11px}
 .pp-rich-preview-project strong{color:#f4f4fc}
 @media(max-width:700px){
  #modal-player-popup.pp-compact-prop-open #pop-body{padding:7px!important}
  .pp-rich-preview-grid{grid-template-columns:1fr;gap:5px;margin-top:5px}
  .pp-rich-preview-history .pp90-trend-chart{height:38px;margin:1px 0}
  .pp-rich-preview-context.pp81-context{grid-template-columns:repeat(2,minmax(0,1fr))}
  .pp-rich-preview-context.pp81-context>div{padding:5px;font-size:10px}
 }
 @media(max-width:700px) and (max-height:475px){.pp-rich-preview-history .pp90-trend-chart{height:32px}}
@media(max-width:700px){#modal-player-popup.pp-compact-prop-open>div{width:100%!important;max-height:min(84dvh,calc(100dvh - env(safe-area-inset-top) - 44px))!important;border-radius:14px 14px 0 0!important}
#modal-player-popup.pp-compact-prop-open>div>div:last-child{padding-bottom:calc(7px + env(safe-area-inset-bottom))}}
/* Short phones keep every essential in Overview; the market picker and full text stay in Details. */
.pp-one-micro-copy,.pp-one-full-context,.pp-one-short-controls,.pp-one-detail-btn{display:none}
@media(max-width:700px){
 .pp-rich-preview-context.pp81-context>div{padding:4px 6px}
 .pp-compact-prop-disclosure>summary{padding:5px 7px}
}
@media(max-width:700px) and (max-height:650px){
 #modal-player-popup.pp-compact-prop-open>div>div:first-child{padding:3px 8px}
 #modal-player-popup.pp-compact-prop-open #pop-player-name{font-size:14px;line-height:1.2}
 #modal-player-popup.pp-compact-prop-open #pop-team-pos,#modal-player-popup.pp-compact-prop-open #pop-matchup-meta,#modal-player-popup.pp-compact-prop-open #pop-tabs-bar{display:none!important}
 #modal-player-popup.pp-compact-prop-open #pop-body{padding:5px 7px!important}
 #modal-player-popup.pp-compact-prop-open #pop-body>*+*{margin-top:4px!important;margin-bottom:0!important}
 #modal-player-popup.pp-compact-prop-open>div>div:last-child{padding:4px 8px calc(4px + env(safe-area-inset-bottom))}
 #modal-player-popup.pp-compact-prop-open #pop-action-btn{min-height:44px}
 .pp-compact-prop-overview{padding:4px 7px;gap:3px 6px}
 .pp-rich-preview-project{display:inline;margin-left:5px;margin-top:0}
 .pp-compact-prop-estimate strong{display:inline-block;font-size:15px;margin-left:3px}
 .pp-compact-prop-estimate .pp81-rating{display:block;width:max-content;margin-left:auto}
 .pp-rich-preview-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr);margin-top:4px;gap:4px 7px}
 .pp-rich-preview-history{display:contents}
 .pp-rich-preview-history>.pp90-metrics{grid-column:1/-1;padding:3px}
 .pp-rich-preview-history>.pp90-trend{grid-column:1;padding:4px;align-self:start}
 .pp-rich-preview-history .pp90-trend-chart{height:34px}
 .pp-rich-preview-context.pp81-context{grid-column:2;grid-template-columns:1fr;gap:3px}
 .pp-rich-preview-context.pp81-context>div{font-size:11px;padding:3px 5px;line-height:1.18}
 .pp-rich-preview-context.pp81-context>div>p:not(.pp-one-micro-copy){display:none}
 .pp-one-micro-copy,.pp-one-full-context,.pp-one-short-controls{display:block}
 .pp-one-full-context{margin-top:6px}
 .pp-one-short-controls{padding:5px}
 .pp-one-short-controls select{max-width:100%;margin-left:5px}
 .pp-compact-prop-disclosure{margin-top:4px}
 #modal-player-popup.pp-compact-prop-open .pp-one-detail-btn{display:inline-flex;align-items:center;min-height:34px;padding:3px 5px;color:#e9e5fa;font-size:11px;background:#252b39;border:1px solid #51596a;border-radius:6px}
 #modal-player-popup.pp-compact-prop-open .pp-compact-prop-disclosure>summary,#modal-player-popup.pp-compact-prop-open .pp-compact-prop-disclosure:not([open]){display:none}
 .pp-rich-preview-grid{grid-template-columns:minmax(0,1fr);gap:4px}
 .pp-rich-preview-history>.pp90-trend{grid-column:1/-1}
 .pp-rich-preview-context.pp81-context{grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
 .pp-rich-preview-history .pp90-trend-chart{height:31px}
 .pp-rich-preview-history .pp90-trend-cell{font-size:10px}


}
@media(max-width:700px) and (max-height:475px){
 #modal-player-popup.pp-compact-prop-open>div{max-height:min(90dvh,calc(100dvh - env(safe-area-inset-top) - 44px))!important}
 .pp-rich-preview-history .pp90-trend-chart{height:23px;margin:0}
 .pp-compact-prop-overview{padding-block:3px;row-gap:2px}
 .pp-compact-prop-estimate{max-width:none}
 .pp-compact-prop-estimate .pp81-rating{margin-top:0}
 .pp-rich-preview-history>.pp90-metrics{padding-block:1px}
 .pp-rich-preview-context.pp81-context strong{margin-bottom:0}
 .pp-overview-quote{font-size:10.5px}
 .pp-rich-preview-history .pp90-trend-opponent{margin:0}
 .pp-rich-preview-context.pp81-context>div{padding-block:2px}

}
`; document.head.append(sheet);
 let lastContext=null,lastTab=null;
 renderPlayerPopup=function(...args){
  const previous=body.querySelector(':scope>.pp-compact-prop-disclosure');
  const expanded=!!(lastContext===popupCtx&&lastTab===popupCtx.activeTab&&previous?.open), scroll=expanded?body.scrollTop:0;
  const active=expanded&&previous.contains(document.activeElement)?document.activeElement:null;
  const action=active&&(active.getAttribute('onclick')||active.getAttribute('onchange'));
  const result=original.apply(this,args);lastContext=popupCtx;lastTab=popupCtx.activeTab;
  const detail=body.querySelector(':scope>.pp81-detail'),title=detail?.querySelector(':scope>h2');
  const enabled=!!title&&popupCtx.scannerRowIdx==null&&popupCtx.activeTab!=='ALL';
  modal.classList.toggle('pp-compact-prop-open',enabled);
  body.removeAttribute('tabindex');
  if(!enabled)return result;
  const duplicate=detail.firstElementChild,badge=duplicate.querySelector('.pp81-rating'),estimate=title.querySelector('span'),estimateLabel=title.nextElementSibling;
  const projection=detail.querySelector(':scope>.pp81-metrics');
  const samples=detail.querySelector(':scope>.pp90-metrics:not(.pp90-secondary)');
  const player=findProPlayerById(popupCtx.playerId);
  const context=detail.querySelector(':scope>.pp81-context');
  const prevConfidence=estimateLabel?.nextElementSibling;
  const summary=document.createElement('section');summary.className='pp-compact-prop-overview';summary.setAttribute('aria-label','Selected prop summary');
  const h=document.createElement('h2');h.textContent=[...title.childNodes].filter(n=>n!==estimate).map(n=>n.textContent).join('').trim();
  const info=document.createElement('div');info.className='pp-compact-prop-estimate';
  const label=document.createElement('span'),originalLabel=estimateLabel?.textContent.trim()||'';
  label.textContent=/pregame/i.test(originalLabel)?'Pregame model estimate':/custom/i.test(originalLabel)?'Custom estimate · unverified line':'Model estimate';
  const number=document.createElement('strong');number.textContent=estimate?.textContent.trim()||'—';
  const pick=document.createElement('div'),proj=document.createElement('small'),pv=document.createElement('strong');
  proj.className='pp-rich-preview-project';proj.textContent='Projection: ';pv.textContent=projection?.querySelector('strong')?.textContent.trim()||'—';proj.append(pv);
  const known=x=>typeof x==='string'&&x.trim()&&!/^(?:unknown|n\/?a|[-—]+|not available)$/i.test(x.trim())?x.trim():null;
  const playerHeader=document.getElementById('pop-player-name').parentElement.parentElement;
  const identity=playerHeader.querySelector('.pp-overview-identity')||document.createElement('div');
  identity.className='pp-overview-identity';identity.replaceChildren();
  document.getElementById('pop-player-name').parentElement.after(identity);
  const team=known(player?.team),position=known(player?.pos),status=known(player?.status);
  const availability=document.createElement('span');availability.textContent=status||'Availability unknown';
  if(status&&!/^(ACTIVE|AVAILABLE)$/i.test(status))availability.dataset.status='attention';
  identity.append((team||'Team unknown')+' · '+(position||'Position unknown')+' · ',availability);
  const marketData=detail.querySelector('[data-pp-overview-quote]');
  const quote=document.createElement('div');quote.className='pp-overview-quote';
  const marketStatus=document.createElement('strong');marketStatus.textContent=(marketData?.querySelector('strong')?.textContent.trim()||'Unknown')+' line';
  const book=known(marketData?.dataset.book),at=Date.parse(marketData?.dataset.bookAt||'');
  quote.append(marketStatus,' · '+(book||'Source unavailable')+' · ');
  if(Number.isFinite(at)){
   const time=document.createElement('time');time.dateTime=new Date(at).toISOString();
   const complete=new Intl.DateTimeFormat(undefined,{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(at);
   const today=new Date(at).toDateString()===new Date().toDateString();
   time.textContent='Updated '+new Intl.DateTimeFormat(undefined,{...(!today?{month:'short',day:'numeric'}:{}),hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'short'}).format(at);
   time.title=complete;time.setAttribute('aria-label','Updated '+complete);
   quote.append(time);
  }else quote.append('Update time unavailable');
  const headline=document.createElement('div');headline.append(h,proj);
  pick.append(headline);info.append(label,number);if(badge)info.append(badge);summary.append(pick,info,quote);
  if(prevConfidence&&/Data confidence/i.test(prevConfidence.textContent))prevConfidence.textContent='Past game logs are not settled model picks.';
  const selection=h.textContent.match(/^(OVER|UNDER)\s+([+-]?\d+(?:\.\d+)?)(?:\s|$)/i);
  if(selection)document.getElementById('pop-footer-summary').textContent=selection[1].toUpperCase()+' '+selection[2]+' '+(popupCtx.period==='FULL'?'':popupCtx.period+' ')+popupCtx.activeTab;
  const grid=document.createElement('div');grid.className='pp-rich-preview-grid';
  const history=document.createElement('section');history.className='pp-rich-preview-history';history.setAttribute('aria-label','Historical sample and trend');
  if(samples)history.append(samples);
  if(player&&typeof pp90Trend==='function')history.insertAdjacentHTML('beforeend',pp90Trend(player,{stat:popupCtx.activeTab,line:selection&&!/custom/i.test(originalLabel)?Number(selection[2]):null,side:selection?selection[1].toUpperCase():'',period:popupCtx.period}));
  grid.append(history);
  let fullContext=null;
  if(context){
   fullContext=context.cloneNode(true);fullContext.classList.add('pp-one-full-context');
   const shortRisk=x=>{
    const stats=x.match(/^The selected stat varied in (\d+) recent games \(([^)]+)\)/);
    if(stats)return 'Stat varied: '+stats[2]+' over '+stats[1]+' games.';
    const changed=x.match(/^Playing time recently (fell|rose): median (\d+) minutes in the last 3 vs (\d+)/);
    if(changed)return 'Minutes '+changed[1]+': '+changed[2]+' vs '+changed[3]+' median.';
    const varied=x.match(/^Playing time varied in the last \d+ games \(([^)]+)\)/);
    if(varied)return 'Minutes varied: '+varied[1]+'.';
    return x.replace(/ Check availability before the game\.$/,'');
   };
   for(const [i,node] of [...context.children].entries()){
    const originalText=node.querySelector('p')?.textContent.trim();
    if(!originalText)continue;
    const shorthand=document.createElement('p');shorthand.className='pp-one-micro-copy';
    shorthand.textContent=i===0&&selection&&Number.isFinite(Number(pv.textContent))?('Model projects '+pv.textContent+' vs '+selection[2]+' line.'):shortRisk(originalText);
    node.append(shorthand);
   }
   context.classList.add('pp-rich-preview-context');grid.append(context);
  }
  const disclosure=document.createElement('details');disclosure.className='pp-compact-prop-disclosure';disclosure.open=expanded;
  const trigger=document.createElement('summary');trigger.textContent='Full game log, matchup & line options';
  const storage=document.createElement('div');storage.append(detail);for(const node of [...body.children])storage.append(node);
  duplicate.remove();title.remove();estimateLabel?.remove();projection?.remove();const shortControls=document.createElement('div');shortControls.className='pp-one-short-controls';
  const matchup=document.getElementById('pop-matchup-meta')?.textContent;if(matchup){const meta=document.createElement('p');meta.textContent=matchup;shortControls.append(meta);}
  const market=document.querySelector('#pop-tabs-bar select');
  if(market){
   const field=document.createElement('label');field.textContent='Market';
   const copy=market.cloneNode(true);copy.value=market.value;
   copy.addEventListener('change',()=>{market.value=copy.value;market.dispatchEvent(new Event('change',{bubbles:true}));});
   field.append(copy);shortControls.append(field);
  }
  if(fullContext)shortControls.append(fullContext);
  disclosure.id='pp-one-detailed-content';
  disclosure.append(trigger,shortControls,storage);body.append(summary,grid,disclosure);
  const exit=modal.querySelector('button[aria-label="Close dialog"]');
  let jump=modal.querySelector('.pp-one-detail-btn');
  if(exit&&!jump){
    jump=document.createElement('button');jump.type='button';jump.className='pp-one-detail-btn';
    jump.setAttribute('aria-controls',disclosure.id);exit.before(jump);
  }
  if(jump){
    const sync=()=>{jump.textContent=disclosure.open?'Overview':'Details';jump.setAttribute('aria-expanded',String(disclosure.open));};
    sync();disclosure.addEventListener('toggle',sync);
    jump.onclick=()=>{
      disclosure.open=!disclosure.open;
      if(disclosure.open)body.scrollTop=disclosure.offsetTop-body.offsetTop;
      else body.scrollTop=0;
      sync();
    };
  }body.scrollTop=scroll;
  if(action)[...disclosure.querySelectorAll('[onclick],[onchange]')].find(el=>el.tagName===active.tagName&&(el.getAttribute('onclick')||el.getAttribute('onchange'))===action)?.focus({preventScroll:true});
  return result;
 };
 window.renderPlayerPopup=renderPlayerPopup;
})();
