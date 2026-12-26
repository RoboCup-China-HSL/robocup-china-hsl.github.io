import { openStore } from './store.mjs'
import { setUser } from './auth.mjs'
import { Writable } from 'node:stream'
import { createInterface } from 'node:readline/promises'
const [role,email]=process.argv.slice(2)
async function password(){
  if(!process.stdin.isTTY){
    const parts=[];for await(const part of process.stdin)parts.push(part)
    return Buffer.concat(parts).toString().replace(/\r?\n$/,'')
  }
  const output=new Writable({write(_chunk,_enc,done){done()}})
  const cli=createInterface({input:process.stdin,output,terminal:true,historySize:0})
  try{
    process.stderr.write('新密码（至少 12 个字符，输入不回显） ')
    const p=await cli.question('')
    process.stderr.write('\n请再次输入 ')
    const check=await cli.question('')
    if(p!==check)throw Error('两次输入不一致')
    return p
  }finally{cli.close();process.stderr.write('\n')}
}
try{
  if(!email||!['team','reviewer'].includes(role))throw Error('用法 node standalone/account.mjs team|reviewer EMAIL')
  const p=await password(),store=openStore()
  try{await setUser(store,role,email,p);console.log('已保存账号，之前的登录会话已失效。')}finally{store.close()}
}catch(e){console.error(e.message);process.exitCode=1}

