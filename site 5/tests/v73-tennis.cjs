const assert=require('node:assert/strict');
const T=require('../pp54-tennis');
const Data=require('../pp58-data');
const now=Date.now(),start=new Date(now+3600000).toISOString();
const match={id:'123',date:start,competitors:[{athlete:{displayName:'Jane Player'}},
  {athlete:{displayName:'Alex Player'}}],status:{type:{state:'pre'}},type:{slug:'womens-singles'},
  surface:{name:'Hard'},bestOf:3,tiebreakTarget:7,finalTiebreakTarget:7};
const unknown={...match,id:'124',competitors:[{athlete:{displayName:'TBD'}},{athlete:{displayName:'Alex Player'}}]};
const events={events:[{id:'event',name:'Test Open',date:start,competitions:[match],
  groupings:[{competitions:[match,unknown,{...match,id:'125',status:{type:{state:'post'}}}]}]}]};
async function run(){
 const board=T.scoreboard(events,'WTA');
 assert.deepEqual(board.matches.map(x=>x.id),['123','125']);
 assert.equal(board.matches[0].card.competitions[0].competitors[0].team.displayName,'Jane Player');
 assert.equal(board.tournaments[0].title,'Test Open');
 assert.equal(T.verified(board.matches[0]),true);
 global.fetch=async (url,opts)=>{
  if(String(url).startsWith('https://site.api.espn.com/')){
   assert.match(String(url),/tennis\/wta\/scoreboard.*dates=\d{8}-\d{8}/);
   return {ok:true,json:async()=>events};
  }
  assert.doesNotMatch(opts.body,/refresh|provider_probe/);
  return {ok:false};
 };
 const upcoming=await Data.upcoming('WTA');
 assert.equal(upcoming.partial,false);
 assert.deepEqual(upcoming.matches.map(x=>x.id),['123']);
 assert.equal(Data.marketMode({market:'winner'}),'games');
 assert.equal(Data.marketMode({market:'aces'}),'props');
 const q={market:'aces',line:3.5,side:'over',player:1};
 assert.equal(Data.matchingQuote([q],q,0),undefined);
 assert.equal(Data.matchingQuote([q],{...q,line:4.5},1),undefined);
 assert.equal(Data.matchingQuote([q],q,1),q);
 console.log('V73 grouped tennis scoreboard, public fallback and exact quote checks passed');
}
run().catch(error=>{console.error(error);process.exitCode=1});
