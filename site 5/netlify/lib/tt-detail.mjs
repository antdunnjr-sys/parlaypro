// Optional normalized detail contract. Never interpret match set totals as points.
export function detail({setScores,completedAt,durationSeconds,actualStartedAt},sides,date,status){
 const out={};const actual=Date.parse(actualStartedAt);if(Number.isFinite(actual)&&Math.abs(actual-Date.parse(date))<86400000)out.actualStartedAt=new Date(actual).toISOString();const end=Date.parse(completedAt),start=Date.parse(date);
 if(status==='finished'&&Number.isFinite(end)&&end>start&&end-start<=86400000)out.completedAt=new Date(end).toISOString();
 if(status==='finished'&&Number.isFinite(durationSeconds)&&durationSeconds>0&&durationSeconds<=86400)out.durationSeconds=durationSeconds;
 if(status==='finished'&&out.actualStartedAt&&out.completedAt&&!out.durationSeconds&&end>actual&&end-actual<=86400000)out.durationSeconds=(end-actual)/1000;
 if(status==='finished'&&Array.isArray(setScores)&&setScores.length<=7&&setScores.length===sides[0].score+sides[1].score&&setScores.length>0&&setScores.every(s=>Array.isArray(s)&&s.length===2&&s.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=200)&&Math.max(...s)>=11&&Math.abs(s[0]-s[1])>=2&&(Math.max(...s)===11||Math.abs(s[0]-s[1])===2))&&setScores.filter(s=>s[0]>s[1]).length===sides[0].score&&setScores.filter(s=>s[1]>s[0]).length===sides[1].score)out.setScores=setScores.map(s=>s.slice());
 return out;
}
