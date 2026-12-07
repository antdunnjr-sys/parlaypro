// Historical fixed-line replay, using published MLB game logs and no paid odds feed.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import M from '../pp63-models.js';
import C from '../pp64-calibration.js';

const run = promisify(execFile);
const cache = new Map();
function get(path) {
  if (!cache.has(path)) cache.set(path, run('curl',
    ['-fsS', '--retry', '1', '--max-time', '10', 'https://statsapi.mlb.com/api/' + path],
    { maxBuffer: 4 * 1024 * 1024 }).then(({ stdout }) => JSON.parse(stdout)));
  return cache.get(path);
}

const report = await Promise.all([
  ['batter_hits', 'hitting', 'hits', 0.5, [660271, 592450, 665742]],
  ['batter_total_bases', 'hitting', 'totalBases', 1.5, [660271, 592450, 665742]],
  ['batter_home_runs', 'hitting', 'homeRuns', 0.5, [660271, 592450, 665742]],
  ['pitcher_strikeouts', 'pitching', 'strikeOuts', 4.5, [607074, 642547, 669373]]
].map(async ([market, group, stat, line, ids]) => {
  const evaluated = new Map();
  for (const id of ids) {
    const logs = await Promise.all([2024, 2025].map(year =>
      get('v1/people/' + id + '/stats?stats=gameLog&group=' + group + '&season=' + year + '&sportIds=1')));
    const games = logs.flatMap(data => data.stats.flatMap(block => block.splits))
      .filter(s => s.gameType === 'R' && s.sport?.id === 1 && s.player?.id === id &&
        Number.isSafeInteger(s.stat?.[stat]) && (group === 'pitching' ?
          s.stat.gamesStarted === 1 && s.stat.battersFaced > 0 : s.stat.plateAppearances > 0))
      .map(s => ({ id: String(s.game.gamePk), date: s.date, value: s.stat[stat] }));
    const training = games.filter(s => s.date.startsWith('2024'));
    if (training.length < 20) continue;
    const benchmark = (training.filter(s => s.value > line).length + 1) / (training.length + 3);
    for (const outcome of games.filter(s => s.date.startsWith('2025'))) {
      if (evaluated.has(outcome.id)) continue;
      const time = Date.parse(outcome.date);
      const quote = { key: 'baseball_mlb', event: outcome.id, market, subject: String(id),
        side: 'Over', line, start: new Date(time + 1).toISOString() };
      const samples = games.filter(s => s.date < outcome.date);
      const result = M.raw(quote, { ...quote, source: 'independent-results', samples }, time);
      if (!Number.isFinite(result.hitProb)) continue;
      evaluated.set(outcome.id, { p: result.hitProb / 100, y: Number(outcome.value > line), time, benchmark });
    }
  }
  const rows = [...evaluated.values()];
  if (!rows.length) throw Error('No eligible observations for ' + market);
  const brier = field => rows.reduce((sum, row) => sum + (row[field] - row.y) ** 2, 0) / rows.length;
  return { market, line, observations: rows.length, baselineBrier: brier('p'),
    frozenPriorSeasonBrier: brier('benchmark'), calibration: C.fit(rows) };
}));
console.log(JSON.stringify(report, null, 2));
