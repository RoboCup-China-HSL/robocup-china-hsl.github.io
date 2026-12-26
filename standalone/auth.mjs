import { randomBytes,randomUUID,scrypt,createHash,timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
const scryptAsync=promisify(scrypt)
const hashSession=secret=>createHash('sha256').update(secret).digest('hex')
const passwordHash=(password,salt)=>scryptAsync(password,salt,64,{N:131072,r:8,p:1,maxmem:192*1024*1024})
export const ttl=3600*12
const normalize=email=>String(email).trim().toLowerCase()
export async function setUser(store,role,email,password){
  email=normalize(email)
  if(!['team','reviewer'].includes(role)||!/^([^\s@]+)@([^\s@]+\.[^\s@]+)$/.test(email)||email.length>254)throw Error('账号格式有误')
  if(typeof password!=='string'||password.length<12||password.length>256)throw Error('密码须为 12 到 256 个字符')
  const salt=randomBytes(24).toString('hex')
  const hash=(await passwordHash(password,salt)).toString('hex')
  store.transaction(()=>{
    const old=store.db.prepare('SELECT id FROM users WHERE email=?').get(email)
    store.db.prepare('INSERT INTO users VALUES(?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET role=excluded.role, salt=excluded.salt, hash=excluded.hash').run(old?.id||randomUUID(),email,role,salt,hash)
    if(old)store.db.prepare('DELETE FROM sessions WHERE uid=?').run(old.id)
  })
}
export async function authenticate(store,email,password){
  const db=store.db
  const row=db.prepare('SELECT * FROM users WHERE email=?').get(normalize(email))
  const value=await passwordHash(password,row?.salt||'0'.repeat(48))
  if(!row||!timingSafeEqual(value,Buffer.from(row.hash,'hex')))return null
  const secret=randomBytes(32).toString('hex')
  const result=store.transaction(()=>{
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
    return db.prepare('INSERT INTO sessions SELECT ?,id,? FROM users WHERE id=? AND hash=?').run(hashSession(secret),Date.now()+ttl*1000,row.id,row.hash)
  })
  return result.changes===1?secret:null
}
export function session(store,cookie='',revoke=false){
  const secret=cookie.match(/(?:^|;\s*)hsl_session=([0-9a-f]{64})(?:;|$)/)?.[1]
  if(!secret)return null
  const token=hashSession(secret)
  if(revoke){store.db.prepare('DELETE FROM sessions WHERE token=?').run(token);return null}
  return store.db.prepare('SELECT users.id AS userId,email,role FROM users JOIN sessions ON users.id=sessions.uid WHERE token=? AND expires>?').get(token,Date.now())||null
}

