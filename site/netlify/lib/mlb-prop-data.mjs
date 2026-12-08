const markets = new Map([
  ['batter_hits', ['hitting', 'hits']],
  ['batter_total_bases', ['hitting', 'totalBases']],
  ['batter_home_runs', ['hitting', 'homeRuns']],
  ['pitcher_strikeouts', ['pitching', 'strikeOuts']]
]);
const day = 86400000;
const gameTypes = new Set(['R', 'F', 'D', 'L', 'W']);
const isoDay = time => new Date(time).toISOString().slice(0, 10);
const normalize = value => String(value ?? '').normalize('NFKD')
  .replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const teamName = value => {
  const name = normalize(value);
  return ['oaklandathletics', 'sacramentoathletics'].includes(name) ? 'athletics' : name;
};
const id = value => Number.isSafeInteger(value) && value > 0;
export const supportsMlbProp = q => q.key === 'baseball_mlb' && markets.has(q.market);

const cache = new Map();
export async function mlbFetch(path) {
  const cached = cache.get(path);
  if (cached?.expires > Date.now()) return cached.promise;
  const promise = (async () => {
    const response = await fetch('https://statsapi.mlb.com/api/' + path,
      { signal: AbortSignal.timeout(3500) });
    if (!response.ok) throw Error('MLB data unavailable');
    return response.json();
  })();
  if (cache.size >= 300) cache.delete(cache.keys().next().value);
  cache.set(path, { expires: Date.now() + 300000, promise });
  try {
    return await promise;
  } catch (error) {
    if (cache.get(path)?.promise === promise) cache.delete(path);
    throw error;
  }
}

export async function mlbHistory(q, load = mlbFetch, now = Date.now()) {
  if (!supportsMlbProp(q)) return null;
  const start = Date.parse(q.start);
  const teams = String(q.match ?? '').split(' @ ').map(teamName);
  const subject = normalize(q.subject);
  if (!(start > now) || teams.length !== 2 || teams.some(team => !team) ||
      teams[0] === teams[1] || !subject || !q.event) return null;

  const schedule = await load('v1/schedule?sportId=1&hydrate=probablePitcher&startDate=' +
    isoDay(start - day) + '&endDate=' + isoDay(start + day));
  const games = (schedule.dates ?? []).flatMap(date => date.games ?? []).filter(game =>
    gameTypes.has(game.gameType) && id(game.gamePk) &&
    Math.abs(Date.parse(game.gameDate) - start) <= 3600000 &&
    teamName(game.teams?.away?.team?.name) === teams[0] &&
    teamName(game.teams?.home?.team?.name) === teams[1]);
  if (games.length !== 1) return null;
  const game = games[0];
  if (game.status?.abstractGameState !== 'Preview' ||
      /postponed|cancel|suspend/i.test(game.status?.detailedState ?? '') ||
      game.status?.startTimeTBD || !(Date.parse(game.gameDate) > now) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(game.officialDate ?? '')) return null;

  const [group, field] = markets.get(q.market);
  const sides = [game.teams.away, game.teams.home];
  let players;
  if (group === 'pitching') {
    players = sides.map(side => side.probablePitcher);
  } else {
    if (!sides.every(side => id(side.team.id))) return null;
    const rosters = await Promise.all(sides.map(side =>
      load('v1/teams/' + side.team.id + '/roster?rosterType=active&date=' + game.officialDate)));
    players = rosters.flatMap(roster => (roster.roster ?? []).map(entry => entry.person));
  }
  const matches = new Set(players.filter(player => id(player?.id) &&
    normalize(player.fullName) === subject).map(player => player.id));
  if (matches.size !== 1) return null;
  const [playerId] = matches;
  const year = new Date(now).getUTCFullYear();
  const logs = await Promise.all([year, year - 1, year - 2].map(season =>
    load('v1/people/' + playerId + '/stats?stats=gameLog&group=' + group +
      '&season=' + season + '&sportIds=1')));
  const samples = new Map();
  const cutoff = [isoDay(now), game.officialDate].sort()[0];
  for (const { stats } of logs) {
    for (const block of stats ?? []) {
      if (block.group?.displayName !== group || block.type?.displayName !== 'gameLog') continue;
      for (const split of block.splits ?? []) {
        const stat = split.stat;
        const gamePk = split.game?.gamePk;
        const value = stat?.[field];
        if (!id(gamePk) || split.player?.id !== playerId || split.sport?.id !== 1 ||
            !gameTypes.has(split.gameType) || gamePk === game.gamePk ||
            !/^\d{4}-\d{2}-\d{2}$/.test(split.date ?? '') || split.date >= cutoff ||
            !Number.isSafeInteger(value) || value < 0 ||
            (group === 'pitching' ? stat.gamesStarted !== 1 || !(stat.battersFaced > 0) :
              !(stat.plateAppearances > 0))) continue;
        const previous = samples.get(gamePk);
        if (previous && (previous.value !== value || previous.date !== split.date)) return null;
        samples.set(gamePk, { id: String(gamePk), date: split.date, value });
      }
    }
  }
  const { key, event, market, subject: name } = q;
  return { source: 'independent-results', key, event, market, subject: name,
    playerId, gamePk: game.gamePk, samples: [...samples.values()] };
}

export async function finalMlbResult(q, load = mlbFetch, now = Date.now()) {
  if (!supportsMlbProp(q) || !id(q.playerId) || !id(q.gamePk)) return null;
  const feed = await load('v1.1/game/' + q.gamePk + '/feed/live');
  const game = feed.gameData;
  if (feed.gamePk !== q.gamePk || !gameTypes.has(game?.game?.type) ||
      !(Date.parse(game.datetime?.dateTime) < now)) return null;
  const status=game.status?.detailedState;
  if (['Canceled','Cancelled'].includes(status)) return 'void';
  if (status !== 'Final') return null;
  const [group, field] = markets.get(q.market);
  const sides = feed.liveData?.boxscore?.teams;
  const players = [sides?.away, sides?.home].flatMap(side => {
    const player = side?.players?.['ID' + q.playerId];
    return player?.person?.id === q.playerId ? [player] : [];
  });
  if (players.length !== 1) return null;
  const [player] = players;
  // Grade starters only. Sportsbook rules can differ for substitutes and voids.
  const stat = player.stats?.[group === 'hitting' ? 'batting' : group];
  if (!stat || (group === 'pitching' ? stat.gamesStarted !== 1 || !(stat.battersFaced > 0) :
    !/^[1-9]00$/.test(player.battingOrder ?? '') || !(stat.plateAppearances > 0))) return null;
  return Number.isSafeInteger(stat[field]) && stat[field] >= 0 ? stat[field] : null;
}

export async function finalMlbStat(q, load = mlbFetch, now = Date.now()) {
  const result=await finalMlbResult(q,load,now);
  return Number.isSafeInteger(result)?result:null;
}
