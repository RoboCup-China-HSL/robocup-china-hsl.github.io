import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { JSDOM, VirtualConsole } from 'jsdom'

const shell = new URL('../docs/index.html', import.meta.url)
const html = readFileSync(shell, 'utf8')

function page(t, hash, { file = false, configure, rcap } = {}) {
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
    if (path === './catalog.js' && rcap !== undefined) w.HSL.roster.visibility.rcap = rcap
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
  const { $, all, input } = page(t, '#teams', { rcap: false })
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
  assert.equal($('#total').textContent, '26 支队伍')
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
  const { w, $, all, input, go } = page(t, '#results/incheon', { file: true, rcap: true })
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
  const { all, input } = page(t, '#results/changsha', { rcap: true })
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
  const creditEvents = new Set(Object.values(w.HSL.catalog.photos).filter(p => p.source).map(p => p.event))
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

test('hidden events and their old links lead to the calendar, with no empty team profiles', { timeout: 15000 }, async t => {
  const { w, $, all, go, input } = page(t, '#regional', { rcap: false })
  const { catalog, roster } = w.HSL
  assert.equal(w.location.hash, '#events')
  assert.equal(all('main tbody tr').length, 12)
  for (const [id, event] of Object.entries(roster.events)) {
    if (event.series !== 'rcap') continue
    for (const name of [id, event.legacyId].filter(Boolean)) {
      await go('#results/' + name)
      assert.equal(w.location.hash, '#events')
      assert.doesNotMatch($('main').textContent, /RCAP|亚太赛/)
    }
  }
  await go('#results/incheon')
  assert.equal(all('#region option').length, 11)
  let matches = 0
  for (const id of Object.keys(catalog.events)) {
    input('#region', id)
    matches += all('.archive-games li').length
    assert.doesNotMatch($('#listing').innerHTML, /RCAP|HCL-Dancer|CSN|550W|robocupap\.org/i)
  }
  assert.equal(matches, 205)
  const hiddenTeams = Object.keys(roster.clubs).filter(id => !Object.hasOwn(catalog.clubs, id))
  assert.equal(hiddenTeams.length, 7)
  for (const id of [...hiddenTeams, 'HCL-Dancer', 'CSN', '550W']) {
    await go('#team/' + id)
    assert.equal(w.location.hash, '#teams')
    assert.equal($('#team-records'), null)
  }
  $('.years-all').click()
  assert.equal(all('#listing tbody tr').length, 27)
  assert.equal(all('#region option').length, 12)
  await go('#team/zjudancer')
  assert.doesNotMatch($('main').textContent, /HCL-Dancer|RCAP/)
  assert.equal(all('.history-table tbody tr').length, 7)
  await go('#team/Vector%20X')
  assert.equal(w.location.hash, '#team/vector-x')
  $('.language').click()
  assert.equal($('h1').textContent, 'HyperYe')
  assert.equal(all('.history-table tbody tr').length, 1)
  assert.doesNotMatch($('main').textContent, /i-Know Team|RCAP/)
})

test('both languages omit hidden news, credits and photos without substituting other images', { timeout: 15000 }, async t => {
  const { w, $, all, go } = page(t, '#home', { rcap: false })
  const { catalog, media } = w.HSL
  const images = keys => Array.from(keys, key => media.photos[key].file)
  const hiddenFiles = Object.entries(media.photos).filter(([key]) => !Object.hasOwn(catalog.photos, key))
    .flatMap(([, p]) => [p.file, p.preview].filter(Boolean))
  function checkPage() {
    const markup = $('body').innerHTML
    assert.doesNotMatch(markup, /RCAP|亚太赛|#regional|HCL-Dancer|长沙|Changsha|robocupap\.org|undefined/)
    for (const file of hiddenFiles) assert.ok(!markup.includes(file), file)
  }
  for (const language of ['zh-CN', 'en']) {
    if (language === 'en') {
      await go('#home')
      $('.language').click()
    }
    checkPage()
    assert.equal($('#menu-5 figure'), null)
    assert.deepEqual(all('.events-menu .grouping section:first-child a').map(a => a.hash), ['#china', '#world'])
    assert.deepEqual(all('.film img').map(el => el.dataset.src || el.getAttribute('src')), images(media.heroKeys.filter(k => k !== 'hnu0')))
    assert.equal(all('.dot').length, 5)
    const slideshow = []
    for (const dot of all('.dot')) {
      dot.click()
      slideshow.push($('.stage img').getAttribute('src'))
    }
    assert.deepEqual(slideshow, images(media.slideKeys.filter(k => !['hnu0', 'hnu2'].includes(k))))
    assert.equal(all('.wall button').length, 33)
    await go('#news')
    const links = []
    for (let i = 0; i < 4; i++) {
      checkPage()
      links.push(...all('.story').map(a => a.href))
      if ($('.next').disabled) break
      $('.next').click()
    }
    assert.equal(links.length, 9)
    assert.deepEqual(links, Array.from(catalog.stories, s => new URL(s[2]).href))
    await go('#media')
    assert.equal(all('.wall button').length, 33)
    checkPage()
    await go('#credits')
    checkPage()
    for (const p of Object.values(catalog.photos)) {
      if (p.source) assert.ok($('main').innerHTML.includes(p.source.url))
    }
  }
})
