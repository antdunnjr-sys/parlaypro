const assert=require('node:assert/strict');
const {attach,readArchive}=require('../site/pp113-rating-archive.js');
const owner='test-owner';
const data={format:'parlaypulse-settled-ratings-v1',owner_id:owner,rows:[{owner_id:owner,prediction_id:'1',result:'win'}]};
class El {
 constructor(tag){this.tag=tag;this.children=[];}
 append(...c){this.children.push(...c);}
 setAttribute(k,v){this[k]=v;}
 click(){this.clicked=true;}
 remove(){}
}
const d={createElement:t=>new El(t),body:new El('body')};
const target=new El('target');target.ownerDocument=d;
let clears=0,preview=0,download,confirm=false,report;
global.confirm=()=>confirm;
global.URL.createObjectURL=b=>(download=b,'blob:fake');
global.URL.revokeObjectURL=()=>{};
global.setTimeout=()=>0;
attach(target,{auth:{getUser:async()=>({data:{user:{id:owner}}})},rpc:async(name,body)=>{
 if(name==='pp_rating_archive_preview'){preview++;return {data};}
 assert.equal(name,'pp_rating_archive_clear');assert.deepEqual(body.p_archive,data);
 clears++;return {data:1};
}},async()=>{report=true;});
const [,,exportBtn,input,clearBtn,status]=target.children[0].children;
(async()=>{
 await exportBtn.onclick();
 assert.equal(preview,1);
 assert.deepEqual(JSON.parse(await download.text()),data);
 assert.equal(d.body.children[0].clicked,true);
 await clearBtn.onclick();assert.equal(clears,0);
 input.files=[{size:100,text:async()=>JSON.stringify(data)}];
 await clearBtn.onclick();assert.equal(clears,0);assert.match(status.textContent,/Cancelled/);
 confirm=true;
 input.files=[{size:100,text:async()=>JSON.stringify({...data,owner_id:'another-user'})}];
 await clearBtn.onclick();assert.equal(clears,0);
 input.files=[{size:100,text:async()=>JSON.stringify(data)}];
 await clearBtn.onclick();assert.equal(clears,1);assert.equal(report,true);assert.match(status.textContent,/Cleared 1/);
 assert.throws(()=>readArchive({...data,rows:[...data.rows,...data.rows]},owner),/duplicate/);
 console.log('PASS downloadable file, reopen and confirmation, duplicate detection, account restriction and one explicit clear call');
})().catch(e=>{console.error(e);process.exitCode=1;});
