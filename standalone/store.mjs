import { DatabaseSync } from 'node:sqlite'
import { readFileSync, mkdirSync, writeFileSync, rmSync, existsSync, chmodSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import snapshot from '../snapshot/production.json' with {type:'json'}

export const root=fileURLToPath(new URL('../',import.meta.url))
export const site=join(root,'site')
export const defaultPath=()=>resolve(process.env.DATA_DIR||join(root,'data'))
export function openStore(folder=defaultPath()){
  folder=resolve(folder)
  const files=join(folder,'registrations')
  mkdirSync(files,{recursive:true,mode:0o700})
  const file=join(folder,'hsl.sqlite')
  const db=new DatabaseSync(file)
  chmodSync(file,0o600)
  db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON')
  function transaction(run){
    db.exec('BEGIN IMMEDIATE')
    try{const value=run();db.exec('COMMIT');return value}
    catch(error){db.exec('ROLLBACK');throw error}
  }
  transaction(()=>{
    if(db.prepare('PRAGMA user_version').get().user_version===0){
      db.exec(readFileSync(join(site,'drizzle/0000_blue_giant_girl.sql'),'utf8'))
      for(const table of ['history','submissions']){
        const columns=db.prepare('PRAGMA table_info('+table+')').all().map(x=>x.name)
        const add=db.prepare('INSERT INTO '+table+'('+columns.join(',')+') VALUES ('+columns.map(()=>'?').join(',')+')')
        for(const row of snapshot.tables[table])add.run(...columns.map(k=>row[k]))
      }
      db.exec('PRAGMA user_version=1')
    }
    db.exec("CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL, role TEXT NOT NULL CHECK(role IN ('team','reviewer')),salt TEXT NOT NULL,hash TEXT NOT NULL);"+
    "CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);"+
    "CREATE INDEX IF NOT EXISTS expires_index ON sessions(expires)")
  })
  const DB={
    prepare(sql){
      const query=db.prepare(sql)
      let args=[]
      return {
        bind(...a){args=a;return this},
        first:()=>query.get(...args)??null,
        all:()=>({results:query.all(...args)}),
        run:()=>({meta:query.run(...args)})
      }
    },
    batch:statements=>transaction(()=>statements.map(x=>x.run()))
  }
  const objectPath=k=>{
    if(!/^registrations\/[a-f0-9-]{36}$/.test(k))throw Error('Invalid object')
    return join(folder,k)
  }
  const BUCKET={
    put(key,data){writeFileSync(objectPath(key),Buffer.from(data),{mode:0o600,flag:'wx'})},
    get(key){const file=objectPath(key);return existsSync(file)?{body:readFileSync(file)}:null},
    delete(key){rmSync(objectPath(key),{force:true})}
  }
  return {db,DB,BUCKET,folder,transaction,close:()=>db.close()}
}

