import {detail} from './tt-detail.mjs';
// Public tournament scoreboard published by Setka Cup.
const url = 'https://tabletennis.setkacup.com/api/Tournaments/en';
const ttl = 15000;
const day = 86400000;
const dates = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit'
});
const status = new Map([[1,'scheduled'],[2,'live'],[3,'finished']]);
const norm = name => String(name ?? '').normalize('NFKD').replace(/\p{M}/gu,'')
  .toLowerCase().replace(/[^a-z0-9]/g,'');
const parseScore = score => /^[0-9]$/.test(String(score ?? '')) ? Number(score) : null;
const cache = new Map();

export function parseSetka(payload) {
  if (!Array.isArray(payload)) throw Error('Invalid Setka Cup schedule');
  const matches = new Map();
  for (const tournament of payload) {
    for (const raw of Array.isArray(tournament?.matches) ? tournament.matches : []) {
      const state = status.get(raw?.statusId);
      if (!state || !Number.isSafeInteger(raw.id) || raw.id <= 0 ||
          !Number.isFinite(Date.parse(raw.startDate))) continue;
      const sides = [raw.player1,raw.player2].map((player,i) => ({
        id: player?.id,
        name: [player?.firstName,player?.lastName].filter(Boolean).join(' ').trim(),
        score: state === 'scheduled' ? null : parseScore(raw['player'+(i+1)+'Score'])
      }));
      if(sides.some(side=>!Number.isSafeInteger(side.id)||side.id<=0||!norm(side.name))||
        sides[0].id===sides[1].id)continue;
      if(state==='finished' && (!sides.some(side=>side.id===raw.winner?.id) ||
          sides.some(side=>side.score==null) || sides[0].score===sides[1].score ||
          (sides[0].score>sides[1].score?sides[0].id:sides[1].id)!==raw.winner.id))continue;
      const played = state==='finished' && raw.technicalResult===0;
      const id = 'setka:'+raw.id;
      const row = {id,tournament:String(raw.tournamentName||'Setka Cup'),
        date:raw.startDate,status:state,discipline:'Singles',sides,
        ...([3,5,7].includes(raw.bestOf)?{bestOf:raw.bestOf}:{}),
        winnerId:played?raw.winner.id:null,
        ...(played?detail({setScores:raw.setScores,completedAt:raw.completedAt,durationSeconds:raw.durationSeconds,actualStartedAt:raw.actualStartDate},sides,raw.startDate,state):{})};
      if(!matches.has(id))matches.set(id,row);
    }
  }
  return [...matches.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
}

export function setkaDate(time) { return dates.format(time); }

export async function setkaBoard(date,fetcher=fetch,now=Date.now(),activeCarry=false){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Invalid Setka Cup date');
  const cached=cache.get(date);
  if(cached?.until>now&&(!activeCarry||now-cached.at<30000))return cached.request;
  const request=(async()=>{
    const response=await fetcher(url+'?'+new URLSearchParams({date}),{
      signal:AbortSignal.timeout(6500),redirect:'error'
    });
    if(!response.ok)throw Error('Setka Cup schedule unavailable');
    return parseSetka(await response.json());
  })();
  if(cache.size>=24)cache.delete(cache.keys().next().value);
  cache.set(date,{at:now,until:now+(date===setkaDate(now)?ttl:activeCarry?30000:300000),request});
  try{return await request;}
  catch(error){if(cache.get(date)?.request===request)cache.delete(date);throw error;}
}

export async function setkaHistory(q,load=setkaBoard,now=Date.now()){
  const start=Date.parse(q.start);
  const pair=String(q.match??'').split(' @ ').map(norm);
  const subject=norm(q.subject);
  if(!/^table_tennis(?:_setka(?:_cup)?)?$/.test(q.key??'')||q.market!=='h2h'||!q.event||
     !(start>now&&start<now+7*day)||pair.length!==2||pair[0]===pair[1]||!pair.includes(subject))return null;
  const scheduled=await load(setkaDate(start));
  const matches=scheduled.filter(m=>m.status==='scheduled'&&m.sides.every(s=>pair.includes(norm(s.name)))&&
    Math.abs(Date.parse(m.date)-start)<=15*60000);
  if(matches.length!==1)return null;
  const pick=matches[0].sides.find(s=>norm(s.name)===subject);
  if(!pick)return null;
  const days=await Promise.all(Array.from({length:4},(_,i)=>load(setkaDate(now-(i+1)*day))));
  const samples=new Map();
  for(const m of days.flat()){
    if(m.status!=='finished'||!m.winnerId||Date.parse(m.date)>=now||
       !m.sides.some(s=>s.id===pick.id))continue;
    samples.set(m.id,{id:m.id,date:m.date,value:m.winnerId===pick.id?1:-1});
  }
  return {source:'independent-results',key:q.key,event:q.event,market:q.market,subject:q.subject,
    samples:[...samples.values()]};
}
