const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const R = require('../pp62-extra-rating');
const PP47 = require('../pp47-scanner');
const Extra = require('../pp62-extra');
const M = require('../pp63-models');
const now = Date.now();
const quote = { key: 'baseball_mlb', event: 'game-1', match: 'Cubs @ Yankees',
  start: new Date(now + 3600000).toISOString(), at: now - 10,
  subject: 'Aaron Judge', market: 'batter_hits', side: 'Over', line: 1.5, price: -110 };
const second = { ...quote, event: 'game-2', start: new Date(now + 6 * 3600000).toISOString() };
const original = { playerName: 'Aaron Judge', betMade: 'Over 1.5 Hits' };
const stale = { ...quote, at: now - 86400001 };
const odds = { id: quote.event, sport_key: quote.key, home_team: 'Yankees', away_team: 'Cubs',
  commence_time: quote.start, bookmakers: [{ key: 'book', markets: [{ key: quote.market,
    last_update: new Date(stale.at).toISOString(), outcomes: [{ description: quote.subject,
      name: quote.side, point: quote.line, price: quote.price }] }] }] };
assert.equal(Extra.normalize([odds], quote.key, quote.at, now).length, 0);
const [staleNormalized] = Extra.normalize([odds], quote.key, quote.at, now, true);
assert.equal(staleNormalized.at, stale.at);
assert.match(R.inspect(original, [staleNormalized], now).reason, /stale/);
assert.match(R.inspect(original, [{ ...quote, line: 2.5 }], now).reason, /exact side or line/);
assert.match(R.inspect(original, [{ ...quote, market: 'batter_home_runs' }], now).reason, /market is missing/);
assert.match(R.inspect(original, [{ ...quote, start: new Date(now - 1).toISOString() }], now).reason, /already started/);
assert.equal(R.match(original, [quote, second], now), null);
assert.equal(R.match(original, [quote, { ...quote, book: 'alternate book' }], now), quote);
assert.equal(R.match({ ...original, verifiedEvent: 'missing' }, [quote], now), null);
assert.equal(R.match({ playerName: quote.match, betMade: 'Under 8.5 total runs' },
  [{ ...quote, market: 'totals', side: 'Under', line: 8.5 }], now).line, 8.5);
assert.equal(R.match({ playerName: 'Yankees', betMade: 'Run line -1.5' },
  [{ ...quote, subject: 'Yankees', market: 'spreads', line: -1.5 }], now).line, -1.5);


async function verifyReviewAndSave() {
  const ticket = [
    'Cubs @ Yankees · ' + second.start.replace(/\.\d+Z$/, 'Z'),
    'Aaron Judge', 'Over 1.5 Hits'
  ].join('\n');
  const parsed = PP47.extractWithGames(ticket, []);
  const clock = new Date(second.start).toLocaleTimeString('en-US', {
    timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', hour12: true
  });
  const [withLocalTime] = PP47.extractWithGames(
    'Cubs @ Yankees\n' + clock + ' ET\nAaron Judge\nOver 1.5 Hits', []);
  assert.equal(R.match(withLocalTime, [quote, second], now), second);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].betMade, original.betMade);
  assert.equal(R.match(parsed[0], [quote, second], now), second);
  assert.equal(R.match({ ...parsed[0], gameHint: { ...parsed[0].gameHint, second: 'Mets' } },
    [quote, second], now), null);
  assert.equal(R.match({ ...parsed[0], betMade: '2+ Hits' }, [quote, second], now), second);
  const totals = PP47.extractWithGames('Cubs vs Yankees\nUnder 8.5 total runs', []);
  assert.equal(totals.length, 1);
  const total = { ...quote, subject: 'Under', side: 'Under', line: 8.5, market: 'totals' };
  assert.equal(R.match(totals[0], [total], now), total);

  let history = null;
  let attempted = false;
  let finishHistory;
  const board = { rows: [quote, second], incomplete: false };
  const host = {};
  const historyReady = new Promise(resolve => { finishHistory = resolve; });
  const row = { ...parsed[0], fromScreenshot: true };
  const ambiguous = { ...original, fromScreenshot: true };
  const c = {
    scannerRows: [row, ambiguous], v29Building: true, window: {}, state: { slips: [] },
    evaluateScannerRow: () => null, PP47, PP62ExtraRating: R, PP63Models: M,
    PP58: { shared: async () => board }, PP62Extra: { load: async () => board },
    PP63History: { get: () => history, attempted: () => attempted, load: () => historyReady },
    document: { getElementById: id => id === 'scanner-rows-container' ? host : null },
    v29Save() {}, saveState() {}, closeScannerModal() {}, renderTracker() {}, switchTab() {},
    ratingBadgeCls: () => '', esc: value => String(value).replace(/"/g, '&quot;'),
    confirm: () => true, uid: id => id, showToast() {}
  };
  const index = fs.readFileSync(require.resolve('../index.html'), 'utf8');
  vm.runInNewContext(index.slice(index.indexOf('    function scannerRated('),
    index.indexOf('    // Hedge calculator')), c);
  vm.runInNewContext(fs.readFileSync(require.resolve('../pp62-extra-scanner'), 'utf8'), c);
  for(const group of ['MLB','WNBA','NCAAW','Soccer','Table Tennis']) c.window.pp62ExtraBoard(group, board);
  c.renderScannerRows();
  assert.match(host.innerHTML, /Aaron Judge/);
  assert.match(host.innerHTML, /Unrated/);
  c.lockAndAddScannedParlay();
  assert.equal(c.state.slips.length, 0);

  attempted = true;
  finishHistory(null);
  await new Promise(resolve => setImmediate(resolve));
  c.renderScannerRows();
  assert.match(host.innerHTML, /Unrated/);

  history = { ...second, source: 'independent-results', samples: [] };
  c.renderScannerRows();
  assert.match(host.innerHTML, /Unrated/);
  history.samples = Array.from({ length: 24 }, (_, i) => ({
    id: String(i), value: i % 3, date: new Date(now - (i + 1) * 86400000).toISOString()
  }));
  c.renderScannerRows();
  assert.match(host.innerHTML, /MLB player game-log baseline/);
  assert.equal((host.innerHTML.match(/Aaron Judge/g) ?? []).length, 2);
  c.scannerRows = [row];
  c.lockAndAddScannedParlay();
  assert.equal(c.state.slips[0].legs.length, 1);
  const [saved] = c.state.slips[0].legs;
  assert.equal(saved.originalPick, original.betMade);
  assert.equal(saved.extraQuote.event, second.event);
  assert.equal(saved.line, 1.5);
  assert.equal(saved.side, quote.side);
  console.log('V70 automatic game selection, original-pick review and tracker save checks passed');
}
verifyReviewAndSave().catch(error => { console.error(error); process.exitCode = 1; });
