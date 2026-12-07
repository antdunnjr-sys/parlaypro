import { settlePending } from '../lib/accuracy-settlement.mjs';

export const config = { schedule: '*/15 * * * *' };

export default async function () {
  const url = process.env.SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return Response.json({ status: 'Cloud settlement is unconfigured' });
  const headers = { apikey: secret, Authorization: 'Bearer ' + secret,
    'Content-Type': 'application/json' };
  async function request(path, init) {
    const response = await fetch(new URL('/rest/v1/' + path, url), {
      ...init, headers: { ...headers, ...init.headers }, signal: AbortSignal.timeout(4500)
    });
    if (!response.ok) throw Error('Accuracy ledger HTTP ' + response.status);
    return response.json();
  }
  try {
    const report = await settlePending({ database: {
      claim: () => request('rpc/pp_accuracy_claim', { method: 'POST', body: JSON.stringify({ p_limit: 16 }) }),
      finish: async (row, result, settledAt) => {
        const filter = new URLSearchParams({ owner_id: 'eq.' + row.owner_id,
          prediction_id: 'eq.' + row.prediction_id, result: 'is.null',
          last_checked_at: 'eq.' + row.last_checked_at, select: 'prediction_id' });
        const saved = await request('pp_accuracy_predictions?' + filter, {
          method: 'PATCH', headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ result, settled_at: settledAt })
        });
        return saved.length === 1;
      }
    } });
    return Response.json(report, { status: report.failures ? 502 : 200 });
  } catch {
    return Response.json({ error: 'Cloud settlement failed' }, { status: 503 });
  }
}
