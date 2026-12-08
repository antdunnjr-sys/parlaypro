(() => {
  const old = evaluateScannerRow;
  const groups = ['MLB', 'WNBA', 'NCAAW', 'Soccer', 'Table Tennis'];
  const boards = new Map();
  const diagnostics = new WeakMap();
  const historyChecks = new WeakMap();
  const R = PP62ExtraRating;
  let pending = null;
  let last = 0;
  window.pp62ExtraBoard = (group, data) => boards.set(group, data);
  // Only expose names already present in the existing in-memory board cache.
  window.pp111ExtraRoster = () => [...boards.values()].flatMap(b=>(b?.rows||[]).flatMap(q=>[q.subject,q.match]));
  window.pp62ScannerDiagnostic = row => diagnostics.get(row);

  function repaint(row) {
    const index = scannerRows.indexOf(row);
    if (index >= 0) updateScannerRow(index, 'betMade', row.betMade);
  }

  function load() {
    if (pending || Date.now() - last < 60000) return;
    last = Date.now();
    pending = Promise.allSettled(groups.map(async group =>
      boards.set(group, await PP58.shared('extra:' + group, () => PP62Extra.load(group)))))
      .then(() => {
        pending = null;
        scannerRows.forEach(repaint);
      });
  }

  function incomplete(row, reason) {
    diagnostics.set(row, { reason });
    return null;
  }

  evaluateScannerRow = function (row) {
    diagnostics.delete(row);
    if (!row.playerName?.trim() || !row.betMade?.trim()) return null;
    if (PP47.partial(row.betMade)) return incomplete(row, 'This period or inning is unavailable for matching.');
    const existing = row.verifiedEvent ? null : old(row);
    if (existing?.kind==='PLAYER'||Number.isFinite(existing?.hitProb) && existing.rating !== 'UNRATED') return existing;

    load();
    let group;
    if(row.verifiedEvent){
      try{group=PP62Extra.family(JSON.parse(row.verifiedEvent)[0]);}catch{}
    }
    const relevant=group?[group]:R.isMlbPropText(row.betMade)?['MLB']:groups;
    if (relevant.some(group => !boards.has(group) || boards.get(group).incomplete)) {
      return incomplete(row, pending ? 'Checking cached odds…' : 'Odds cache coverage is incomplete.');
    }
    const result = R.inspect(row, relevant.flatMap(group => {
      const board = boards.get(group);
      return [...board.rows, ...(board.staleRows ?? [])];
    }));
    diagnostics.set(row, result);
    const q = result.quote;
    if (!q) return null;

    const history = PP63History.get(q);
    let detail;
    if (!history) {
      if (PP63History.attempted?.(q)) {
        detail = 'Matching odds found. Independent history is unavailable.';
      } else {
        detail = 'Matching odds found. Checking independent history…';
        const key = JSON.stringify([q.key, q.event, q.market, q.subject, q.start]);
        if (historyChecks.get(row) !== key) {
          historyChecks.set(row, key);
          PP63History.load(q).then(() => {
            if (historyChecks.get(row) !== key) return;
            historyChecks.delete(row);
            repaint(row);
          });
        }
      }
    }

    const rating = PP63Models.rate(q, history);
    return { kind: 'EXTRA', sport: q.key, name: row.playerName, matchup: q.match,
      market: q.market, side: q.side, line: q.line, description: row.playerName + ' ' + row.betMade,
      ...rating, detail: detail ?? rating.detail, extraQuote: q };
  };
})();
