export async function refresh({initial=false}={}){
 const secret=process.env.PP_REFRESH_SECRET;if(!secret)throw Error('PP_REFRESH_SECRET missing');
 const r=await fetch('https://kwbvjtifadalztgaylcv.supabase.co/functions/v1/odds-cache',{method:'POST',headers:{authorization:'Bearer '+secret,'content-type':'application/json'},body:JSON.stringify({action:initial?'initial_refresh':'scheduled_refresh'}),signal:AbortSignal.timeout(120000)});
 const b=await r.json().catch(()=>({error:'Non-JSON backend response'}));if(!r.ok||!b.ok)throw Error('Refresh HTTP '+r.status+': '+(b.error||'incomplete provider refresh'));return b;
}
