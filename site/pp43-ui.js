/* Tennis board. Tournament listings, verified quotes and ratings update independently. */
(() => {
  const switchPage = switchTab;
  const el = (tag,text) => Object.assign(document.createElement(tag),text ? {textContent:text} : {});
  const datedPilot=[{"title":"ATP Challenger Nonthaburi 4","key":"nonthaburi","location":"Nonthaburi, Thailand","surface":"Hard","matches":[{"section":"nonthaburi","left":"Tai Sach","right":"Seongchan Hong","support":[52,15],"p_left":0.16791940743899048,"court":"Court A","when":"Scheduled Sun 10:00 PM ET","round":"Qualifying final","cutoff":"2026-12-14T03:00:00+00:00"},{"section":"nonthaburi","left":"Jesse Delaney","right":"Kunanan Pantaratorn","support":[41,6],"p_left":0.9503379619130169,"court":"Court A","when":"Not before Sun 11:30 PM ET","round":"Qualifying final","cutoff":"2026-12-14T04:30:00+00:00"},{"section":"nonthaburi","left":"Florent Bax","right":"Thijs Boogaard","support":[64,40],"p_left":0.4016581054849336,"court":"Court A","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T04:30:00+00:00"},{"section":"nonthaburi","left":"Markus Malaszszak","right":"Marat Sharipov","support":[35,47],"p_left":0.02788504273635839,"court":"Court A","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T04:30:00+00:00"},{"section":"nonthaburi","left":"Pierre Delage","right":"Julien de Cuyper","support":[54,18],"p_left":0.7293046111091984,"court":"Court B","when":"Scheduled Sun 10:00 PM ET","round":"Qualifying final","cutoff":"2026-12-14T03:00:00+00:00"},{"section":"nonthaburi","left":"Parth Aggarwal","right":"S D Prajwal Dev","support":[27,37],"p_left":0.14865106639364803,"court":"Court B","when":"Not before Sun 11:30 PM ET","round":"Qualifying final","cutoff":"2026-12-14T04:30:00+00:00"},{"section":"nonthaburi","left":"James Trotter","right":"Amit Vales","reason":"Could not uniquely match both players to the history","court":"Court B","when":"Follows the previous match","round":"Round of 32"},{"section":"nonthaburi","left":"Karan Singh","right":"Robert Strombachs","support":[58,60],"p_left":0.3151229436808465,"court":"Court B","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T04:30:00+00:00"},{"section":"nonthaburi","left":"Naoya Honda","right":"Josip Simundza","support":[46,28],"p_left":0.76608341407461,"court":"Court 1","when":"Scheduled Sun 11:00 PM ET","round":"Qualifying final","cutoff":"2026-12-14T04:00:00+00:00"},{"section":"nonthaburi","left":"M Rifki Fitriadi","right":"Daniil Sarksian","reason":"Could not uniquely match both players to the history","court":"Court 1","when":"Not before Mon 12:30 AM ET","round":"Qualifying final"}]},{"title":"WTA 125 Limoges","key":"limoges","location":"Limoges, France","surface":"Indoor hard","matches":[{"section":"limoges","left":"Emma Lene","right":"Maria Timofeeva","support":[41,46],"p_left":0.10364243230270806,"court":"Centre court","when":"Follows the opening doubles match (4:00 a.m. ET court start)","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"limoges","left":"Jenny Lim","right":"Lucrezia Stefanini","support":[56,55],"p_left":0.08526300764126338,"court":"Centre court","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"limoges","left":"Joanna Garland","right":"Lucie Nguyen Tan","support":[36,60],"p_left":0.9361916945085151,"court":"Centre court","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"limoges","left":"Mariam Bolkvadze","right":"Liv Boulard","support":[30,38],"p_left":0.9276244988748521,"court":"Centre court","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"limoges","left":"Lisa Pigato","right":"Aneta Laboutkova","support":[56,55],"p_left":0.6738390161471839,"court":"Centre court","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"limoges","left":"Berfu Cengiz","right":"Aneta Kucmova","support":[48,29],"p_left":0.9333310034388592,"court":"Centre court","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00"}]},{"title":"ATP Challenger Guanzate","key":"guanzate","location":"Guanzate, Italy","surface":"Indoor hard","matches":[{"section":"guanzate","left":"Federico Iannaccone","right":"Martin Borisiouk","support":[55,29],"p_left":0.5286914237054017,"court":"Court 5","when":"Scheduled Mon 4:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"guanzate","left":"Leonardo Rossi","right":"Loann Massard","support":[68,38],"p_left":0.40587108131980254,"court":"Court 5","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"guanzate","left":"Yanaki Milev","right":"Giulio Perego","support":[54,52],"p_left":0.7488384232820529,"court":"Court 5","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"guanzate","left":"Federico Arnaboldi","right":"Benjamin Willwerth","support":[56,40],"p_left":0.5324084665926171,"court":"Court 5","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"guanzate","left":"Leonid Sheyngezikht","right":"Giorgio Tabacco","support":[39,59],"p_left":0.1002734669283752,"court":"Court 5","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"guanzate","left":"Robin Catry","right":"Alec Deckers","support":[47,43],"p_left":0.7842377354420232,"court":"Court 6","when":"Scheduled Mon 4:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"guanzate","left":"Theo Papamalamis","right":"Kai Wehnelt","support":[40,44],"p_left":0.20829115056881675,"court":"Court 6","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"guanzate","left":"Oliver Bonding","right":"Andrea Colombo","support":[35,55],"p_left":0.6819649443924131,"court":"Court 6","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"guanzate","left":"Matisse Bobichon","right":"Millen Hurrion","support":[40,54],"p_left":0.8027494127238003,"court":"Court 6","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00"},{"section":"guanzate","left":"Svyatoslav Gulin","right":"Fausto Tabacco","support":[63,62],"p_left":0.6734354571782115,"court":"Court 6","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00"}]},{"title":"ITF (W)","key":"itf-w","location":"W15 Antalya 11, Türkiye","surface":"Clay","matches":[{"section":"itf-w","left":"Maria Sara Popa","right":"Marianne Argyrokastriti","reason":"Official schedule not independently verified","court":"Singles final","when":"Start time not officially verified","round":"Singles final"}]},{"title":"ITF (M)","key":"itf-m","location":"M15 Antalya 11, Türkiye","surface":"Clay","matches":[{"section":"itf-m","left":"Alessandro Spadola","right":"Manuel Mazza","reason":"Official schedule not independently verified","court":"Singles final","when":"Start time not officially verified","round":"Singles final"}]},{"title":"ATP Challenger Blumenau","key":"blumenau","location":"Blumenau, Brazil","surface":"Clay","matches":[{"section":"blumenau","left":"Joao Vitor Goncalves Ceolin","right":"Tsz Fu Wong","support":[45,27],"p_left":0.7755801483262473,"court":"Quadra 1","when":"Scheduled Mon 9:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T14:00:00+00:00"},{"section":"blumenau","left":"Francisco Fontes D’Amorim","right":"Vitor Costa Gonçalves","support":[10,13],"p_left":0.5186686982840025,"court":"Quadra 1","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T14:00:00+00:00"},{"section":"blumenau","left":"Victor Pagotto","right":"Nicolas Kicker","reason":"Could not uniquely match both players to the history","court":"Quadra 1","when":"Not before Mon 12:00 PM ET","round":"Round of 32"},{"section":"blumenau","left":"Pedro Boscardin Dias","right":"Rafael Tosetto","support":[51,50],"p_left":0.8578986200413261,"court":"Quadra 1","when":"Not before 4:30 p.m. ET, after the preceding doubles","round":"Round of 32","cutoff":"2026-12-14T21:30:00+00:00"},{"section":"blumenau","left":"Enzo Camargo Lima","right":"Bruno Malacarne","support":[42,12],"p_left":0.8290808445696661,"court":"Quadra 2","when":"Scheduled Mon 9:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T14:00:00+00:00"},{"section":"blumenau","left":"Lawrence Bataljin","right":"Mateus Goncalves dos Santos","reason":"Could not uniquely match both players to the history","court":"Quadra 2","when":"Follows the previous match","round":"Qualifying final"},{"section":"blumenau","left":"Vladyslav Orlov","right":"Fermin Tenti","support":[57,48],"p_left":0.6970623929652564,"court":"Quadra 2","when":"Not before Mon 12:00 PM ET","round":"Round of 32","cutoff":"2026-12-14T17:00:00+00:00"},{"section":"blumenau","left":"Joaquin Aguilar Cardozo","right":"Lorenzo Joaquin Rodriguez","support":[54,53],"p_left":0.8505848818152691,"court":"Quadra 2","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T17:00:00+00:00"},{"section":"blumenau","left":"Tomas Martinez","right":"Enrique Bogo","support":[43,19],"p_left":0.8568622848889431,"court":"Quadra 3","when":"Scheduled Mon 9:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T14:00:00+00:00"},{"section":"blumenau","left":"Gabriel Schenekenberg","right":"Ignacio Carou","reason":"Too little recent match history to rate both players","court":"Quadra 3","when":"Follows the previous match","round":"Qualifying final"}]},{"title":"ATP Challenger La Paz 2","key":"la-paz","location":"La Paz, Bolivia","surface":"Clay","matches":[{"section":"la-paz","left":"Valentin Basel","right":"Nicolas Hollender","support":[33,21],"p_left":0.854232926296209,"court":"Cancha Central","when":"Scheduled Mon 10:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T15:00:00+00:00"},{"section":"la-paz","left":"Federico Zeballos","right":"Franco Arancibia","reason":"Could not uniquely match both players to the history","court":"Cancha Central","when":"Follows the previous match","round":"Qualifying final"},{"section":"la-paz","left":"Stefan Cooper","right":"Santiago Lora","support":[25,8],"p_left":0.44313049934290205,"court":"Cancha Central","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T15:00:00+00:00"},{"section":"la-paz","left":"Andrey Chepelev","right":"Agustin Eduardo Cuellar Lorberg","support":[96,26],"p_left":0.8255974083827063,"court":"Cancha Central","when":"Not before Mon 3:00 PM ET","round":"Round of 32","cutoff":"2026-12-14T20:00:00+00:00"},{"section":"la-paz","left":"Felipe de Dios","right":"Brandon Perez","support":[46,17],"p_left":0.5114893221451158,"court":"Cancha 1","when":"Scheduled Mon 10:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T15:00:00+00:00"},{"section":"la-paz","left":"Victor Bini","right":"Manuel Mouilleron Salvo","support":[43,43],"p_left":0.6185295722905992,"court":"Cancha 1","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T15:00:00+00:00"},{"section":"la-paz","left":"Juan Pablo Ficovich","right":"Juan Sebastian Gomez","support":[38,21],"p_left":0.7550315266388454,"court":"Cancha 1","when":"Not before Mon 1:00 PM ET","round":"Round of 32","cutoff":"2026-12-14T18:00:00+00:00"},{"section":"la-paz","left":"Bruno Fernandez","right":"Tomas Farjat","support":[46,19],"p_left":0.7571721356703734,"court":"Cancha 1","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T18:00:00+00:00"},{"section":"la-paz","left":"Sergio Luis Hernandez Ramirez","right":"Lorenzo Sverzut Corsini","support":[19,23],"p_left":0.9095412352447979,"court":"Cancha 2","when":"Scheduled Mon 10:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T15:00:00+00:00"},{"section":"la-paz","left":"Samuel Heredia","right":"Preston Brown","support":[50,33],"p_left":0.865819509918984,"court":"Cancha 2","when":"Not before Mon 1:00 PM ET","round":"Round of 32","cutoff":"2026-12-14T18:00:00+00:00"}]}];
  const scoreNorm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const pilotCats=tour=>datedPilot.filter(s=>tour==='ATP'?['nonthaburi','guanzate','blumenau','la-paz'].includes(s.key):s.key==='limoges');
  const ratingLine=x=>{
    if(!Number.isFinite(x?.p_left))return 'Unrated · '+(x?.reason||'No saved pregame rating');
    const a=Math.round(x.p_left*100);
    return 'Frozen pregame rating · '+x.left+' '+a+'% · '+x.right+' '+(100-a)+'%';
  };
  function scoreMatch(cat,x,tour,m){
    const names=m?.names?.map(scoreNorm)||[], sides=[scoreNorm(x.left),scoreNorm(x.right)];
    const ts=Date.parse(m?.date),cutoff=Date.parse(x.cutoff), title=scoreNorm(m?.tournament);
    if(m?.tour!==tour||m?.source!=='ESPN'||m?.doubles!==false||names.length!==2||
       !sides[0]||!sides[1]||sides[0]===sides[1]||!sides.every(s=>names.includes(s))||
       !Number.isFinite(ts)||!Number.isFinite(cutoff)||ts<cutoff-12*3600000||ts>cutoff+18*3600000)return false;
    // The numeric edition in a tournament name isn't reliably present in the feed.
    // Require an exact player pair, a bounded date, and a separately mapped tournament.
    const tag={nonthaburi:'nonthaburi',guanzate:'guanzate',blumenau:'blumenau','la-paz':'lapaz',limoges:'limoges'}[cat.key];
    return !!tag&&title.includes(tag);
  }
  function scoreLine(m,left,right,delayed=false){
    if(!m||!['in','post'].includes(m.state))return '';
    const match=m.card?.competitions?.[0], people=match?.competitors||[];
    const pick=name=>people.filter(c=>scoreNorm(c.team?.displayName||c.athlete?.displayName)===scoreNorm(name));
    const l=pick(left),r=pick(right);
    if(l.length!==1||r.length!==1)return '';
    const a=l[0].linescores,b=r[0].linescores;
    const status=match?.status?.type;
    let state=m.state==='in'?(delayed?'Last reported':'Live'):(status?.completed===false?'Ended':'Final');
    if(m.state==='post'&&/retir|walkover|cancel|abandon|default/i.test(status?.description||''))state=status.description;
    const pairs=[];
    for(let i=0;i<Math.min(a?.length||0,b?.length||0,5);i++){
      const x=a[i]?.value,y=b[i]?.value;
      if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>99||y>99)return '';
      pairs.push(x+'–'+y);
    }
    return pairs.length?state+' · '+pairs.join(', ')+' · ESPN':state+' · Set score unavailable · ESPN';
  }
  function showDatedPilot(outer,tour,signal) {
    const cats=pilotCats(tour);
    const box=el('section');box.className='pp43-pilot';box.style.cssText='margin:0 0 16px;padding:14px;border:1px solid #345341;border-radius:12px';
    const title=el('h2','Tennis matchup cards · Dec 14 schedule');title.style.fontWeight='700';
    const caption=el('p','Pregame model estimates, not sportsbook odds. Bangkok’s Sunday-night ET matches are listed under Monday local time.');
    if(tour==='WTA')caption.textContent='Pregame model estimates, not sportsbook odds. Match history through Dec 8.';
    caption.style.cssText='font-size:12px;color:#aebbb3;margin:4px 0 8px';
    const jump=el('a','All seven tournament schedules ↗');jump.href='/tennis-schedule.html#'+cats[0].key;jump.style.cssText='color:#a2efbf;display:inline-block;margin-bottom:8px';
    const tabs=el('div');tabs.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px';
    const content=el('div');content.style.cssText='display:grid;gap:7px;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr))';
    box.append(title,caption,jump,tabs,content);
    let scores=[], delayed=false, failed=false, ready=false;
    const slots=[];
    function updateScores(){
      for(const [node,cat,x] of slots){
        const rows=scores.filter(m=>scoreMatch(cat,x,tour,m));
        const score=rows.length===1?scoreLine(rows[0],x.left,x.right,delayed):'';
        node.textContent=score||(ready&&(failed||rows.length!==1)?'Score unavailable':'');
        node.hidden=!node.textContent;
      }
    }
    function draw(cat){
      slots.length=0;content.replaceChildren();
      tabs.childNodes.forEach(n=>{const on=n.dataset.key===cat.key;n.setAttribute('aria-pressed',on?'true':'false');n.style.borderColor=on?'#a2efbf':'';});
      for(const x of cat.matches){
        const card=el('article');card.style.cssText='margin:0;padding:9px 10px;background:#17231b;border:1px solid #3c5042;border-radius:8px';
        const name=el('strong',x.left+' vs '+x.right);name.style.fontSize='14px';
        const detail=el('p',x.round+' · '+x.court+' · '+x.when);detail.style.cssText='color:#bbc7bf;font-size:12px';
        const rating=el('p');rating.style.cssText='color:#a2efbf;font-size:13px;margin-top:4px';
        rating.textContent=ratingLine(x);
        const score=el('p');score.style.cssText='color:#d6e5dc;font-size:12px;margin:4px 0 0';score.hidden=true;
        slots.push([score,cat,x]);card.append(name,detail,score,rating);content.append(card);
      }
      updateScores();
    }
    for(const cat of cats){
      const b=el('button',cat.title.replace('ATP Challenger ','').replace('WTA 125 ',''));b.type='button';b.dataset.key=cat.key;b.className='v29-btn';
      b.onclick=()=>draw(cat);tabs.append(b);
    }
    draw(cats[0]);outer.append(box);
    // The existing shared scoreboard is score-only. No sportsbook refresh or odds read.
    let running=false;
    async function checkScores(){
      if(running||signal.aborted||document.hidden||typeof ppLiveScorePacket!=='function')return;
      running=true;
      try{
        const report=await ppLiveScorePacket('tennis/'+tour.toLowerCase(),'20261214',signal);
        if(signal.aborted)return;
        delayed=report.stale===true||Date.now()-report.fetchedAt>120000;
        scores=PP54.scoreboard(report.payload,tour).matches;
        failed=false;
      }catch{scores=[];failed=true;}
      finally{running=false;}
      if(!signal.aborted){ready=true;updateScores();}
    }
    void checkScores();
    const poll=setInterval(checkScores,60000);
    signal.addEventListener('abort',()=>clearInterval(poll),{once:true});
  }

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
    const outer=panel;
    outer.replaceChildren();
    const displayedPilot=mode==='games'&&PP107.get()!=='live'&&Date.now()<Date.parse('2026-12-15T05:00:00Z');
    if(displayedPilot)showDatedPilot(outer,tour,signal);
    panel=el('div');
    outer.append(panel);
    pp31FeedStatus(panel,tour+' Tennis','Loading upcoming matches…');
    try {
      const filter=PP107.get();const {matches:upcoming,tournaments,partial}=filter==='live'?{matches:[],tournaments:[],partial:false}:await PP58.upcoming(tour);const live=filter==='upcoming'?[]:await PP58.publicSchedule(tour).then(x=>x.matches.filter(m=>PP107.status(m)==='live')).catch(()=>[]);const matches=[...live,...upcoming.filter(m=>PP107.accepts(m,filter))];
      if(signal.aborted)return;
      panel.replaceChildren(el('h2',tour+' Tennis'));
      if(!matches.length){
        empty(panel,displayedPilot?'No additional named matchups from the regular feed.':displayedPilot?'No additional named matchups from the regular feed.':partial?'Match coverage is temporarily incomplete.':'No upcoming matches with named players in the schedule.',tournaments);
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
        if(PP107.status(m)==='live'){
          result.replaceChildren(el('p',scoreLine(m,m.names[0],m.names[1],true)||'Live match · Set score unavailable'));
          const candidates=pilotCats(tour).flatMap(cat=>cat.matches.filter(x=>scoreMatch(cat,x,tour,m)));
          if(candidates.length===1)result.append(el('p',ratingLine(candidates[0])));
          pp31Scores(result,tour);return;
        }result.replaceChildren(el('p','Checking cached sportsbook lines…'));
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

