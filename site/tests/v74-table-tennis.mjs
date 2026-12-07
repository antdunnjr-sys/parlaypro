import assert from 'node:assert/strict';
import TT from '../pp74-table-tennis.js';
import Extra from '../pp62-extra.js';
import {parseMatches,createHandler} from '../netlify/functions/table-tennis-matches.mjs';

const now=Date.parse('2026-12-07T15:00:00Z');
const start=new Date(now+3600000).toISOString();
const match={id:'tt1',event:{name:'WTT Event'},start_time:start,discipline:'WS',status:'live',
  sides:[{side:'b',name:'Player B'},{side:'a',name:'Player A'}],score:{a:0,b:1}};
assert.deepEqual(parseMatches({data:[match,match,{...match,id:'bad',status:'unknown'}],meta:{next_page:2}}),{
  matches:[{id:'tt1',tournament:'WTT Event',date:start,discipline:'WS',status:'live',
    sides:[{name:'Player A',score:0},{name:'Player B',score:1}]}],partial:true
});
assert.equal((await createHandler({key:()=>'',publicFeed:async()=>{throw Error('Offline');}})({})).statusCode,502);
let calls=0;
const handler=createHandler({key:()=> 'test-key',now:()=>now,publicFeed:async()=>[],fetcher:async(url,options)=>{
  calls++;
  assert.match(url,/tabletennisapi\.com\/v1\/matches\?date=2026-12-07/);
  assert.equal(options.headers.Authorization,'Bearer test-key');
  return {ok:true,json:async()=>({data:[match]})};
}});
const [a,b]=await Promise.all([handler({}),handler({})]);
assert.equal(calls,1);
assert.deepEqual(a,b);
assert(!a.body.includes('test-key'));

const key='table_tennis_setka_cup';
const current=new Date();
const event={sport_key:key,id:'one',home_team:'Player B',away_team:'Player A',
  commence_time:new Date(+current+86400000).toISOString(),tournament:'Setka Cup',bookmakers:[{
    key:'book',markets:[{key:'h2h',outcomes:[{name:'Player A',price:-120},{name:'Player B',price:105}]}]
  }]};
const url='https://api.the-odds-api.com/v4/sports/'+key+'/events/one/odds';
const board=await Extra.load('Table Tennis',async body=>body.action==='manifest'?
 {entries:[{cache_key:url,fetched_at:current.toISOString()}]}:event);
assert.equal(board.entries,1);
assert.equal(board.rows.length,2);
assert.equal(TT.upcoming(board.rows).length,1);
assert.equal(TT.upcoming(board.rows)[0].tournament,'Setka Cup');
const split=await TT.load(async()=>({status:404}),async()=>board);
assert.equal(split.scores.status,'unconfigured');
assert.equal(split.scheduled.length,1);
assert.equal((await Extra.load('Table Tennis',async()=>({entries:[]}))).entries,0);
console.log('V74 table tennis score parsing, cache fallback and competition deduplication passed');
