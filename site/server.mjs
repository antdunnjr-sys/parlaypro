import { createLiveCache } from './live-cache.mjs';
import { createPointsCapture } from './nba-points-ingest.mjs';
const pointsCapture = createPointsCapture();
import { createTeamCapture } from './nba-team-ingest.mjs';
const teamCapture=createTeamCapture();
const liveCache = createLiveCache({pointsCapture,teamCapture});
import {createAssists} from './nba-assists-shadow.mjs';
const assistsEngine=createAssists();
import {createPointsRatings} from './nba-points-rating.mjs';
const pointsEngine=createPointsRatings();
import {createWinnerRelease} from './nba-winner-release.mjs';
const winnerRelease=createWinnerRelease();
void pointsEngine.load();
void assistsEngine.load();
import { createHistory } from './history-cache.mjs';
const history = createHistory();
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { handler as extraHistory } from './netlify/functions/extra-history.mjs';
import { handler as mlbPropResult } from './netlify/functions/mlb-prop-result.mjs';
import { handler as tableTennisHistory } from './netlify/functions/table-tennis-history.mjs';
import { handler as tableTennisMatches } from './netlify/functions/table-tennis-matches.mjs';
import { handler as tennisOutcomes } from './netlify/functions/tennis-outcomes.mjs';
import { handler as tennisProfile } from './netlify/functions/tennis-profile.mjs';

const functions = new Map([
  ['extra-history', extraHistory],
  ['mlb-prop-result', mlbPropResult],
  ['table-tennis-matches', tableTennisMatches],
  ['table-tennis-history', tableTennisHistory],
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
  if (url.pathname === '/healthz') return json(res, 200, { status: 'ok', version: 112, rssMiB: Math.round(process.memoryUsage().rss/1048576), live: liveCache.metrics(), nbaPointsHistory: pointsCapture.metrics(), nbaWinnerInputs: teamCapture.metrics(), nbaAssists: assistsEngine.metrics(), nbaPointsRatings: pointsEngine.metrics(), nbaWinnerRatings: winnerRelease.metrics() });
  if (url.pathname === '/api/live-news') { const result=await liveCache('news',url.searchParams.get('path')||'', ''); return json(res,result.status,result.data,{'Cache-Control':'no-store'}); }

  if (url.pathname === '/api/live-scoreboard' || url.pathname === '/api/live-summary') {
    const kind = url.pathname.endsWith('scoreboard') ? 'scoreboard' : 'summary';
    const feedPath=url.searchParams.get('path')||'', feedId=url.searchParams.get(kind==='scoreboard'?'day':'event')||'';
    const result=await liveCache(kind,feedPath,feedId);
    let data=result.data;
    if(kind==='scoreboard'&&feedPath==='basketball/nba'&&result.status===200){
      try{data=await winnerRelease.scoreboard(data,feedId);}catch{/* existing scoreboards stay available */}
    }
    return json(res,result.status,data,{'Cache-Control':'no-store'});
  }
  if (url.pathname === '/api/player-history') {
    const key=url.searchParams.get('path') || '';
    const event=/^[1-9]\d{0,13}$/.test(url.searchParams.get('nbaEvent')||'')?url.searchParams.get('nbaEvent'):null;
    const result = await history(key);
    let estimate=null,pts=null;
    if(event&&result.status===200&&!result.stale&&!result.source&&key.startsWith('/basketball/nba/')){
      const fixture=liveCache.nbaFixture(event);
      if(fixture){
        const r=await Promise.allSettled([assistsEngine.inflate(result.data,key,fixture),pointsEngine.score(key,fixture)]);
        estimate=r[0].status==='fulfilled'?r[0].value:null;
        pts=r[1].status==='fulfilled'?r[1].value:null;
      }
    }
    return json(res, result.status, estimate||pts?{...result.data,...(estimate?{pp185Assists:estimate}:{}),...(pts?{pp146Points:pts}:{})}:result.data, {'Cache-Control': event?'no-store':result.status===200&&!result.stale?'public, max-age=300':'no-store', ...(result.stale?{'X-PP-Cache':'stale'}:{}), ...(result.data?.historySource?{'X-PP-History-Source':result.data.historySource,'X-PP-History-Partial':'true'}:{})});
  }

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
  if (!/^(?:index\.html|tennis-preview\.html|tennis-schedule\.html|pp[\w-]+\.js)$/.test(asset)) {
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

export function createApp({serveRequest=serve}={}) {
  let active=0, historical=0, news=0;
  const server=createServer((req, res) => {
    if(req.url.length>4096)return json(res,414,{error:"URL too long"});
    const api=/^\/(api|\.netlify\/functions)\//.test(req.url);
    let path;try{path=new URL(req.url,"http://localhost").pathname;}catch{return json(res,400,{error:"Invalid URL"});}
    const isHistory=/^\/(?:api|\.netlify\/functions)\/(?:player-history|extra-history|tennis-profile|table-tennis-history)$/.test(path);
    const isNews=path==="/api/live-news";
    if(api&&(active>=24||(isHistory&&historical>=16)||(isNews&&news>=2)||process.memoryUsage().rss>400*1024*1024))return json(res,503,{error:"Service busy"},{"Retry-After":"5"});
    if(api)active++;if(isHistory)historical++;if(isNews)news++;
    serveRequest(req, res).catch(error => {
      console.error('ParlayPulse request failed:', error.name);
      if (res.headersSent) return res.end();
      json(res, 500, { error: 'Request failed' });
    }).finally(()=>{if(api)active--;if(isHistory)historical--;if(isNews)news--;});
  });
  server.maxConnections=128;server.requestTimeout=15000;server.headersTimeout=10000;
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(Number(process.env.PORT || 3000), '0.0.0.0', () => {
    console.log('ParlayPulse web service listening');
  });
}
