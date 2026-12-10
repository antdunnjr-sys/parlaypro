import {createHash} from 'node:crypto';
import {boundedJson} from './history-cache.mjs';
import {adapt} from './nba-assists-history.mjs';
const MODEL='beeef890dfc065dc2a602308be1f00152b5cdc51938b988f17733168503cb551';
const SEED='112ae695d736a1ae28537d951fbbe119e59a4edad0c9f8602bb766ce9179efc4';
const DAY=86400000, finite=Number.isFinite, clip=(x,a,b)=>Math.max(a,Math.min(b,x));
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
const windowMean=(a,n,min)=>a.length>=min&&a.slice(0,n).every(finite)?mean(a.slice(0,n)):NaN;
function tree(model,f){let v=model.base;for(const t of model.trees){let i=0;while(!t[i][6]){const n=t[i],x=f[model.features[n[1]]];i=(finite(x)?x<=n[2]:n[3])?n[4]:n[5];}v+=t[i][0];}return v;}
export function parameterize(model,logs,tip){
 const a=logs.slice(0,20), y=a.map(g=>g.AST), mins=a.map(g=>g.USAGE), usage=a.map(g=>g.FGA+.44*g.FTA+g.TO);
 if(a.length<8||!usage.slice(0,10).every(finite))return null;
 const m3=windowMean(mins,3,3),m10=windowMean(mins,10,5),m20=windowMean(mins,20,5),u10=windowMean(usage,10,5);
 const rest=clip(Math.floor((Date.parse(tip.slice(0,10))-Date.parse(a[0].date.slice(0,10)))/DAY),0,30),f={m3,m10,m20,u10,rest,role:m3-m20};
 if(!Object.values(f).every(finite)||m10<10||rest>30)return null;
 const work=clip(tree(model.minutes,f),1,48), r=y.map((v,i)=>v/Math.max(1,mins[i]));
 const sd=Math.sqrt(variance(y));Object.assign(f,{rate3:windowMean(r,3,3),rate10:windowMean(r,10,5),rate20:windowMean(r,20,5),base:windowMean(y,10,5),sd});
 const m=model.markets.AST, mu=Math.max(.00001,work*tree(m.rate,f)), varianceOut=Math.max(.5*m.residualVariance+.5*sd**2,mu+1e-5);
 return [mu,varianceOut,work].every(finite)?{mu,variance:varianceOut,work}:null;
}
function variance(x){return x.length>1?x.reduce((s,v)=>s+(v-mean(x))**2,0)/(x.length-1):NaN;}
export function createAssists({env=process.env,fetcher=fetch,clock=Date.now}={}){
 let origin=null;const key=env.SUPABASE_SERVICE_ROLE_KEY;
 try{const u=new URL(env.SUPABASE_URL);if(u.protocol==='https:'&&/^[a-z0-9]+\.supabase\.co$/.test(u.hostname)&&key&&env.PP_NBA_ASSISTS_V185!=='false')origin=u.origin;}catch{}
 let stored=null,pending=null,retryAt=0;
 const stats={status:origin?'configured':'disabled',calculated:0,missingFixture:0,missingHistory:0,privateLoadFailed:0};
 async function getRPC(rpc,digest){
   const r=await fetcher(origin+'/rest/v1/rpc/'+rpc,{method:'POST',redirect:'error',
    headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(1700)});
   if(!r.ok){await r.body?.cancel();throw Error('private data unavailable');}
   const rows=await boundedJson(r,500000),q=rows[0];
   if(rows.length!==1||typeof q?.payload!=='string'||q.digest!==digest||createHash('sha256').update(q.payload).digest('hex')!==digest)throw Error('private data identity mismatch');
   return JSON.parse(q.payload);
 }
 function load(){
   if(stored)return Promise.resolve(stored);
   if(pending)return pending;
   if(!origin||retryAt>clock())return Promise.resolve(null);
   pending=Promise.all([getRPC('pp_nba_get_assists_model',MODEL),getRPC('pp_nba_get_assists_fixture_seed',SEED)]).then(([model,seed])=>{
    const finals=new Map(Object.entries(seed).map(([id,v])=>[id,{id,startsAt:new Date(v[0]).toISOString(),final:true,home:v[3],away:v[4]}]));
    stats.status='ready';return stored={model,finals};
   }).catch(()=>{stats.privateLoadFailed++;stats.status='private-data-unavailable';retryAt=clock()+60000;return null;}).finally(()=>pending=null);
   return pending;
 }
 const inflate=async(data,path,fixture)=>{
   if(!/^\/basketball\/nba\/athletes\/[1-9]\d{0,13}\/gamelog$/.test(path)||data?.historyPartial)return null;
   const now=clock(), g=fixture?.id&&fixture.status==='pre'&&!/POSTPON|CANCEL|SUSPEND|DELAY/.test(fixture.statusName||'')&&
   Date.parse(fixture.startsAt)>now&&Date.parse(fixture.startsAt)-now<=24*3600000?fixture:null;
   if(!g){stats.missingFixture++;return null;}
   const base=await load();if(!base)return null;
   const h=adapt({payload:data,fixture:{...g,sport:'NBA'},now,cacheReadAt:new Date(now).toISOString(),verifiedFinals:base.finals});
   if(!h.ok){stats.missingHistory++;return null;}
   // Never select older rows while dropping a more recent claimed finished game in an uncovered index gap.
   const fresh=Date.parse(h.logs[0].date);
   if(Object.entries(data.events||{}).some(([id,e])=>id!==String(g.id)&&e.leagueAbbreviation==='NBA'&&
       ['W','L'].includes(e.gameResult)&&Date.parse(e.gameDate)+DAY<=now&&Date.parse(e.gameDate)>fresh&&!base.finals.has(id))){
     stats.missingHistory++;return null;
   }
   const f=parameterize(base.model,h.logs,new Date(Date.parse(g.startsAt)).toISOString());
   if(!f){stats.missingHistory++;return null;}
   stats.calculated++;
   return {...f,playerId:path.split('/')[4],fixtureId:String(g.id),tip:Date.parse(g.startsAt),ratedAt:now,
      validUntil:Math.min(Date.parse(g.startsAt),now+60*60000),n:h.n,model:'V185'};
 };
 return {inflate,load,metrics:()=>({...stats})};
}
