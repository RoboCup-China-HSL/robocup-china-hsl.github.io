import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {servePortal} from '../lib/portal.mjs'
import {strict as assert} from 'node:assert'
import roster from '../lib/roster.json' with {type:'json'}
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0000_blue_giant_girl.sql','utf8'));
const DB={prepare(sql){
 const st=db.prepare(sql);
 let args=[];
 return {bind(...a){args=a;return this},run(){return {meta:st.run(...args)}},first(){return st.get(...args)},all(){return {results:st.all(...args)}}}
},batch(st){db.exec('BEGIN');try{const r=st.map(s=>s.run());db.exec('COMMIT');return r}catch(err){db.exec('ROLLBACK');throw err}}}
const m=new Map();
const BUCKET={put(k,b){m.set(k,b)},get(k){return m.has(k)?{body:m.get(k)}:null},delete(k){m.delete(k)}};
const env={DB,BUCKET,HSL_REVIEWER_EMAIL:'review@test.invalid'};
const one={userId:'a',email:'a@test.invalid'},two={userId:'b',email:'b@test.invalid'},review={userId:'c',email:env.HSL_REVIEWER_EMAIL};
async function call(u,params,code=200,foreign=false){
 const data=typeof params!=='string';
 const f=new FormData();if(data)for(const [k,v] of Object.entries(params))f.set(k,v);
 const r=await servePortal(new Request('https://test.invalid/api/portal'+(data?'':params),data?{method:'POST',body:f,headers:{'x-hsl-form':'1',origin:foreign?'https://different.invalid':'https://test.invalid'}}:{}),env,u);
 const body=r.headers.has('Content-Disposition')?await r.text():await r.json();
 assert.equal(r.status,code,JSON.stringify(body));return body
}
const file={team:'hrt',event:'china',division:'Small',entry:'HRT',action:'file',file:new File(['%PDF-1.7 test'],'技术文档.pdf')};
const row={action:'record',team:'zjudancer',event:'2028 Test',division:'Small',entry:'ZJUDancer',result:'3',evidence:'https://example.org/awards'}
await call(null,file,401);await call(one,file,403,true);await call(one,{...file,file:new File(['<script>'],'fake.pdf')},400);
await call(one,{...file,team:'bogus'},400);await call(one,{...row,evidence:'javascript:alert(1)'},400)
assert.equal((await call(null,'?session')).admin,false);assert.equal((await call(review,'?session')).admin,true);
const a=await call(one,file,201);const path='?download='+a.id;
assert.equal((await call(one,path)),'%PDF-1.7 test');
await call(two,path,404);await call(null,path,401);await call(two,'?review',403);
assert.equal((await call(review,path)),'%PDF-1.7 test');assert.equal((await call(two,'?mine')).rows.length,0)
await call(two,{action:'withdraw',id:a.id},404);await call(one,{action:'withdraw',id:a.id});await call(one,path,404);
assert.equal(m.size,0);const b=await call(one,file,201);
await call(review,{action:'approve',id:b.id});assert.equal((await call(one,'?mine')).rows[0].status,'received');
assert.deepEqual((await call(null,'?public')).rows,[]);
const item=await call(one,row,201);await call(one,{action:'approve',id:item.id},403);assert.deepEqual((await call(null,'?public')).rows,[]);
await call(review,{action:'approve',id:item.id});await call(review,{action:'approve',id:item.id},409);
const proposed={...row,target:'cn-A1',event:'china',result:'2'};
const correction=await call(one,proposed,201);const conflict=await call(two,proposed,201);
await call(review,{action:'approve',id:correction.id});await call(review,{action:'approve',id:conflict.id},409);
await call(review,{action:'return',id:conflict.id,note:'check'});
await call(one,proposed,409);await call(two,{...proposed,team:'hrt'},400);
const fixed=await call(one,{...proposed,previous:correction.id},201);await call(review,{action:'approve',id:fixed.id});
const pub=await call(null,'?public');assert.equal(pub.rows.length,2);
assert(!JSON.stringify(pub).includes('test.invalid'));assert(!JSON.stringify(pub).includes('文档'));
assert.equal((await call(two,'?mine')).rows[0].note,'check');
const cn=roster.rows.filter(x=>x.event==='china')
assert.equal(cn.length,24);assert.equal(new Set(cn.map(x=>x.team)).size,21);assert.equal(Object.keys(roster.clubs).length,22);
for(const code of ['Small','Middle','Large'])assert.equal(cn.filter(x=>x.division===code).map(r=>r.result).sort().join(''),'12345678');
for(const r of roster.rows){assert(roster.clubs[r.team]);for(const g of r.games||[]){assert(g[1]===r.entry||g[3]===r.entry);assert(/^\d+:\d+$/.test(g[2]))}}
console.log('Passed roster, authentication, private upload, download isolation, withdrawal, approval, correction, stale update and rejection checks.');

