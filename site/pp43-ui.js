/* Tennis board. Tournament listings, verified quotes and ratings update independently. */
(() => {
  const switchPage = switchTab;
  const el = (tag,text) => Object.assign(document.createElement(tag),text ? {textContent:text} : {});
  let current = '';
  let abort;
  function stop() {
    current = '';
    abort?.abort();
  }
  function empty(panel,title,tournaments) {
    panel.append(el('p',title));
    for (const event of tournaments) {
      const day = new Date(event.date).toLocaleDateString('en-US',{month:'short',day:'numeric'});
      panel.append(el('p',event.title+' · '+day));
    }
  }
  async function load(panel,tour,mode) {
    stop();
    current = tour+':'+mode+':'+PP107.get();
    abort = new AbortController();
    const {signal} = abort;
    pp31FeedStatus(panel,tour+' Tennis','Loading upcoming matches…');
    try {
      const filter=PP107.get();const {matches:upcoming,tournaments,partial}=filter==='live'?{matches:[],tournaments:[],partial:false}:await PP58.upcoming(tour);const live=filter==='upcoming'?[]:await PP58.publicSchedule(tour).then(x=>x.matches.filter(m=>PP107.status(m)==='live')).catch(()=>[]);const matches=[...live,...upcoming.filter(m=>PP107.accepts(m,filter))];
      if(signal.aborted)return;
      panel.replaceChildren(el('h2',tour+' Tennis'));
      if(!matches.length){
        empty(panel,partial?'Match coverage is temporarily incomplete.':'No upcoming matches with named players in the schedule.',tournaments);
        pp31Scores(panel,tour);
        return;
      }
      const label=el('label','Match ');
      const select=el('select');
      for(const m of matches){
        const when=new Date(m.date).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
        select.add(new Option([m.names.join(' vs '),m.tournament,when].filter(Boolean).join(' · '),m.tour+':'+m.id));
      }
      label.append(select);
      const result=el('div');
      panel.append(label,result);
      let revision=0;
      async function show(){
        const m=matches.find(x=>x.tour+':'+x.id===select.value);
        const request=++revision;
        const active=()=>!signal.aborted&&revision===request;
        if(PP107.status(m)==='live'){result.replaceChildren(el('p','Live match · pregame markets closed'));pp31Scores(result,tour);return;}result.replaceChildren(el('p','Checking cached sportsbook lines…'));
        try{
          const board=await PP58.quoteBoard(m);
          const quotes=board.quotes.filter(q=>PP58.marketMode(q)===mode);
          if(!active())return;
          result.replaceChildren();
          if(!quotes.length){
            const market=mode==='games'?'game lines':'player props';
            const message=board.incomplete?'Some sportsbook feeds could not be checked.':!board.available?
              'No current tennis odds have reached the shared cache.':!board.matched?
                'The schedule has this match, but the odds feed has no matching event.':
                'The odds feed has this match, but shows no verified '+market+'.';
            result.append(el('p',message));
            return;
          }
          if(board.incomplete)result.append(el('p','Some sportsbook feeds could not be checked.'));
          for(const q of quotes){
            if(!active())return;
            const total=['totalGames','totalSets'].includes(q.market);
            const row=el('p',[(total?'Match total':m.names[q.player]),q.market,
              q.market==='winner'?'':q.side+' '+q.line,q.book+' ('+q.price+')'].filter(Boolean).join(' · ')+' · ');
            result.append(row);
            try{
              const v=await PP62Rating.rate(m,q,q.player,fetch,signal);
              if(active())row.append(v?v.hitProb.toFixed(1)+'% estimated':
                PP54.shortFormat(m)?'Rating unavailable for Next Gen scoring':'Rating unavailable');
            }catch{
              if(active())row.append('Rating unavailable');
            }
          }
        }catch{
          if(active())result.replaceChildren(el('p','Cached sportsbook lines are temporarily unavailable.'));
        }
      }
      select.onchange=show;
      show();
    } catch {
      if(!signal.aborted){
        pp31FeedStatus(panel,tour+' Tennis','Tennis schedule temporarily unavailable.',()=>load(panel,tour,mode));
        pp31Scores(panel,tour);
      }
    }
  }
  pp31ExternalBoards.push(function(tour){
    let panel=document.getElementById('pp43-tennis');
    const unavailable=document.getElementById('pp31-unavailable');
    if(!panel){
      panel=el('section');
      panel.id='pp43-tennis';
      panel.className='glass-card';
      panel.style.padding='16px';
      unavailable.after(panel);
    }
    const tennis=['ATP','WTA'].includes(tour);
    panel.hidden=!tennis;
    if(!tennis){stop();return false}
    const mode=state.ppPlayMode==='games'?'games':'props';
    if(current!==tour+':'+mode+':'+PP107.get())load(panel,tour,mode);
    return true;
  });
  switchTab=function(page){
    if(page!=='data')stop();
    switchPage(page);
    if(page==='data'&&['ATP','WTA'].includes(pp31League))renderDataDirectory();
  };
  window.switchTab=switchTab;
})();

