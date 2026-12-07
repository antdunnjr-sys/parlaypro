const assert=require('node:assert/strict');
const R=require('../pp62-extra-rating');
const Extra=require('../pp62-extra');

const now=Date.now();
const q={key:'baseball_mlb',event:'one',market:'batter_hits',subject:'José Test',side:'Over',
 line:1.5,book:'DraftKings',at:now-20,start:new Date(now+3600000).toISOString(),match:'Away @ Home'};
const alias={...q,event:'provider-two',subject:'Jose test',side:'OVER',book:'draftkings',at:now-10};
const later={...q,event:'game-two',start:new Date(now+7200000).toISOString()};
assert.equal(R.identity(q),R.identity(alias));
assert.notEqual(R.identity(q),R.identity(later));
assert.notEqual(R.identity(q),R.identity({...q,line:2.5}));
assert.notEqual(R.identity(q),R.identity({...q,side:'Under'}));
assert.equal(R.draftIdentity('José Test','Over 1.5 Hits'),R.draftIdentity('jose test',' over  1.5 hits '));
assert.notEqual(R.draftIdentity('José Test','Spread -1.5'),R.draftIdentity('Jose Test','Spread +1.5'));
assert.equal(R.scannerIdentity({extraQuote:q}),R.scannerIdentity({extraQuote:alias}));
assert.deepEqual(Extra.merge([q,alias,{...q,book:'Other book'}]),[alias,{...q,book:'Other book'}]);
assert.equal(R.match({playerName:q.subject,betMade:'Over 1.5 Hits'},[q,alias],now),alias);
assert.equal(R.match({playerName:q.subject,betMade:'Over 1.5 Hits'},[q,alias,later],now),null);
console.log('V77 duplicate quote, draft and scanner identity checks passed');
