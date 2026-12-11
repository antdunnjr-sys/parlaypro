/* V111: conservative OCR row extraction and identity review. No network calls. */
(function(root){
'use strict';
const clean=s=>String(s??'').trim().replace(/\s+/g,' ');
const norm=s=>clean(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const money=/\$\s*\d|\b(?:stake|wager|payout|potential (?:win|return|payout)|to win\s+~?\s*\$|cash\s*out|bet amount|total return|total odds|profit|entry fee|bonus bet|bet slip|bet receipt|parlay payout)\b/i;
const chrome=/^(?:same game parlay(?:\+)?|parlay|odds|player\s*\/\s*team|pick\s*\/\s*line|unrated(?:\s*·\s*review required)?|share|open bets|my bets|leg \d+|selection(?:s)?|picks?|placed|pending|won|lost|void|bet details|straight bet|[+-]\d{3,5}|\(?[+-]\d{3,5}\)?|\d+\s*(?:legs?|picks?)|\d{1,2}:\d{2}(?:\s*(?:am|pm))?|\d+(?:\.\d+)?[x×]?)$/i;
const meta=s=>money.test(s)||chrome.test(clean(s));
const stat=/\b(?:points?|pts|rebounds?|rebs?|assists?|asts?|pra|pr|pa|ra|stl|blk|steals?|blocks?|blocked shots?|3pm|3pt|threes?|(?:3|three)[ -]pointers?|passing|rushing|receiving|pass_yds|rush_yds|rec_yds|pass_td|rush_rec|comp|rec|any_td|td3|dd|yards?|touchdowns?|receptions?|completions?|shots?|sog|saves?|goals?|hits?|strikeouts?|total bases|runs?|rbis?|aces?|double faults?|break points?|games|sets|total|totals|game total|moneyline|winner|spread|handicap|puck line|run line|nrfi|yrfi|fantasy score|fantasy points?|tackles?|fouls?|interceptions?|sacks?|turnovers?|attempts?|field goals?|free throws?|walks?|stolen bases|earned runs?|singles?|doubles?|triples?|power play points?|player_[a-z_]+|batter_[a-z_]+|pitcher_[a-z_]+)\b/i;
const direction='(?:over|under|more(?: than)?|less(?: than)?|o|u)';
const startOU=new RegExp('^'+direction+'\\s*[-−]?\\d+(?:\\.\\d+)?(?=\\s|[A-Za-z]|$)','i');
const endOU=new RegExp('\\s+'+direction+'\\s*[-−]?\\d+(?:\\.\\d+)?$','i');
const namedEvent=/^(?:to (?:record|get|score) (?:an? )?)?(?:(?:double|triple)[- ]double(?:\s+(?:yes|no))?|(?:anytime )?(?:td|touchdown)(?: scorer)?|moneyline|ml|to win|winner|nrfi|yrfi)$/i;
const stripOdds=s=>clean(s).replace(/^(over|under|more|less)(?=[-−]?\d)/i,'$1 ').replace(/\s+\(?[+-]\d{3,5}\)?$/,'').replace(/(\d(?:\.\d+)?)(?=(?:pts|points|rebs?|rebounds|asts?|assists|yards|goals|shots|saves)\b)/gi,'$1 ').trim();
// Binary milestone contracts: YES on N+ is Over N-0.5; NO is Under.
function thresholdPick(s){
 const t=clean(s).replace(/[−–—]/g,'-');
 const m=t.match(/^(yes|no)(?:\s+on)?\s*[:|·-]?\s+(\d{1,3})\+\s+(.+)$/i)||(()=>{const z=t.match(/^(\d{1,3})\+\s+(.+?)\s*[:|·-]\s*(yes|no)$/i);return z?[z[0],z[3],z[1],z[2]]:null;})();
 if(!m||+m[2]<1||!stat.test(m[3])||/\b(?:yes|no|over|under|payout|stake)\b/i.test(m[3]))return null;
 return {side:m[1].toUpperCase()==='YES'?'OVER':'UNDER',line:+m[2]-.5,statText:m[3]};
}
function parsePaste(text,entries=[]){
 const names=roster(entries),rows=[],issues=[];
 String(text??'').split(/\r?\n/).forEach((raw,i)=>{
  const l=clean(raw);if(!l)return;
  const j=l.indexOf('|');const n=j<0?'':clean(l.slice(0,j));const b=j<0?'':clean(l.slice(j+1));
  if(b.includes('|')||!validName(n)||!pick(b)){issues.push(i+1);return;}
  rows.push({playerName:exact(n,names)||n,betMade:b,ocrPick:b,fromScreenshot:false,pasted:true});
 });
 return {rows,issues};
}
function reviewPaste(text){
 const rows=[],issues=[];
 String(text??'').split(/\r?\n/).forEach((raw,i)=>{
  if(!raw.trim())return;
  const fields=raw.split('|');
  if(fields.length!==2){issues.push(i+1);return;}
  const [playerName,betMade]=fields.map(x=>x.trim());
  if(!playerName&&!betMade||betMade&&meta(betMade)){issues.push(i+1);return;}
  rows.push({playerName,betMade,sourceName:playerName,sourcePick:betMade,pasted:true,fromScreenshot:false});
 });
 return {rows,issues};
}
function pick(s){s=stripOdds(s).replace(/[−–—]/g,'-');if(!s||meta(s))return false;if(thresholdPick(s))return true;if(namedEvent.test(s)||/^(?:(?:spread|puck line|run line|handicap|(?:game|set) (?:spread|handicap))\s*)?[+-]\d{1,2}(?:\.\d+)?$/i.test(s))return true;
 return (startOU.test(s)||endOU.test(s)||/^\d+\+\s+/.test(s)||/\s\d+\+$/.test(s))&&stat.test(s);}
function pickStart(s){return !!thresholdPick(s)||startOU.test(s)||/^(?:(?:spread|puck line|run line|handicap|(?:game|set) (?:spread|handicap))\s*)?[+-]\d{1,2}(?:\.\d+)?$/i.test(s)||namedEvent.test(s)||/^\d+\+\s+/.test(s);}
function validName(s){s=clean(s);if(!s||s.length>100||meta(s)||pick(s)||stat.test(s)&&!/[A-Z]/.test(s))return false;
 // Never accept symbol-heavy OCR fragments, currency, numeric-only rows or digit-only names.
 if(!/^[\p{L}\p{N} .’'\-@&]+$/u.test(s)||!/\p{L}{2}/u.test(s))return false;
 if(/\d/.test(s)&&!/[\p{L}].*\s.*[\p{L}]/u.test(s)&&!/^\d+ers$/i.test(s))return false;
 return !/^(?:over|under|more|less|points?|rebounds?|assists?|total|game|player|team|review|required|unrated|pick|line|vs|at|home|away|[a-z])$/i.test(s);}
function roster(entries){const map=new Map();for(const v of entries||[]){const name=clean(typeof v==='string'?v:v?.name);if(!validName(name))continue;const k=norm(name);if(!map.has(k))map.set(k,name);}return [...map.values()];}
function distance(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=0;i<a.length;i++){const q=[i+1];for(let j=0;j<b.length;j++)q.push(Math.min(q[j]+1,p[j+1]+1,p[j]+(a[i]===b[j]?0:1)));p=q;}return p[b.length];}
function exact(s,names){const k=norm(s);return k&&names.find(n=>norm(n)===k)||'';}
function suggestions(s,entries){const names=roster(entries),k=norm(s);if(k.length<2)return [];return names.map(n=>{const z=norm(n);const tokens=clean(n).toLowerCase().split(' ').map(norm);const d=distance(k,z);return {n,rank:k===z?0:z.startsWith(k)?1:tokens.some(t=>t.startsWith(k))?2:k.length>=4&&d<=Math.max(1,Math.floor(z.length*.22))?3+d/z.length:Infinity};}).filter(x=>Number.isFinite(x.rank)).sort((a,b)=>a.rank-b.rank||a.n.localeCompare(b.n)).slice(0,8).map(x=>x.n);}
function parse(input,entries=[],preserve=false){const names=roster(entries);const lines=Array.isArray(input)?input.map(x=>clean(typeof x==='string'?x:x?.text)):String(input||'').split(/\r?\n/).map(clean);const rows=[];let subject='',subjectIndex=-1,hint=null,fragment=null;
 function emit(bet,i,who=subject,si=subjectIndex){const original=stripOdds(bet);const raw=clean(who);const candidate=preserve?raw:validName(raw)?(exact(raw,names)||raw):'';rows.push({playerName:candidate,betMade:preserve?clean(bet):original,ocrName:raw,ocrPick:clean(bet),ocrLine:i,ocrNameLine:si, ...(hint?{gameHint:{...hint}}:{})});subject='';subjectIndex=-1;fragment=null;}
 for(let i=0;i<lines.length;i++){let l=lines[i].replace(/^[✓✔●•|\s]+/,'').trim();if(!l)continue;if(meta(l)){if(!/^\(?[+-]\d{3,5}\)?$/.test(l)){subject='';subjectIndex=-1;fragment=null;}continue;}
  if(subject&&exact(subject,names)&&/^[A-Z]{2,4}\s*(?:[-·•|]\s*)?(?:PG|SG|SF|PF|C|G|F|QB|RB|WR|TE|LW|RW|D|GK|DEF|MID|FW)$/.test(l))continue;
  if(fragment){const joined=fragment.text+' '+l;if(pick(joined)){emit(joined,fragment.i,fragment.who,fragment.si);continue;}if(preserve&&fragment.who&&/\d|over|under|yes|no/i.test(fragment.text)){emit(fragment.text,fragment.i,fragment.who,fragment.si);}fragment=null;}
  const h=l.match(/^([\p{L}\p{N} .’'\-]+?)\s+(@|at|vs\.?)\s+([\p{L}\p{N} .’'\-]+?)(?:\s+[·|]\s+(.+))?$/iu);
  if(h&&!pick(l)&&!stat.test(l)){hint={first:h[1],second:h[3],unordered:/^vs/i.test(h[2]),...(root.PP47?.gameTime?.(h[4])||{})};subject=l.split(/\s+[·|]\s+/)[0];subjectIndex=i;continue;}
  if(hint){const time=root.PP47?.gameTime?.(l);if(time&&Object.keys(time).length){Object.assign(hint,time);continue;}}
  const followingSide=lines[i+1];
  if(/^(yes|no)$/i.test(followingSide||'')&&thresholdPick(followingSide+' '+l)){emit(followingSide+' '+l,i);i++;continue;}
  const binaryLine=l.match(/^(.+?)\s*[|·]\s*(.+)$/);
  if(binaryLine&&validName(binaryLine[1])&&thresholdPick(binaryLine[2])){emit(binaryLine[2],i,binaryLine[1],i);continue;}
  // A bare OCR YES/NO token must never silently be converted into an OVER milestone.
  const binaryName=l.match(/^(yes|no)\s*[|·:\-]\s*(.+?)\s+(\d{1,3}\+\s+.+)$/i);
  if(binaryName&&validName(binaryName[2])&&thresholdPick(binaryName[1]+' '+binaryName[3])){emit(binaryName[1]+' '+binaryName[3],i,binaryName[2],i);continue;}
  if(/^(yes|no)$/i.test(l)){
   if(i+1<lines.length&&thresholdPick(l+' '+lines[i+1])){emit(l+' '+lines[i+1],i+1);i++;continue;}
   // Ambiguous fragments stay in review rather than pretending the side is YES.
   fragment=null;subject='';subjectIndex=-1;continue;
  }
  // Prefer a real roster prefix over guessing the boundary between a name and a selection.
  const prefix=[...names].sort((a,b)=>b.length-a.length).find(n=>l.toLowerCase().startsWith(n.toLowerCase()+' '));
  if(prefix){const tail=l.slice(prefix.length).trim();if(pick(tail)){emit(tail,i,preserve?l.slice(0,prefix.length):prefix,i);continue;}if(stat.test(tail)||pickStart(tail)){const n=preserve?l.slice(0,prefix.length):prefix;fragment={text:tail,i,who:n,si:i};subject=n;subjectIndex=i;continue;}}
  if(pickStart(stripOdds(l))&&pick(l)){emit(l,i);continue;}
  const inlineSide=l.match(/^(.+?)\s+((?:yes|no)(?:\s+on)?\s+\d{1,3}\+\s+.+)$/i);
  if(inlineSide&&validName(inlineSide[1])&&thresholdPick(inlineSide[2])){emit(inlineSide[2],i,inlineSide[1],i);continue;}
  // Inline unknown or garbled player name: retain the exact market and require review of identity.
  const split=l.match(/\s+(?=(?:over|under|more(?: than)?|less(?: than)?|moneyline|to win|winner|spread|puck line|run line|handicap|\d+\+|[+-]\d{1,2}(?:\.\d+)?(?:\s|$)))/i);
  if(split&&split.index>0){const before=l.slice(0,split.index).trim(),after=l.slice(split.index).trim();if(pick(after)&&!stat.test(before)){emit(after,i,before,i);continue;}}
  if(pick(l)){emit(l,i);continue;}
  if(startOU.test(l)||stat.test(l)&&!exact(l,names)){fragment={text:l,i,who:subject,si:subjectIndex};continue;}
  subject=l;subjectIndex=i;
 }
 if(preserve&&fragment?.who&&/\d|over|under|yes|no/i.test(fragment.text))emit(fragment.text,fragment.i,fragment.who,fragment.si);
 return rows;}
// Bounding-box retry only for an actual, separate suspected identity line. Never use the line/odds as an identity clue.
function cropBox(row,lines,w,h){const i=row.ocrNameLine;if(!Number.isInteger(i)||i<0||i>=row.ocrLine)return null;const b=lines[i]?.bbox;if(!b||![b.x0,b.y0,b.x1,b.y1].every(Number.isFinite)||b.x1<=b.x0||b.y1<=b.y0)return null;const dy=Math.max(3,Math.round((b.y1-b.y0)*.22));const x=Math.max(0,Math.floor(b.x0-10)),y=Math.max(0,Math.floor(b.y0-dy)),right=Math.min(w,Math.ceil(b.x1+Math.max(80,(b.x1-b.x0)*2))),bottom=Math.min(h,Math.ceil(b.y1+dy),Number.isFinite(lines[row.ocrLine]?.bbox?.y0)?Math.floor(lines[row.ocrLine].bbox.y0):h);if(right<=x||bottom<=y)return null;return {x,y,width:right-x,height:bottom-y};}
function recovered(raw,entries){const names=roster(entries);const s=clean(raw);if(!validName(s))return '';return exact(s,names);}
function issue(row,ev,entries){const name=clean(row.playerName),bet=clean(row.betMade);if(!name&&!bet)return 'empty';if(!validName(name))return 'Enter the correct player or team name.';if(!pick(bet))return 'Enter a valid selection, not a wager, payout or odds.';if(ev?.kind==='PLAYER'&&ev.player&&norm(ev.player.name)===norm(name)||ev?.kind==='GAME'&&ev.matchup||ev?.kind==='EXTRA'&&ev.extraQuote)return '';
 // Manual tracking is permitted only after explicit confirmation; no rating is invented.
 return '';}
function ocrLines(data){const direct=data?.lines;const lines=Array.isArray(direct)&&direct.length?direct:(data?.blocks||[]).flatMap(b=>(b.paragraphs||[]).flatMap(p=>p.lines||[]));return lines.length?lines.slice().sort((a,b)=>(a.bbox?.y0||0)-(b.bbox?.y0||0)||(a.bbox?.x0||0)-(b.bbox?.x0||0)):null;}
function mergeColumn(primary,retry,entries){
 if(!primary.length)return retry;
 const key=r=>norm(r.betMade);if(primary.length!==retry.length||primary.some((r,i)=>key(r)!==key(retry[i])))return primary;
 return primary.map((r,i)=>{const name=retry[i].playerName;if(exact(r.playerName,entries)||!validName(name)||(!exact(name,entries)&&name.split(/\s+/).length<2))return r;return {...r,playerName:exact(name,entries)||name,ocrRetryName:name};});
}
root.PP111={parsePaste,reviewPaste,thresholdPick,mergeColumn,ocrLines,clean,norm,meta,pick,validName,roster,exact,suggestions,parse,cropBox,recovered,issue};if(typeof module!=='undefined')module.exports=root.PP111;
})(typeof window==='undefined'?globalThis:window);
