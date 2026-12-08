import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {parseCSV,estimate} from '../netlify/functions/tennis-profile.mjs';
const {distribution,grade}=createRequire(import.meta.url)('../pp43-worker.js');
const [file,start,end]=process.argv.slice(2);if(!file||!/^\d{8}$/.test(start||'')||!/^\d{8}$/.test(end||'')||start>end)throw Error('Usage: node tests/backtest.mjs authorized.csv YYYYMMDD YYYYMMDD');
const rows=parseCSV(readFileSync(file,'utf8'));let n=0,skipped=0,brier=0,logloss=0,correct=0;const bins=Array.from({length:10},()=>({n:0,sum:0,wins:0}));
for(const r of rows){if(r.tourney_date<start||r.tourney_date>end)continue;try{if(!['Hard','Clay','Grass','Carpet'].includes(r.surface)||Number(r.best_of)!==3||/RET|W\/O|DEF|ABD/i.test(r.score||'')||!r.score)throw Error('Unsupported'); // evaluate only explicitly standard scoring rows
if(r.tiebreak_target!=='7'||r.final_tiebreak_target!=='7')throw Error('Unverified rules');
const p=estimate(rows,[r.winner_name,r.loser_name],r.surface,r.tourney_date);let v=grade(distribution(p.a,p.b,3,7,7),'winner').win; // alternate orientation to avoid winner-only calibration bins
const y=n%2===0?1:0;v=y?v:1-v;n++;brier+=(v-y)**2;logloss-=Math.log(Math.max(1e-12,y?v:1-v));correct+=Number((v>=.5)===Boolean(y));let b=bins[Math.min(9,Math.floor(v*10))];b.n++;b.sum+=v;b.wins+=y;}catch{skipped++}}
console.log(JSON.stringify({n,skipped,brier:n?brier/n:null,logloss:n?logloss/n:null,accuracy:n?correct/n:null,bins:bins.map(b=>({n:b.n,predicted:b.n?b.sum/b.n:null,observed:b.n?b.wins/b.n:null}))},null,2));
