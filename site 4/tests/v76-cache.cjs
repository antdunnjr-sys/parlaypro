const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
const {cacheFetch}=require('../pp58-data');
const Extra=require('../pp62-extra');
const M=require('../pp63-models');

async function run(){
 const source=fs.readFileSync(require.resolve('../../odds-cache.ts'),'utf8').split('// Reserve independent capacity')[1];
 const releases=[];
 const boundedJson=async req=>req.json();
 const ctx={boundedJson,respond:(value,status)=>({value,status}),Deno:{serve:fn=>{ctx.serve=fn}},
  handler:async (_,input)=>{if(input.refresh)await new Promise(r=>releases.push(r));return {status:200,input}}};
 vm.runInNewContext(ts.transpileModule(source.slice(source.indexOf('function cacheRequestLane')),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,ctx);
 const request=(body)=>({method:'POST',json:async()=>body});
 const one=ctx.serve(request({refresh:true,url:'provider'}));
 const two=ctx.serve(request({refresh:true,url:'provider'}));
 assert.equal((await ctx.serve(request({refresh:true,url:'provider'}))).status,503);
 assert.equal((await ctx.serve(request({action:'manifest'}))).status,200);
 assert.equal((await ctx.serve(request({refresh:false,url:'provider'}))).status,200);
 assert.equal((await ctx.serve(request({action:'publish_games'}))).status,503);
 assert.equal((await ctx.serve(request({action:'scheduled_refresh',refresh:false}))).status,503);
 releases.forEach(fn=>fn());
 await Promise.all([one,two]);

 let retries=0,active=0,maximum=0;
 const read={body:JSON.stringify({action:'manifest'})};
 await Promise.all(Array.from({length:5},()=>cacheFetch('https://cache.invalid',read,async()=>{
  active++;maximum=Math.max(active,maximum);await new Promise(done=>setImmediate(done));active--;
  return {status:++retries===1?503:200,headers:new Headers({'retry-after':'0'})};
 })));
 assert.equal(maximum,2);
 assert.equal(retries,6);
 let refreshAttempts=0;
 const refresh=await cacheFetch('https://cache.invalid',{body:JSON.stringify({refresh:true,url:'provider'})},
  async()=>{refreshAttempts++;return {status:503}});
 assert.equal(refresh.status,503);
 assert.equal(refreshAttempts,1);

 const now=Date.now(),start=new Date(now+3600000).toISOString();
 const {rows}=await Extra.load('NCAAW',async request=>{
  assert.equal(request.refresh,false);
  assert.match(request.url,/basketball_wncaab\/odds/);
  return {at:now-5,body:[{home_team:'Home University',away_team:'Away University',
   commence_time:start,bookmakers:[{key:'book',markets:[
    {key:'h2h',outcomes:[{name:'Home University',price:-110}]},
    {key:'player_points',outcomes:[{name:'Over',description:'Player',point:10,price:-110}]}
   ]}]}]};
 });
 assert.equal(rows.length,1);
 assert.equal(rows[0].key,'basketball_wncaab');
 const q=rows[0];
 const history={key:q.key,event:q.event,market:q.market,subject:q.subject,source:'independent-results',
  samples:Array.from({length:24},(_,i)=>({id:String(i),date:new Date(now-(i+1)*86400000).toISOString(),value:i%3-1}))};
 assert.match(M.raw(q,history,now).model,/college basketball/);
 console.log('V76 independent cache capacity, read retries and NCAAW game-line checks passed');
}
run().catch(e=>{console.error(e);process.exitCode=1});
