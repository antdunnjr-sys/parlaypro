import assert from 'node:assert/strict';
import A from '../pp71-accuracy.js';
import Audit from '../pp66-audit.js';
import { finalMlbResult, finalMlbStat } from '../netlify/lib/mlb-prop-data.mjs';
import { settleQuote } from '../netlify/lib/accuracy-settlement.mjs';
import Validation from '../pp65-validation.js';

const start=Date.parse('2025-06-10T19:00:00Z');
const quote={key:'baseball_mlb',match:'Cubs @ Yankees',market:'batter_hits',subject:'José Test',
  side:'Over',line:1,gamePk:99,playerId:21,start:new Date(start).toISOString()};
const alias={...quote,side:'OVER',subject:'jose test'};
assert.equal(A.pickKey(quote,start),A.pickKey(alias,start));
assert.notEqual(A.pickKey(quote,start),A.pickKey(quote,start+3600000));
assert.notEqual(A.pickKey(quote,start),A.pickKey({...quote,line:1.5},start));
const leg={id:'leg',extraQuote:quote,legOutcome:'WON'};
const shadow={id:'shadow',accountType:'SHADOW',legs:[{...leg,extraQuote:alias}]};
const confirmed={id:'confirmed',accountType:'CONFIRMED',legs:[leg]};
assert.deepEqual(A.trackerSummary([shadow,confirmed]).tally,{win:1,loss:0,push:0,void:0});
assert.equal(A.trackerSummary([confirmed,{...shadow,legs:[{...leg,legOutcome:'LOST'}]}]).conflicts,0);
assert.equal(A.trackerSummary([confirmed,{...confirmed,legs:[{...leg,legOutcome:'LOST'}]}]).conflicts,1);

const observation={id:'a',quote,sport:quote.key,market:quote.market,model:'one',
  p:.48,push:.2,start,time:start-60000,settledAt:start+60000,result:'win'};
let binary;
const [report]=A.audit([observation,
  {...observation,id:'b',quote:alias,time:start-30000},
  {...observation,id:'c',quote:{...quote,line:1.5},start:start+1000,result:'push'},
  {...observation,id:'d',quote:{...quote,line:2.5},start:start+2000,result:'void'},
  {...observation,id:'e',quote:{...quote,line:3.5},start:start+3000,result:'loss'}
],rows=>{binary=rows;return null});
assert.deepEqual(report.tally,{win:1,loss:1,push:1,void:1});
assert.equal(binary.length,2);
assert.deepEqual(binary.map(r=>r.y),[1,0]);
assert.equal(binary[0].p,.6);

let storage;
globalThis.PP71Accuracy=A;
const ledger=Validation.create({getItem:()=>storage,setItem:(_,value)=>{storage=value;}});
assert(ledger.record(observation,start-1000));
assert.equal(ledger.record({...observation,id:'different',quote:alias},start-1000),false);

const gameQuote={...quote,market:'totals',line:8,side:'Over'};
const event={id:'event',date:quote.start,status:{type:{name:'STATUS_CANCELED'}},
  competitions:[{competitors:[{team:{displayName:'Cubs'},homeAway:'away'},
    {team:{displayName:'Yankees'},homeAway:'home'}]}]};
assert.equal(Audit.outcome(gameQuote,[event]),'void');
assert.equal(Audit.outcome(gameQuote,[event,{...event,id:'other'}]),null);
assert.equal(Audit.outcome(gameQuote,[{...event,status:{type:{name:'STATUS_POSTPONED'}}}]),null);
const feed={gamePk:99,gameData:{game:{type:'R'},status:{detailedState:'Cancelled'},
  datetime:{dateTime:quote.start}}};
assert.equal(await finalMlbResult(quote,async()=>feed,start+60000),'void');
assert.equal(await finalMlbStat(quote,async()=>feed,start+60000),null);
assert.equal(await settleQuote({now:start+60000,mlb:async()=> 'void'})({
  quote,sport:quote.key,market:quote.market,starts_at:quote.start
}),'void');
console.log('V72 canonical identity, tracker deduplication, decisive metrics and explicit cancellations passed');
