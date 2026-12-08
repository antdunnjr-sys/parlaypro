const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
const data=require('../pp58-data');
const tennis=require('../pp54-tennis');
const rating=require('../pp62-rating');

async function run(){
 const date=new Date(Date.now()+2*86400000).toISOString();
 const match={names:['A Player','B Player'],date,tour:'ATP',tournament:'Next Gen ATP Finals',
   id:'123',best:5,surface:'Hard',target:7,finalTarget:7};
 const outcome={name:'Over',description:'A Player',point:8.5,price:-110};
 const event={id:'prop-1',tour:'ATP',home_team:'A Player',away_team:'B Player',commence_time:date,
   bookmakers:[{key:'book',markets:[{key:'player_aces',outcomes:[outcome]},
     {key:'player_aces',period:'s1',outcomes:[{...outcome,point:2.5}]}]}]};
 const source=fs.readFileSync(require.resolve('../../odds-cache.ts'),'utf8');
 const block=source.slice(source.indexOf('function tennisCatalog'),source.indexOf('// Forecast in provider-specific units'));
 const context={URLSearchParams,upcomingExtra:()=>true};
 vm.runInNewContext(ts.transpileModule(block,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
 const calls=[];
 const {jobs}=await context.tennisJobs({ATP:[{...match,startsAt:date}]},'slot',async url=>{
   calls.push(url);
   if(url.endsWith('/sports'))return [{key:'tennis',active:true}];
   assert(url.endsWith('/tennis/events'));
   return [event];
 });
 assert.equal(calls.length,2);
 assert.equal(jobs.length,1);
 const bulk=new URL(jobs[0].url);
 bulk.searchParams.sort();
 assert(bulk.searchParams.get('markets').split(',').includes('player_aces'));
 assert(bulk.searchParams.get('markets').split(',').includes('player_double_faults'));
 global.fetch=async (_url,options)=>{
   const request=JSON.parse(options.body);
   if(request.action==='manifest')return {ok:true,json:async()=>({entries:[
     {cache_key:'https://api.prop-line.com/v1/sports/tennis/events/123/markets'}
   ]})};
   assert.equal(request.refresh,false);
   assert.equal(request.url,bulk.toString());
   return {ok:true,json:async()=>[event],headers:new Headers({'x-pp-fetched-at':new Date().toISOString()})};
 };
 const board=await data.quoteBoard(match);
 assert(board.available&&board.matched&&!board.incomplete);
 assert.deepEqual(board.quotes.map(q=>[q.market,q.line]),[['aces',8.5]]);
 assert.equal((await data.quoteBoard({...match,names:['A Player','Other']})).matched,false);
 assert.equal((await data.quoteBoard({...match,tour:'WTA'})).matched,false);
 assert.equal(tennis.verified(match),false);
 assert.equal(await rating.rate(match,{market:'aces',line:8.5,side:'over'},0,()=>{throw Error('No rating request expected');}),null);
 console.log('V80 one bulk request, cache fallback, exact props and Next Gen rating guard passed');
}
run().catch(error=>{console.error(error);process.exitCode=1});
