(() => {
  let storage;
  try {
    storage = window.localStorage;
  } catch {
    return;
  }
  const ledger = PP65Validation.create(storage);
  const rate = PP63Models.rate;
  const paths = {
    baseball_mlb: 'baseball/mlb', basketball_wnba: 'basketball/wnba', basketball_wncaab: 'basketball/womens-college-basketball',
    soccer_epl: 'soccer/eng.1', soccer_spain_la_liga: 'soccer/esp.1',
    soccer_usa_mls: 'soccer/usa.1', soccer_germany_bundesliga: 'soccer/ger.1',
    soccer_italy_serie_a: 'soccer/ita.1', soccer_france_ligue_one: 'soccer/fra.1'
  };
  function mlbProp(q) {
    return q.key === 'baseball_mlb' &&
      ['batter_hits', 'batter_total_bases', 'batter_home_runs', 'pitcher_strikeouts'].includes(q.market);
  }
  PP63Models.rate = function (q, history, now) {
    const result = rate(q, history, now);
    if (result.hitProb == null || !Object.hasOwn(paths, q.key)) return result;
    const prop = mlbProp(q);
    const { gamePk, playerId } = history ?? {};
    if (prop ? !(Number.isSafeInteger(gamePk) && gamePk > 0 &&
        Number.isSafeInteger(playerId) && playerId > 0) :
        !['h2h', 'spreads', 'totals'].includes(q.market)) return result;
    try {
      const { key, match, subject, market, line, side, start, threeWay } = q;
      const prediction = {
        id: PP62ExtraRating.identity(q), sport: key, market, model: prop ? 'v68-mlb-player-logs' : 'v63-raw',
        p: result.hitProb / 100, push: result.pushProb || 0, start: Date.parse(start),
        quote: { key, match, subject, market, line, side, start, threeWay,
          ...(prop ? { gamePk, playerId } : {}) },
        price: q.price, book: q.book
      };
      window.PP71Cloud?.record(prediction);
      ledger.record(prediction);
    } catch {
      // Storage failures must not interrupt the prediction result.
    }
    return result;
  };

  let pending;
  let oldestChecked = new Map();
  let status = '';
  async function checkResults() {
    const groups = new Map();
    for (const row of ledger.read()) {
      if (!row.quote || row.result || !Number.isFinite(row.start) || row.start > Date.now() ||
          !Object.hasOwn(paths, row.sport)) continue;
      const { gamePk, playerId, market } = row.quote;
      const key = mlbProp(row.quote) ? ['mlb-prop', gamePk, playerId, market].join('|') :
        paths[row.sport] + '|' + PP66Audit.scoreboardDates(row.start);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    const ordered = [...groups.keys()].sort((a, b) =>
      (oldestChecked.get(a) ?? 0) - (oldestChecked.get(b) ?? 0));
    const checked = new Map([...oldestChecked].filter(([key]) => groups.has(key)));
    let settled = 0;
    let unavailable = 0;
    for (const key of ordered.slice(0, 8)) {
      checked.set(key, Date.now());
      const [path, dates] = key.split('|');
      try {
        if (path === 'mlb-prop') {
          const [, gamePk, playerId, market] = key.split('|');
          const params = new URLSearchParams({ gamePk, playerId, market });
          const response = await fetch('/.netlify/functions/mlb-prop-result?' + params,
            { signal: AbortSignal.timeout(8000) });
          if (response.status === 404) continue;
          if (!response.ok) throw Error('MLB result unavailable');
          const { value, result: grade } = await response.json();
          if (grade === 'void') {
            for (const row of groups.get(key)) if (ledger.settle(row.id, 'void')) settled++;
            continue;
          }
          if (!Number.isSafeInteger(value) || value < 0) throw Error('Invalid MLB result');
          for (const row of groups.get(key)) {
            const side = String(row.quote.side).toLowerCase();
            const line = row.quote.line;
            if (!['over', 'under'].includes(side) || !Number.isFinite(line) ||
                line < 0 || !Number.isInteger(line * 2)) continue;
            const delta = (value - line) * (side === 'under' ? -1 : 1);
            const result = delta > 0 ? 'win' : delta < 0 ? 'loss' : 'push';
            if (ledger.settle(row.id, result)) settled++;
          }
          continue;
        }
        const url = 'https://site.api.espn.com/apis/site/v2/sports/' + path +
          '/scoreboard?limit=1000&dates=' + dates;
        const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!response.ok) throw Error('Scoreboard unavailable');
        const data = await response.json();
        if (!Array.isArray(data.events)) throw Error('Invalid scoreboard');
        for (const row of groups.get(key)) {
          const result = PP66Audit.outcome(row.quote, data.events);
          if (result && ledger.settle(row.id, result)) settled++;
        }
      } catch {
        unavailable++;
      }
    }
    oldestChecked = checked;
    status = groups.size ? settled + ' newly settled' +
      (unavailable ? ' · ' + unavailable + ' result checks failed' : '') +
      (ordered.length > 8 ? ' · ' + (ordered.length - 8) + ' queued for later checks' : '')
      : 'No pending predictions past their scheduled start.';
  }
  function settle() {
    if (!pending) pending = checkResults().finally(() => {
      pending = null;
      if (pp38Mode === 'accuracy') pp38Render();
    });
    return pending;
  }

  const render = pp38Render;
  pp38Render = function () {
    render();
    if (pp38Mode !== 'accuracy') return;
    const body = document.getElementById('pp38-body');
    if (!body) return;
    function append(tag, text) {
      const element = document.createElement(tag);
      element.textContent = text;
      body.append(element);
      return element;
    }
    append('h3', 'Prediction ledger · this browser');
    for (const row of ledger.report()) {
      append('p', JSON.parse(row.key).join(' · ') + ' | ' + row.recorded + ' recorded | ' +
        row.settled + ' settled | ' + row.pushes + ' pushes | ' + row.voids + ' voids');
    }
    if (window.PP71Accuracy && window.PP64Calibration) {
      append('h3', 'Calibration candidates');
      const cloud = window.PP71Cloud;
      if (cloud) append('p', cloud.status());
      const rows = cloud?.rows() ?? ledger.read();
      const candidates = window.PP71Accuracy.audit(rows, window.PP64Calibration.fit);
      if (!candidates.length) append('p', 'No eligible settled predictions yet.');
      for (const {key, events, tally, candidate} of candidates) {
        const group = JSON.parse(key).join(' · ') + ' | ' +
          tally.win + ' W / ' + tally.loss + ' L / ' + tally.push + ' P / ' + tally.void + ' V';
        if (!candidate) {
          append('p', group + ' | ' + events + ' decisive events | more pregame records needed');
          continue;
        }
        append('p', group + ' | ' + candidate.train + ' train / ' + candidate.test + ' held out | ' +
          'Decisive Brier ' + candidate.baseline.brier.toFixed(3) + ' → ' + candidate.candidate.brier.toFixed(3) +
          ' | Log loss ' + candidate.baseline.logLoss.toFixed(3) + ' → ' +
          candidate.candidate.logLoss.toFixed(3) +
          (candidate.accepted ? ' | Candidate passed this split' : ' | Baseline retained'));
      }
      if (cloud) append('button', 'Refresh cloud results').onclick = () => cloud.refresh();
    }
    if (status) append('p', status);
    const button = append('button', pending ? 'Checking results…' : 'Check completed results');
    button.disabled = !!pending;
    button.onclick = () => {
      button.disabled = true;
      button.textContent = 'Checking results…';
      settle();
    };
  };
  settle();
  setInterval(settle, 900000);
})();
