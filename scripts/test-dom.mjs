import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { JSDOM, VirtualConsole } from 'jsdom'

const shell = new URL('../docs/index.html', import.meta.url)
const html = readFileSync(shell, 'utf8')

function page(t, hash, { file = false, configure } = {}) {
  const errors = []
  const virtualConsole = new VirtualConsole()
  virtualConsole.on('jsdomError', error => errors.push(error))
  const { window: w } = new JSDOM(html, {
    url: (file ? shell.href : 'https://example.org/project/') + hash, runScripts: 'outside-only', virtualConsole
  })
  t.after(() => {
    w.close()
    assert.deepEqual(errors, [])
  })
  w.matchMedia = () => ({ matches: true })
  w.scrollBy = w.scrollTo = () => {}
  for (const script of w.document.scripts) {
    const path = script.getAttribute('src')
    if (path === './media.js' && configure) configure(w.HSL.roster)
    w.eval(readFileSync(new URL(path, shell), 'utf8'))
  }
  const $ = selector => w.document.querySelector(selector)
  const all = selector => Array.from(w.document.querySelectorAll(selector))
  function input(selector, value) {
    const el = $(selector)
    el.value = value
    assert.equal(el.value, value)
    el.dispatchEvent(new w.Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
  }
  const navigate = action => new Promise(resolve => {
    w.addEventListener('hashchange', () => resolve(), { once: true })
    action()
  })
  const go = path => navigate(() => { w.location.hash = path })
  return { w, $, all, input, navigate, go }
}

test('year checkboxes, keywords, event options and result count stay in sync', t => {
  const { $, all, input } = page(t, '#teams')
  $('#years-summary').click()
  $('input[data-year="2025"]').click()
  $('input[data-year="2026"]').click()
  input('#query', '中国赛')
  assert.equal($('#years-summary').textContent, '2025')
  assert.equal($('#total').textContent, '4 支队伍')
  assert.ok(all('#region option').every(el => !el.value || el.value.endsWith('-2025')))
  input('#query', 'World Cup 2026')
  assert.equal($('#total').textContent, '13 支队伍')
  assert.equal($('#years-summary').textContent, '2026')
  assert.equal($('input[data-year]:checked').dataset.year, '2026')
  assert.ok($('#region option[value="world-2026"]'))
  input('#query', '')
  assert.equal($('#years-summary').textContent, '2025')
  input('#query', 'RoboCup 2026')
  $('.years-all').click()
  assert.equal($('#query').value, 'World Cup')
  assert.equal(all('input[data-year]:checked').length, 0)
  $('#clear').click()
  assert.equal($('#years-summary').textContent, '2026')
  assert.equal($('#total').textContent, '33 支队伍')
})

test('back, forward and language switch preserve filters without one history step per keystroke', { timeout: 10000 }, async t => {
  const { w, $, all, input, navigate } = page(t, '#teams')
  $('.years-all').click()
  $('input[data-year="2025"]').click()
  input('#region', 'world-2025')
  input('#division', 'KidSize')
  for (const q of ['Z', 'ZJ', 'ZJU']) input('#query', q)
  assert.equal(w.history.length, 1)
  const check = () => {
    assert.equal($('#query').value, 'ZJU')
    assert.equal($('#region').value, 'world-2025')
    assert.equal($('#division').value, 'KidSize')
    assert.equal($('#years-summary').textContent, '2025')
    assert.equal(all('#listing tbody tr').length, 1)
  }
  check()
  await navigate(() => $('#listing a[href="#team/zjudancer"]').click())
  const match = all('details.fixtures').find(el => el.querySelector('summary').textContent.includes('仁川'))
  assert.equal(match.querySelectorAll('tbody tr').length, 7)
  await navigate(() => w.history.back())
  check()
  $('.language').click()
  assert.equal(w.document.documentElement.lang, 'en')
  check()
  await navigate(() => w.history.forward())
  assert.equal(w.location.hash, '#team/zjudancer')
  await navigate(() => w.history.back())
  check()
})

test('direct file access, legacy result URLs and invalid IDs resolve to the right event', { timeout: 10000 }, async t => {
  const { w, $, all, input, go } = page(t, '#results/incheon', { file: true })
  assert.equal(w.location.hash, '#results/world-2026')
  assert.equal(all('.archive-games li').length, 94)
  input('#division', 'Small')
  assert.equal(all('.archive-games li').length, 43)
  input('#region', 'beijing-2026')
  assert.equal(w.location.hash, '#results/beijing-2026')
  assert.equal($('#division').value, '')
  assert.equal(all('.archive-games li').length, 22)
  assert.doesNotMatch($('#listing').textContent, /Quarter-finals|Round of 16|WHRG/)
  assert.match($('#listing').textContent, /八强/)
  $('.language').click()
  assert.equal($('#region').selectedOptions[0].textContent, 'RCAP Beijing Masters 2026')
  assert.match($('#listing').textContent, /Quarter-finals/)
  for (const invalid of ['#results/unknown', '#results/%E0%A4%A', '#results/constructor']) {
    await go(invalid)
    assert.equal(w.location.hash, '#results/china-2026')
    assert.equal($('#region').value, 'china-2026')
    assert.equal(all('#listing tbody tr').length, 24)
  }
  await go('#teams/ZJUDancer')
  assert.equal(w.location.hash, '#team/zjudancer')
  await go('#team/missing')
  assert.equal(w.location.hash, '#teams')
})

test('entry name filters also narrow the match list, including joint teams', t => {
  const { all, input } = page(t, '#results/changsha')
  for (const [event, entry, count] of [['changsha-2026', 'CSN', 2], ['macao-2026', 'PCMS-HRG-Delta', 2], ['tianjin-2026', 'PPT', 5]]) {
    input('#region', event)
    input('#query', entry)
    assert.equal(all('#listing tbody tr').length, 1)
    assert.equal(all('.archive-games li').length, count)
    assert.ok(all('.archive-games li').every(item => item.textContent.includes(entry)))
  }
})

test('a new season preserves China Open history, calendar order, older photo credits and image widths', { timeout: 10000 }, async t => {
  const { w, $, all, go } = page(t, '#china', {
    configure(roster) {
      roster.currentSeason = 2027
      roster.worldInfo.season = 2028
      roster.worldInfo.venue = ['测试城市', 'Test City']
      roster.worldInfo.apply = '2028-02-05'
      roster.events['china-2027'] = {
        season: 2027, series: 'china', start: '2027-05-01', dates: ['5 月 1 日', '1 May'],
        venue: ['测试城市', 'Test City'], country: ['中国', 'China']
      }
      roster.rows.push({ team: 'zjudancer', entry: 'ZJUDancer', division: 'Small', event: 'china-2027', result: '1' })
    }
  })
  assert.deepEqual(all('.china-years a').map(a => a.textContent), ['2027', '2026', '2025', '2024', '2023'])
  assert.equal($('.china-years a[aria-current]').hash, '#china')
  assert.equal(all('#listing tbody tr').length, 1)
  await go('#china/2026')
  assert.equal($('.china-years a[aria-current]').textContent, '2026')
  assert.equal(all('#listing tbody tr').length, 24)
  assert.match($('#listing').textContent, /线上赛排名/)
  await go('#credits')
  const creditEvents = new Set(Object.values(w.HSL.media.photos).filter(p => p.source).map(p => p.event))
  assert.equal(all('main tbody tr').length, creditEvents.size + 1)
  await go('#events')
  assert.deepEqual(all('main tbody tr td:first-child').slice(0, 3).map(td => td.textContent), ['2028', '2027', '2026'])
  await go('#home')
  assert.match($('.notice').textContent, /RoboCup 2028/)
  assert.match($('.notice').textContent, /测试城市/)
  assert.match($('.notice').textContent, /2028年2月5日/)
  const match = $('.film img[data-src$="match21.jpg"]')
  assert.match(match.dataset.srcset, /match21\.jpg 1656w$/)
})
