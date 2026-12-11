import {test} from 'node:test';
import assert from 'node:assert/strict';
import {carryDay,createHandler} from '../site/netlify/functions/table-tennis-matches.mjs';
const at=Date.parse('2026-12-11T01:28:31Z');
const mk=(id,time,status)=>({id,tournament:'Setka test',date:time,sides:[{id:1,name:'One',score:null},{id:2,name:'Two',score:null}],status});
const today=mk('today','2026-12-11T05:30:00Z','scheduled');
const live=mk('prior-live','2026-12-11T01:15:00Z','live');
const next=mk('prior-next','2026-12-11T01:35:00Z','scheduled');
const older=mk('old-final','2026-12-10T13:30:00Z','finished');
const archive={save:async()=>{},metrics:()=>({})};
async function invoke(opts){
 const r=await createHandler({key:()=>null,now:()=>at,archive,...opts})({httpMethod:'GET'});
 assert.equal(r.statusCode,200);
 return JSON.parse(r.body);
}
test('carry covers the organizer’s earlier tournament date only overnight',()=>{
 assert.equal(carryDay(at),'2026-12-10');assert.equal(carryDay(Date.parse('2026-12-11T09:00Z')),null);
});
test('restores earlier tournament live and upcoming matches, excludes old rows and deduplicates',async()=>{
 const calls=[];
 const out=await invoke({publicFeed:async(d,adj)=>{calls.push([d,adj]);return adj?[live,next,older,today]:[today]}});
 assert.deepEqual(calls,[['2026-12-11',false],['2026-12-10',true]]);
 assert.deepEqual(out.matches.map(x=>x.id),['prior-live','prior-next','today']);
 assert.equal(out.partial,false);
});
test('one failed public schedule preserves verified rows and marks the feed partial',async()=>{
 const out=await invoke({publicFeed:async(_,adj)=>{if(adj)throw Error('down');return [today]}});
 assert.deepEqual(out.matches.map(x=>x.id),['today']);assert.equal(out.partial,true);
});
