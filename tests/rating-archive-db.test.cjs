const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const A='bd351ef7-8cd3-4d94-88ab-3a81c071a981';
const B='f8437180-7684-48b6-88a1-8cae24ebd63f';
(async()=>{
 const db=new PGlite();
 await db.exec(`
 create role anon; create role authenticated; create schema auth;
 grant usage on schema auth to authenticated;
 create function auth.uid() returns uuid language sql as 'select nullif(current_setting(''test.uid'',true),'''')::uuid';
 create table pp_accuracy_predictions (owner_id uuid, prediction_id text, result text, starts_at timestamptz, settled_at timestamptz, quote jsonb, probability float8, primary key(owner_id,prediction_id));
 alter table pp_accuracy_predictions enable row level security;
 grant select on pp_accuracy_predictions to authenticated;
 create policy read_own on pp_accuracy_predictions for select to authenticated using (owner_id=auth.uid());
 create table pp_nba_points_history_receipts (test_id integer primary key);
 insert into pp_nba_points_history_receipts values (1);
 insert into pp_accuracy_predictions values
 ('${A}','old-win','win',now()-interval '61 days',now()-interval '60 days','{"line":3.5,"side":"under"}',0.76661),
 ('${A}','old-void','void',now()-interval '51 days',now()-interval '50 days','{}',0.8),
 ('${A}','recent','loss',now()-interval '11 days',now()-interval '10 days','{}',0.45),
 ('${A}','pending',null,now()-interval '101 days',null,'{}',0.5),
 ('${B}','old-other','win',now()-interval '61 days',now()-interval '60 days','{}',0.7);
 `);
 await db.exec(readFileSync('supabase/migrations/20261211010200_rating_archive.sql','utf8'));
 const sw=async(owner)=>{await db.exec('RESET ROLE; SET ROLE authenticated');await db.query("select set_config('test.uid',$1,false)",[owner]);};
 const preview=async()=> (await db.query('select public.pp_rating_archive_preview() as doc')).rows[0].doc;
 const clear=async(doc)=>(await db.query('select public.pp_rating_archive_clear($1::jsonb) as n',[JSON.stringify(doc)])).rows[0].n;
 await db.exec('SET ROLE anon');
 await assert.rejects(preview,/permission denied/);
 await sw(A);
 let doc=await preview();
 assert.deepEqual(doc.rows.map(x=>x.prediction_id),['old-win','old-void']);
 assert.ok(doc.rows.every(x=>x.owner_id===A));
 await assert.rejects(db.exec("delete from pp_accuracy_predictions where prediction_id='old-win'"),/permission denied/);
 await assert.rejects(clear({...doc,rows:[doc.rows[0],{...doc.rows[1],probability:0.99}]}),/Nothing cleared/);
 assert.equal((await preview()).rows.length,2);
 await assert.rejects(clear({...doc,rows:[doc.rows[0],doc.rows[0]]}),/Nothing cleared/);
 assert.equal((await preview()).rows.length,2);
 await sw(B);await assert.rejects(clear(doc),/signed-in account/);
 const bowned=await preview();assert.equal(bowned.rows.length,1);
 await assert.rejects(clear({...bowned,rows:[doc.rows[0]]}),/Nothing cleared/);
 await sw(A);
 assert.equal(await clear(JSON.parse(JSON.stringify(doc))),2);assert.equal((await preview()).rows.length,0);
 await assert.rejects(clear(doc),/Nothing cleared/);
 assert.deepEqual((await db.query('select prediction_id from pp_accuracy_predictions order by 1')).rows.map(r=>r.prediction_id),['pending','recent']);
 await sw(B);assert.equal((await preview()).rows.length,1);
 await db.exec('RESET ROLE');
 assert.equal((await db.query('select count(*)::int as n from pp_nba_points_history_receipts')).rows[0].n,1);
 await db.close();
 console.log('PASS account isolation, age/final-only rules, tamper/duplicate rejection, atomic rollback, clear exact rows, empty archive, other history untouched');
})().catch(e=>{console.error(e);process.exitCode=1;});
