import { extraHistory, mlbPropResult, tableTennisMatches, tennisOutcomes, tennisProfile } from '../lib/backend.mjs';

const routes = new Map([
  ['/api/extra-history', extraHistory],
  ['/api/mlb-prop-result', mlbPropResult],
  ['/api/table-tennis-matches', tableTennisMatches],
  ['/api/tennis-outcomes', tennisOutcomes],
  ['/api/tennis-profile', tennisProfile]
]);

// Netlify reads these public paths from the function's static configuration.
export const config = {
  path: ['/api/extra-history', '/api/mlb-prop-result', '/api/table-tennis-matches',
    '/api/tennis-outcomes', '/api/tennis-profile']
};

export default async function api(request) {
  const url = new URL(request.url);
  const handler = routes.get(url.pathname);
  if (!handler) return Response.json({error: 'Route unavailable'}, {status: 404});
  if (request.method !== 'GET') {
    return Response.json({error: 'Method not allowed'}, {status: 405, headers: {Allow: 'GET'}});
  }
  const queryStringParameters = Object.create(null);
  for (const [key,value] of url.searchParams) {
    if (!Object.hasOwn(queryStringParameters,key)) queryStringParameters[key]=value;
  }
  const result = await handler({httpMethod: request.method, queryStringParameters});
  return new Response(result.body, {status: result.statusCode, headers: result.headers});
}
