const DAY=86400000;
const integer=x=>/^(?:0|[1-9]\d*)$/.test(String(x??''))?Number(x):NaN;
const pid=x=>/^[1-9]\d{0,13}$/.test(String(x??''))?String(x):null;
const id=x=>/^\d{6,14}$/.test(String(x??''))?String(x):null;
const clock=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(x)?Date.parse(x):NaN;
const abbr=x=>typeof x==='string'&&/^[A-Z][A-Z0-9]{1,3}$/.test(x)?x:null;
const teams={GS:'GSW',NO:'NOP',NY:'NYK',SA:'SAS',UTAH:'UTA',WSH:'WAS',PHO:'PHX',BRK:'BKN',CHO:'CHA'};
const team=x=>abbr(teams[x]||x);
const no=reason=>({ok:false,reason});
function minutes(v){
 const s=String(v??'');
 if(/^\d+(?:\.\d+)?$/.test(s))return Number(s);
 const m=/^(\d+):([0-5]\d)$/.exec(s);return m?Number(m[1])+Number(m[2])/60:NaN;
}
function attempts(v){
 const m=/^(\d+)-(\d+)$/.exec(String(v??''));
 return m&&+m[1]<=+m[2]?+m[2]:NaN;
}
export function adapt({payload,fixture,now,cacheReadAt,verifiedFinals,receiptRequired=false}){
 const ts=clock(fixture?.startsAt),target=id(fixture?.id),reader=clock(cacheReadAt);
 if(!target||fixture.sport!=='NBA'||fixture.status!=='pre'||/(POSTPON|CANCEL|SUSPEND|DELAY)/i.test(fixture.statusName||'')||!Number.isFinite(now)||!Number.isFinite(ts)||now>=ts)return no('fixture_not_verified_pregame');
 if(!Number.isFinite(reader)||reader>now)return no('unproven_cache_read_clock');
 if(!payload||!Array.isArray(payload.seasonTypes)||!(verifiedFinals instanceof Map))return no('missing_verified_inputs');
 const meta=payload.events||{},buf=new Map();let reasons={};
 const drop=k=>{reasons[k]=(reasons[k]||0)+1;};
 for(const s of payload.seasonTypes){
  if(!/regular|postseason|playoff/i.test(s.displayName||''))continue;
  for(const group of s.categories||[]){
   const labels=group.labels?.length?group.labels:payload.labels;
   if(!Array.isArray(labels))continue;
   const cols=['MIN','FG','FT','TO','AST'], ix=Object.fromEntries(cols.map(k=>[k,labels.indexOf(k)]));
   if(cols.some(k=>ix[k]<0)||new Set(labels).size!==labels.length)continue;
   for(const z of group.events||[]){
    const g=id(z?.eventId); if(!g||g===target){drop('target_or_invalid_id');continue;}
    const m=meta[g];const t=clock(m?.gameDate);
    if(!Number.isFinite(t)||t+DAY>now){drop('clock_or_24h');continue;}
    const f=verifiedFinals.get(g);
    // Trusted canonical final metadata, not W/L or score presence alone.
    if(!f||f.final!==true||id(f.id)!==g||clock(f.startsAt)!==t||
       /(POSTPON|CANCEL|SUSPEND|DELAY)/i.test(f.statusName||'')){drop('no_canonical_final');continue;}
    if(f.finalObservedAt!==undefined){
      const obs=clock(f.finalObservedAt);
      if(!Number.isFinite(obs)||obs<=t||obs>reader){drop('final_receipt_invalid_or_late');continue;}
    }else if(receiptRequired){drop('no_final_receipt');continue;}
    const isHome=m.atVs==='vs';const op=team(m.opponent?.abbreviation);
    if(m.leagueAbbreviation!=='NBA'||!['vs','at','@'].includes(m.atVs)||!op||
       !team(f.home)||!team(f.away)||op!==team(isHome?f.away:f.home)){drop('unverified_opponent_or_orientation');continue;}
    if(m.team?.abbreviation&&team(m.team.abbreviation)!==team(isHome?f.home:f.away)){drop('team_mismatch');continue;}
    const x=z.stats||[], v={eid:g,date:new Date(t).toISOString(),opp:op,isHome,USAGE:minutes(x[ix.MIN]),FGA:attempts(x[ix.FG]),FTA:attempts(x[ix.FT]),TO:integer(x[ix.TO]),AST:integer(x[ix.AST])};
    if(!Object.values(v).slice(4).every(Number.isFinite)||v.USAGE<=0||v.USAGE>65){drop('missing_or_invalid_counts');continue;}
    if(buf.has(g)&&JSON.stringify(v)!==JSON.stringify(buf.get(g)))return no('conflicting_duplicate_game');
    buf.set(g,v);
   }
  }
 }
 const logs=[...buf.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.eid.localeCompare(b.eid)).slice(0,20);
 if(logs.length<8)return {...no('insufficient_verified_history'),n:logs.length,excluded:reasons};
 return {ok:true,logs,n:logs.length,excluded:reasons,pedigree:receiptRequired?'verified_final_receipt_plus_24h':'canonical_final_plus_24h_cache_seen_at_request'};
}
