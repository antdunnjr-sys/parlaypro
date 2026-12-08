const assert = require('node:assert/strict');
const fs = require('node:fs');
const Extra = require('../pp62-extra');

async function run() {
  const now = Date.now();
  const start = new Date(now + 3600000).toISOString();
  const epl = 'soccer_epl';
  const movi = 'https://moviodds.com/odds?groups=40&sport=soccer';
  const eventOdds = 'https://api.the-odds-api.com/v4/sports/soccer_epl/events/one/odds';
  const entry = url => ({cache_key:url, fetched_at:new Date(now).toISOString()});
  const starters = [{name:'Home',price:-120},{name:'Away',price:200},{name:'Draw',price:245}];
  const markets = [{key:'h2h',outcomes:starters}];
  const match = {
    id:'one', home_team:'Home', away_team:'Away', commence_time:start,
    bookmakers:[{key:'other-book',markets}]
  };
  const moviMatch = {
    id:'movi-one', league:'England Premier League', home:'Home', away:'Away',
    kickoff_utc:start, in_play:false,
    quotes:[{label:'Home',odds_dec:1.8},{label:'Away',odds_dec:3},{label:'Draw',odds_dec:3.1}]
      .map(quote=>({...quote,group_id:'40'}))
  };
  const soccer = await Extra.load('Soccer', async request => {
    if (request.action === 'manifest') return {entries:[entry(movi),entry(eventOdds),entry(eventOdds)]};
    assert.equal(request.refresh,false);
    if(request.url===movi) return {matches:[
      moviMatch,{...moviMatch,id:'live',in_play:true},
      {...moviMatch,id:'youth',league:'England Premier League U21'},
      {...moviMatch,id:'suspended',quotes:[{...moviMatch.quotes[0],suspended:true},...moviMatch.quotes.slice(1)]}
    ]};
    return {data:[match,{...match,id:'wrong-sport',sport_key:'baseball_mlb'}]};
  });
  assert.equal(soccer.rows.length,6);
  assert(soccer.rows.every(q => q.key===epl && q.threeWay && q.hitProb===null));
  assert.deepEqual(soccer.rows.filter(q=>q.book==='bet365').map(q=>q.price),[-125,200,210]);

  const mlb = await Extra.load('MLB', async request => {
    if (request.action === 'manifest') return {entries:[]};
    assert.match(request.url,/baseball_mlb\/odds/);
    assert.equal(request.refresh,false);
    return {at:now,body:[{...match,sport_key:'baseball_mlb'}]};
  });
  assert(mlb.rows.some(q=>q.game));
  const fallback = await Extra.scoreboards('Women’s soccer','NWSL',async url => {
    assert.match(url,/soccer\/usa\.nwsl\/scoreboard\?dates=\d{8}$/);
    return {ok:true,json:async()=>({events:[{date:start,competitions:[{competitors:[
      {team:{displayName:'Home'}},{team:{displayName:'Away'}}
    ]}]}]})};
  });
  assert.equal(fallback.matches[0].match,'Home vs Away');
  assert.equal(fallback.partial,false);
  const html=fs.readFileSync('index.html','utf8');
  assert.match(html, /id="pp-bottom"[^>]*><button class="nav-tab-btn" data-tab="live"/);
  assert.match(html, /#pp-bottom button\{[^}]*border:1px solid #ededed/);
  console.log('V79 soccer provider, MLB merged cache, schedule fallback and Live navigation checks passed');
}
run().catch(error=>{console.error(error);process.exitCode=1});
