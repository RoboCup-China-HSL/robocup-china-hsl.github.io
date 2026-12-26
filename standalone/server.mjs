import { createServer } from 'node:http'
import { join,extname } from 'node:path'
import { readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { Readable } from 'node:stream'
import { openStore, site } from './store.mjs'
import { authenticate, session, ttl } from './auth.mjs'
import { servePortal } from '../site/lib/portal.mjs'
import roster from '../site/lib/roster.json' with {type:'json'}

const parseOrigin=addr=>{
  const u=new URL(addr)
  if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('PUBLIC_ORIGIN must be a single web origin')
  if(u.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(u.hostname))throw Error('Use HTTPS for non-local domains')
  return u.origin
}
const shell=readFileSync(join(site,'lib/shell.html'),'utf8')
const homepage=shell.replace('/* @teams */',()=>JSON.stringify(roster).replaceAll('<','\\u003c'))
const publicDir=join(site,'public')
const types={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.woff':'font/woff','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'}
const assets=new Map()
for(const name of ['portal.js','portal.css',...['fonts','photos'].flatMap(dir=>readdirSync(join(publicDir,dir)).map(n=>dir+'/'+n))]){
  let value=readFileSync(join(publicDir,name))
  if(name==='portal.js'){
    value=Buffer.from(value.toString().replaceAll('/signin-with-chatgpt','/login').replaceAll('/signout-with-chatgpt','/logout')
      .replace('使用 ChatGPT 登录','使用本站账号登录').replace('Sign in with ChatGPT','Sign in with your team account')
      .replace("'/login?return_to='","'/login?lang='+t('zh','en')+'&return_to='"))
  }
  assets.set('/'+name,{value,type:types[extname(name)]})
}
const policy="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'none'"
const baseHeaders={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':policy}
const html=(str,status=200)=>new Response(str,{status,headers:{'Content-Type':'text/html; charset=utf-8'}})
const problem=(error,status)=>Response.json({error},{status})
function loginForm(url,failed=false){
  const en=url.searchParams.get('lang')==='en'
  const t=(a,b)=>en?b:a
  const caption=t('队伍与管理员登录','Team and reviewer sign-in')
  return html('<!doctype html><html lang="'+t('zh-CN','en')+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+caption+' | RoboCup China HSL</title>'+
    '<style>body{margin:0;font:17px/1.6 system-ui,sans-serif;color:#161616}header{border-bottom:2px solid #c41620;padding:1rem 6%;font-weight:700;font-size:1.3rem}main{max-width:28rem;margin:6vh auto;padding:0 6%}a,h1{color:#bd1421}h1{font-size:2rem;font-weight:500}label,input{display:block;margin:.8rem 0}input{padding:.65rem;box-sizing:border-box;width:100%;border:1px solid #888}input,button{font:inherit}button{cursor:pointer;border:0;border-radius:2rem;background:#c41620;color:white;padding:.6rem 1.6rem;margin:1rem 0}p{color:#444}</style>'+
    '<header>RoboCup China HSL</header><main><h1>'+caption+'</h1>'+
    '<p>'+t('使用网站管理员开通的账号登录。','Use the account provided by the website administrator.')+'</p>'+
    (failed?'<p role="alert">'+t('邮箱或密码不正确。','Email or password is incorrect.')+'</p>':'')+
    '<form method="post"><label>'+t('邮箱','Email')+'<input name="email" type="email" autocomplete="username" required maxlength="254"></label><label>'+t('密码','Password')+'<input name="password" type="password" autocomplete="current-password" required maxlength="256"></label><button>'+t('登录','Sign in')+'</button></form><a href="/#teams">'+t('返回队伍列表','Back to teams')+'</a></main></html>',failed?401:200)
}
function redirect(url,cookie){
  const back=url.searchParams.get('return_to')||''
  const location=back.startsWith('/#')?'/#'+encodeURI(back.slice(2)):'/#teams'
  return new Response(null,{status:303,headers:{Location:location,'Set-Cookie':cookie}})
}
const formSize=25*1024*1024+65536
async function bounded(req,limit){
  if(+req.headers['content-length']>limit)return null
  const chunks=[];let total=0
  for await(const c of req){total+=c.length;if(total>limit)return null;chunks.push(c)}
  return Buffer.concat(chunks)
}
export function createApp({folder,origin}={}){
  const store=openStore(folder)
  const configured=origin?parseOrigin(origin):null
  let active=0
  const failures=new Map()
  async function handle(req){
    const base=configured||'http://127.0.0.1:'+server.address().port
    const url=new URL(req.url,base)
    if(url.origin!==base||!req.url.startsWith('/')||req.url.startsWith('//'))return problem('origin',400)
    if(!configured&&!['localhost:'+server.address().port,'127.0.0.1:'+server.address().port].includes(req.headers.host))return problem('host',403)
    const localOrigin=configured||'http://'+req.headers.host
    const path=url.pathname
    const secure=base.startsWith('https://')?'; Secure':''
    const cookie=(token,lifetime)=>'hsl_session='+token+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+lifetime+secure
    const get=req.method==='GET'||req.method==='HEAD'
    if(!get&&req.method!=='POST')return problem('method',405)
    if(!get&&(req.headers.origin!==localOrigin||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')))return problem('denied',403)
    if(get&&path==='/')return html(homepage)
    if(get&&assets.has(path)){
      const {value,type}=assets.get(path)
      return new Response(value,{headers:{'Content-Type':type,'Cache-Control':'no-cache'}})
    }
    if(path==='/login'){
      if(get)return loginForm(url)
      if(!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))return problem('fields',400)
      const body=await bounded(req,4096)
      if(!body)return problem('large',413)
      const data=new URLSearchParams(body.toString()),email=(data.get('email')||'').trim().toLowerCase()
      const password=data.get('password')||''
      const now=Date.now()
      for(const [k,v] of failures)if(v.until<now)failures.delete(k)
      const attempt=failures.get(email)||{n:0,until:now+300000}
      if(attempt.n>=8||active>=2||failures.size>2000)return html('<p>请稍后重试。 Try again later.</p>',429)
      if(!email||!password||email.length>254||password.length>256)return loginForm(url,true)
      active++
      try{
        const token=await authenticate(store,email,password)
        if(!token){attempt.n++;failures.set(email,attempt);return loginForm(url,true)}
        failures.delete(email)
        return redirect(url,cookie(token,ttl))
      }finally{active--}
    }
    if(path==='/logout'){
      if(req.headers['sec-fetch-site']==='cross-site')return problem('denied',403)
      session(store,req.headers.cookie,true)
      return redirect(url,cookie('',0))
    }
    if(path!=='/api/portal')return problem('missing',404)
    const user=session(store,req.headers.cookie)
    if(!get&&!user)return problem('auth',401)
    const headers=new Headers()
    for(const key of ['content-type','content-length','x-hsl-form','origin','sec-fetch-site']){
      if(req.headers[key])headers.set(key,req.headers[key])
    }
    const body=get?undefined:await bounded(req,formSize)
    if(body===null)return problem('large',413)
    const request=new Request(localOrigin+url.pathname+url.search,{method:get?'GET':'POST',headers,body})
    const env={DB:store.DB,BUCKET:store.BUCKET,HSL_REVIEWER_EMAIL:user?.role==='reviewer'?user.email:undefined}
    return servePortal(request,env,user)
  }
  const server=createServer(async(req,res)=>{
    try{
      const response=await handle(req)
      res.writeHead(response.status,{...baseHeaders,...Object.fromEntries(response.headers)})
      if(req.method==='HEAD'||!response.body)res.end()
      else Readable.fromWeb(response.body).on('error',()=>res.destroy()).pipe(res)
    }catch{
      if(!res.headersSent)res.writeHead(500,baseHeaders)
      res.end('Internal server error')
    }
  })
  server.on('close',()=>store.close())
  return {server,store}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  process.umask(0o077)
  const port=Number(process.env.PORT||3000),host=process.env.HOST||'127.0.0.1'
  const origin=process.env.PUBLIC_ORIGIN
  const {server}=createApp({origin})
  server.listen(port,host,()=>console.log('RoboCup China HSL · '+(origin||('http://127.0.0.1:'+server.address().port))+'/#teams'))
  for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>server.close())
}

