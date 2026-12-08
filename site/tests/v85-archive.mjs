import assert from 'node:assert/strict';import {createHistory} from '../history-cache.mjs';
const env={PP84_ARCHIVE_ENABLED:'true',SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'test'};
const f=async url=>String(url).includes('pp84_player_game_stats')?Response.json([{event_id:'12',game_date:'2025-01-01',category:'general',stats:{PTS:0,REB:5}}]):new Response('',{status:503});
const r=await createHistory({env,fetcher:f})('/basketball/nba/athletes/123/gamelog');assert.equal(r.status,200);assert.equal(r.stale,true);assert.equal(r.source,'archive');assert.deepEqual(r.data.seasonTypes[0].categories[0].events[0].stats,[0,5]);console.log('Archive fallback passed');
