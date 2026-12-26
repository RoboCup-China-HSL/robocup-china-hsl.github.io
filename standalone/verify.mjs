import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import files from '../snapshot/files.json' with {type:'json'}
import snapshot from '../snapshot/production.json' with {type:'json'}
import roster from '../site/lib/roster.json' with {type:'json'}
import { site } from './store.mjs'
for(const [name,digest] of Object.entries(files)){
  assert.equal(createHash('sha256').update(readFileSync(join(site,name))).digest('hex'),digest,name)
}
const expected={china:24,tianjin:5,incheon:14,macao:5,changsha:3}
for(const [event,n] of Object.entries(expected))assert.equal(roster.rows.filter(r=>r.event===event).length,n)
assert.equal(Object.keys(roster.clubs).length,22)
assert.equal(new Set(roster.rows.map(r=>r.id)).size,51)
assert.equal(Object.keys(files).filter(p=>p.endsWith('.jpg')).length,11)
assert.equal(Object.keys(files).filter(p=>/\.woff2?$/.test(p)).length,8)
console.log('Site v'+snapshot.version+' · '+Object.keys(files).length+' files verified · 22 profiles · 51 records · 11 photos/logos · 8 fonts')

