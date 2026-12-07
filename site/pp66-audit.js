(function (root) {
  const normalize = value => String(value ?? '').normalize('NFKD')
    .replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const names = competitor => [competitor.team?.displayName, competitor.team?.shortDisplayName,
    competitor.team?.name].map(normalize).filter(Boolean);
  const parseScore = value => /^(0|[1-9]\d*)$/.test(String(value)) ? Number(value) : NaN;

  function outcome(quote, events) {
    const teams = String(quote.match ?? '').split(' @ ').map(normalize);
    const start = Date.parse(quote.start);
    if (teams.length !== 2 || teams.some(team => !team) || teams[0] === teams[1] ||
        !Number.isFinite(start)) return null;

    const matches = new Map();
    for (const event of events) {
      const competitors = event.competitions?.[0]?.competitors;
      if (!(Math.abs(Date.parse(event.date) - start) <= 3600000) || competitors?.length !== 2) continue;
      const aliases = competitors.map(names);
      const ordered = teams.map(team => aliases.flatMap((list, i) => list.includes(team) ? [i] : []));
      if (ordered.some(indices => indices.length !== 1) || ordered[0][0] === ordered[1][0]) continue;
      const [away, home] = ordered.map(([i]) => competitors[i]);
      if ((away.homeAway && away.homeAway !== 'away') || (home.homeAway && home.homeAway !== 'home')) continue;
      // A date range can include the same event more than once. Distinct events stay ambiguous.
      const key = event.id ? String(event.id) : Symbol();
      const score = [away.score, home.score].map(parseScore);
      const status = event.status?.type?.name;
      const previous = matches.get(key);
      if (previous && (previous.status !== status || String(previous.score) !== String(score))) return null;
      matches.set(key, { status, score });
    }
    if (matches.size !== 1) return null;
    const [{ status, score }] = matches.values();
    if (['STATUS_CANCELED','STATUS_CANCELLED'].includes(status)) return 'void';
    if (status !== 'STATUS_FINAL' || !score.every(Number.isSafeInteger)) return null;

    // Quarter-goal Asian lines split the stake across two lines.
    if (quote.key?.startsWith('soccer_') && ['spreads', 'totals'].includes(quote.market) &&
        !Number.isInteger(quote.line * 2)) return null;

    let delta;
    if (quote.market === 'totals') {
      const side = String(quote.side ?? '').toLowerCase();
      if (!['over', 'under'].includes(side) || !Number.isFinite(quote.line)) return null;
      delta = (score[0] + score[1] - quote.line) * (side === 'under' ? -1 : 1);
    } else if (quote.market === 'h2h' || quote.market === 'spreads') {
      const subject = normalize(quote.subject);
      const index = teams.indexOf(subject);
      if (quote.market === 'h2h' && quote.threeWay === true && subject === 'draw') {
        return score[0] === score[1] ? 'win' : 'loss';
      }
      if (index < 0) return null;
      delta = score[index] - score[1 - index];
      if (quote.market === 'spreads') {
        if (!Number.isFinite(quote.line)) return null;
        delta += quote.line;
      } else if (delta === 0) {
        return quote.threeWay === true ? 'loss' : null;
      }
    } else {
      return null;
    }
    return delta > 0 ? 'win' : delta < 0 ? 'loss' : 'push';
  }

  function scoreboardDates(start) {
    const format = time => new Date(time).toISOString().slice(0, 10).replaceAll('-', '');
    return format(start - 86400000) + '-' + format(start + 86400000);
  }

  root.PP66Audit = { outcome, scoreboardDates };
  if (typeof module !== 'undefined') module.exports = root.PP66Audit;
})(typeof window === 'undefined' ? globalThis : window);
