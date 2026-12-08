import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {normalizeHistory} from '../history-archive.mjs';
const s=fs.readFileSync(new URL('../../odds-cache-v85-reference.ts',import.meta.url),'utf8');const c={Intl,Date,Number,Object};vm.createContext(c);vm.runInContext(s.slice(s.indexOf('function refreshClock'),s.indexOf('async function handler')),c);
for(const [date,allowed] of [['2026-12-07T05:00Z',true],['2026-12-07T21:00Z',true],['2026-07-07T20:00Z',true],['2026-07-07T21:00Z',false],['2026-12-07T12:00Z',false]])assert.equal(c.refreshClock(new Date(date),0).allowed,allowed);
assert.equal(c.refreshClock(new Date('2026-12-07T11:00Z'),6).allowed,true);
assert.ok(s.includes('if(!internal||!refreshClock().allowed)'));assert.ok(s.includes('pp84-start:'));
const rows=normalizeHistory('/football/nfl/athletes/123/gamelog',{labels:['YDS','TD'],events:{1:{gameDate:'2025-01-01'}},seasonTypes:[{categories:[{name:'passing',events:[{eventId:'1',stats:['0','--']}]}]}]});assert.equal(rows.length,1);assert.equal(rows[0].stats.YDS,'0');assert.ok(!('TD' in rows[0].stats));console.log('V84 clock, guard and archive normalization passed');
