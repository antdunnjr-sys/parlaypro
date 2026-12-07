/* The server timestamps authenticated predictions. Browser outcomes stay local. */
(() => {
  const sent = new Map();
  const table = 'pp_accuracy_predictions';
  let owner = null;
  let snapshot = null;
  let change = 0;
  let status = 'Sign in to record new predictions for cloud settlement.';
  let readPending = null;
  if (typeof ppDB === 'undefined' || !ppDB?.auth) return;
  function show() {
    if (pp38Mode === 'accuracy') pp38Render();
  }
  function session(next) {
    if (owner === next) return;
    owner = next;
    change++;
    snapshot = null;
    readPending = null;
    status = owner ? 'Checking cloud validation ledger…' :
      'Sign in to record new predictions for cloud settlement.';
    if (owner) refresh();
    else show();
  }
  ppDB.auth.onAuthStateChange((_, current) => {
    setTimeout(() => session(current?.user?.id ?? null), 0);
  });

  async function record(row) {
    if (!owner || !row.quote) return;
    const key = JSON.stringify([owner, PP71Accuracy.pickKey(row.quote, row.start)]);
    if (sent.get(key)>Date.now()) return;
    if (sent.size >= 10000) sent.delete(sent.keys().next().value);
    sent.set(key, Infinity);
    const epoch = change;
    try {
      const { error } = await ppDB.from(table).insert({
        prediction_id: row.id, sport: row.sport, market: row.market, model: row.model,
        probability: row.p, push_probability: row.push || 0, starts_at: new Date(row.start).toISOString(),
        quote: { ...row.quote, price: row.price ?? null, book: row.book ?? null }
      });
      if (error && error.code !== '23505') throw error;
    } catch {
      sent.set(key, Date.now()+60000);
      if (epoch === change) status = 'Cloud recording unavailable. Check the accuracy table and sign-in.';
    }
  }

  function refresh() {
    if (!owner || readPending) return readPending;
    const epoch = change;
    readPending = (async () => {
      try {
        const { data, error } = await ppDB.from(table).select(
          'prediction_id,sport,market,model,probability,push_probability,starts_at,recorded_at,settled_at,result,quote')
          .eq('owner_id', owner).not('result','is',null)
          .order('starts_at', { ascending: false }).order('prediction_id').limit(1000);
        if (error) throw error;
        if (epoch !== change) return;
        snapshot = data.map(PP71Accuracy.fromCloud);
        status = snapshot.length + ' recent settled predictions from this account' +
          (snapshot.length === 1000 ? ' · latest 1,000 shown.' : '.');
      } catch {
        if (epoch === change) status = 'Cloud ledger unavailable. Check the accuracy table and sign-in.';
      } finally {
        if (epoch === change) {
          readPending = null;
          show();
        }
      }
    })();
    return readPending;
  }
  window.PP71Cloud = { record, refresh, rows: () => snapshot, status: () => status };
})();
