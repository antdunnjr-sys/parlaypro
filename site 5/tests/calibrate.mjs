// Offline chronological holdout; never automatically promotes a model.
import {readFileSync} from 'node:fs';
export function fit(rows){if(rows.length<100)throw Error('Insufficient training outcomes');let best={loss:Infinity};for(let t=0.5;t<=2.001;t+=.05){let loss=score(rows,t);if(loss<best.loss)best={temperature:t,loss}}return best;}
export function predict(p,t){p=Math.max(1e-9,Math.min(1-1e-9,p));return 1/(1+Math.exp(-Math.log(p/(1-p))/t));}
export function score(rows,t){return rows.reduce((s,r)=>s-Math.log(r.y?predict(r.p,t):1-predict(r.p,t)),0)/rows.length;}
export function validate(rows){if(rows.some(r=>!Number.isFinite(r.p)||r.p<0||r.p>1||![0,1].includes(r.y)||!Number.isFinite(Date.parse(r.date))))throw Error('Invalid outcomes');const sorted=[...rows].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));const cut=sorted[Math.floor(sorted.length*.7)]?.date;const train=sorted.filter(r=>Date.parse(r.date)<Date.parse(cut)),test=sorted.filter(r=>Date.parse(r.date)>=Date.parse(cut));if(test.length<100)throw Error('Insufficient holdout');const model=fit(train);return {train:train.length,test:test.length,temperature:model.temperature,baseline:score(test,1),candidate:score(test,model.temperature),promoted:false};}
if(process.argv[2])console.log(JSON.stringify(validate(JSON.parse(readFileSync(process.argv[2],'utf8'))),null,2));
