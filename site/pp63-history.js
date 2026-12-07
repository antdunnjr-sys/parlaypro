/* Share history requests and queue bursts from the scanner and research board. */
(function (root) {
  const cache = new Map();
  const pending = new Map();
  const queue = [];
  let active = 0;
  const key = q => JSON.stringify([q.key, q.event, q.market, q.subject, q.match, q.start]);

  function cached(k) {
    const entry = cache.get(k);
    return entry?.until > Date.now() ? entry : null;
  }

  function get(q) {
    return cached(key(q))?.history ?? null;
  }

  async function request(q) {
    try {
      const { key, event, market, subject, match, start } = q;
      const params = new URLSearchParams({ key, event, market, subject, match, start });
      const response = await fetch('/.netlify/functions/extra-history?' + params,
        { signal: AbortSignal.timeout(12000) });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  function drain() {
    while (active < 4 && queue.length) {
      const { k, q, resolve } = queue.shift();
      active++;
      request(q).then(history => {
        if (cache.size >= 200) cache.delete(cache.keys().next().value);
        cache.set(k, { history, until: Date.now() + (history ? 300000 : 15000) });
        pending.delete(k);
        active--;
        resolve(history);
        drain();
      });
    }
  }

  function load(q) {
    const k = key(q);
    const entry = cached(k);
    if (entry) return Promise.resolve(entry.history);
    if (pending.has(k)) return pending.get(k);
    const promise = new Promise(resolve => queue.push({ k, q, resolve }));
    pending.set(k, promise);
    drain();
    return promise;
  }
  root.PP63History = { get, load, attempted: q => !!cached(key(q)) };
})(typeof window === 'undefined' ? globalThis : window);
