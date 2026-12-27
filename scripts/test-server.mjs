import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

test('preview serves the full script chain at the root and under the project path', { timeout: 15000 }, async t => {
  const server = spawn(process.execPath, [fileURLToPath(new URL('serve.mjs', import.meta.url))], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0' }, windowsHide: true
  })
  t.after(() => server.kill())
  const [message] = await once(server.stdout, 'data')
  const root = message.toString().match(/http:\/\/127\.0\.0\.1:\d+\//)[0]
  const index = new URL('../docs/index.html', import.meta.url)
  const html = readFileSync(index, 'utf8')
  for (const prefix of ['', 'RoboCup_China_HSL_Website/']) {
    const url = root + prefix
    const response = await fetch(url)
    assert.equal(response.status, 200)
    assert.equal(await response.text(), html)
    for (const [, path] of html.matchAll(/(?:src|href)="(\.\/[^"]+\.(?:js|css))"/g)) {
      const asset = await fetch(new URL(path, url))
      assert.equal(asset.status, 200, path)
      assert.match(asset.headers.get('content-type'), path.endsWith('.js') ? /javascript/ : /css/)
      assert.equal(await asset.text(), readFileSync(new URL(path, index), 'utf8'))
    }
  }
})
