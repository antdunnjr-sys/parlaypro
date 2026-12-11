const t=require('node:test'),assert=require('node:assert/strict'),P=require('../site/pp97-tt.js');
const mk=(score=[2,2],livePoints=[1,6],status='live',bestOf=5)=>({status,bestOf,livePoints,sides:[{id:'left',score:score[0]},{id:'right',score:score[1]}]});
const close=(a,b,eps=.00001)=>assert.ok(Math.abs(a-b)<eps,`${a} vs ${b}`);
t('same deciding set responds to the observed points instead of the set-only weights',()=>{
 const model={setP:.724553978963958};
 assert.equal(Math.round(P.probabilities(mk(),model).win*100),20);
 const mirrored=P.probabilities(mk([2,2],[6,1]),{setP:1-model.setP});
 close(mirrored.win,1-P.probabilities(mk(),model).win);
});
t('score-only live estimate is conditional on verified state and honest about missing history',()=>{
 const none={setP:null};
 const p=P.probabilities(mk([2,2],[3,3]),none);close(p.win,.5);
 assert.match(p.basis,/no player edge/);
 assert.equal(P.probabilities(mk([0,0],null,'scheduled'),none).win,null);
 assert.equal(P.probabilities(mk([0,0],[0,0]),none).win,null);
 assert.equal(P.probabilities(mk([0,0],[3,3],'live',null),none).win,null);
});
t('distribution conserves mass and applies deciding-set score once',()=>{
 const src=mk([0,1],[8,6]);
 const r=P.probabilities(src,{setP:null});
 close(r.dist.reduce((sum,x)=>sum+x.p,0),1);
 assert.ok(r.dist.every(x=>x.sets.includes(3)));
 const invalid=P.probabilities(mk([1,1],[11,6]),{setP:.62});
 assert.match(invalid.basis,/set score/);
 close(invalid.win,P.probabilities(mk([1,1],null),{setP:.62}).win);
});
t('deuce, advantage, final status and absent points behave correctly',()=>{
 close(P.currentSet(.5,10,10),.5);
 close(P.currentSet(.5,11,10),.75);
 const f=mk([2,3],null,'finished');f.winnerId='right';
 assert.equal(P.probabilities(f,{setP:null}).win,0);
 close(P.probabilities(mk([2,2],null),{setP:.67}).win,.67);
});
