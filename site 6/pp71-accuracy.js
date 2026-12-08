/* Calibration remains a diagnostic. Report decisive outcomes and pushes/voids separately. */
(function (root) {
  const clean = x => String(x ?? '').trim().toLowerCase();
  const norm = x => clean(x).normalize('NFKD').replace(/[^a-z0-9]/g, '');
  const matchup = x => clean(x).normalize('NFKD').replace(/[^a-z0-9@]/g, '');

  function pickKey(q, start) {
    const market = clean(q.market);
    return JSON.stringify([clean(q.key), start, matchup(q.match), market,
      market === 'totals' ? '' : norm(q.subject),
      ['h2h','spreads'].includes(market) ? '' : clean(q.side),
      Number.isFinite(q.line) ? q.line : null, market === 'h2h' && q.threeWay === true]);
  }

  function counts(rows) {
    const total = { win: 0, loss: 0, push: 0, void: 0 };
    for (const {result} of rows) if (Object.hasOwn(total,result)) total[result]++;
    return total;
  }

  function decisiveProbability(p,push) {
    if(!Number.isFinite(p)||p<0||p>1||!Number.isFinite(push)||push<0||push>=1||p+push>1.001)return null;
    return Math.min(1,p/(1-push));
  }

  function firstObservations(rows) {
    const unique = new Map();
    for (const row of rows) {
      if (!row.quote || !Number.isFinite(row.start) || !Number.isFinite(row.time) ||
          row.time >= row.start || !Number.isFinite(row.settledAt) || row.settledAt < row.start) continue;
      const id = row.pickId ?? pickKey({...row.quote,key:row.sport,market:row.market},row.start);
      const prev = unique.get(id);
      if (!prev || row.time<prev.time || (row.time===prev.time && row.id<prev.id)) unique.set(id,row);
    }
    return [...unique.values()];
  }

  function audit(rows, fit) {
    const groups = new Map();
    for (const row of firstObservations(rows)) {
      const key = JSON.stringify([row.sport,row.market,row.model]);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(row);
    }
    return [...groups].map(([key,picks])=>{
      const events=new Map();
      for(const row of picks){
        const match=matchup(row.quote.match);
        if(!match)continue;
        const id=JSON.stringify([row.start,match]);
        const prev=events.get(id);
        if(!prev||row.time<prev.time||(row.time===prev.time&&row.id<prev.id)) events.set(id,row);
      }
      const decisive=[...events.values()].flatMap(row=>{
        if(!['win','loss'].includes(row.result))return [];
        const p=decisiveProbability(row.p,row.push??0);
        return p===null?[]:[{p,y:Number(row.result==='win'),time:row.start}];
      });
      const tally=counts(picks);
      return {key,events:decisive.length,tally,candidate:fit(decisive)};
    });
  }

  function trackerSummary(slips) {
    const picks=new Map();
    const conflicts=new Set();
    for(const slip of slips){
      for(const leg of slip.legs??[]){
        const result={WON:'win',LOST:'loss',PUSH:'push',VOID:'void'}[leg.legOutcome];
        if(!result)continue;
        const q=leg.extraQuote??leg.auditQuote;
        const legacyMarket={MONEYLINE:'h2h',SPREAD:'spreads',TOTAL:'totals'}[leg.market]??leg.market;
        const start=q?.start??leg.tennisMatch?.date??leg.predictionDate??String(slip.createdAt??'').slice(0,10);
        const logical=q??{key:leg.sport,match:leg.matchup,market:legacyMarket,subject:leg.name,side:leg.side,line:leg.line};
        const key=(logical.match&&start)?pickKey(logical,start):JSON.stringify(['legacy',slip.id,leg.id]);
        const row={result,confirmed:slip.accountType!=='SHADOW'};
        const prev=picks.get(key);
        if(!prev||(!prev.confirmed&&row.confirmed)){
          picks.set(key,row);
          conflicts.delete(key);
        }else if(prev.confirmed===row.confirmed&&prev.result!==row.result)conflicts.add(key);
      }
    }
    const rows=[...picks].filter(([key])=>!conflicts.has(key)).map(([,row])=>row);
    return {tally:counts(rows),conflicts:conflicts.size};
  }

  function fromCloud(row) {
    return { id: row.prediction_id, sport: row.sport, market: row.market, model: row.model,
      p: row.probability, push: row.push_probability, start: Date.parse(row.starts_at),
      time: Date.parse(row.recorded_at), settledAt: Date.parse(row.settled_at),
      result: row.result, quote: row.quote };
  }

  root.PP71Accuracy = { audit, fromCloud, pickKey, trackerSummary, decisiveProbability };
  if (typeof module !== 'undefined') module.exports = root.PP71Accuracy;
})(typeof window === 'undefined' ? globalThis : window);
