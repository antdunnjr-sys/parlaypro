(() => {
  let sequence = 0;
  const element = (tag, text = '') => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const load = group => PP58.shared('extra:' + group, () => PP62Extra.load(group));

  async function showSchedule(panel, group, league, competition, ticket, data) {
    if (!['Table Tennis', 'MLB', 'Soccer'].includes(group)) {
      pp31Scores(panel, league);
      return;
    }
    const schedule = element('section');
    schedule.append(element('h3', 'Scores and schedule'));
    const status = element('p', 'Loading schedule…');
    status.setAttribute('role', 'status');
    schedule.append(status);
    panel.append(schedule);

    function showMatches(matches) {
      const list = element('ul');
      for (const match of matches.filter(m=>PP107.accepts(m,PP107.get()))) {
        const when = new Date(match.date).toLocaleString('en-US', {
          timeZone: 'America/New_York', month: 'short', day: 'numeric',
          hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
        });
        list.append(element('li', [match.name, match.match, match.status || when].filter(Boolean).join(' · ')));
      }
      schedule.append(list);
    }

    try {
      if (group === 'Table Tennis') {
        const [snapshot,history] = await Promise.all([PP58.shared('extra-table-tennis-scores', () =>
          PP74TableTennis.load(fetch, async () => ({rows: []})), 30000),PP74TableTennis.history()]);
        if (ticket !== sequence) return;
        const {scores} = snapshot;
        const cachedSchedule = PP74TableTennis.upcoming(data?.rows ?? []);
        const matches = scores.matches.map(match => ({
          name: match.tournament, date: match.date,
          match: match.sides.map(side => side.name + (side.score == null ? '' : ' ' + side.score)).join(' vs '),
          status: match.status === 'finished' ? 'Final' : match.status === 'live' ?
            (scores.stale ? 'Last reported in play' : 'Live') : ''
        }));
        status.textContent = matches.length ? [
          scores.source, scores.stale && 'Last available update', scores.partial && 'Partial feed'
        ].filter(Boolean).join(' · ') : cachedSchedule.length ? 'Upcoming matches from the odds feed.' :
          scores.status === 'ok' ? 'No matches listed today.' : 'The score feed is temporarily unavailable.';
        if(scores.matches.length) PP97TT.cards(schedule,scores.matches,data?.rows??[],scores.stale,history,scores); else showMatches(cachedSchedule.filter(m=>PP107.accepts(m,PP107.get())));
        return;
      }
      const result = await PP58.shared('extra-schedule:' + league + ':' + competition,
        () => PP62Extra.scoreboards(league, competition));
      if (ticket !== sequence) return;
      status.textContent = result.matches.length ? (result.partial ? 'ESPN · Partial schedule' : 'ESPN') :
        !result.available ? 'The schedule feed is temporarily unavailable.' :
        result.partial ? 'No matches in the available score feeds.' :
        group === 'MLB' ? 'No MLB games scheduled today.' : 'No matches listed today.';
      if (result.matches.length) showMatches(result.matches);
    } catch {
      if (ticket === sequence) status.textContent = 'The schedule feed is temporarily unavailable.';
    }
  }

  function showMarkets(panel, rows, group) {
    const filters = element('div');
    filters.className = 'pp36-strip';
    const select = element('select');
    select.setAttribute('aria-label', 'Game');
    select.add(new Option('All games', ''));
    const games = new Map(rows.map(q => {
      const identity = JSON.stringify([q.key, q.match, q.start]);
      return [identity, q];
    }));
    for (const [identity, quote] of games) {
      select.add(new Option([quote.match, quote.competition].filter(Boolean).join(' · '), identity));
    }
    const market = element('select');
    market.setAttribute('aria-label', 'Market');
    market.add(new Option('All markets', ''));
    for (const key of new Set(rows.map(q => q.market))) market.add(new Option(key, key));
    filters.append(select, market);
    const results = element('div');
    panel.append(filters, results);

    function show() {
      results.replaceChildren();
      const filtered = rows.filter(q =>
        (!select.value || select.value === JSON.stringify([q.key, q.match, q.start])) &&
        (!market.value || q.market === market.value));
      if (!filtered.length) results.append(element('p', 'No quotes match those filters.'));
      for (const q of filtered) {
        const row = element('article');
        row.className = 'glass-card';
        row.style.padding = '10px';
        const rating = PP62ExtraRating;
        const describe = v => q.match + ' · ' + q.book + ' · ' + q.price + ' · ' +
          v.rating + (v.hitProb == null ? '' : ' · ' + v.hitProb + '% estimated') + ' — ' + v.detail;
        const initial = PP63Models.rate(q, PP63History.get(q));
        const detail = element('p', describe(initial));
        row.append(element('strong', rating.subject(q) + ' · ' + rating.text(q)), detail);
        const add = element('button', 'Add to parlay');
        add.type = 'button';
        add.className = 'v29-btn';
        add.onclick = () => v29Add(rating.subject(q), rating.text(q), q);
        if (group !== 'Table Tennis' || Number.isFinite(initial.hitProb)) row.append(add);
        if (group !== 'Table Tennis' || q.market === 'h2h') {
          PP63History.load(q).then(history => {
            if (!history || !row.isConnected) return;
            const updated = PP63Models.rate(q, history);
            detail.textContent = describe(updated);
            if (group === 'Table Tennis' && Number.isFinite(updated.hitProb) && !add.isConnected) row.append(add);
          }).catch(() => {});
        }
        results.append(row);
      }
    }

    select.onchange = market.onchange = show;
    show();
  }

  let ttBusy=false;
  function externalBoard(league) {
    const ticket = ++sequence;
    let panel = document.getElementById('pp62-extra');
    if (!panel) {
      panel = element('section');
      panel.id = 'pp62-extra';
      panel.className = 'glass-card';
      panel.style.padding = '16px';
      document.getElementById('pp31-unavailable').after(panel);
    }
    const group = ['MLB', 'WNBA', 'NCAAW', 'Table Tennis'].includes(league) ? league :
      league.endsWith('soccer') ? 'Soccer' : null;
    panel.hidden = !group;
    if (!group) return false;

    const mode = state.ppPlayMode;
    const competition = group === 'Soccer' ? pp31Comp : 'All competitions';
    const soccerKeys = group === 'Soccer' ? new Set(PP62Extra.competitions(league)
      .filter(c => competition === 'All competitions' || c.name === competition).map(c => c.key)) : null;
    const title = league + ' · ' + (mode === 'games' ? 'Game lines' : 'Player props');
    const preserve=group==='Table Tennis'&&panel.dataset.ttMode===mode&&!!panel.querySelector('.pp97-grid');
    if(!preserve)pp31FeedStatus(panel, title, 'Loading markets…');
    if(group==='Table Tennis')panel.dataset.ttMode=mode;else delete panel.dataset.ttMode;
    if(group==='Table Tennis')ttBusy=true;
    load(group).then(data => {
      window.pp62ExtraBoard(group, data);
      if (ticket !== sequence) return;
      const rows = data.rows.filter(q => PP107.accepts(q,PP107.get()) && q.game === (mode === 'games') && (!soccerKeys || soccerKeys.has(q.key)));
      if(group==='Table Tennis'){const next=element('section');next.append(element('h2',title));if(data.incomplete)next.append(element('p','Some odds sources could not be checked.'));return showSchedule(next,group,league,competition,ticket,data).then(()=>{if(ticket===sequence&&state.activeTab==='data'&&pp31League==='Table Tennis'){if(!preserve||next.querySelector('.pp97-grid'))panel.replaceChildren(...next.childNodes);}});}
      panel.replaceChildren(element('h2', title));
      if (data.incomplete) panel.append(element('p', 'Some odds sources could not be checked.'));
      if (group === 'Table Tennis') {
        showSchedule(panel, group, league, competition, ticket, data);
      } else if (rows.length) {
        showMarkets(panel, rows, group);
      } else {
        panel.append(element('p', mode === 'games' ? 'No verified cached odds for this status. Live scores are shown separately.' :
          'No verified player props for this selection.'));
        showSchedule(panel, group, league, competition, ticket, data);
      }
    }).catch(error => {
      if (ticket !== sequence||preserve) return;
      pp31FeedStatus(panel, title, [429, 503].includes(error?.status) ?
        'The odds feed is busy. Try again shortly.' : 'The odds feed is temporarily unavailable.', renderDataDirectory);
      showSchedule(panel, group, league, competition, ticket);
    }).finally(()=>{if(group==='Table Tennis')ttBusy=false;});
    return true;
  }
  pp31ExternalBoards.push(externalBoard);
  setInterval(()=>{if(!ttBusy&&!document.hidden&&state.activeTab==='data'&&pp31League==='Table Tennis')externalBoard('Table Tennis');},30000);
})();
