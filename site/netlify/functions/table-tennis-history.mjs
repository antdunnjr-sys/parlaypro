import {sportsFeed} from '../lib/sportsapi-tt.mjs';
import {store,coverage} from '../lib/tt-store.mjs';
import {setkaBoard,setkaDate} from '../lib/setka-cup.mjs';
// Fixed rolling window; no arbitrary user-selected dates or paid requests.
export function createHistoryHandler({load=setkaBoard,now=Date.now,archive=store}={}){
 let cached,pending,retryAt=0;
 const reply=(statusCode,data)=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify(data)});
 return async function(event={}){
  if(event.httpMethod&&event.httpMethod!=='GET')return reply(405,{error:'Method not allowed'});
  if(cached&&now()-cached.fetchedAt<300000)return reply(200,cached);
  if(!pending&&now()>=retryAt){pending=(async()=>{
   const dates=Array.from({length:5},(_,i)=>setkaDate(now()-i*86400000));
   const results=[];for(let i=0;i<dates.length;i+=2)results.push(...await Promise.allSettled(dates.slice(i,i+2).map(d=>load(d))));
   const rows=new Map();for(const r of results)if(r.status==='fulfilled')for(const m of r.value)if(m.status==='finished'&&m.winnerId!=null)rows.set(m.id,m);
   const archived=await archive.history();for(const m of archived)if(m.status==='finished'&&m.winnerId!=null){const fresh=rows.get(m.id);rows.set(m.id,fresh?{...m,...fresh}:m);}
   if(!results.some(r=>r.status==='fulfilled')&&!archived.length)throw Error('Unavailable');
   void archive.save([...rows.values()]); 
   const matches=[...rows.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,4000);
   cached={matches,coverage:coverage(matches),archive:archive.metrics(),fetchedAt:now(),partial:results.some(r=>r.status==='rejected')||rows.size>4000};
  })().catch(()=>{retryAt=now()+60000}).finally(()=>{pending=null});}
  if(pending)await pending;
  return cached&&now()-cached.fetchedAt<900000?reply(200,{...cached,stale:now()-cached.fetchedAt>=300000}):reply(503,{error:'History unavailable'});
 };
}
const originalHandler=createHistoryHandler();
export const handler=async(event={})=>{if(!event.httpMethod||event.httpMethod==='GET')sportsFeed.refreshHistory();const result=await originalHandler(event);if(event.httpMethod&&event.httpMethod!=='GET'||!sportsFeed.metrics().configured)return result;sportsFeed.refreshHistory();const data=JSON.parse(result.body);const rows=new Map((data.matches??[]).map(m=>[m.id,m]));for(const m of sportsFeed.history())if(m.status==='finished'&&m.winnerId!=null)rows.set(m.id,m);if(!rows.size)return result;const matches=[...rows.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,4000);return {...result,statusCode:200,body:JSON.stringify({...data,matches,coverage:coverage(matches),fetchedAt:data.fetchedAt??Date.now(),partial:!!data.partial||sportsFeed.metrics().partial,sportsapi:sportsFeed.metrics()})};};
