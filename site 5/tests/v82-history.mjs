import assert from 'node:assert/strict';
import {createHistory} from '../history-cache.mjs';
const payload={seasonTypes:[{categories:[{events:[{eventId:'1'}]}]}]};let calls=0;const h=createHistory({env:{},fetcher:async()=>{calls++;return new Response(JSON.stringify(payload));}});const path='/football/nfl/athletes/123/gamelog';assert.equal((await h('/evil')).status,400);const a=await Promise.all([h(path),h(path)]);assert.equal(a[0].status,200);assert.equal(a[1].status,200);assert.equal(calls,1);await h(path);assert.equal(calls,1);console.log('V82 cache tests passed');
