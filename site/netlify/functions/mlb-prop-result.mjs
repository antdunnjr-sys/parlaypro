import { finalMlbResult } from '../lib/mlb-prop-data.mjs';

export async function handler(event) {
  const q = event.queryStringParameters ?? {};
  const response = (statusCode, body) => ({
    statusCode,
    headers: { 'Content-Type': 'application/json',
      'Cache-Control': statusCode === 200 ? 'public, max-age=300' : 'no-store' },
    body: JSON.stringify(body)
  });
  try {
    const value = await finalMlbResult({ key: 'baseball_mlb', market: q.market,
      playerId: Number(q.playerId), gamePk: Number(q.gamePk) });
    return value === null ? response(404, { error: 'Final starter stat unavailable' }) :
      response(200, value === 'void' ? { result: 'void' } : { value });
  } catch {
    return response(503, { error: 'MLB result unavailable' });
  }
}
