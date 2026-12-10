import {createHash} from 'node:crypto';
import {boundedJson} from './history-cache.mjs';
const ID=/^[1-9]\d{0,13}$/;
const DIGEST='a3a8ae173f3f5123ac761255511a113684b937ca44f492521c1c6cd7da6cb8dd';
const BOOT='385a148aa008e6ba9c5dccf198ab20921166df4ea83270851abc242b9a43c60f';
const DAY=86400000,sum=x=>x.reduce((a,b)=>a+b,0),mean=x=>sum(x)/x.length;
const sd=(x,n)=>Math.sqrt(sum(x.map(y=>(y-mean(x))**2))/(x.length-n));
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const ts=x=>typeof x==='string'&&/(?:Z|[+-]\d\d:\d\d)$/.test(x)?Date.parse(x):NaN;
const team=x=>typeof x==='string'&&/^[A-Z]{3}$/.test(x);
const logistic=x=>1/(1+Math.exp(-x));
export function pointsFeatureVector(bundle,fixture,now){
 const tip=Date.parse(fixture?.startsAt),id=String(fixture?.id||'');
 if(!ID.test(id)||!Number.isFinite(tip)||now>=tip||tip-now>DAY)return null;
 const local=fmt.format(tip), slots=new Map();
 function keep(g,obs,ing,day){
  const [eid,start,,tm,points,mins,fga,fta,starter]=g||[];
  const st=ts(start);
  if(eid===id||!ID.test(eid||'')||!Number.isFinite(st)||!Number.isFinite(obs)||!Number.isFinite(ing)||
    obs<=st||obs>ing||ing>=now||st>now-8*3600000||day!==fmt.format(st)||day>=local||!team(tm)||
    ![points,fga,fta].every(x=>Number.isInteger(x)&&x>=0&&x<=200)||!Number.isFinite(mins)||mins<=0||mins>65||typeof starter!=='boolean')return;
  slots.set(eid,{eid,start:st,tm,points,mins,fga,fta,starter});
 }
 const a=bundle?.archive, archiveAt=ts(a?.accepted_at);
 if(a?.batch_sha256===BOOT&&Array.isArray(a.rows))for(const r of a.rows)keep(r,archiveAt,archiveAt,r?.[2]);
 if(Array.isArray(bundle?.recent))for(const z of bundle.recent){
  const p=z?.p;if(!p)continue;
  keep([z.event_id,z.tip,z.day,p.team,p.points,p.minutes,p.fga,p.fta,p.starter],ts(z.observed_at),ts(z.ingested_at),z.day);
 }
 const rows=[...slots.values()].sort((a,b)=>a.start-b.start||a.eid.localeCompare(b.eid)).slice(-20), n=rows.length;
 if(n<5||now-rows.at(-1).start>30*DAY)return null;
 const x=rows.map(r=>r.points),m=rows.map(r=>r.mins),ten=rows.slice(-10),five=rows.slice(-5),eight=rows.slice(-8),
   pp=sum(x),mt=sum(m),last=rows.at(-1);
 return {lastTeam:last.tm,n,
  features:[(sum(x.slice(-10))+Math.max(0,6-n)*12)/(ten.length+Math.max(0,6-n)),(pp+72)/(n+6),sd(x,1),
    mean(x.slice(-3)),mean(m.slice(-3)),mean(m.slice(-10)),mean(m),sd(m,0),(pp+25*.45)/(mt+25),
    (sum(five.map(z=>z.points))+25*.45)/(sum(five.map(z=>z.mins))+25),
    (pp+90*.45)/(mt+90),mean(ten.map(z=>z.fga)),mean(ten.map(z=>z.fta)),mean(eight.map(z=>Number(z.starter))),
    n,Math.min((now-last.start)/DAY,365),0]};
}
export function v146Tail(model,features,line){
 const f=[...features,line];if(f.length!==model.features.length||!f.every(Number.isFinite)||line%1!==.5)return null;
 let z=model.base;
 for(const tr of model.trees){let j=0;while(!tr[j][5]){const r=tr[j];j=f[r[1]]<=r[2]?r[3]:r[4];}z+=tr[j][0];}
 const p=Math.min(1-1e-7,Math.max(1e-7,logistic(z)));
 return logistic(model.calibration[0]*Math.log(p/(1-p))+model.calibration[1]);
}
export function createPointsRatings({env=process.env,fetcher=fetch,clock=Date.now}={}){
 let origin=null;const key=env.SUPABASE_SERVICE_ROLE_KEY;
 try{const u=new URL(env.SUPABASE_URL);if(u.protocol==='https:'&&/^[a-z0-9]+\.supabase\.co$/.test(u.hostname)&&key&&env.PP_NBA_POINTS_V146!=='false')origin=u.origin;}catch{}
 let model=null,loading=null,retryAt=0;const handles=new Map(),pending=new Map();
 const stats={status:origin?'configured':'disabled',calculated:0,noHistory:0,failed:0};
 async function query(rpc,param,limit){
  const r=await fetcher(origin+'/rest/v1/rpc/'+rpc,{method:'POST',redirect:'error',signal:AbortSignal.timeout(1900),
   headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(param)});
  if(!r.ok){await r.body?.cancel();throw Error('private input issue');}
  return boundedJson(r,limit);
 }
 function load(){
  if(model)return Promise.resolve(model);
  if(loading)return loading;
  if(!origin||retryAt>clock())return Promise.resolve(null);
  loading=query('pp_nba_get_points_model',{},160000).then(q=>{
   if(!Array.isArray(q)||q.length!==1||q[0].digest!==DIGEST||
      createHash('sha256').update(q[0].payload).digest('hex')!==DIGEST)throw Error('model pin mismatch');
   model=JSON.parse(q[0].payload);stats.status='ready';return model;
  }).catch(()=>{stats.failed++;stats.status='private-data-unavailable';retryAt=clock()+60000;return null;}).finally(()=>loading=null);
  return loading;
 }
 async function score(path,fixture){
  const m=/^\/basketball\/nba\/athletes\/([1-9]\d{0,13})\/gamelog$/.exec(path), now=clock();
  if(!m||!origin||fixture?.status!=='pre'||!/^[1-9]\d{0,13}$/.test(fixture.id||'')||
      !Number.isFinite(Date.parse(fixture.startsAt))||Date.parse(fixture.startsAt)<=now)return null;
  const k=m[1]+'|'+fixture.id, cache=handles.get(k);
  if(cache&&cache.until>now)return cache.card;
  if(pending.has(k))return pending.get(k);
  if(pending.size>=6)return null;
  const promise=(async()=>{
   try{
    const m0=await load();if(!m0)return null;
    const bundle=await query('pp_nba_get_points_history',{pid:m[1]},30000);
    const at=clock(),x=pointsFeatureVector(bundle,fixture,at);
    let card=null;
    if(x){
     const grid=Array.from({length:61},(_,i)=>v146Tail(m0,x.features,i+.5));
     if(grid.every(p=>Number.isFinite(p)&&p>=0&&p<=1)){
      card={playerId:m[1],fixtureId:fixture.id,tip:Date.parse(fixture.startsAt),ratedAt:at,n:x.n,team:x.lastTeam,model:'V146',
            validUntil:Math.min(Date.parse(fixture.startsAt),at+3600000),grid};
      stats.calculated++;
     }
    }
    if(!card)stats.noHistory++;
    if(handles.size>=512&&!handles.has(k))handles.delete(handles.keys().next().value);
    handles.set(k,{card,until:card?card.validUntil:at+5*60000});return card;
   }catch{stats.failed++;return null;}
  })().finally(()=>pending.delete(k));
  pending.set(k,promise);return promise;
 }
 return {score,load,metrics:()=>({...stats})};
}
