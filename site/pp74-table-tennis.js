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
    return {scores,scheduled:cache.status==='fulfilled'?upcoming(cache.value.rows):[]};
  }
  root.PP74TableTennis={load,upcoming};
  if(typeof module!=='undefined')module.exports=root.PP74TableTennis;
})(typeof window==='undefined'?globalThis:window);
