import {refresh} from '../../refresh.mjs';
export default async ()=>{const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));if(!['00','16'].includes(p.hour)||p.minute!=='00')return new Response('Not scheduled');await refresh();return new Response('Refreshed');};
export const config={schedule:'0 * * * *'};
