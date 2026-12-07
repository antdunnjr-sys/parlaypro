import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import Accuracy from '../pp71-accuracy.js';
import C from '../pp64-calibration.js';
import { optimize } from './optimize-factors.mjs';
import { settleQuote, settlePending } from '../netlify/lib/accuracy-settlement.mjs';

const time = Date.parse('2025-05-01T12:00:00Z');
const quote = { key: 'basketball_nba', match: 'Away @ Home', subject: 'Home', market: 'h2h',
  start: new Date(time).toISOString() };
const row = { sport: quote.key, market: quote.market, starts_at: quote.start, quote };
let requests = 0;
const settled = settleQuote({ now: time + 1000, mlb: async () => null, fetcher: async url => {
  assert.match(url, /basketball\/nba\/scoreboard/);
  requests++;
  return { ok: true, json: async () => ({ events: [{
    id: 'nba-1', date: quote.start, status: { type: { name: 'STATUS_FINAL' } },
    competitions: [{ competitors: [
      { team: { displayName: 'Home' }, homeAway: 'home', score: '102' },
      { team: { displayName: 'Away' }, homeAway: 'away', score: '99' }
    ] }]
  }] }) };
} });
assert.deepEqual(await Promise.all([settled(row), settled(row)]), ['win', 'win']);
assert.equal(requests, 1);
assert.equal(await settled({ ...row, starts_at: new Date(time + 60000).toISOString() }), null);

const mlb = { key: 'baseball_mlb', market: 'batter_hits', side: 'Under', line: 1,
  start: quote.start, gamePk: 202, playerId: 18 };
const propRow = { sport: mlb.key, market: mlb.market, starts_at: quote.start, quote: mlb };
assert.equal(await settleQuote({ now: time + 1000, mlb: async () => 1 })(propRow), 'push');
assert.equal(await settleQuote({ now: time + 1000, mlb: async () => null })(propRow), null);

const writes = [];
assert.deepEqual(await settlePending({
  database: { claim: async () => [row, propRow, { ...row, sport: 'unknown' }],
    finish: async (record, result) => { writes.push([record.sport, result]); return true; } },
  settle: async record => {
    if (record.sport === 'unknown') throw Error('Feed failed');
    return settled(record);
  }
}), { examined: 3, settled: 1, failures: 1 });
assert.deepEqual(writes, [['basketball_nba', 'win']]);

const fixtures = Array.from({ length: 400 }, (_, i) => {
  const start = time + i*3600000;
  return { ...row, id: String(i), model: 'candidate', start, time: start-1000,
    p: .9, result: i%5<3?'win':'loss', settledAt: start+1000 };
});
const [audit] = Accuracy.audit([...fixtures,
  { ...fixtures[0], id: 'duplicate' },
  { ...fixtures[1], start: 0 },
  { ...fixtures[2], id: 'void', result: 'void' }], C.fit);
assert.equal(audit.events, 400);
assert.equal(audit.candidate.test, 120);
assert(audit.candidate.accepted);
assert.equal(Accuracy.audit(fixtures.slice(0, 100), C.fit)[0].candidate, null);
const cloud = Accuracy.fromCloud({ owner_id:'test', prediction_id:'fixture', probability:.6,
  starts_at:quote.start, recorded_at:new Date(time-1000).toISOString() });
assert.equal(cloud.start, time);
assert.equal(cloud.p, .6);

const data = fixtures.map((r,i) => ({ sport:r.sport, market:r.market, model:r.model,
  event:r.id, start:new Date(r.start).toISOString(), recordedAt:new Date(r.time).toISOString(),
  probability:.5, outcome:r.result, factors:{ opportunity:i%5<3?1:-1 } }));
const factorAudit = optimize(data);
assert(factorAudit.improved);
assert.equal(factorAudit.holdout, 120);
assert.throws(() => optimize([...data, data[0]]), /duplicate/);
assert.throws(() => optimize([{ ...data[0], recordedAt:data[0].start }, ...data.slice(1)]), /pregame/);

let auth, saved;
const ctx = {
  window:{},setTimeout:fn=>fn(),pp38Mode:'search',PP71Accuracy:Accuracy,
  ppDB:{ auth:{onAuthStateChange:listener=>{auth=listener;}}, from:table=>{
    assert.equal(table,'pp_accuracy_predictions');
    return {
      insert:async row=>{saved=row; return {error:null};},
      select:()=>({eq:()=>({not:()=>({order:()=>({order:()=>({limit:async()=>({data:[]})})})})})})
    };
  }}
};
vm.runInNewContext(await readFile(new URL('../pp71-cloud.js',import.meta.url),'utf8'),ctx);
const cloudPrediction={id:'one',sport:row.sport,market:row.market,model:'core',p:.6,
  start:time,quote,price:-110,book:'test'};
await ctx.window.PP71Cloud.record(cloudPrediction);
assert.equal(saved, undefined);
auth('SIGNED_IN',{user:{id:'owner'}});
await ctx.window.PP71Cloud.refresh();
await ctx.window.PP71Cloud.record(cloudPrediction);
assert.equal(saved.prediction_id,'one');
assert.equal(saved.quote.price,-110);
assert(!Object.hasOwn(saved,'recorded_at'));
assert(!Object.hasOwn(saved,'result'));
auth('SIGNED_OUT',null);
assert.equal(ctx.window.PP71Cloud.rows(),null);
console.log('V71 cloud ledger, worker, calibration and factor holdout checks passed');
