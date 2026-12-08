import assert from 'node:assert/strict';
import {createHistoryHandler} from '../netlify/functions/table-tennis-history.mjs';
import TT from '../pp97-tt.js';import settle from '../pp98-tt.js';
const now=Date.parse('2026-12-07T20:00Z'),date=new Date(now-3600000).toISOString();
const m={id:'setka:1',tournament:'Setka Cup',date,status:'finished',winnerId:1,bestOf:5,sides:[{id:1,name:'A',score:3},{id:2,name:'B',score:1}]};
let calls=0;const h=createHistoryHandler({now:()=>now,load:async()=>{calls++;return [m]}});const rs=await Promise.all([h(),h(),h()]);assert.equal(calls,4);assert.equal(JSON.parse(rs[0].body).matches.length,1);await h();assert.equal(calls,4);
const q={key:'table_tennis_setka_cup',event:'book:1',market:'h2h',subject:'A',match:'B @ A',start:date,competition:'Setka Cup'};const l={name:'A',period:'FULL',extraQuote:q};assert.equal(settle.grade(l,[m]),'WON');assert.equal(settle.grade(l,[{...m,status:'live'}]),null);assert.equal(settle.grade(l,[m,{...m,id:'other'}]),null);assert.equal(settle.grade(l,[{...m,winnerId:null}]),null);assert.equal(settle.grade({...l,extraQuote:{...q,market:'totals'}},[m]),null);
const history=Array.from({length:12},(_,i)=>({...m,id:'h'+i,date:new Date(now-(i+2)*86400000).toISOString()}));const upcoming={...m,status:'scheduled',date:new Date(now+3600000).toISOString(),sides:m.sides.map(s=>({...s,score:null}))};assert(TT.model(upcoming,history,now).setP>.5);assert.equal(TT.model(upcoming,[],now).setP,null);console.log('V98 historical cache, historical model and strict final settlement passed');
