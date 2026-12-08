import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { mlbHistory, finalMlbStat } from '../netlify/lib/mlb-prop-data.mjs';
import M from '../pp63-models.js';
import R from '../pp62-extra-rating.js';
import Extra from '../pp62-extra.js';
import Ledger from '../pp65-validation.js';

const now = Date.parse('2026-06-12T12:00:00Z');
const q = { key: 'baseball_mlb', market: 'batter_hits', subject: 'Jose Hitter',
  event: 'provider-id', match: 'Away @ Home', start: '2026-06-13T00:00:00Z',
  at: now, line: 1.5, side: 'Over' };
const player = { id: 12, fullName: 'José Hitter' };
const game = { gamePk: 100, gameType: 'R', gameDate: q.start, officialDate: '2026-06-12',
  status: { abstractGameState: 'Preview' }, teams: {
    away: { team: { id: 1, name: 'Away' }, probablePitcher: player },
    home: { team: { id: 2, name: 'Home' } }
  } };
const log = Array.from({ length: 24 }, (_, i) => ({
  player, sport: { id: 1 }, gameType: 'R', game: { gamePk: 200 + i },
  date: new Date(now - (i + 1) * 86400000).toISOString().slice(0, 10),
  stat: { hits: i % 3, totalBases: i % 5, homeRuns: i % 2,
    strikeOuts: i % 9, plateAppearances: 4, gamesStarted: 1, battersFaced: 21 }
}));
const invalid = [
  { ...log[0], date: '2026-06-12', game: { gamePk: 300 } },
  { ...log[0], game: { gamePk: 301 }, stat: { ...log[0].stat, plateAppearances: 0, gamesStarted: 0 } },
  { ...log[0], game: { gamePk: 302 }, sport: { id: 11 } },
  { ...log[0], game: { gamePk: 303 }, gameType: 'S' }
];
function load(path) {
  if (path.startsWith('v1/schedule')) return { dates: [{ games: [game] }] };
  if (path.startsWith('v1/teams/1/')) return { roster: [{ person: player }] };
  if (path.startsWith('v1/teams/2/')) return { roster: [] };
  const group = new URLSearchParams(path.split('?')[1]).get('group');
  return { stats: [{ type: { displayName: 'gameLog' }, group: { displayName: group },
    splits: [...log, ...invalid] }] };
}
const history = await mlbHistory(q, load, now);
for (const market of ['batter_hits', 'batter_total_bases', 'batter_home_runs', 'pitcher_strikeouts']) {
  const quote = { ...q, market };
  const h = await mlbHistory(quote, load, now);
  assert.equal(h.samples.length, 24);
  assert.equal(h.playerId, 12);
  assert.equal(h.gamePk, 100);
  assert(Number.isFinite(M.rate(quote, h, now).hitProb));
  assert.equal(R.match({ playerName: q.subject, betMade: R.text(quote) }, [quote], now), quote);
}
assert.equal(await mlbHistory({ ...q, match: 'Home @ Away' }, load, now), null);
assert.equal(await mlbHistory({ ...q, subject: 'Other Player' }, load, now), null);
assert.equal(await mlbHistory(q, path => path.includes('schedule') ?
  { dates: [{ games: [game, { ...game, gamePk: 101 }] }] } : load(path), now), null);
assert.ok(Number.isFinite(M.rate(q, { ...history, samples: history.samples.slice(0, 9) }, now).hitProb));
assert.equal(R.match({ playerName: q.subject, betMade: 'Under 1.5 hits' }, [q], now), null);

const event = { id: q.event, sport_key: q.key, away_team: 'Away', home_team: 'Home',
  commence_time: q.start, bookmakers: [{ key: 'book', markets: [{ key: q.market,
    outcomes: [{ name: q.side, point: q.line, price: -110, description: q.subject }] }] }] };
