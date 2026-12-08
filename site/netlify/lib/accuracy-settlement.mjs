import {supportsPro,finalProResult} from './pro-prop-result.mjs';
import audit from '../../pp66-audit.js';
import { finalMlbResult, supportsMlbProp } from './mlb-prop-data.mjs';

const scoreboards = new Map(Object.entries({
  baseball_mlb: 'baseball/mlb', basketball_wnba: 'basketball/wnba',
  basketball_nba: 'basketball/nba', americanfootball_nfl: 'football/nfl',
  icehockey_nhl: 'hockey/nhl', basketball_ncaab: 'basketball/mens-college-basketball',
  basketball_wncaab: 'basketball/womens-college-basketball',
  americanfootball_ncaaf: 'football/college-football', soccer_epl: 'soccer/eng.1',
  soccer_spain_la_liga: 'soccer/esp.1', soccer_usa_mls: 'soccer/usa.1',
  soccer_germany_bundesliga: 'soccer/ger.1', soccer_italy_serie_a: 'soccer/ita.1',
  soccer_france_ligue_one: 'soccer/fra.1'
}));

export function settleQuote({ fetcher = fetch, mlb = finalMlbResult, pro = q=>finalProResult(q,fetcher), now = Date.now() } = {}) {
  const boards = new Map();
  return async row => {
    const q = row.quote;
    const time = Date.parse(row.starts_at);
    if (!q || q.key !== row.sport || q.market !== row.market || Date.parse(q.start) !== time ||
        !(time < now)) return null;
    if (supportsMlbProp(q) || supportsPro(q)) {
      const side = String(q.side).toLowerCase();
      if (!['over', 'under'].includes(side) || !Number.isFinite(q.line) ||
          q.line < 0 || !Number.isInteger(q.line * 2)) return null;
      const value = await (supportsPro(q)?pro(q):mlb(q));
      if (value === 'void') return 'void';
      if (!Number.isSafeInteger(value) || (supportsMlbProp(q) && value < 0)) return null;
      const delta = (value - q.line) * (side === 'under' ? -1 : 1);
      return delta > 0 ? 'win' : delta < 0 ? 'loss' : 'push';
    }
    if (!scoreboards.has(q.key) || !['h2h', 'spreads', 'totals'].includes(q.market)) return null;
    const url = 'https://site.api.espn.com/apis/site/v2/sports/' + scoreboards.get(q.key) +
      '/scoreboard?limit=1000&dates=' + audit.scoreboardDates(time);
    if (!boards.has(url)) boards.set(url, (async () => {
      const response = await fetcher(url, { signal: AbortSignal.timeout(4500) });
      if (!response.ok) throw Error('Scoreboard unavailable');
      const { events } = await response.json();
      if (!Array.isArray(events)) throw Error('Invalid scoreboard');
      return events;
    })());
    return audit.outcome(q, await boards.get(url));
  };
}

export async function settlePending({ database, settle = settleQuote(), now = () => new Date() }) {
  const rows = await database.claim();
  let settled = 0;
  let failures = 0;
  let next = 0;
  async function work() {
    while (next < rows.length) {
      const row = rows[next++];
      try {
        const result = await settle(row);
        if (result && await database.finish(row, result, now().toISOString())) settled++;
      } catch {
        failures++;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(8, rows.length) }, work));
  return { examined: rows.length, settled, failures };
}
