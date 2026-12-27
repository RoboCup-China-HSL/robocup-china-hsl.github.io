// Optimize web display photos in docs/photos/ and generate missing -preview.jpg thumbnails.
// Requires ffmpeg and ffprobe in PATH.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, renameSync, statSync, unlinkSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const photosDir = fileURLToPath(new URL('../docs/photos/', import.meta.url))
const MAX_EDGE = 2400
const PREVIEW_WIDTH = 970
const SKIP_ORIGINALS = new Set(['logo0.jpg'])
const PREVIEW_THRESHOLD_BYTES = 250 * 1024
const OPTIMIZE_SIZE_BYTES = 400 * 1024

function probe(file) {
  const out = execFileSync('ffprobe', [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height',
    '-of', 'csv=p=0',
    file
  ], { encoding: 'utf8' }).trim()
  const [w, h] = out.split(',').map(Number)
  return { w, h }
}

function runFfmpeg(args) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args])
}

const files = readdirSync(photosDir)
  .filter(f => !f.includes('-preview') && /\.(jpg|jpeg|webp|png)$/i.test(f))
  .sort()

let beforeTotal = 0
let afterTotal = 0
const resized = []
const createdPreviews = []

for (const name of files) {
  const srcPath = join(photosDir, name)
  const beforeSize = statSync(srcPath).size
  beforeTotal += beforeSize
  if (SKIP_ORIGINALS.has(name)) {
    afterTotal += beforeSize
    continue
  }

  const ext = extname(name).toLowerCase()
  const base = name.slice(0, -ext.length)
  const { w, h } = probe(srcPath)
  const maxDim = Math.max(w, h)

  // Convert photographic PNG to JPG; resize/re-encode oversized JPG/WEBP.
  let finalPath = srcPath
  let finalName = name
  if (ext === '.png') {
    finalName = `${base}.jpg`
    finalPath = join(photosDir, finalName)
    const tmp = join(photosDir, `.${base}.tmp.jpg`)
    runFfmpeg([
      '-i', srcPath,
      '-vf', `scale='if(gt(iw,ih),min(${MAX_EDGE},iw),-2)':'if(gt(iw,ih),-2,min(${MAX_EDGE},ih))'`,
      '-map_metadata', '-1',
      '-q:v', '4',
      tmp
    ])
    renameSync(tmp, finalPath)
    unlinkSync(srcPath)
    const dim = probe(finalPath)
    const afterSize = statSync(finalPath).size
    afterTotal += afterSize
    resized.push({ from: name, to: finalName, beforeKB: Math.round(beforeSize / 1024), afterKB: Math.round(afterSize / 1024), ratio: `${dim.w}/${dim.h}` })
  } else if (maxDim > MAX_EDGE || beforeSize > OPTIMIZE_SIZE_BYTES) {
    const tmp = join(photosDir, `.${base}.tmp${ext}`)
    const scaleFilter = `scale='if(gt(iw,ih),min(${MAX_EDGE},iw),-2)':'if(gt(iw,ih),-2,min(${MAX_EDGE},ih))'`
    const encArgs = ext === '.webp'
      ? ['-c:v', 'libwebp', '-quality', '82']
      : ['-q:v', '4']
    runFfmpeg([
      '-i', srcPath,
      '-vf', scaleFilter,
      '-map_metadata', '-1',
      ...encArgs,
      tmp
    ])
    const tmpSize = statSync(tmp).size
    if (tmpSize < beforeSize) {
      renameSync(tmp, srcPath)
      const dim = probe(srcPath)
      afterTotal += tmpSize
      resized.push({ from: name, to: name, beforeKB: Math.round(beforeSize / 1024), afterKB: Math.round(tmpSize / 1024), ratio: `${dim.w}/${dim.h}` })
    } else {
      unlinkSync(tmp)
      afterTotal += beforeSize
    }
  } else {
    afterTotal += beforeSize
  }

  // Generate -preview.jpg for large photos lacking one.
  const finalSize = statSync(finalPath).size
  const previewName = `${base}-preview.jpg`
  const previewPath = join(photosDir, previewName)
  if (!existsSync(previewPath) && (finalSize > PREVIEW_THRESHOLD_BYTES || beforeSize > PREVIEW_THRESHOLD_BYTES)) {
    runFfmpeg([
      '-i', finalPath,
      '-vf', `scale='min(${PREVIEW_WIDTH},iw)':-2`,
      '-map_metadata', '-1',
      '-q:v', '5',
      previewPath
    ])
    createdPreviews.push({ name: previewName, kb: Math.round(statSync(previewPath).size / 1024) })
  }
}

console.log(JSON.stringify({
  beforeMB: +(beforeTotal / 1024 / 1024).toFixed(2),
  afterMB: +(afterTotal / 1024 / 1024).toFixed(2),
  resizedCount: resized.length,
  createdPreviews,
  resized
}, null, 2))
