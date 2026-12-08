(function(root){
  function upcoming(rows,now=Date.now()){
    const matches = new Map();
    for(const q of rows){
      if(Date.parse(q.start)<=now||!Number.isFinite(Date.parse(q.start))||
          !Number.isFinite(q.at)||q.at>now||now-q.at>86400000)continue;
      matches.set(JSON.stringify([q.key,q.event]),{
        id:q.event,match:q.match,date:q.start,tournament:q.competition||''
      });
    }
    return [...matches.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
  }
  let historical=null, pending=null, retryAt=0;
  async function history(){
    if(historical&&Date.now()-historical.fetchedAt<300000)return historical.matches;
    if(!pending&&Date.now()>=retryAt)pending=fetch('/api/table-tennis-history',{signal:AbortSignal.timeout(16000)}).then(async r=>{if(!r.ok)throw Error();const x=await r.json();if(!Array.isArray(x.matches)||!Number.isFinite(x.fetchedAt))throw Error();historical=x;}).catch(()=>{retryAt=Date.now()+60000}).finally(()=>pending=null);
    if(pending)await pending;
    return historical&&Date.now()-historical.fetchedAt<900000?historical.matches:[];
  }
  async function load(fetcher=fetch,loadBoard=()=>PP58.shared('extra:Table Tennis',()=>PP62Extra.load('Table Tennis'))){
    const [feed,cache]=await Promise.allSettled([
      (async()=>{
        const res=await fetcher('/.netlify/functions/table-tennis-matches',{signal:AbortSignal.timeout(7000)});
        if(res.status===404)return {status:'unconfigured',matches:[]};
        const data=await res.json();
        if(!res.ok)return {status:data.status==='unconfigured'?'unconfigured':'unavailable',matches:[]};
        if(!Array.isArray(data.matches))throw Error('Invalid scores');
        return data;
      })(),loadBoard()
    ]);
    const scores=feed.status==='fulfilled'?feed.value:{status:'unavailable',matches:[]};
    return {scores,rows:cache.status==='fulfilled'?cache.value.rows:[],scheduled:cache.status==='fulfilled'?upcoming(cache.value.rows):[]};
  }
  root.PP74TableTennis={load,upcoming,history};
  if(typeof module!=='undefined')module.exports=root.PP74TableTennis;
})(typeof window==='undefined'?globalThis:window);
