import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
const read=p=>readFileSync(new URL('../docs/'+p,import.meta.url),'utf8')
const html=read('index.html')
const code=html.match(/<script>([\s\S]+?)<\/script>/)[1]+'\n'+read('roster.js')+'\n'+read('teams.js')
const base='https://yiranwang2004.github.io/RoboCup_China_HSL_Website/'
const refs=[...html.matchAll(/(?:url\(|["'])(\.\/(?:fonts|photos)\/[\w.-]+|\.\/(?:teams\.(?:css|js)|roster\.js))/g)]
assert.equal(refs.length,22)
for(const [,path] of refs){
 assert.ok(new URL(path,base).href.startsWith(base))
 assert.ok(existsSync(new URL('../docs/'+path,import.meta.url)))
}
assert.doesNotMatch(html+code, /\/api\/portal|fetch\(|(?:src|href)="\/|url\(\/|["']\/photos\//)
assert.doesNotMatch(html+code,/chatgpt\.|#desk|#review|registration|signin-with|signout-with|提交报名|资料上传|审核|登录|<form\b|\/api\//i)
for(const lang of ['zh','en']){
 const dom={'#viewer':{addEventListener(){}},header:{},'.skip':{},footer:{},'#main':{},'meta[name=description]':{}}
 const context={innerWidth:lang==='zh'?1280:390,localStorage:{getItem:()=>lang},clearInterval(){},
   matchMedia:()=>({matches:true}),document:{querySelector:s=>dom[s],querySelectorAll:()=>[],addEventListener(){},documentElement:{}},
   window:{addEventListener(){},scrollTo(){}},location:{hash:'#home'},history:{replaceState(a,b,h){context.location.hash=h}}}
 const run=expr=>runInNewContext(expr,context)
 run(code)
 const check=hash=>{context.location.hash='#'+hash;run('render()');assert.ok(dom['#main'].innerHTML.length>30,hash)}
 for(const page of run("Object.keys(labels()).filter(k=>k!=='team'&&k!=='results')"))check(page)
 for(const slug of ['desk','review','registration','desk/hrt/file']){
  check(slug)
  assert.equal(run('pageKey(labels())'),'home')
 }
 for(const id of run('Object.keys(clubs)')){
  check('team/'+id)
  assert.doesNotMatch(dom['#main'].innerHTML, /#desk|#review|<form|Upload documents|补充成绩|更正/)
  assert.ok(dom['#main'].innerHTML.includes('id="team-records"'))
 }
 for(const [alias,canon] of Object.entries({'梧渊队':'jlu-aim','农大云川队':'cau-mountain-sea','数字山海1队':'sjtu-szsh','HCL-Dancer':'zjudancer'})){
  check('team/'+alias)
  assert.equal(context.location.hash,'#team/'+canon)
 }
 for(const ev of run('eventList()')){
  Object.assign(dom,{'.directory':{dataset:{scope:'results'}},'#query':{value:''},'#division':{value:''},'#total':{},'#listing':{},'#region':{value:ev},'#clear':{}})
  check('results/'+ev)
  assert.equal((dom['#listing'].innerHTML.match(/href="#team\//g)||[]).length,run('seed.filter(r=>r.event==='+JSON.stringify(ev)+').length'))
 }
 console.log(lang,'OK')
}
