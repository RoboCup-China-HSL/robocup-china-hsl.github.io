import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync,rmSync,readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createApp } from './server.mjs'
import { setUser } from './auth.mjs'
import { save } from './backup.mjs'
import { site } from './store.mjs'
import roster from '../site/lib/roster.json' with {type:'json'}
import files from '../snapshot/files.json' with {type:'json'}
test('Start, serve the original site, sign in, upload, review, restart and restore',async t=>{
 const tmp=mkdtempSync(join(tmpdir(),'hsl-test-'))
 const folder=join(tmp,'data')
 let app,origin
 async function start(dir){
   app=createApp({folder:dir})
   app.server.listen(0,'127.0.0.1')
   await once(app.server,'listening')
   origin='http://127.0.0.1:'+app.server.address().port
 }
 async function stop(){if(app?.server.listening){app.server.close();await once(app.server,'close')}}
 t.after(async()=>{await stop();rmSync(tmp,{recursive:true,force:true})})
 await start(folder)
 const pass=randomUUID()
 for(const label of ['reviewer','a','b'])await setUser(app.store,label==='reviewer'?'reviewer':'team',label+'@example.invalid',pass)
 const home=await (await fetch(origin)).text()
 const expected=readFileSync(join(site,'lib/shell.html'),'utf8').replace('/* @teams */',()=>JSON.stringify(roster).replaceAll('<','\\u003c'))
 assert.equal(home,expected)
 for(const path of Object.keys(files).filter(x=>x.startsWith('public/'))){
   const res=await fetch(origin+path.slice('public'.length))
   assert.equal(res.status,200,path)
   const bytes=Buffer.from(await res.arrayBuffer())
   if(path.endsWith('portal.js')){
      assert.doesNotMatch(bytes.toString(),/with-chatgpt|使用 ChatGPT 登录/)
      assert.match(bytes.toString(),/\/login\?lang=/)
      new Function(bytes.toString())
   }else assert.deepEqual(bytes,readFileSync(join(site,path)))
 }
 for(const name of ['/site/lib/portal.mjs','/data/hsl.sqlite','/snapshot/production.json','/.git/config'])assert.equal((await fetch(origin+name)).status,404)
 async function login(label){
   const res=await fetch(origin+'/login?return_to=%2F%23desk%2Fhrt%2Ffile',{method:'POST',headers:{Origin:origin},body:new URLSearchParams({email:label+'@example.invalid',password:pass}),redirect:'manual'})
   assert.equal(res.status,303)
   assert.equal(res.headers.get('location'),'/#desk/hrt/file')
   return res.headers.get('set-cookie').split(';')[0]
 }
 const a=await login('a'),b=await login('b'),r=await login('reviewer')
 async function api(cookie,params='',status=200,source=origin){
   const post=typeof params!=='string'
   let body
   if(post){body=new FormData();for(const [k,v] of Object.entries(params))body.set(k,v)}
   const response=await fetch(origin+'/api/portal'+(post?'':params),{method:post?'POST':'GET',body,headers:{cookie,Origin:source,'x-hsl-form':'1'}})
   assert.equal(response.status,status)
   return response.headers.get('content-disposition')?response.text():response.json()
 }
 assert.equal((await api(a,'?session')).admin,false)
 assert.equal((await api(r,'?session')).admin,true)
 await api(a,'?review',403)
 const file={team:'hrt',event:'china',entry:'HRT',division:'Small',action:'file',file:new File(['%PDF-1.7 demo'],'demo.pdf')}
 await api('',file,401);await api(a,file,403,'https://example.invalid')
 const doc=await api(a,file,201),download='?download='+doc.id
 assert.equal(await api(a,download),'%PDF-1.7 demo')
 await api(b,download,404);await api('',download,401)
 const row=await api(a,{team:'hrt',event:'Test',entry:'HRT',division:'Small',action:'record',result:'2',evidence:'https://example.invalid/results'},201)
 assert.equal((await api('','?public')).rows.length,0)
 await api(r,{action:'approve',id:row.id})
 assert.equal((await api('','?public')).rows[0].result,'2')
 await stop();await start(folder)
 assert.equal(await api(r,download),'%PDF-1.7 demo')
 assert.equal((await api('','?public')).rows.length,1)
 await stop()
 const saved=await save(folder,join(tmp,'backups'))
 await start(saved)
 await api(a,download,401)
 const restored=await login('a')
 assert.equal(await api(restored,download),'%PDF-1.7 demo')
 assert.equal((await api('','?public')).rows.length,1)
 await api(restored,{action:'withdraw',id:doc.id})
 await api(restored,download,404)
})
