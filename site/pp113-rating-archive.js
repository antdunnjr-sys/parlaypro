/* Export owner-only settled prediction batches; no cloud backup copies or API refresh. */
(function(root) {
  const FORMAT='parlaypulse-settled-ratings-v1';
  const MAX=2e6;
  function readArchive(v,owner) {
    if (!v || v.format!==FORMAT || !owner || v.owner_id!==owner ||
        !Array.isArray(v.rows) || v.rows.length>200) throw Error('This is not a ratings archive for this account.');
    const keys=new Set();
    for(const row of v.rows) {
      if(!row || row.owner_id!==owner || typeof row.prediction_id!=='string' ||
         !['win','loss','push','void'].includes(row.result) || keys.has(row.prediction_id))
        throw Error('The archive contains invalid or duplicate rows.');
      keys.add(row.prediction_id);
    }
    return v;
  }
  function attach(target,db,refresh) {
    const d=target.ownerDocument;
    const field=d.createElement('fieldset'), label=d.createElement('legend');
    label.textContent='Ratings archive';field.append(label);
    const help=d.createElement('p');
    help.textContent='Download settled ratings older than 30 days, up to 200 at a time. Reopen the downloaded file to clear those exact rows. Pending ratings, saved slips and player history stay put.';
    field.append(help);
    const download=d.createElement('button'), clear=d.createElement('button'), file=d.createElement('input');
    const status=d.createElement('p');status.setAttribute('role','status');
    download.type=clear.type='button';download.className=clear.className='v29-btn';
    download.textContent='Download ratings';clear.textContent='Verify file and clear';
    file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Downloaded ratings archive');
    field.append(download,file,clear,status);target.append(field);
    const active=async()=>{
      if(!db?.auth)throw Error('Sign in to manage your ratings archive.');
      const {data,error}=await db.auth.getUser();
      if(error||!data?.user?.id)throw Error('Sign in to manage your ratings archive.');
      return data.user.id;
    };
    let busy=false;
    const run=async fn=>{
      if(busy)return;
      busy=true;download.disabled=clear.disabled=true;status.textContent='Checking ratings archive…';
      try { await fn(); } catch(e) { status.textContent=e.message; }
      finally { busy=false;download.disabled=clear.disabled=false; }
    };
    download.onclick=()=>run(async()=>{
      const owner=await active();
      const {data,error}=await db.rpc('pp_rating_archive_preview');
      if(error)throw Error('Ratings archive is unavailable. Nothing changed.');
      const archive=readArchive(data,owner);
      if(!archive.rows.length){status.textContent='No settled ratings older than 30 days to download.';return;}
      const url=URL.createObjectURL(new Blob([JSON.stringify(archive)],{type:'application/json'}));
      const a=d.createElement('a');a.href=url;a.download='ParlayPulse-ratings-'+new Date().toISOString().slice(0,10)+'.json';
      d.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
      status.textContent='Download started for '+archive.rows.length+' ratings. Keep the file before clearing.';
    });
    clear.onclick=()=>run(async()=>{
      const owner=await active(), chosen=file.files?.[0];
      if(!chosen||chosen.size>MAX)throw Error('Choose a downloaded ParlayPulse ratings archive under 2 MB.');
      let data;try{data=JSON.parse(await chosen.text());}catch{throw Error('The selected file is not valid JSON. Nothing cleared.');}
      const archive=readArchive(data,owner);
      if(!archive.rows.length)throw Error('The archive contains no ratings.');
      if(!root.confirm('Clear '+archive.rows.length+' archived ratings from ParlayPulse? Keep the downloaded file. Saved slips and player history will not change.')){
         status.textContent='Cancelled. Nothing cleared.';return;
      }
      const {data:count,error}=await db.rpc('pp_rating_archive_clear',{p_archive:archive});
      if(error||count!==archive.rows.length)throw Error('The ratings could not be verified. Refresh the ledger before retrying.');
      file.value='';status.textContent='Cleared '+count+' archived ratings. Keep your downloaded copy.';
      if(typeof refresh==='function')void refresh();
    });
  }
  root.PP113RatingArchive={attach,readArchive};
  if(typeof module!=='undefined')module.exports=root.PP113RatingArchive;
})(typeof window==='undefined'?globalThis:window);
