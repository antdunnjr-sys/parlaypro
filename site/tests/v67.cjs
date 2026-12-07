const assert = require('node:assert/strict');
const { outcome, scoreboardDates } = require('../pp66-audit');
const { normalize } = require('../pp62-extra');

const quote = { key: 'soccer_epl', match: 'Away @ Home', subject: 'Home', market: 'h2h',
  start: '2026-01-02T00:30:00Z' };
const event = { id: 'match', date: quote.start, status: { type: { name: 'STATUS_FINAL' } },
  competitions: [{ competitors: [
    { team: { name: 'Away' }, homeAway: 'away', score: '1' },
    { team: { name: 'Home' }, homeAway: 'home', score: '1' }
  ] }] };

assert.equal(scoreboardDates(Date.parse(quote.start)), '20260101-20260103');
assert.equal(outcome(quote, [event]), null);
assert.equal(outcome({ ...quote, threeWay: true }, [event]), 'loss');
assert.equal(outcome({ ...quote, subject: 'Draw', threeWay: true }, [event]), 'win');
assert.equal(outcome({ ...quote, market: 'totals', line: 2 }, [event]), null);
assert.equal(outcome({ ...quote, market: 'totals', side: 'over', line: null }, [event]), null);
assert.equal(outcome({ ...quote, market: 'totals', side: 'over', line: 2.25 }, [event]), null);
assert.equal(outcome({ ...quote, market: 'totals', side: 'over', line: 2 }, [event, event]), 'push');
assert.equal(outcome({ ...quote, market: 'totals', side: 'over', line: 2 },
  [event, { ...event, id: 'other' }]), null);
assert.equal(outcome({ ...quote, match: 'Home @ Away', threeWay: true }, [event]), null);
const now = Date.parse(quote.start) - 10000;
const [normalized] = normalize([{
  sport_key: quote.key, id: event.id, home_team: 'Home', away_team: 'Away',
  commence_time: quote.start, bookmakers: [{ key: 'book', markets: [{
    key: 'h2h', outcomes: ['Home', 'Draw', 'Away'].map(name => ({ name, price: 150 }))
  }] }]
}], quote.key, now, now);
assert.equal(normalized.threeWay, true);

async function verifyQueue() {
  require('../pp63-history');
  let active = 0;
  let peak = 0;
  let requests = 0;
  global.fetch = async () => {
    requests++;
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
    return { ok: true, json: async () => ({ samples: [] }) };
  };
  const quotes = Array.from({ length: 12 }, (_, index) => ({ ...quote, event: String(index) }));
  const results = await Promise.all([...quotes, quotes[4]].map(q => PP63History.load(q)));
  assert.equal(peak, 4);
  assert.equal(requests, 12);
  assert(results.every(result => Array.isArray(result.samples)));
  assert.strictEqual(results[4], results[12]);
  console.log('15 V67 settlement and history queue checks passed');
}
verifyQueue().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

async function verifySettlementRotation() {
  const vm = require('node:vm');
  const fs = require('node:fs');
  const requests = [];
  const rows = Array.from({ length: 10 }, (_, index) => ({
    id: String(index), sport: 'soccer_epl', start: Date.parse(quote.start) + index * 86400000,
    quote
  }));
  let repeat;
  const context = {
    window: { localStorage: {} },
    PP65Validation: { create: () => ({ read: () => rows }) },
    PP63Models: { rate: () => ({ hitProb: null }) },
    PP66Audit: { scoreboardDates },
    pp38Render() {},
    pp38Mode: 'search',
    AbortSignal,
    fetch: async url => {
      requests.push(url);
      return { ok: false };
    },
    setInterval: callback => { repeat = callback; }
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../pp66-live'), 'utf8'), context);
  await repeat();
  assert.equal(requests.length, 8);
  await repeat();
  assert.equal(requests.length, 16);
  assert.equal(new Set(requests).size, 10);
  console.log('3 V67 settlement rotation checks passed');
}
verifySettlementRotation().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
