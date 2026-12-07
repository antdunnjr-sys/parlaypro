import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { handler as extraHistory } from './netlify/functions/extra-history.mjs';
import { handler as mlbPropResult } from './netlify/functions/mlb-prop-result.mjs';
import { handler as tableTennisMatches } from './netlify/functions/table-tennis-matches.mjs';
import { handler as tennisOutcomes } from './netlify/functions/tennis-outcomes.mjs';
import { handler as tennisProfile } from './netlify/functions/tennis-profile.mjs';

const functions = new Map([
  ['extra-history', extraHistory],
  ['mlb-prop-result', mlbPropResult],
  ['table-tennis-matches', tableTennisMatches],
  ['tennis-outcomes', tennisOutcomes],
  ['tennis-profile', tennisProfile]
]);
const mime = { html: 'text/html', js: 'application/javascript' };

function json(res, status, data, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(JSON.stringify(data));
}

async function serve(req, res) {
  const url = new URL(req.url, 'http://localhost');
  if (!['GET', 'HEAD'].includes(req.method)) {
    return json(res, 405, { error: 'Method not allowed' }, { Allow: 'GET, HEAD' });
  }
  if (url.pathname === '/healthz') return json(res, 200, { status: 'ok' });

  const route = url.pathname.match(/^\/(?:api|\.netlify\/functions)\/([a-z-]+)$/);
  if (route) {
    const handler = functions.get(route[1]);
    if (!handler) return json(res, 404, { error: 'Route unavailable' });
    const queryStringParameters = Object.create(null);
    for (const [key, value] of url.searchParams) {
      if (!Object.hasOwn(queryStringParameters, key)) queryStringParameters[key] = value;
    }
    const result = await handler({ httpMethod: 'GET', queryStringParameters });
    res.writeHead(result.statusCode, result.headers ?? {});
    return res.end(req.method === 'HEAD' ? undefined : result.body);
  }

  // Only the public page and its browser scripts are served from this tree.
  const asset = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (!/^(?:index\.html|pp[\w-]+\.js)$/.test(asset)) {
    return json(res, 404, { error: 'File unavailable' });
  }
  try {
    const file = await readFile(new URL(asset, import.meta.url));
    res.writeHead(200, { 'Content-Type': mime[asset.split('.').at(-1)] + '; charset=utf-8',
      'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : file);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    json(res, 404, { error: 'File unavailable' });
  }
}

export function createApp() {
  return createServer((req, res) => {
    serve(req, res).catch(error => {
      console.error('ParlayPulse request failed:', error.name);
      if (res.headersSent) return res.end();
      json(res, 500, { error: 'Request failed' });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(Number(process.env.PORT || 3000), '0.0.0.0', () => {
    console.log('ParlayPulse web service listening');
  });
}
