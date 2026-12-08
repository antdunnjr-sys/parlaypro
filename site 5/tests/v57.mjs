import assert from 'node:assert/strict';
import {outcomes,validShape} from '../netlify/functions/tennis-outcomes.mjs';
assert.equal(validShape([{p:1}], 'totalGames',0,3),false);
assert.equal(validShape([{p:1,aces:[-1,0]}], 'aces',0,3),false);
assert.equal(validShape([{p:1,aces:[5,0]}], 'aces',0,3),true);
const p={a:.65,b:.58,best:3,target:7,finalTarget:10,asOf:'2026-12-07',propRates:[{acePerPoint:.1}]};let writes=0;
const rows=await outcomes(p,'aces',0,['test'],async(k,v)=>{if(v){writes++;return null}return [{p:1}]});
assert.ok(validShape(rows,'aces',0,3));assert.equal(writes,1);console.log('V57 malformed cache recovery passed');