const eventUrl = 'https://api.the-odds-api.com/v4/sports/baseball_mlb/events/provider-id/odds';
const cached = await Extra.load('MLB', async request => request.action === 'manifest' ?
  { entries: [{ cache_key: eventUrl, fetched_at: new Date().toISOString() }] } :
  { ...event, commence_time: new Date(Date.now() + 3600000).toISOString() });
assert.equal(cached.rows.length, 1);

const feedPlayer = { person: player, battingOrder: '100',
  stats: { batting: { hits: 0, totalBases: 0, homeRuns: 0, plateAppearances: 4 },
    pitching: { strikeOuts: 7, battersFaced: 24, gamesStarted: 1 } } };
const feed = { gamePk: 100, gameData: { game: { type: 'R' },
  status: { detailedState: 'Final' }, datetime: { dateTime: q.start } },
  liveData: { boxscore: { teams: { away: { players: { ID12: feedPlayer } }, home: {} } } } };
const after = Date.parse(q.start) + 86400000;
const resultQuote = { ...q, gamePk: 100, playerId: 12 };
assert.equal(await finalMlbStat(resultQuote, async () => feed, after), 0);
assert.equal(await finalMlbStat({ ...resultQuote, market: 'pitcher_strikeouts' },
  async () => feed, after), 7);
feedPlayer.battingOrder = '101';
assert.equal(await finalMlbStat(resultQuote, async () => feed, after), null);
feed.gameData.status.detailedState = 'In Progress';
assert.equal(await finalMlbStat({ ...resultQuote, market: 'pitcher_strikeouts' },
  async () => feed, after), null);

const browserNow = Date.now();
const browserQuote = { ...q, at: browserNow, start: new Date(browserNow + 60000).toISOString() };
const browserHistory = { ...history, samples: history.samples.map((sample, i) =>
  ({ ...sample, date: new Date(browserNow - (i + 1) * 86400000).toISOString() })) };
const row = { playerName: q.subject, betMade: 'Over 1.5 Hits' };
const context = {
  window: {}, evaluateScannerRow: () => null, scannerRows: [row], updateScannerRow() {},
  PP47: { partial: () => false }, PP62ExtraRating: R, PP63Models: M,
  PP58: { shared: async () => { throw Error('Other sport cache unavailable'); } },
  PP63History: { get: () => browserHistory }
};
vm.runInNewContext(readFileSync(new URL('../pp62-extra-scanner.js', import.meta.url), 'utf8'), context);
context.window.pp62ExtraBoard('MLB', { rows: [browserQuote], incomplete: false });
assert.equal(context.evaluateScannerRow(row).hitProb, M.rate(browserQuote, browserHistory).hitProb);
assert.equal(row.betMade, 'Over 1.5 Hits');

let data;
const storage = { getItem: () => data, setItem: (_, value) => { data = value; } };
const ledger = Ledger.create(storage);
const past = browserNow - 1000;
['Over', 'Under', 'Over'].forEach((side, index) => ledger.record({
  id: String(index), sport: q.key, market: q.market, model: 'v68-mlb-player-logs',
  p: 0.5, start: past, quote: { ...resultQuote, side, line: index === 2 ? 1 : 1.5 }
}, past - 1000));
let tick;
let requests = 0;
vm.runInNewContext(readFileSync(new URL('../pp66-live.js', import.meta.url), 'utf8'), {
  window: { localStorage: storage }, PP65Validation: Ledger, PP63Models: { rate: M.rate },
  PP62ExtraRating: R, pp38Render() {}, pp38Mode: 'search', AbortSignal, URLSearchParams,
  setInterval: fn => { tick = fn; },
  fetch: async url => {
    assert.match(url, /mlb-prop-result\?gamePk=100&playerId=12&market=batter_hits/);
    requests++;
    return { ok: true, json: async () => ({ value: 1 }) };
  }
});
await tick();
assert.equal(requests, 1);
assert.deepEqual(ledger.read().map(item => item.result), ['loss', 'win', 'push']);
console.log('V68 MLB game log, scanner parity, cache ingestion and starter settlement checks passed');
