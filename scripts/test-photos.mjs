import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { photoPlan, optimize } from './optimize-photos.mjs'

function fixture(t) {
  const tmp = resolve(tmpdir())
  const root = mkdtempSync(join(tmp, 'hsl-photo-'))
  const dir = join(root, 'photos')
  const backups = join(root, 'backups')
  mkdirSync(dir)
  t.after(() => {
    assert.equal(dirname(root), tmp)
    assert.ok(basename(root).startsWith('hsl-photo-'))
    rmSync(root, { recursive: true, force: true })
  })
  writeFileSync(join(dir, 'goal.png'), 'original')
  writeFileSync(join(dir, 'goal-preview.jpg'), 'thumbnail')
  const inspect = file => dirname(file) === dir ? { w: 3000, h: 2000 }
    : file.endsWith('-preview.jpg') ? { w: 970, h: 646 } : { w: 2400, h: 1600 }
  const convert = (src, dest, preview) => writeFileSync(dest, preview ? 'new-preview' : 'new-photo')
  return { dir, backups, inspect, convert }
}

function checkOriginals(dir) {
  assert.equal(readFileSync(join(dir, 'goal.png'), 'utf8'), 'original')
  assert.equal(readFileSync(join(dir, 'goal-preview.jpg'), 'utf8'), 'thumbnail')
}

test('duplicate stems are rejected before reading or encoding images', t => {
  const { dir } = fixture(t)
  writeFileSync(join(dir, 'Goal.jpg'), 'unrelated')
  assert.throws(() => photoPlan(dir, assert.fail), /Conflicting photo names/)
  checkOriginals(dir)
})

test('dry run never encodes, overwrites or creates backup files', t => {
  const options = fixture(t)
  const { plan } = optimize({ ...options, dryRun: true, convert: assert.fail })
  assert.equal(plan.length, 1)
  assert.ok(plan[0].resize)
  assert.ok(!existsSync(options.backups))
  checkOriginals(options.dir)
})

test('a failed thumbnail validation leaves all originals intact', t => {
  const options = fixture(t)
  const inspect = file => file.endsWith('-preview.jpg') ? { w: 980, h: 654 } : options.inspect(file)
  assert.throws(() => optimize({ ...options, inspect }), /Invalid thumbnail/)
  checkOriginals(options.dir)
})

test('PNG filenames survive resizing, with both original and thumbnail backed up', t => {
  const options = fixture(t)
  const { backup, changes } = optimize(options)
  checkOriginals(backup)
  assert.deepEqual(changes, [
    { name: 'goal.png', ratio: '2400/1600' }, { name: 'goal-preview.jpg', ratio: '970/646' }
  ])
  assert.equal(readFileSync(join(options.dir, 'goal.png'), 'utf8'), 'new-photo')
  assert.equal(readFileSync(join(options.dir, 'goal-preview.jpg'), 'utf8'), 'new-preview')
  assert.ok(!existsSync(join(options.dir, 'goal.jpg')))
})

test('larger re-encodes at the same size are discarded', t => {
  const options = fixture(t)
  const source = Buffer.alloc(410 * 1024, 1)
  writeFileSync(join(options.dir, 'goal.png'), source)
  const result = optimize({
    ...options,
    inspect: () => ({ w: 1800, h: 1200 }),
    convert: (_, dest) => writeFileSync(dest, Buffer.alloc(source.length + 1))
  })
  assert.deepEqual(result.changes, [])
  assert.deepEqual(readdirSync(options.backups), [])
  assert.deepEqual(readFileSync(join(options.dir, 'goal.png')), source)
})
