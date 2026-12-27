// Preview the same read-only files on localhost, including project subpath links.
import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import {extname} from 'node:path'

const root=new URL('../docs/',import.meta.url)
const prefix='/RoboCup_China_HSL_Website/'
const types={
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.txt':'text/plain; charset=utf-8',
  '.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png',
  '.woff':'font/woff','.woff2':'font/woff2'
}
const paths=new Map()
for (const folder of ['', 'data/', 'photos/', 'fonts/']){
  for(const file of readdirSync(new URL(folder,root),{withFileTypes:true})){
    const name=folder+file.name
    const type=types[extname(name)]
    if(file.isFile() && type && !file.name.startsWith('.'))paths.set(name,type)
  }
}
const server=createServer((req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  if(!['GET','HEAD'].includes(req.method)){
    res.writeHead(405,{'Allow':'GET, HEAD'}).end()
    return
  }
  const path=req.url.split('?')[0]
  if(path===prefix.slice(0,-1)){
    res.writeHead(301,{Location:prefix}).end()
    return
  }
  const name=path.slice(path.startsWith(prefix)?prefix.length:1)||'index.html'
  if(!paths.has(name))return res.writeHead(404).end('Not found')
  try{
    const data=readFileSync(new URL(name,root))
    res.writeHead(200,{'Content-Type':paths.get(name),'Content-Length':data.length,'Cache-Control':'no-cache'})
    res.end(req.method==='HEAD'?undefined:data)
  }catch{res.writeHead(404).end('Not found')}
})
const host=process.env.HOST||'127.0.0.1'
server.listen(Number(process.env.PORT||3000),host,()=>{
  console.log('RoboCup China HSL · http://'+host+':'+server.address().port+'/')
})
