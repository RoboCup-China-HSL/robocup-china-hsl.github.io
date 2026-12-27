import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const read = file => readFileSync(new URL('../docs/' + file, import.meta.url), 'utf8')
const scripts = [...read('index.html').matchAll(/<script src="\.\/([\w./-]+\.js)"><\/script>/g)].map(m => m[1])
const scope = {}
for (const file of scripts.filter(s => s !== 'app.js')) runInNewContext(read(file), scope, { filename: file })
const { roster, search, model, media } = scope.HSL
const { rows, events } = roster

test('event IDs, dates, old links, entries, and image credits resolve', () => {
  for (const [id, event] of Object.entries(events)) {
    assert.ok(id.endsWith('-' + event.season), id)
    assert.equal(new Date(event.start).toISOString().slice(0, 10), event.start)
    assert.equal(event.start.slice(0, 4), String(event.season))
    if (event.legacyId) assert.equal(model.resolveEvent(event.legacyId), id)
  }
  for (const photo of Object.values(media.photos)) assert.ok(Object.hasOwn(events, photo.event), photo.file)
  for (const row of rows) {
    assert.equal(Object.hasOwn(row, 'games'), false, row.id)
    assert.ok(Object.hasOwn(events, row.event), row.id)
  }
})

test('matches have a participant, a valid score and no duplicate or reversed records', () => {
  for (const [id, event] of Object.entries(events)) {
    for (const [division, matches] of Object.entries(event.games || {})) {
      const records = rows.filter(r => r.event === id && model.fixtureGroup(r) === division)
      const seen = new Set()
      for (const [stage, a, score, b, time, regular, extra] of matches) {
        const key = JSON.stringify([id, division, stage, ...[a, b].sort(), time])
        assert.ok(!seen.has(key), key)
        seen.add(key)
        assert.notEqual(a, b)
        assert.match(score, /^\d+\*?:\d+\*?$/)
        assert.ok(records.some(r => !r.guest && [a, b].includes(r.entry)), key)
        if (extra) {
          const normal = regular.split(':').map(Number)
          const added = extra.split(':').map(Number)
          assert.equal(normal[0], normal[1])
          assert.equal(normal.map((n, i) => n + added[i]).join(':'), score, key)
        }
      }
      assert.equal(model.archiveGames(id, division, records).length, matches.length)
    }
  }
})

test('Incheon profiles project 122 appearances from 94 matches. Beijing covers Chinese entries only', () => {
  const cups = events['world-2026'].games
  assert.deepEqual(Object.values(cups).map(games => games.length), [43, 17, 34])
  const records = rows.filter(r => r.event === 'world-2026')
  const counts = Array.from(records, r => model.archiveGames(r.event, r.division, [r]).length)
  assert.equal(counts.filter(Boolean).length, 19)
  assert.equal(counts.reduce((a, b) => a + b), 122)
  assert.equal(Object.values(events['beijing-2026'].games).flat().length, 22)
  assert.equal(Object.values(events['beijing-2025'].games).flat().length, 39)
  scope.HSL.core.setEn(true)
  assert.equal(model.eventName('beijing-2026'), 'RCAP Beijing Masters 2026')
  scope.HSL.core.setEn(false)
})

test('series queries respect years, typed year takes precedence, World Cup stays one phrase', () => {
  const ids = (query, years = [2025]) => Array.from(search.matchingTeams(query, '', new Set(years)).teams, t => t.id)
  assert.deepEqual(ids('中国赛'), ['i-kid', 'seu-unirobot', 'thmos', 'zjudancer'])
  assert.deepEqual(ids('中国赛'), ids('China Open'))
  assert.deepEqual(ids('中国赛'), ids('中国赛2025', [2026]))
  assert.deepEqual(ids('中国赛'), ids('2025年中国赛', [2026]))
  assert.deepEqual(ids('中国赛'), ids('2025 年 中国赛', [2026]))
  assert.deepEqual(ids('RCAP'), ids('RCAP Beijing 2025'))
  const expected = ids('世界杯', [2026])
  assert.equal(expected.length, 13)
  for (const q of ['World Cup 2026', '2026 World Championship', 'RoboCup 2026', '2026 世界杯', '世界杯2026', '2026年世界杯']) {
    assert.deepEqual(ids(q), expected, q)
  }
  assert.deepEqual(ids('hello world', [2026]), ['hello-world'])
  assert.deepEqual(ids('2025德国公开赛', [2026]), ['thu-hephaestus'])
})

test('exact entry names win over other entries by the same club or joint participants', () => {
  for (const [event, entry] of [['changsha-2026', 'CSN'], ['macao-2026', 'PCMS-HRG-Delta'],
    ['tianjin-2026', 'PPT'], ['world-2026', 'WHU United']]) {
    const hits = search.matchingEntries(event, '', entry)
    assert.deepEqual(Array.from(hits, r => r.entry), [entry])
  }
  assert.equal(search.matchingEntries('changsha-2026', 'Foundation', 'CSN').length, 0)
  assert.equal(search.matchingEntries('china-2026', '', 'I-Kid').length, 2)
})
