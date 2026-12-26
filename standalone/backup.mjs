import { backup, DatabaseSync } from 'node:sqlite'
import { join,resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { existsSync, mkdirSync, copyFileSync, statSync, renameSync, rmSync } from 'node:fs'
import { root, openStore, defaultPath } from './store.mjs'
export async function save(folder=defaultPath(),backups=join(root,'backups')){
  if(!existsSync(join(folder,'hsl.sqlite')))throw Error('No database in DATA_DIR')
  const target=join(resolve(backups),new Date().toISOString().replace(/[:.]/g,'-'))
  const temp=target+'.partial'
  const store=openStore(folder)
  try{
    mkdirSync(join(temp,'registrations'),{recursive:true,mode:0o700})
    const file=join(temp,'hsl.sqlite')
    await backup(store.db,file)
    const copy=new DatabaseSync(file)
    try{
      copy.exec('DELETE FROM sessions; VACUUM;')
      if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('SQLite integrity check failed')
      for(const r of copy.prepare("SELECT id,bytes FROM submissions WHERE kind='file' AND status<>'withdrawn'").all()){
        if(!/^[a-f0-9-]{36}$/.test(r.id))throw Error('Invalid file identifier')
        const dest=join(temp,'registrations',r.id)
        copyFileSync(join(folder,'registrations',r.id),dest)
        if(statSync(dest).size!==r.bytes)throw Error('Unexpected file size for '+r.id)
      }
    }finally{copy.close()}
    renameSync(temp,target)
    return target
  }catch(error){rmSync(temp,{recursive:true,force:true});throw error}
  finally{store.close()}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  process.umask(0o077)
  console.log(await save(defaultPath(),process.env.BACKUP_DIR))
}
