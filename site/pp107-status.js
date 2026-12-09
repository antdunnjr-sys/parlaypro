/* Read-only status filtering. No network or odds refresh. */
(function(root){
function status(g,now=Date.now()){if(!g)return 'unknown';const t=g.status?.type||g;const s=String(t.state||g.state||(typeof g.status==='string'?g.status:'')).toLowerCase();if(/cancel|abandon|forfeit/i.test([t.name,g.statusName,s].join(' ')))return 'cancelled';if(/postpon|suspend|delay/i.test([t.name,g.statusName,s].join(' ')))return 'pending';if(s==='finished'||s==='final'||s==='post'&&t.completed===true)return 'final';if(s==='in'||s==='live')return 'live';const at=Date.parse(g.startsAt||g.date||g.start);if(['pre','scheduled','upcoming',''].includes(s)&&Number.isFinite(at)&&at>now)return 'upcoming';return Number.isFinite(at)?'pending':'unknown'}
function accepts(g,filter,now){const s=status(g,now);return filter==='all'||filter==='active'&&['live','upcoming','pending'].includes(s)||filter===s}
let selected='active';try{const v=root.localStorage?.getItem('pp107-status');if(['active','live','upcoming'].includes(v))selected=v}catch{}
function set(v){if(!['active','live','upcoming'].includes(v))return;selected=v;try{root.localStorage?.setItem('pp107-status',v)}catch{}}
function control(change,value=selected,options=[['active','All Active'],['live','Live'],['upcoming','Upcoming']]){const label=document.createElement('label');label.textContent='Game status';const select=document.createElement('select');select.setAttribute('aria-label','Game status');for(const [v,n] of options)select.add(new Option(n,v));select.value=value;select.onchange=()=>change(select.value);label.append(select);return label}
root.PP107={status,accepts,get:()=>selected,set,control};if(typeof module!=='undefined')module.exports=root.PP107;
})(typeof window==='undefined'?globalThis:window);
