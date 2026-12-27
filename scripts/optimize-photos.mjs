// Keep filenames stable. Generate and validate all outputs before replacing photos.
import { execFileSync } from 'node:child_process'
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmdirSync, statSync, unlinkSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const photosDir = fileURLToPath(new URL('../docs/photos/', import.meta.url))
const backupsDir = fileURLToPath(new URL('../backups/photos/', import.meta.url))
const MAX_EDGE = 2400
const PREVIEW_WIDTH = 970

function probe(file) {
  const out = execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
    '-of', 'csv=p=0', file
  ], { encoding: 'utf8', windowsHide: true })
  const [w, h] = out.trim().split(',').map(Number)
  if (!(w > 0 && h > 0)) throw new Error('Invalid image: ' + file)
  return { w, h }
}

function encode(source, dest, preview) {
  const ext = extname(dest).toLowerCase()
  const codec = ext === '.webp' ? ['-c:v', 'libwebp', '-quality', '82']
    : ext === '.png' ? ['-compression_level', '9'] : ['-q:v', preview ? '5' : '4']
  const scale = preview ? `scale='min(${PREVIEW_WIDTH},iw)':-2`
    : `scale='if(gt(iw,ih),min(${MAX_EDGE},iw),-2)':'if(gt(iw,ih),-2,min(${MAX_EDGE},ih))'`
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-n', '-i', source,
    '-vf', scale, '-map_metadata', '-1', ...codec, dest], { windowsHide: true })
}

export function photoPlan(dir, inspect = probe) {
  const stems = new Set()
  const files = readdirSync(dir, { withFileTypes: true }).filter(f => f.isFile() && !f.name.startsWith('.') &&
    !/-preview\./i.test(f.name) && /\.(jpe?g|webp|png)$/i.test(f.name)).map(f => f.name).sort()
  for (const name of files) {
    const stem = name.slice(0, -extname(name).length).toLowerCase()
    if (stems.has(stem)) throw new Error('Conflicting photo names for preview: ' + stem)
    stems.add(stem)
  }
  const plan = []
  for (const name of files) {
    if (name === 'logo0.jpg') continue
    const source = join(dir, name)
    const preview = name.slice(0, -extname(name).length) + '-preview.jpg'
    const bytes = statSync(source).size
    const { w, h } = inspect(source)
    const resize = Math.max(w, h) > MAX_EDGE
    const compress = resize || bytes > 400 * 1024
    const createPreview = bytes > 250 * 1024 && !existsSync(join(dir, preview))
    if (compress || createPreview) plan.push({ name, preview, bytes, resize, compress, createPreview })
  }
  return plan
}

export function optimize({ dir = photosDir, backups = backupsDir, dryRun = false, inspect = probe, convert = encode } = {}) {
  const plan = photoPlan(dir, inspect)
  if (dryRun || !plan.length) return { dryRun, plan }
  mkdirSync(backups, { recursive: true })
  const backup = mkdtempSync(join(backups, 'run-'))
  const stage = join(backup, 'staged')
  mkdirSync(stage)
  const changes = []
  for (const { name, preview, bytes, resize, compress, createPreview } of plan) {
    let src = join(dir, name)
    const processed = join(stage, name)
    let replace = false
    if (compress) {
      convert(src, processed, false)
      const { w, h } = inspect(processed)
      if (Math.max(w, h) > MAX_EDGE || !statSync(processed).size) throw new Error('Invalid output: ' + name)
      if (resize || statSync(processed).size < bytes) {
        changes.push({ name, ratio: w + '/' + h })
        src = processed
        replace = true
      } else unlinkSync(processed)
    }
    if (createPreview || (replace && (existsSync(join(dir, preview)) || statSync(src).size > 250 * 1024))) {
      const dest = join(stage, preview)
      convert(src, dest, true)
      const { w, h } = inspect(dest)
      if (w > PREVIEW_WIDTH || !statSync(dest).size) throw new Error('Invalid thumbnail: ' + preview)
      changes.push({ name: preview, ratio: w + '/' + h })
    }
  }
  for (const { name } of changes) {
    const original = join(dir, name)
    if (existsSync(original)) copyFileSync(original, join(backup, name), constants.COPYFILE_EXCL)
  }
  for (const { name } of changes) renameSync(join(stage, name), join(dir, name))
  rmdirSync(stage)
  if (!changes.length) rmdirSync(backup)
  return { backup: changes.length ? backup : null, changes }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.slice(2).some(flag => flag !== '--dry-run')) throw new Error('Usage: optimize-photos.mjs [--dry-run]')
  console.log(JSON.stringify(optimize({ dryRun: process.argv.includes('--dry-run') }), null, 2))
}
