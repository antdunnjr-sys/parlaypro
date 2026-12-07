// Run with a JSON file of timestamped pregame records for one sport, market and model.
// Each row contains event, recordedAt, start, probability, outcome ('win','loss','push'),
// and a factors object of pregame standardized numeric features. No outcome-derived inputs.
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const clamp = p => Math.max(1e-6, Math.min(1 - 1e-6, p));
const logit = p => Math.log(clamp(p) / (1 - clamp(p)));
const sigmoid = x => 1 / (1 + Math.exp(-x));

export function optimize(rows) {
  if (!Array.isArray(rows) || rows.length < 300) throw Error('At least 300 pregame event records required');
  const [first] = rows;
  const names = Object.keys(first.factors ?? {}).sort();
  if (!names.length || names.length > 10) throw Error('Provide one to ten named factors');
  const events = new Set();
  const data = rows.map(row => {
    const start = Date.parse(row.start);
    const recorded = Date.parse(row.recordedAt);
    if (typeof row.event !== 'string' || !row.event || events.has(row.event) ||
        !['sport', 'market', 'model'].every(field => typeof first[field] === 'string' &&
          first[field] && row[field] === first[field]) ||
        !(recorded < start) || !['win', 'loss', 'push'].includes(row.outcome) ||
        !Number.isFinite(row.probability) || row.probability < 0 || row.probability > 1 ||
        Object.keys(row.factors ?? {}).length !== names.length ||
        names.some(name => !Object.hasOwn(row.factors ?? {}, name) ||
          !Number.isFinite(row.factors[name]) || Math.abs(row.factors[name]) > 10)) {
      throw Error('Invalid, duplicate or non-pregame observation for event ' + row.event);
    }
    events.add(row.event);
    return { start, y: Number(row.outcome === 'win'), probability: row.probability,
      offset: logit(row.probability), x: names.map(name => row.factors[name]) };
  }).sort((a, b) => a.start - b.start);
  const boundary = data[Math.floor(data.length * .7)].start;
  const train = data.filter(row => row.start < boundary);
  const holdout = data.filter(row => row.start >= boundary);
  if (train.length < 100 || holdout.length < 100) throw Error('Require 100 events on each side of the chronological split');
  const weights = names.map(() => 0);
  function score(list, adjusted) {
    let brier = 0;
    let logLoss = 0;
    for (const row of list) {
      const raw = adjusted ? sigmoid(row.x.reduce((z, x, i) => z + x * weights[i], row.offset)) : row.probability;
      const p = clamp(raw);
      brier += (p - row.y) ** 2;
      logLoss -= Math.log(row.y ? p : 1 - p);
    }
    return { brier: brier / list.length, logLoss: logLoss / list.length };
  }
  const penalized = () => score(train, true).logLoss + .025 * weights.reduce((sum, w) => sum + w*w, 0);
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < weights.length; i++) {
      let best = weights[i];
      let loss = penalized();
      for (let n = -5; n <= 5; n++) {
        weights[i] = n / 10;
        const candidate = penalized();
        if (candidate < loss) {
          best = weights[i];
          loss = candidate;
        }
      }
      weights[i] = best;
    }
  }
  const baseline = score(holdout, false), candidate = score(holdout, true);
  return { sport: first.sport, market: first.market, model: first.model,
    train: train.length, holdout: holdout.length,
    weights: Object.fromEntries(names.map((name, i) => [name, weights[i]])),
    baseline, candidate, improved: candidate.brier < baseline.brier && candidate.logLoss < baseline.logLoss };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw Error('Usage: node tests/optimize-factors.mjs <pregame-records.json>');
  console.log(JSON.stringify(optimize(JSON.parse(await readFile(process.argv[2], 'utf8'))), null, 2));
}
