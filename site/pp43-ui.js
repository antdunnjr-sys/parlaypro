/* Tennis board. Tournament listings, verified quotes and ratings update independently. */
(() => {
  const switchPage = switchTab;
  const el = (tag,text) => Object.assign(document.createElement(tag),text ? {textContent:text} : {});
  const datedPilot=[{"title":"ATP Challenger Nonthaburi 4","key":"nonthaburi","location":"Nonthaburi, Thailand","surface":"Hard","matches":[{"section":"nonthaburi","left":"Tai Sach","right":"Seongchan Hong","support":[52,15],"p_left":0.16791940743899048,"court":"Court A","when":"Scheduled Sun 10:00 PM ET","round":"Qualifying final","cutoff":"2026-12-14T03:00:00+00:00","p_surface_review":0.15569096445098238},{"section":"nonthaburi","left":"Jesse Delaney","right":"Kunanan Pantaratorn","support":[41,6],"p_left":0.9503379619130169,"court":"Court A","when":"Not before Sun 11:30 PM ET","round":"Qualifying final","cutoff":"2026-12-14T04:30:00+00:00","p_surface_review":0.9501729058493709},{"section":"nonthaburi","left":"Florent Bax","right":"Thijs Boogaard","support":[64,40],"p_left":0.4016581054849336,"court":"Court A","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T04:30:00+00:00","p_surface_review":0.39929080001915357},{"section":"nonthaburi","left":"Markus Malaszszak","right":"Marat Sharipov","support":[35,47],"p_left":0.02788504273635839,"court":"Court A","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T04:30:00+00:00","p_surface_review":0.02614743397517738},{"section":"nonthaburi","left":"Pierre Delage","right":"Julien de Cuyper","support":[54,18],"p_left":0.7293046111091984,"court":"Court B","when":"Scheduled Sun 10:00 PM ET","round":"Qualifying final","cutoff":"2026-12-14T03:00:00+00:00","surface_unavailable":"Fewer than five prior scored matches on this surface for one or both players"},{"section":"nonthaburi","left":"Parth Aggarwal","right":"S D Prajwal Dev","support":[27,37],"p_left":0.14865106639364803,"court":"Court B","when":"Not before Sun 11:30 PM ET","round":"Qualifying final","cutoff":"2026-12-14T04:30:00+00:00","p_surface_review":0.13975202580911103},{"section":"nonthaburi","left":"James Trotter","right":"Amit Vales","reason":"Could not uniquely match both players to the history","court":"Court B","when":"Follows the previous match","round":"Round of 32"},{"section":"nonthaburi","left":"Karan Singh","right":"Robert Strombachs","support":[58,60],"p_left":0.3151229436808465,"court":"Court B","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T04:30:00+00:00","p_surface_review":0.31550922239954154},{"section":"nonthaburi","left":"Naoya Honda","right":"Josip Simundza","support":[46,28],"p_left":0.76608341407461,"court":"Court 1","when":"Scheduled Sun 11:00 PM ET","round":"Qualifying final","cutoff":"2026-12-14T04:00:00+00:00","p_surface_review":0.7580244262587957},{"section":"nonthaburi","left":"M Rifki Fitriadi","right":"Daniil Sarksian","reason":"Could not uniquely match both players to the history","court":"Court 1","when":"Not before Mon 12:30 AM ET","round":"Qualifying final"}]},{"title":"WTA 125 Limoges","key":"limoges","location":"Limoges, France","surface":"Indoor hard","matches":[{"section":"limoges","left":"Emma Lene","right":"Maria Timofeeva","support":[41,46],"p_left":0.10364243230270806,"court":"Centre court","when":"Follows the opening doubles match (4:00 a.m. ET court start)","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00","surface_unavailable":"Fewer than five prior scored matches on this surface for one or both players"},{"section":"limoges","left":"Jenny Lim","right":"Lucrezia Stefanini","support":[56,55],"p_left":0.08526300764126338,"court":"Centre court","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00","p_surface_review":0.08208981832669048},{"section":"limoges","left":"Joanna Garland","right":"Lucie Nguyen Tan","support":[36,60],"p_left":0.9361916945085151,"court":"Centre court","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00","surface_unavailable":"Fewer than five prior scored matches on this surface for one or both players"},{"section":"limoges","left":"Mariam Bolkvadze","right":"Liv Boulard","support":[30,38],"p_left":0.9276244988748521,"court":"Centre court","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00","p_surface_review":0.9249152672777258},{"section":"limoges","left":"Lisa Pigato","right":"Aneta Laboutkova","support":[56,55],"p_left":0.6738390161471839,"court":"Centre court","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00","p_surface_review":0.6331783934873307},{"section":"limoges","left":"Berfu Cengiz","right":"Aneta Kucmova","support":[48,29],"p_left":0.9333310034388592,"court":"Centre court","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00","p_surface_review":0.9285152245882371}]},{"title":"ATP Challenger Guanzate","key":"guanzate","location":"Guanzate, Italy","surface":"Indoor hard","matches":[{"section":"guanzate","left":"Federico Iannaccone","right":"Martin Borisiouk","support":[55,29],"p_left":0.5286914237054017,"court":"Court 5","when":"Scheduled Mon 4:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00","surface_unavailable":"Fewer than five prior scored matches on this surface for one or both players"},{"section":"guanzate","left":"Leonardo Rossi","right":"Loann Massard","support":[68,38],"p_left":0.40587108131980254,"court":"Court 5","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00","p_surface_review":0.4191630003014043},{"section":"guanzate","left":"Yanaki Milev","right":"Giulio Perego","support":[54,52],"p_left":0.7488384232820529,"court":"Court 5","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00","surface_unavailable":"Fewer than five prior scored matches on this surface for one or both players"},{"section":"guanzate","left":"Federico Arnaboldi","right":"Benjamin Willwerth","support":[56,40],"p_left":0.5324084665926171,"court":"Court 5","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00","p_surface_review":0.548737646126245},{"section":"guanzate","left":"Leonid Sheyngezikht","right":"Giorgio Tabacco","support":[39,59],"p_left":0.1002734669283752,"court":"Court 5","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00","surface_unavailable":"Fewer than five prior scored matches on this surface for one or both players"},{"section":"guanzate","left":"Robin Catry","right":"Alec Deckers","support":[47,43],"p_left":0.7842377354420232,"court":"Court 6","when":"Scheduled Mon 4:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00","p_surface_review":0.7971008947046687},{"section":"guanzate","left":"Theo Papamalamis","right":"Kai Wehnelt","support":[40,44],"p_left":0.20829115056881675,"court":"Court 6","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00","p_surface_review":0.2127226189749879},{"section":"guanzate","left":"Oliver Bonding","right":"Andrea Colombo","support":[35,55],"p_left":0.6819649443924131,"court":"Court 6","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T09:00:00+00:00","surface_unavailable":"Fewer than five prior scored matches on this surface for one or both players"},{"section":"guanzate","left":"Matisse Bobichon","right":"Millen Hurrion","support":[40,54],"p_left":0.8027494127238003,"court":"Court 6","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00","p_surface_review":0.8083181377057981},{"section":"guanzate","left":"Svyatoslav Gulin","right":"Fausto Tabacco","support":[63,62],"p_left":0.6734354571782115,"court":"Court 6","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T09:00:00+00:00","surface_unavailable":"Fewer than five prior scored matches on this surface for one or both players"}]},{"title":"ITF (W)","key":"itf-w","location":"W15 Antalya 11, Türkiye","surface":"Clay","matches":[{"section":"itf-w","left":"Maria Sara Popa","right":"Marianne Argyrokastriti","reason":"Official schedule not independently verified","court":"Singles final","when":"Start time not officially verified","round":"Singles final"}]},{"title":"ITF (M)","key":"itf-m","location":"M15 Antalya 11, Türkiye","surface":"Clay","matches":[{"section":"itf-m","left":"Alessandro Spadola","right":"Manuel Mazza","reason":"Official schedule not independently verified","court":"Singles final","when":"Start time not officially verified","round":"Singles final"}]},{"title":"ATP Challenger Blumenau","key":"blumenau","location":"Blumenau, Brazil","surface":"Clay","matches":[{"section":"blumenau","left":"Joao Vitor Goncalves Ceolin","right":"Tsz Fu Wong","support":[45,27],"p_left":0.7755801483262473,"court":"Quadra 1","when":"Scheduled Mon 9:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T14:00:00+00:00","p_surface_review":0.791146587414828},{"section":"blumenau","left":"Francisco Fontes D’Amorim","right":"Vitor Costa Gonçalves","support":[10,13],"p_left":0.5186686982840025,"court":"Quadra 1","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T14:00:00+00:00","p_surface_review":0.536694508265242},{"section":"blumenau","left":"Victor Pagotto","right":"Nicolas Kicker","reason":"Could not uniquely match both players to the history","court":"Quadra 1","when":"Not before Mon 12:00 PM ET","round":"Round of 32"},{"section":"blumenau","left":"Pedro Boscardin Dias","right":"Rafael Tosetto","support":[51,50],"p_left":0.8578986200413261,"court":"Quadra 1","when":"Not before 4:30 p.m. ET, after the preceding doubles","round":"Round of 32","cutoff":"2026-12-14T21:30:00+00:00","p_surface":0.8569607219299121},{"section":"blumenau","left":"Enzo Camargo Lima","right":"Bruno Malacarne","support":[42,12],"p_left":0.8290808445696661,"court":"Quadra 2","when":"Scheduled Mon 9:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T14:00:00+00:00","p_surface_review":0.8262030873946256},{"section":"blumenau","left":"Lawrence Bataljin","right":"Mateus Goncalves dos Santos","reason":"Could not uniquely match both players to the history","court":"Quadra 2","when":"Follows the previous match","round":"Qualifying final"},{"section":"blumenau","left":"Vladyslav Orlov","right":"Fermin Tenti","support":[57,48],"p_left":0.6970623929652564,"court":"Quadra 2","when":"Not before Mon 12:00 PM ET","round":"Round of 32","cutoff":"2026-12-14T17:00:00+00:00","p_surface_review":0.7122853370715332},{"section":"blumenau","left":"Joaquin Aguilar Cardozo","right":"Lorenzo Joaquin Rodriguez","support":[54,53],"p_left":0.8505848818152691,"court":"Quadra 2","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T17:00:00+00:00","p_surface_review":0.8568767370786129},{"section":"blumenau","left":"Tomas Martinez","right":"Enrique Bogo","support":[43,19],"p_left":0.8568622848889431,"court":"Quadra 3","when":"Scheduled Mon 9:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T14:00:00+00:00","p_surface_review":0.8549030748789526},{"section":"blumenau","left":"Gabriel Schenekenberg","right":"Ignacio Carou","reason":"Too little recent match history to rate both players","court":"Quadra 3","when":"Follows the previous match","round":"Qualifying final"}]},{"title":"ATP Challenger La Paz 2","key":"la-paz","location":"La Paz, Bolivia","surface":"Clay","matches":[{"section":"la-paz","left":"Valentin Basel","right":"Nicolas Hollender","support":[33,21],"p_left":0.854232926296209,"court":"Cancha Central","when":"Scheduled Mon 10:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T15:00:00+00:00","p_surface_review":0.854495186792113},{"section":"la-paz","left":"Federico Zeballos","right":"Franco Arancibia","reason":"Could not uniquely match both players to the history","court":"Cancha Central","when":"Follows the previous match","round":"Qualifying final"},{"section":"la-paz","left":"Stefan Cooper","right":"Santiago Lora","support":[25,8],"p_left":0.44313049934290205,"court":"Cancha Central","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T15:00:00+00:00","surface_unavailable":"Fewer than five prior scored matches on this surface for one or both players"},{"section":"la-paz","left":"Andrey Chepelev","right":"Agustin Eduardo Cuellar Lorberg","support":[96,26],"p_left":0.8255974083827063,"court":"Cancha Central","when":"Not before Mon 3:00 PM ET","round":"Round of 32","cutoff":"2026-12-14T20:00:00+00:00","p_surface":0.820741765111886},{"section":"la-paz","left":"Felipe de Dios","right":"Brandon Perez","support":[46,17],"p_left":0.5114893221451158,"court":"Cancha 1","when":"Scheduled Mon 10:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T15:00:00+00:00","p_surface_review":0.4936845263889542},{"section":"la-paz","left":"Victor Bini","right":"Manuel Mouilleron Salvo","support":[43,43],"p_left":0.6185295722905992,"court":"Cancha 1","when":"Follows the previous match","round":"Qualifying final","cutoff":"2026-12-14T15:00:00+00:00","p_surface_review":0.6211227776979522},{"section":"la-paz","left":"Juan Pablo Ficovich","right":"Juan Sebastian Gomez","support":[38,21],"p_left":0.7550315266388454,"court":"Cancha 1","when":"Not before Mon 1:00 PM ET","round":"Round of 32","cutoff":"2026-12-14T18:00:00+00:00","p_surface":0.7480340195834942},{"section":"la-paz","left":"Bruno Fernandez","right":"Tomas Farjat","support":[46,19],"p_left":0.7571721356703734,"court":"Cancha 1","when":"Follows the previous match","round":"Round of 32","cutoff":"2026-12-14T18:00:00+00:00","p_surface_review":0.7558256584604003},{"section":"la-paz","left":"Sergio Luis Hernandez Ramirez","right":"Lorenzo Sverzut Corsini","support":[19,23],"p_left":0.9095412352447979,"court":"Cancha 2","when":"Scheduled Mon 10:00 AM ET","round":"Qualifying final","cutoff":"2026-12-14T15:00:00+00:00","p_surface_review":0.9168857162580737},{"section":"la-paz","left":"Samuel Heredia","right":"Preston Brown","support":[50,33],"p_left":0.865819509918984,"court":"Cancha 2","when":"Not before Mon 1:00 PM ET","round":"Round of 32","cutoff":"2026-12-14T18:00:00+00:00","p_surface":0.8667912991786885}]}];
  const profiles={"nonthaburi|Tai Sach":{"wins":32,"matches":65},"nonthaburi|Seongchan Hong":{"wins":8,"matches":14},"nonthaburi|Jesse Delaney":{"wins":14,"matches":35,"style":{"matches":3,"serve":0.5601851851851852,"ret":0.42452830188679247,"first":0.6535433070866141,"second":0.42696629213483145,"aces":0.05555555555555555}},"nonthaburi|Kunanan Pantaratorn":{"wins":2,"matches":6},"nonthaburi|Florent Bax":{"wins":25,"matches":41},"nonthaburi|Thijs Boogaard":{"wins":14,"matches":24},"nonthaburi|Markus Malaszszak":{"wins":13,"matches":27},"nonthaburi|Marat Sharipov":{"wins":28,"matches":36},"nonthaburi|Pierre Delage":{"wins":1,"matches":2},"nonthaburi|Julien de Cuyper":{"wins":8,"matches":14},"nonthaburi|Parth Aggarwal":{"wins":8,"matches":22},"nonthaburi|S D Prajwal Dev":{"wins":16,"matches":31,"style":{"matches":3,"serve":0.5450819672131147,"ret":0.43457943925233644,"first":0.573170731707317,"second":0.4875,"aces":0.00819672131147541}},"nonthaburi|James Trotter":{},"nonthaburi|Amit Vales":{"wins":34,"matches":52,"style":{"matches":2,"serve":0.562962962962963,"ret":0.430379746835443,"first":0.6818181818181818,"second":0.4492753623188406,"aces":0.037037037037037035}},"nonthaburi|Karan Singh":{"wins":43,"matches":65},"nonthaburi|Robert Strombachs":{"wins":38,"matches":53},"nonthaburi|Naoya Honda":{"wins":24,"matches":46,"style":{"matches":2,"serve":0.7263157894736842,"ret":0.49193548387096775,"first":0.7818181818181819,"second":0.65,"aces":0.09473684210526316}},"nonthaburi|Josip Simundza":{"wins":13,"matches":17},"nonthaburi|M Rifki Fitriadi":{},"nonthaburi|Daniil Sarksian":{"wins":12,"matches":27},"limoges|Emma Lene":{"wins":5,"matches":6},"limoges|Maria Timofeeva":{"wins":0,"matches":0},"limoges|Jenny Lim":{"wins":4,"matches":8},"limoges|Lucrezia Stefanini":{"wins":5,"matches":10},"limoges|Joanna Garland":{"wins":3,"matches":4},"limoges|Lucie Nguyen Tan":{"wins":5,"matches":10},"limoges|Mariam Bolkvadze":{"wins":8,"matches":14},"limoges|Liv Boulard":{"wins":4,"matches":11},"limoges|Lisa Pigato":{"wins":3,"matches":7},"limoges|Aneta Laboutkova":{"wins":17,"matches":25},"limoges|Berfu Cengiz":{"wins":2,"matches":5},"limoges|Aneta Kucmova":{"wins":4,"matches":8},"guanzate|Federico Iannaccone":{"wins":3,"matches":5},"guanzate|Martin Borisiouk":{"wins":0,"matches":2},"guanzate|Leonardo Rossi":{"wins":15,"matches":22},"guanzate|Loann Massard":{"wins":13,"matches":28},"guanzate|Yanaki Milev":{"wins":0,"matches":1},"guanzate|Giulio Perego":{"wins":0,"matches":1},"guanzate|Federico Arnaboldi":{"wins":5,"matches":12},"guanzate|Benjamin Willwerth":{"wins":2,"matches":6},"guanzate|Leonid Sheyngezikht":{"wins":0,"matches":1},"guanzate|Giorgio Tabacco":{"wins":0,"matches":0},"guanzate|Robin Catry":{"wins":16,"matches":28},"guanzate|Alec Deckers":{"wins":10,"matches":17},"guanzate|Theo Papamalamis":{"wins":6,"matches":8},"guanzate|Kai Wehnelt":{"wins":4,"matches":8},"guanzate|Oliver Bonding":{"wins":0,"matches":1},"guanzate|Andrea Colombo":{"wins":2,"matches":5},"guanzate|Matisse Bobichon":{"wins":10,"matches":20},"guanzate|Millen Hurrion":{"wins":4,"matches":9},"guanzate|Svyatoslav Gulin":{"wins":7,"matches":11},"guanzate|Fausto Tabacco":{"wins":1,"matches":2},"itf-w|Maria Sara Popa":{},"itf-w|Marianne Argyrokastriti":{},"itf-m|Alessandro Spadola":{"wins":16,"matches":29},"itf-m|Manuel Mazza":{"wins":24,"matches":42},"blumenau|Joao Vitor Goncalves Ceolin":{"wins":21,"matches":38},"blumenau|Tsz Fu Wong":{"wins":2,"matches":10},"blumenau|Francisco Fontes D’Amorim":{"wins":5,"matches":10},"blumenau|Vitor Costa Gonçalves":{"wins":4,"matches":12},"blumenau|Victor Pagotto":{},"blumenau|Nicolas Kicker":{"wins":23,"matches":45},"blumenau|Pedro Boscardin Dias":{"wins":26,"matches":57},"blumenau|Rafael Tosetto":{"wins":23,"matches":46},"blumenau|Enzo Camargo Lima":{"wins":18,"matches":42},"blumenau|Bruno Malacarne":{"wins":2,"matches":8},"blumenau|Lawrence Bataljin":{"wins":9,"matches":28},"blumenau|Mateus Goncalves dos Santos":{},"blumenau|Vladyslav Orlov":{"wins":33,"matches":46},"blumenau|Fermin Tenti":{"wins":27,"matches":54},"blumenau|Joaquin Aguilar Cardozo":{"wins":48,"matches":60,"style":{"matches":2,"serve":0.5813953488372093,"ret":0.3605442176870748,"first":0.59375,"second":0.5454545454545454,"aces":0.005813953488372093}},"blumenau|Lorenzo Joaquin Rodriguez":{"wins":35,"matches":61},"blumenau|Tomas Martinez":{"wins":24,"matches":47},"blumenau|Enrique Bogo":{"wins":7,"matches":18},"blumenau|Gabriel Schenekenberg":{"wins":16,"matches":42,"style":{"matches":2,"serve":0.6338028169014085,"ret":0.3426573426573427,"first":0.6170212765957447,"second":0.6666666666666666,"aces":0.035211267605633804}},"blumenau|Ignacio Carou":{"wins":1,"matches":3},"la-paz|Valentin Basel":{"wins":16,"matches":39},"la-paz|Nicolas Hollender":{"wins":8,"matches":20},"la-paz|Federico Zeballos":{"wins":4,"matches":17},"la-paz|Franco Arancibia":{},"la-paz|Stefan Cooper":{"wins":2,"matches":6},"la-paz|Santiago Lora":{"wins":3,"matches":8},"la-paz|Andrey Chepelev":{"wins":64,"matches":101},"la-paz|Agustin Eduardo Cuellar Lorberg":{"wins":12,"matches":19},"la-paz|Felipe de Dios":{"wins":26,"matches":52},"la-paz|Brandon Perez":{"wins":6,"matches":12},"la-paz|Victor Bini":{"wins":22,"matches":39},"la-paz|Manuel Mouilleron Salvo":{"wins":26,"matches":44},"la-paz|Juan Pablo Ficovich":{"wins":10,"matches":22},"la-paz|Juan Sebastian Gomez":{"wins":10,"matches":22},"la-paz|Bruno Fernandez":{"wins":24,"matches":53},"la-paz|Tomas Farjat":{"wins":12,"matches":25},"la-paz|Sergio Luis Hernandez Ramirez":{"wins":10,"matches":17},"la-paz|Lorenzo Sverzut Corsini":{"wins":4,"matches":15},"la-paz|Samuel Heredia":{"wins":21,"matches":41},"la-paz|Preston Brown":{"wins":5,"matches":15}};
  const scoreNorm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const pilotCats=tour=>datedPilot.filter(s=>tour==='ATP'?['nonthaburi','guanzate','blumenau','la-paz'].includes(s.key):s.key==='limoges');
  const ratingLine=x=>{
    if(!Number.isFinite(x?.p_left))return 'Unrated · '+(x?.reason||'No saved pregame rating');
    const surface=Number.isFinite(x.p_surface);
    const a=Math.round((surface?x.p_surface:x.p_left)*(surface?1000:100))/(surface?10:1);
    const b=surface?(100-a).toFixed(1):100-a;
    return 'Frozen pregame rating'+(surface?' (surface-adjusted)':'')+' · '+x.left+' '+(surface?a.toFixed(1):a)+'% · '+x.right+' '+b+'%';
  };
  function surfaceReviewLine(x){
    if(Number.isFinite(x.p_surface_review)){
      const a=Math.round(x.p_surface_review*1000)/10;
      return 'Surface-adjusted estimate (not the original pick) · '+x.left+' '+a.toFixed(1)+'% · '+x.right+' '+(100-a).toFixed(1)+'%';
    }
    return x.surface_unavailable?'Surface adjustment unavailable · '+x.surface_unavailable:'';
  }
  function scoreMatch(cat,x,tour,m){
    const names=m?.names?.map(scoreNorm)||[], sides=[scoreNorm(x.left),scoreNorm(x.right)];
    const ts=Date.parse(m?.date),cutoff=Date.parse(x.cutoff||({nonthaburi:'2026-12-14T03:00:00Z',guanzate:'2026-12-14T09:00:00Z',blumenau:'2026-12-14T14:00:00Z','la-paz':'2026-12-14T15:00:00Z',limoges:'2026-12-14T09:00:00Z'}[cat.key])), title=scoreNorm(m?.tournament);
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
  function matchupDetails(cat,x,scoreText,signal,trigger){
    document.querySelector('#pp43-matchup-details')?.close();
    const dialog=el('dialog');dialog.id='pp43-matchup-details';
    dialog.setAttribute('aria-labelledby','pp43-matchup-title');
    dialog.style.cssText='color:#f0f5f1;background:var(--pp-panel,#202020);border:1px solid var(--pp-line,#414141);border-radius:14px;margin:auto;padding:16px;width:min(92vw,560px);max-height:85dvh;overflow:auto';
    const close=el('button','Close');close.type='button';close.className='v29-btn';close.style.float='right';close.onclick=()=>dialog.close();
    const title=el('h2',x.left+' vs '+x.right);title.id='pp43-matchup-title';title.style.cssText='font-size:19px;font-weight:700;margin:0 70px 6px 0';
    const context=el('p',[cat.title,cat.surface,x.round,x.when].filter(Boolean).join(' · '));context.style.cssText='font-size:13px;color:#bbc7bf';
    const live=el('p',scoreText||'Waiting for a reported set score');live.setAttribute('aria-live','polite');live.style.cssText='margin:12px 0;color:#f0f5f1;font-weight:700';
    const rating=el('p',ratingLine(x));rating.style.cssText='color:#a2efbf;margin:0 0 12px';
    dialog.append(close,title,context,live,rating);
    if(Number.isFinite(x.p_surface)){
      const old=Math.round(x.p_left*1000)/10;
      dialog.append(el('p','Before surface adjustment: '+x.left+' '+old.toFixed(1)+'% · '+x.right+' '+(100-old).toFixed(1)+'%'));
    }
    const revised=surfaceReviewLine(x);
    if(revised){
      const p=el('p',revised);p.style.cssText='color:#c5dcc9;margin:0 0 10px';
      dialog.append(p);
      if(Number.isFinite(x.p_surface_review))dialog.append(el('p','This recalculation uses pre-match history only. The original pregame rating stays on record; the live score does not change either estimate.'));
    }
    const heading=el('h3','Player comparison');heading.style.fontWeight='700';dialog.append(heading);
    const grid=el('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,165px),1fr));gap:8px;margin:8px 0';
    let hasStyle=false;
    const pct=n=>Math.round(n*100)+'%';
    [x.left,x.right].forEach((name,index)=>{
      const v=Object.hasOwn(profiles,cat.key+'|'+name)?profiles[cat.key+'|'+name]:{};
      const player=el('section');player.style.cssText='padding:10px;border:1px solid var(--pp-line,#414141);border-radius:8px;background:#ffffff08';
      const personal=el('h4',name);personal.style.fontWeight='700';player.append(personal);
      player.append(el('p',v.matches?('12-month record through Dec 8 on '+cat.surface+': '+v.wins+'–'+(v.matches-v.wins)+' W–L'):'Same-surface record unavailable'));
      if(Number.isInteger(x.support?.[index]))player.append(el('p','Recent match history: '+x.support[index]+' matches'));
      if(v.style){
        hasStyle=true;
        const s=v.style;
        player.append(el('p','First-serve points won: '+pct(s.first)),el('p','Second-serve points won: '+pct(s.second)),el('p','Return points won: '+pct(s.ret)),el('p','Aces per service point: '+pct(s.aces)),el('p','Tracked same-surface sample: '+s.matches+' matches'));
      }else player.append(el('p','Verified serve and return sample unavailable'));
      grid.append(player);
    });
    dialog.append(grid);
    const note=el('p','Player stats are pregame context and do not change the saved rating.');note.style.cssText='font-size:12px;color:#bbc7bf';dialog.append(note);
    if(hasStyle){
      const source=el('p','Serve/return data: '); const a=el('a','TennisDataset.com');a.href='https://tennisdataset.com/'; const b=el('a','TennisAPI.dev');b.href='https://tennisapi.dev/';source.append(a,' and ',b,' · CC BY 4.0');source.style.fontSize='12px';dialog.append(source);
    }
    const onAbort=()=>dialog.close();
    signal.addEventListener('abort',onAbort,{once:true});
    dialog.addEventListener('close',()=>{signal.removeEventListener('abort',onAbort);dialog.remove();if(!signal.aborted&&trigger.isConnected)trigger.focus();},{once:true});
    document.body.append(dialog);dialog.showModal();close.focus();
    return {x,dialog,live};
  }
  // TNNS publishes this exact iframe source in its free website-widget builder.
  // This is a third-party scoreboard, not an input to our ratings or results.
  const challengerEmbed='https://tnnslive.com/widgets/scores?style={-accent-:-rgba(202,243,76,1)-,-backgroundColor-:-black-,-color_border-:-rgba(0,0,0,0.04)-,-hide_top_border-:true,-color-:-black-,-color_view_all-:-white-}';
  const challengerPages={
    nonthaburi:['Nonthaburi 4','https://www.tennislive.net/atp-men/nonthaburi-4-challenger-2026/'],
    guanzate:['Guanzate','https://www.tennislive.net/atp-men/guanzate-challenger-2026/'],
    blumenau:['Blumenau','https://www.tennislive.net/atp-men/blumenau-challenger-2026/'],
    'la-paz':['La Paz 2','https://www.tennislive.net/atp-men/la-paz-2-challenger-2026/']
  };
  const itfScorePages=[
    ['ITF M25 Punta Cana','https://www.tennislive.net/atp-men/m25-punta-cana-2026-1/'],
    ['ITF W15 Mogi das Cruzes','https://www.tennislive.net/wta-women/w15-mogi-das-cruzes-2026/'],
    ['ITF W35 Lima','https://www.tennislive.net/wta-women/w35-lima-2026/'],
    ['ITF W50 Punta Cana','https://www.tennislive.net/wta-women/w50-punta-cana-2026-1/']
  ];
  const tennisScoreMemory=new Map();
  const dayFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
  const clockFormatter=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'});
  const calendarDay=date=>dayFormatter.formatToParts(date).filter(p=>p.type!=='literal').map(p=>p.value).join('');
  function statusOf(cat,x,m,ready,stale,now=Date.now()){
    const detail=m?.card?.competitions?.[0]?.status?.type||m?.card?.status?.type||{};
    const words=[detail.name,detail.description,detail.shortDetail,detail.detail].filter(Boolean).join(' ');
    if(m&&/cancel|walk.?over|retir|abandon|default|forfeit/i.test(words))
      return ['completed',/walk.?over/i.test(words)?'Walkover':/retir/i.test(words)?'Retired':/cancel/i.test(words)?'Cancelled':'Ended'];
    if(m&&/postpon|suspend|delay/i.test(words))return ['pending',/postpon/i.test(words)?'Postponed':/suspend/i.test(words)?'Suspended':'Delayed'];
    if(m?.state==='post')return ['completed',detail.completed===false?'Ended':'Final'];
    if(m?.state==='in'){
      if(m.lastSeen&&now-m.lastSeen>900000)return ['pending','Last seen live'];
      return ['live',stale||m.scoreMissing?'Live · delayed':'Live'];
    }
    const at=Date.parse(m?.date||(x.when?.startsWith('Follows')?'':x.cutoff));
    if(Number.isFinite(at)&&at>now)return ['upcoming','Scheduled'];
    return ['pending',ready?'Score unconfirmed':'Checking score'];
  }
  function scoreCells(m,x,s){
    const c=m?.card?.competitions?.[0]?.competitors||[];
    const forName=n=>c.filter(p=>scoreNorm(p.team?.displayName||p.athlete?.displayName||p.displayName)===scoreNorm(n));
    const l=forName(x.left),r=forName(x.right);
    if(s[0]==='upcoming'||!['in','post'].includes(m?.state)||l.length!==1||r.length!==1)return {rows:[[],[]],wins:[false,false]};
    const values=p=>(p.linescores||[]).slice(0,5).map(k=>Number.isInteger(k.value)&&k.value>=0&&k.value<=99?k.value:null);
    const pair=[l[0],r[0]]; const wins=pair.map(p=>p.winner===true);
    return {rows:pair.map(values),wins:s[0]==='completed'&&wins.filter(Boolean).length===1?wins:[false,false]};
  }
  function scoreboardStyle(){
    if(document.getElementById('pp43-score-style'))return;
    const style=el('style');style.id='pp43-score-style';style.textContent=`
    body.pp41-data:has(#pp43-tennis:not([hidden]) .pp43-board) #pp31-nav [data-pp31-field="Game status"]{display:none}
    .pp43-board{--tn-line:var(--pp-line,#303030);--tn-text:#f2f4f6;--tn-muted:#aab1ba;--tn-accent:#a3efc7;color:var(--tn-text)}
    .pp43-board header{display:flex;align-items:start;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 12px;background:none!important;border:0;padding:0;position:static}
    .pp43-board h2{font-size:1.28rem;font-weight:800;line-height:1.25}
    .pp43-board p{margin:0}
    .pp43-board a{color:var(--tn-accent);font-size:.78rem}
    .pp43-board .pp43-meta{color:var(--tn-muted);font-size:.76rem;line-height:1.35}
    .pp43-board .pp43-tools{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:8px 0}
    .pp43-board .pp43-tools>label{display:grid;gap:3px;font-size:.72rem;color:var(--tn-muted)}
    .pp43-board .pp43-tools select{background:var(--pp-panel,#202020);color:var(--tn-text);max-width:100%;border:1px solid var(--tn-line);border-radius:7px;padding:6px 8px;min-height:36px}
    .pp43-board .pp43-filter{min-height:36px;padding:6px 11px;font-weight:650;white-space:nowrap}
    .pp43-board .pp43-filter[aria-pressed=true]{background:#eef4f1;color:#17221c;border-color:#b4e7ca}
    .pp43-board .pp43-coverage{margin:8px 0 14px;padding:11px 12px;border:1px solid var(--tn-line);background:#ffffff05;border-radius:10px}
    .pp43-board .pp43-coverage strong{font-size:.86rem}
    .pp43-board .pp43-coverage iframe{display:block;width:100%;height:186px;border:0;border-radius:8px;margin:8px 0 4px;background:#101010;color-scheme:dark}
    .pp43-board .pp43-coverage-links{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;margin-top:7px}
    .pp43-board .pp43-section{margin:13px 0 16px}
    .pp43-board .pp43-section h3{font-size:.9rem;font-weight:800;margin:0 0 6px}
    .pp43-board .pp43-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:10px}
    .pp43-board .pp43-card{background:var(--pp-panel,#202020);border:1px solid var(--tn-line);border-radius:12px;min-width:0;overflow:hidden}
    .pp43-board .pp43-card[data-state=live]{border-color:#874655}
    .pp43-board .pp43-card>button{all:unset;display:block;box-sizing:border-box;cursor:pointer;width:100%;padding:11px 12px;min-height:44px}
    .pp43-board .pp43-card>button:focus-visible{outline:2px solid var(--tn-accent);outline-offset:-3px;border-radius:12px}
    .pp43-board .pp43-card>button:hover{background:#ffffff09}
    .pp43-board .pp43-cardhead,.pp43-board .pp43-cardfoot{display:flex;justify-content:space-between;align-items:center;gap:7px}
    .pp43-board .pp43-cardhead{margin-bottom:7px}
    .pp43-board .pp43-cardfoot{border-top:1px solid var(--tn-line);margin-top:8px;padding-top:7px;font-size:.71rem;color:var(--tn-muted)}
    .pp43-board .pp43-cardfoot span:last-child{color:var(--tn-accent);white-space:nowrap}
    .pp43-board .pp43-chip{border-radius:6px;background:#ffffff13;color:#dde0e4;letter-spacing:.025em;font-weight:750;padding:3px 7px;font-size:.66rem;white-space:nowrap;text-transform:uppercase}
    .pp43-board [data-state=live] .pp43-chip{background:#8d354257;color:#ffbec8}
    .pp43-board [data-state=completed] .pp43-chip{background:#2b5c465c;color:#b8edcd}
    .pp43-board .pp43-player{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;min-height:27px;font-size:.86rem;font-weight:650}
    .pp43-board .pp43-player span:first-child{overflow-wrap:anywhere}
    .pp43-board .pp43-won{color:var(--tn-accent)}
    .pp43-board .pp43-sets{display:flex;gap:4px;align-items:center;font-variant-numeric:tabular-nums}
    .pp43-board .pp43-sets b{min-width:1.16rem;text-align:center;font-size:.76rem;padding:2px 3px;background:#84848424;border-radius:4px}
    .pp43-board .pp43-sets small{color:var(--tn-muted);min-width:2.1rem;text-align:right;font-size:.65rem;margin-left:2px}
    @media(max-width:600px){.pp43-board .pp43-grid{grid-template-columns:1fr}.pp43-board .pp43-tools{gap:5px}.pp43-board .pp43-filter{font-size:.73rem;padding-inline:7px}.pp43-board .pp43-card>button{padding:10px}}
    `;document.head.append(style);
  }
  function showScoreboard(outer,tour,signal,initial){
    scoreboardStyle();
    const box=el('section');box.className='pp43-board';
    const top=el('header'),intro=el('div');
    intro.append(el('h2','Tennis · Live scores and predictions'));
    const source=el('p','Waiting for scores…');source.className='pp43-meta';source.setAttribute('aria-live','polite');intro.append(source);
    const policy=el('p','Pregame ratings stay visible through the match. Finished cards are under Completed.');policy.className='pp43-meta';intro.append(policy);
    const link=el('a','Tournament schedules ↗');link.href='/tennis-schedule.html';
    top.append(intro,link);
    const statusTools=el('div'),dateTools=el('div');statusTools.className=dateTools.className='pp43-tools';
    statusTools.setAttribute('aria-label','Tennis match status');
    const content=el('div'),fallback=el('aside');
    fallback.className='pp43-coverage';fallback.hidden=true;
    fallback.setAttribute('aria-label','Challenger and ITF scores from external providers');
    const fallbackTitle=el('strong','Challenger and ITF scores');
    const explanation=el('p');explanation.className='pp43-meta';
    const mount=el('div'),external=el('div');external.className='pp43-coverage-links';
    fallback.append(fallbackTitle,explanation,mount,external);
    const liveContent=el('div');
    box.append(top,statusTools,dateTools,liveContent,fallback,content);outer.append(box);
    let frame=null;
    function externalLink(label,url){
      const a=el('a',label+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
    }
    const statusNames={all:'All matches',live:'Live + waiting',upcoming:'Upcoming',completed:'Completed',pending:'Unconfirmed'};
    let selected='all',scope='ALL';
    const buttons=new Map();
    const now=new Date(), today=calendarDay(now), yesterday=calendarDay(new Date(+now-86400000));
    let day=today, tournament='all', dialog=null, focusReturn=null, ticket=0, busy=false;
    const date=el('select');date.setAttribute('aria-label','Score date');
    const comp=el('select');comp.setAttribute('aria-label','Tournament');
    const tourFilter=el('select');tourFilter.setAttribute('aria-label','Score tours');
    function option(k,v){const o=el('option',v);o.value=k;return o;}
    date.append(option(today,'Today · '+today.slice(4,6)+'/'+today.slice(6)),option(yesterday,'Yesterday · '+yesterday.slice(4,6)+'/'+yesterday.slice(6)));
    date.value=day;
    tourFilter.append(option('ALL','ATP + WTA'),option('ATP','ATP / Challenger'),option('WTA','WTA'));tourFilter.value=scope;
    const dl=el('label','Score date'),cl=el('label','Tournament'),tl=el('label','Score tours');
    dl.append(date);cl.append(comp);tl.append(tourFilter);dateTools.append(tl,dl,cl);
    const visibleTours=()=>scope==='ALL'?['ATP','WTA']:[scope];
    const memoryFor=(side,d=day)=>tennisScoreMemory.get(side+':'+d)||{data:[],at:0,ready:false,failed:false};
    const memory=()=>{
      const bags=visibleTours().map(t=>memoryFor(t));const valid=bags.filter(b=>b.at>0);
      return {data:bags.flatMap(b=>b.data),ready:bags.every(b=>b.ready),failed:bags.every(b=>b.failed),
        at:Math.max(0,...valid.map(b=>b.at)),stale:valid.length>0&&valid.every(b=>b.stale||b.failed)};
    };
    const snapFor=()=>day==='20261214'?visibleTours().flatMap(t=>pilotCats(t)):[];
    const catTour=cat=>cat.key==='limoges'?'WTA':'ATP';
    const nativeKey=m=>m.tour+':'+m.id;
    const dateKey=s=>calendarDay(new Date(Date.parse(s)));
    function rows(){
      const store=memory();
      const incoming=store.data.filter(m=>m.source==='ESPN'&&visibleTours().includes(m.tour)&&m.doubles===false&&Number.isFinite(Date.parse(m.date))&&(dateKey(m.date)===day||snapFor().some(cat=>cat.matches.some(x=>scoreMatch(cat,x,catTour(cat),m)))));
      const occurrences=new Map(), possible=new Map();
      for(const cat of snapFor())for(const x of cat.matches){
        const hits=incoming.filter(m=>scoreMatch(cat,x,catTour(cat),m));possible.set(x,hits);
        if(hits.length===1){const k=nativeKey(hits[0]);occurrences.set(k,1+(occurrences.get(k)||0));}
      }
      const bound=new Set(), out=[];
      const build=(cat,x,m)=>{
        const b=memoryFor(m?.tour||catTour(cat));
        const stale=b.stale||b.failed||Date.now()-b.at>120000;
        const status=statusOf(cat,x,m,b.ready,stale);
        const key=cat.key+'|'+x.left+'|'+x.right;
        out.push({cat,x,m,status,key,stale,sc:scoreCells(m,x,status)});
      };
      for(const [x,hits] of possible){
        const cat=snapFor().find(c=>c.key===x.section);
        const m=hits.length===1&&occurrences.get(nativeKey(hits[0]))===1?hits[0]:null;
        if(m)bound.add(nativeKey(m));
        build(cat,x,m);
      }
      for(const m of incoming){
        if(bound.has(nativeKey(m)))continue;
        // Never attach model results to a differently named, duplicate or out-of-window event.
        const key='feed-'+m.tour.toLowerCase()+'-'+scoreNorm(m.tournament);
        const context=snapFor().find(c=>scoreNorm(m.tournament).includes(c.key.replaceAll('-','')))||{key,title:m.tournament||tour,surface:m.surface||''};
        build(context,{left:m.names[0],right:m.names[1],when:clockFormatter.format(new Date(m.date))+' ET',reason:'No saved rating for this match'},m);
      }
      return out;
    }
    for(const [key,label] of Object.entries(statusNames)){
      const b=el('button',label);b.type='button';b.className='v29-btn pp43-filter';
      b.onclick=()=>{selected=key;draw();};buttons.set(key,b);statusTools.append(b);
    }
    const brief=q=>{
      if(q.status[0]==='pending'&&!q.m)return q.status[1]+' · No verified score from the feed';
      return scoreLine(q.m,q.x.left,q.x.right,q.stale||q.m?.scoreMissing)||q.status[1];
    };
    function card(q){
      const {cat,x,m,status,sc}=q;
      const node=el('article');node.className='pp43-card';node.dataset.state=status[0];
      const hit=el('button');hit.type='button';hit.setAttribute('aria-haspopup','dialog');hit.setAttribute('aria-label','View matchup: '+x.left+' vs '+x.right);
      const head=el('div');head.className='pp43-cardhead';
      const badge=el('span',status[1]);badge.className='pp43-chip';
      const small=el('span',status[0]==='upcoming'?x.when:(x.round||m?.card?.competitions?.[0]?.round?.name||cat.surface));small.className='pp43-meta';
      head.append(badge,small);hit.append(head);
      const prob=Number.isFinite(x.p_surface)?x.p_surface:x.p_left;
      const n=Math.max(sc.rows[0].length,sc.rows[1].length);
      for(const [i,name] of [x.left,x.right].entries()){
        const line=el('div'), player=el('span',(sc.wins[i]?'✓ ':'')+name), sets=el('span');
        line.className='pp43-player';if(sc.wins[i])player.className='pp43-won';
        sets.className='pp43-sets';
        for(let k=0;k<n;k++){
          const val=sc.rows[i][k];
          const cell=el('b',Number.isInteger(val)?String(val):'–');cell.setAttribute('aria-label','Set '+(k+1)+': '+(val??'unavailable'));sets.append(cell);
        }
        if(Number.isFinite(prob)){
          const l=Math.round(prob*100), r=i?100-l:l;
          const p=el('small',r+'%');p.setAttribute('aria-label','Saved pregame rating '+r+' percent');sets.append(p);
        }
        line.append(player,sets);hit.append(line);
      }
      const foot=el('div');foot.className='pp43-cardfoot';foot.append(el('span',Number.isFinite(prob)?(status[0]==='completed'?'Archived pregame rating':'Pregame rating · locked'):'No saved pregame rating'),el('span','Match details ›'));hit.append(foot);
      hit.onclick=()=>{
        focusReturn=q.key;
        const view=matchupDetails(cat,x,brief(q),signal,hit);dialog={...view,key:q.key};
        view.dialog.addEventListener('close',()=>{if(dialog?.dialog!==view.dialog)return;dialog=null;if(!signal.aborted)box.querySelectorAll('button[data-tn-key]').forEach(b=>{if(b.dataset.tnKey===focusReturn)b.focus();});},{once:true});
      };
      hit.dataset.tnKey=q.key;node.append(hit);return node;
    }
    function draw(){
      const buffer=memory(), list=rows();
      const stale=buffer.stale||buffer.failed||Date.now()-buffer.at>120000;
      const msg=!buffer.ready?'Checking scores…':buffer.failed?(buffer.data.length?'Feed temporarily unavailable · showing last reported scores':'Score feed unavailable'):buffer.data.length===0?'No verified scores received on this date':(stale?'Last reported ':'Scores checked ')+clockFormatter.format(new Date(buffer.at))+' ET · ESPN';
      if(source.textContent!==msg)source.textContent=msg;
      const groups=new Map(list.map(q=>[q.cat.key,q.cat.title]));
      const groupRevision=JSON.stringify([...groups]);
      if(comp.dataset.revision!==groupRevision){
        comp.replaceChildren(option('all','All tournaments'),...[...groups].map(([k,t])=>option(k,t)));
        comp.dataset.revision=groupRevision;
        if(tournament!=='all'&&!groups.has(tournament))tournament='all';
        comp.value=tournament;
      }
      const relevant=tournament==='all'?list:list.filter(q=>q.cat.key===tournament);
      // An empty native feed doesn't establish there are no matches on court.
      const atp=memoryFor('ATP');
      const missing=(scope==='ALL')||(scope==='ATP'&&atp.ready&&(atp.failed||!atp.data.length||list.some(q=>!q.m&&q.status[0]==='pending')));
      const showFallback=missing&&selected!=='upcoming'&&(day===today||day==='20261214');
      fallback.hidden=!showFallback;
      if(showFallback){
        const liveDate=day===today;
        explanation.textContent=liveDate
          ?'Our score feed is missing Challenger coverage. Choose Challenger or ITF in TNNS. These external scores do not change the saved ratings above.'
          :'Use the tournament links below for results ParlayPulse has not received.';
        if(liveDate&&!frame){
          frame=el('iframe');frame.title='TNNS live tennis scores widget';
          frame.referrerPolicy='no-referrer';
          frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
          frame.src=challengerEmbed;mount.append(frame);
        }else if(!liveDate&&frame){frame.remove();frame=null;}
        const key=day+':'+tournament+':'+liveDate+':'+scope;
        if(external.dataset.revision!==key){
          external.dataset.revision=key;
          const links=[];
          if(liveDate)links.push(externalLink('Open TNNS scores',challengerEmbed));
          if(day==='20261214'){
            const pages=Object.hasOwn(challengerPages,tournament)?[challengerPages[tournament]]:Object.values(challengerPages);
            for(const [label,url] of pages)links.push(externalLink(label+' on TennisLive',url));
            if(scope==='ALL'&&tournament==='all')for(const [label,url] of itfScorePages)links.push(externalLink(label,url));
          }else links.push(externalLink('TennisLive ATP scores','https://www.tennislive.net/atp-men/'));
          external.replaceChildren(...links);
        }
      }else if(frame&&(day!==today||!missing)){frame.remove();frame=null;}

      for(const [k,b] of buttons){
        const text=statusNames[k]+' '+(k==='all'?relevant.length:relevant.filter(q=>q.status[0]===k).length);
        if(b.textContent!==text)b.textContent=text;
        b.setAttribute('aria-pressed',String(k===selected));
      }
      const waiting=q=>q.status[0]==='pending'&&Number.isFinite(q.x.p_left);
      const visible=selected==='all'?relevant:relevant.filter(q=>q.status[0]===selected||(selected==='live'&&waiting(q)));
      const liveModal=dialog?.dialog?.open&&list.find(x=>x.key===dialog.key);
      if(liveModal&&dialog.live.textContent!==brief(liveModal))dialog.live.textContent=brief(liveModal);
      const fingerprint=JSON.stringify([day,scope,selected,tournament,buffer.ready,visible.map(q=>[q.key,q.status,q.sc])]);
      if(content.dataset.revision===fingerprint)return;content.dataset.revision=fingerprint;
      const active=document.activeElement?.dataset?.tnKey;
      content.replaceChildren();liveContent.replaceChildren();
      if(selected==='live'&&!visible.some(q=>q.status[0]==='live')){
        const tip=el('p',buffer.ready?'No live status confirmed on our cards. Check the external scores below when available.':'Checking for live matches…');
        tip.className='pp43-meta';liveContent.append(tip);
      }
      if(!visible.length){
        const empty=el('p',!buffer.ready?'Checking for match scores…':selected==='live'?(showFallback?'No live Challenger matches received from our feed. See the external scores above.':'No live matches verified by the score feed. Check Unconfirmed for matches without scores.'):selected==='completed'?'No verified completed matches in this view.':selected==='upcoming'?'No verified upcoming matches in this view.':'No scores or scheduled matchups available in this view.');empty.className='pp43-meta';if(selected!=='live')content.append(empty);return;
      }
      const order={live:0,upcoming:1,pending:2,completed:3};
      visible.sort((a,b)=>order[a.status[0]]-order[b.status[0]]);
      const sections=new Map();
      for(const q of visible){
        const group=selected==='all'||selected==='live'?q.status[0]:'';
        if(!sections.has(group)){
          const block=el('section');block.className='pp43-section';
          if(group){
            const title=group==='pending'?(selected==='live'?'Saved predictions awaiting scores':'Awaiting score confirmation'):group==='live'?'Verified live':statusNames[group];
            block.append(el('h3',title));
            if(group==='pending'&&selected==='live'){const hint=el('p','These are pregame predictions. Match status has not been verified.');hint.className='pp43-meta';block.append(hint);}
          }
          const grid=el('div');grid.className='pp43-grid';block.append(grid);(['live','upcoming'].includes(group)?liveContent:content).append(block);sections.set(group,grid);
        }
        const item=card(q);
        // Tournament remains visible when more than one event is selected.
        if(tournament==='all'){
          const title=el('p',q.cat.title);title.className='pp43-meta';title.style.cssText='padding:7px 12px 1px';item.prepend(title);
        }
        sections.get(group).append(item);
      }
      if(active&&!dialog?.dialog?.open)box.querySelectorAll('button[data-tn-key]').forEach(b=>{if(b.dataset.tnKey===active)b.focus();});
    }
    async function refresh(){
      if(busy||signal.aborted||document.hidden||typeof ppLiveScorePacket!=='function')return;
      busy=true;const id=++ticket, visibleDay=day, tours=visibleTours();
      try{
        await Promise.all(tours.map(async side=>{
          const key=side+':'+visibleDay, old=memoryFor(side,visibleDay);
          if(old.ready&&!old.failed&&Date.now()-old.at<55000)return;
          try{
            const packet=await ppLiveScorePacket('tennis/'+side.toLowerCase(),visibleDay,signal);
            if(signal.aborted||id!==ticket||day!==visibleDay)return;
            const next=PP54.scoreboard(packet.payload,side).matches;
            const merged=new Map(old.data.map(x=>[x.id,x]));
            if(packet.fetchedAt>=old.at)for(const x of next){
              const prev=merged.get(x.id);
              if(prev?.state==='post'&&x.state!=='post')continue;
              if(prev?.state==='in'&&x.state==='pre')continue;
              merged.set(x.id,{...x,lastSeen:packet.fetchedAt,scoreMissing:false});
            }
            const freshIds=new Set(next.map(x=>x.id));
            const data=[...merged.values()].filter(x=>x.state==='post'||freshIds.has(x.id)||x.state==='in'&&Date.now()-x.lastSeen<3600000).map(x=>freshIds.has(x.id)||x.state==='post'?x:{...x,scoreMissing:true});
            if(tennisScoreMemory.size>=12&&!tennisScoreMemory.has(key))tennisScoreMemory.delete(tennisScoreMemory.keys().next().value);
            tennisScoreMemory.set(key,{data,at:Math.max(packet.fetchedAt,old.at),stale:packet.stale===true,ready:true,failed:false});
          }catch{
            if(!signal.aborted&&id===ticket&&day===visibleDay)tennisScoreMemory.set(key,{...old,ready:true,failed:true});
          }finally{
            if(!signal.aborted&&id===ticket&&day===visibleDay)draw();
          }
        }));
      }finally{
        if(id===ticket){busy=false;if(!signal.aborted)draw();}
      }
    }
    date.onchange=()=>{
      dialog?.dialog.close();day=date.value;tournament='all';ticket++;busy=false;draw();void refresh();
    };
    comp.onchange=()=>{tournament=comp.value;draw();};
    tourFilter.onchange=()=>{
      dialog?.dialog.close();scope=tourFilter.value;tournament='all';ticket++;busy=false;draw();void refresh();
    };
    draw();void refresh();
    const poll=setInterval(refresh,60000);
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
    showScoreboard(outer,tour,signal,'active');
    panel=el('div');
    if(mode==='games'){
      const markets=el('details');const caption=el('summary','Cached sportsbook markets');caption.style.cssText='cursor:pointer;margin:4px 0;color:#aeb9bf;font-size:13px';
      markets.append(caption,panel);outer.append(markets);
    }else outer.append(panel);
    pp31FeedStatus(panel,tour+' Tennis','Loading upcoming matches…');
    try {
      const {matches,tournaments,partial}=await PP58.upcoming(tour);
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
        result.replaceChildren(el('p','Checking cached sportsbook lines…'));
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






