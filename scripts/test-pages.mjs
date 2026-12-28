import { readFileSync, existsSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'

const read = p => readFileSync(new URL('../docs/' + p, import.meta.url), 'utf8')
const html = read('index.html')
const mainCss = read('main.css')
const teamsCss = read('teams.css')
const scripts = [...html.matchAll(/<script src="\.\/([\w./-]+\.js)"><\/script>/g)].map(m => m[1])
assert.equal(scripts.at(-1), 'app.js')
assert.equal(new Set(scripts).size, scripts.length)
const sources = Object.fromEntries(scripts.map(s => [s, read(s)]))
const code = scripts.map(s => sources[s]).join('\n')
// Exercise every archived record, including full restoration of hidden competitions.
const fullSource = file => (file === 'catalog.js' ? 'HSL.roster.visibility.rcap = true;\n' : '') + sources[file]
const base = 'https://robocup-china-hsl.github.io/'

// Verify HTML shell stays modular (no inline styles or inline script blocks).
assert.doesNotMatch(html, /<style\b/i)
for (const [, attrs, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
  assert.match(attrs, /\bsrc="\.\/[\w./-]+\.js"/)
  assert.equal(body.trim(), '')
}
for (const file of ['main.css', 'teams.css', ...scripts]) {
  assert.ok(html.includes('./' + file), 'missing reference in index.html: ' + file)
}

const refs = [...(html + mainCss + teamsCss + sources['media.js'] + sources['core.js']).matchAll(/(?:url\(|["'])(\.\/(?:fonts|photos)\/[\w.-]+|\.\/(?:main|teams)\.css|\.\/(?:data\/)?[\w-]+\.js)/g)]
assert.ok(refs.length > 0)
for (const [, path] of refs) {
  assert.ok(new URL(path, base).href.startsWith(base), path)
  assert.ok(existsSync(new URL('../docs/' + path, import.meta.url)), path)
}

assert.doesNotMatch(html + mainCss + code, /\/api\/portal|fetch\(|(?:src|href)="\/|url\(\/|["']\/photos\//)
assert.doesNotMatch(html + code, /chatgpt\.|#desk|#review|registration|signin-with|signout-with|提交报名|资料上传|审核|登录|<form\b|\/api\//i)

// Verify unidirectional module loading: data -> model -> search -> views (without app/DOM).
const withHistory = runInNewContext(
  scripts.filter(s => s.startsWith('data/')).map(s => sources[s]).join('\n') + `
  HSL.roster.clubs.past = { en: 'Past team', cn: '历史队', school: '', uni: '' }
  HSL.roster.rows.push(
    { id: 'past-china-2025', event: 'china-2025', team: 'past', division: 'KidSize' },
    { id: 'water-china-2025', event: 'china-2025', team: 'water', division: 'KidSize' },
    { id: 'seu-china-2025', event: 'china-2025', team: 'seu-unirobot', division: 'AdultSize' }
  )
` + scripts.filter(s => !s.startsWith('data/') && s !== 'app.js').map(fullSource).join('\n') + `
  HSL.core.setEn(true)
  const { teamIds } = HSL.model, { matchingTeams } = HSL.search, { teamSummary } = HSL.teams
  const badges = id => teamSummary(matchingTeams(id, '').teams[0])[2]
  ;[
    teamIds.length,
    teamIds.includes('past'),
    badges('water'),
    badges('seu-unirobot'),
    matchingTeams('water S', '').teams.length,
    matchingTeams('seu-unirobot L', '').teams.length
  ]
`, {
  localStorage: { getItem: () => 'en', setItem() {} },
  location: { hash: '#teams' },
  document: { querySelector: () => null, querySelectorAll: () => [] }
})
assert.equal(withHistory[0], 33)
assert.equal(withHistory[1], false)
assert.doesNotMatch(withHistory[2], />S<\/abbr>/)
assert.doesNotMatch(withHistory[3], />L<\/abbr>/)
assert.equal(withHistory[4] + withHistory[5], 0)

for (const lang of ['zh', 'en']) {
  const dom = { '#viewer': { addEventListener() {} }, header: {}, '.skip': {}, footer: {}, '#main': {}, 'meta[name=description]': {} }
  const context = {
    innerWidth: lang === 'zh' ? 1280 : 390,
    localStorage: { getItem: () => lang, setItem() {} },
    clearInterval() {},
    matchMedia: () => ({ matches: true }),
    document: { querySelector: s => dom[s], querySelectorAll: () => [], addEventListener() {}, documentElement: {} },
    window: { addEventListener() {}, scrollTo() {} },
    location: { hash: '#home' },
    history: { replaceState(a, b, h) { if (h != null) context.location.hash = h } }
  }
  const run = expr => runInNewContext(expr, context)
  run(scripts.map(fullSource).join('\n'))
  const check = hash => { context.location.hash = '#' + hash; run('HSL.app.render()'); assert.ok(dom['#main'].innerHTML.length > 30, hash) }

  // Verify hero slideshow defers off-screen slides so initial paint only fetches 1 hero image.
  check('home')
  const filmHtml = dom['#main'].innerHTML.match(/<div class="film">([\s\S]*?)<\/div>/)[1]
  assert.equal((filmHtml.match(/\ssrc="/g) || []).length, 1)
  assert.equal((filmHtml.match(/\sdata-src="/g) || []).length, run('HSL.media.heroKeys.length') - 1)
  assert.match(filmHtml, /fetchpriority="high"/)
  assert.match(filmHtml, /srcset="\.\/photos\/china103192-preview\.jpg 970w, \.\/photos\/china103192\.jpg 2400w"/)

  const news = Array.from(run('HSL.app.stories()'))
  assert.equal(news.length, 15)
  assert.deepEqual(news.map(s => s[0]), news.map(s => s[0]).sort().reverse())
  assert.equal(new Set(news.map(s => s[3])).size, news.length)

  const photos = run('HSL.media.photos'), gallery = Array.from(run('HSL.media.galleryKeys'))
  assert.equal(gallery.length, 45)
  assert.equal(new Set(gallery.map(k => photos[k].file)).size, 45)
  for (const [date, cover, url, title, text] of news) {
    assert.match(date, /^20\d\d-\d\d-\d\d$/)
    assert.ok(photos[cover] && title && text && url.startsWith('https://'))
  }
  const covers = new Set(news.map(s => s[1]).filter(k => !gallery.includes(k)))
  assert.deepEqual([...covers].sort(), ['changshaCSN', 'incheonInvic', 'tianjinGoal'])
  const credits = run('HSL.app.photoCredits()')
  for (const [key, { file, ratio, caption, preview, source }] of Object.entries(photos)) {
    assert.ok(gallery.includes(key) || covers.has(key))
    assert.ok(caption[0] && caption[1])
    assert.match(ratio, /^\d+\/\d+$/)
    for (const path of [file, preview].filter(Boolean)) {
      assert.match(path, /^\.\/photos\/[\w-]+\.(jpg|png|webp)$/)
      const fullPath = new URL('../docs/' + path, import.meta.url)
      assert.ok(existsSync(fullPath), path)
    }
    // Every optimized display photo > 350 KB must provide a preview thumbnail.
    const size = statSync(new URL('../docs/' + file, import.meta.url)).size
    if (size > 350 * 1024) assert.ok(preview, 'large photo missing preview: ' + key)
    if (source) assert.ok(credits.includes(source.url))
  }
  assert.equal(Object.values(photos).filter(p => p.source?.license).length, 8)
  assert.ok(credits.includes('https://creativecommons.org/licenses/by-sa/4.0/'))

  const groupPhotos = ['china103192', 'china100192']
  const incheonPhotos = ['incheon104', 'incheon105', 'incheon106', 'incheon107']
  assert.deepEqual(Array.from(run('HSL.media.galleryKeys.slice(2,6)')), incheonPhotos)
  for (const key of incheonPhotos) {
    assert.equal(run("HSL.media.photos['" + key + "'].file"), './photos/' + key + '.jpg')
    assert.ok(run("HSL.core.t(...HSL.media.photos['" + key + "'].caption)").includes(lang === 'zh' ? '仁川' : 'Incheon'))
  }
  for (const list of ['heroKeys', 'slideKeys', 'galleryKeys']) {
    const keys = Array.from(run('HSL.media.' + list))
    assert.deepEqual(keys.slice(0, 2), groupPhotos)
    assert.equal(new Set(keys).size, keys.length)
    assert.ok(keys.every(key => run(`HSL.media.galleryKeys.includes('${key}')`)))
  }
  for (const key of groupPhotos) {
    assert.equal(run(`HSL.media.photos['${key}'].file`), './photos/' + key + '.jpg')
    assert.equal(run(`HSL.media.photos['${key}'].preview`), './photos/' + key + '-preview.jpg')
  }

  for (const page of run("Object.keys(HSL.core.labels()).filter(k=>k!=='team'&&k!=='results')")) check(page)
  const menu = dom.header.innerHTML.match(/class="mega events-menu">([\s\S]*?)<\/li>/)[1]
  const groups = Array.from(menu.matchAll(/<section><h3>(.*?)<\/h3>(.*?)<\/section>/g))
  assert.deepEqual(groups.map(m => m[1]), lang === 'zh' ? ['赛事系列', '快速查询'] : ['Competitions', 'Quick links'])
  assert.deepEqual(groups.map(m => Array.from(m[2].matchAll(/href="#([^"]+)"/g), a => a[1])),
    [['china', 'regional', 'world'], ['events', 'teams', 'results', 'media']])
  assert.match(groups[0][2], /RCAP/)
  assert.match(menu, /<a class="menu-photo" href="#media"><img[^>]*><span>(查看赛事影像|Photos and video)/)
  assert.match(groups[1][2], /class="compact-link" href="#media"/)

  for (const slug of ['desk', 'review', 'registration', 'desk/hrt/file']) {
    check(slug)
    assert.equal(run('HSL.router.pageKey(HSL.core.labels())'), 'home')
  }

  assert.equal(run('new Set(HSL.roster.rows.map(r=>r.id)).size'), run('HSL.roster.rows.length'))
  assert.equal(run('new Set(Object.values(HSL.roster.clubs).map(c=>c.en.toLowerCase())).size'), run('Object.keys(HSL.roster.clubs).length'))
  assert.ok(run('HSL.roster.rows.every(r=>Object.hasOwn(HSL.roster.events,r.event)&&HSL.model.participants(r).every(id=>Object.hasOwn(HSL.roster.clubs,id)))'))
  assert.equal(run('HSL.roster.rows.filter(r=>r.guest).map(r=>r.entry).join()'), 'Starkit')
  assert.equal(run('Object.keys(HSL.roster.clubs).length'), 34)
  assert.equal(run('HSL.model.currentSeasonRecords.size'), 33)
  assert.ok(run("Array.from(HSL.model.currentSeasonRecords.values()).flat().every(r=>HSL.roster.events[r.event].season===HSL.roster.currentSeason)"))
  assert.ok(run("HSL.roster.rows.filter(r=>HSL.model.isChinaArchive(r.event)).every(r=>r.division==='KidSize'&&r.evidence)"))
  assert.ok(run(`HSL.model.chinaArchiveIds.every(event=>(HSL.roster.events[event].games.KidSize||[]).every(([,a,score,b])=>
    /^\\d+:\\d+$/.test(score)&&[a,b].every(entry=>HSL.roster.rows.some(r=>r.event===event&&r.entry===entry))))`))

  const worldRows = run('HSL.roster.rows.filter(r=>HSL.model.isWorldArchive(r.event))')
  assert.equal(worldRows.length, 10)
  for (const r of worldRows) {
    assert.ok(['KidSize', 'AdultSize'].includes(r.division))
    assert.ok(r.evidence)
    assert.ok(r.record)
  }
  for (const r of run('HSL.roster.rows.filter(r=>r.record)')) {
    const group = r.configuration || r.division
    const games = run(`HSL.model.archiveGames('${r.event}','${group}',[HSL.roster.rows.find(r=>r.id==='${r.id}')])`)
    const record = [0, 0, 0]
    for (const [, a, score, b] of games) {
      assert.ok(a === r.entry || b === r.entry)
      const [left, right] = score.replace('*', '').split(':').map(Number)
      const margin = (left - right) * (a === r.entry ? 1 : -1)
      record[1 - Math.sign(margin)]++
    }
    assert.deepEqual(record, Array.from(r.record), r.id)
  }

  for (const id of run('Object.keys(HSL.roster.clubs)')) {
    check('team/' + id)
    assert.doesNotMatch(dom['#main'].innerHTML, /#desk|#review|<form|Upload documents|补充成绩|更正/)
    assert.ok(dom['#main'].innerHTML.includes('id="team-records"'))
  }
  for (const [alias, canon] of Object.entries({ '梧渊队': 'jlu-aim', '农大云川队': 'cau-mountain-sea', 'CAU_COE': 'cau-mountain-sea', 'i-Know Team': 'vector-x', '数字山海1队': 'sjtu-szsh', 'HCL-Dancer': 'zjudancer' })) {
    check('team/' + alias)
    assert.equal(context.location.hash, '#team/' + canon)
  }
  for (const alias of ['Invic', 'WHU%20United', 'WHUAI-Invic']) {
    check('team/' + alias)
    assert.equal(context.location.hash, '#team/whuai-invic')
    assert.match(dom['#main'].innerHTML, /<h1>WHUAI-Invic<\/h1>/)
  }

  function openList(mode, ev = '') {
    Object.assign(dom, {
      '.directory': { dataset: { scope: mode } },
      '#query': { value: '' },
      '#division': { value: '' },
      '#division-note': {},
      '#total': {},
      '#listing': {},
      '#region': { value: ev, innerHTML: '' },
      '#years-picker': { addEventListener() {}, querySelectorAll: () => [] },
      '#years-summary': {},
      '#clear': {}
    })
    check(ev ? 'results/' + ev : mode)
  }
  function listed(query = '', event = '', division = '') {
    dom['#query'].value = query
    dom['#division'].value = division
    dom['#region'].value = event
    run('HSL.teams.filterTeams()')
    return Array.from(dom['#listing'].innerHTML.matchAll(/href="#team\/([^"]+)"/g), m => m[1])
  }
  const rowsShown = () => (dom['#listing'].innerHTML.match(/<tr><td>/g) || []).length
  const matchRows = () => (dom['#listing'].innerHTML.match(/<li>/g) || []).length

  openList('teams')
  const allTeams = listed()
  const listing = dom['#listing'].innerHTML
  assert.equal((listing.match(/<table>/g) || []).length, 1)
  assert.doesNotMatch(listing, /roster-block|线上赛排名|比赛名次|Online rank|Place/)
  assert.deepEqual(new Set(allTeams), new Set(run('HSL.model.teamIds')))
  assert.doesNotMatch(listing, /Starkit|KidSize|AdultSize/)
  const dancerEvents = run("HSL.teams.teamSummary(HSL.search.matchingTeams('zjudancer','').teams[0])[3]").replace(/<[^>]*>/g, '')
  assert.equal(dancerEvents, lang === 'zh'
    ? '2026 德国公开赛 · 2026 中国赛 · 2026 世界杯 · 2026 RCAP 澳门'
    : 'RoboCup German Open 2026 · RoboCup China Open 2026 · RoboCup 2026 · RCAP Macao 2026')
  assert.deepEqual(Array.from(run('HSL.search.getSelectedYears()')), [2026])
  const choices = () => Array.from(dom['#division'].innerHTML.matchAll(/<option value="([^"]+)"/g), m => m[1])
  const current = ['Small', 'Middle', 'Large']
  const overviewNote = dom['#division-note'].textContent
  assert.match(overviewNote, /2026/)
  assert.deepEqual(choices(), current)
  // Verify multi-select Years behavior: [2025, 2026] keeps S/M/L; [2025] shows KidSize/AdultSize.
  run('HSL.search.setSelectedYears([2025, 2026])')
  const mixedIds = listed()
  assert.ok(mixedIds.includes('power-intelligence'))
  assert.doesNotMatch(dom['#listing'].innerHTML, /KidSize|AdultSize/)
  assert.equal(run('HSL.search.formatYearLabel()'), '2025–2026')
  assert.deepEqual(choices(), current)
  const mixedDancer = run("HSL.teams.teamSummary(HSL.search.matchingTeams('zjudancer','').teams[0])[3]").replace(/<[^>]*>/g, '')
  assert.match(mixedDancer, lang === 'zh' ? /2026 德国公开赛.*2025 世界杯.*2025 中国赛/ : /RoboCup German Open 2026.*RoboCup 2025.*RoboCup China Open 2025/)
  assert.doesNotMatch(mixedDancer, /2024|2023/)
  run('HSL.search.setSelectedYears([2025])')
  const ids2025 = listed()
  assert.ok(ids2025.includes('power-intelligence'))
  assert.match(dom['#listing'].innerHTML, /KidSize/)
  assert.match(dom['#listing'].innerHTML, /AdultSize/)
  assert.doesNotMatch(dom['#listing'].innerHTML, /<abbr|2026|2024|2023/)
  assert.deepEqual(choices(), ['KidSize', 'AdultSize'])
  // Empty selection means all years (includes 2026, so badges remain S/M/L only).
  run('HSL.search.setSelectedYears([])')
  assert.equal(run('HSL.search.formatYearLabel()'), lang === 'zh' ? '全部年份' : 'All years')
  const allYearIds = listed()
  assert.equal(allYearIds.length, 34)
  assert.doesNotMatch(dom['#listing'].innerHTML, /KidSize|AdultSize/)
  for (const ev of run('HSL.model.eventList()')) {
    const short = run(`HSL.model.eventShort('${ev}')`)
    listed(short)
    const byKeyword = dom['#listing'].innerHTML
    const options = choices()
    listed('', ev)
    assert.equal(dom['#listing'].innerHTML, byKeyword, short)
    assert.deepEqual(choices(), options, short)
    assert.doesNotMatch(dom['#division-note'].textContent, /2026/)
  }
  run('HSL.teams.clearFilters()')
  assert.deepEqual(Array.from(run('HSL.search.getSelectedYears()')), [2026])

  assert.deepEqual(listed('Starkit'), [])
  assert.deepEqual(listed('German Open'), ['zjudancer'])
  assert.deepEqual(choices(), ['Small'])
  assert.deepEqual(listed('German Open 2026'), ['zjudancer'])
  assert.deepEqual(listed('2025 德国公开赛 AdultSize'), ['thu-hephaestus'])
  assert.deepEqual(listed('German Open 2025 L'), [])
  assert.deepEqual(listed('German Open M'), [])
  assert.deepEqual(listed('Italian Open L'), ['cau-mountain-sea'])
  assert.deepEqual(listed('China Agricultural University Italian Open'), ['cau-mountain-sea'])
  assert.deepEqual(listed('意大利公开赛 M'), [])
  assert.deepEqual(listed('2023 晋江 S'), [])
  assert.deepEqual(listed('2023 晋江 KidSize'), ['seu-unirobot', 'thmos', 'zjudancer'])
  assert.deepEqual(listed('2024中国赛'), ['seu-unirobot', 'thmos'])
  const teams25 = ['i-kid', 'seu-unirobot', 'thmos', 'zjudancer']
  assert.deepEqual(listed('2025 KidSize'), teams25)
  const badges = h => Object.fromEntries(Array.from(h.matchAll(/<tr><td><a [^>]*href="#team\/([^"]+)"[\s\S]*?<div class="team-sizes">(.*?)<\/div>/g),
    m => [m[1], m[2].replace(/<[^>]*>/g, '')]))
  const allBadges = badges(listing)
  assert.equal(Object.keys(allBadges).length, 33)
  assert.equal(allBadges['thu-hephaestus'], 'L')
  run('HSL.search.setSelectedYears([])')
  assert.deepEqual(listed('', 'china-2025'), teams25)
  assert.deepEqual(badges(dom['#listing'].innerHTML), Object.fromEntries(teams25.map(id => [id, 'KidSize'])))
  assert.deepEqual(choices(), ['KidSize'])
  assert.deepEqual(listed('2023 世界杯'), ['thmos'])
  assert.deepEqual(listed('2024 World Cup KidSize'), ['thmos', 'zjudancer'])
  const adults = ['cau-mountain-sea', 'thmos', 'thu-hephaestus']
  assert.deepEqual(listed('2025 世界杯 AdultSize'), adults)
  const adultListing = dom['#listing'].innerHTML
  assert.deepEqual(badges(adultListing), Object.fromEntries(adults.map(id => [id, 'AdultSize'])))
  assert.doesNotMatch(adultListing, /2026|KidSize|2024|2023/)
  assert.deepEqual(listed('', 'world-2025', 'AdultSize'), adults)
  assert.equal(dom['#listing'].innerHTML, adultListing)
  assert.deepEqual(listed('', 'world-2025', 'KidSize'), ['thmos', 'zjudancer'])
  assert.doesNotMatch(dom['#listing'].innerHTML, /AdultSize/)
  assert.deepEqual(listed('', 'world-2025'), ['cau-mountain-sea', 'thmos', 'thu-hephaestus', 'zjudancer'])
  assert.deepEqual(badges(dom['#listing'].innerHTML), { 'cau-mountain-sea': 'AdultSize', thmos: 'KidSizeAdultSize', 'thu-hephaestus': 'AdultSize', zjudancer: 'KidSize' })

  for (const ev of run('HSL.model.archiveIds')) {
    const ids = listed('', ev)
    const records = run(`HSL.roster.rows.filter(r=>r.event==='${ev}'&&!r.guest)`)
    const hasConfigs = records.every(r => r.configuration)
    const sizes = Array.from(new Set(records.map(r => r.division)))
    const expectedChoices = hasConfigs
      ? Array.from(run('Object.keys(HSL.model.configurations)')).filter(k => records.some(r => r.configuration === k))
      : sizes
    assert.deepEqual(choices(), expectedChoices)
    const expected = ids.map(id => [id, sizes.filter(d => records.some(r => (r.teams || [r.team]).includes(id) && r.division === d)).join('')])
    assert.deepEqual(badges(dom['#listing'].innerHTML), Object.fromEntries(expected))
    assert.doesNotMatch(dom['#listing'].innerHTML, /<abbr|2026/)
    for (const size of current) assert.deepEqual(listed(size, ev), [])
  }

  assert.deepEqual(listed('2025 中国赛 M'), [])
  assert.deepEqual(choices(), ['KidSize'])
  assert.doesNotMatch(dom['#division-note'].textContent, /2026/)
  assert.deepEqual(listed('2025 世界杯 unmatched'), [])
  assert.deepEqual(choices(), ['KidSize', 'AdultSize'])
  assert.deepEqual(listed('ZJUDancer'), ['zjudancer'])
  assert.equal(badges(dom['#listing'].innerHTML).zjudancer, 'SM')
  assert.ok(dom['#listing'].innerHTML.includes('2023'))
  listed('', 'world-2025', 'AdultSize')
  dom['#region'].value = 'china-2023'
  run('HSL.teams.filterTeams()')
  assert.equal(dom['#division'].value, '')
  assert.deepEqual(badges(dom['#listing'].innerHTML), { 'seu-unirobot': 'KidSize', thmos: 'KidSize', zjudancer: 'KidSize' })
  run('HSL.teams.clearFilters()')
  assert.deepEqual(choices(), current)
  assert.equal(dom['#division-note'].textContent, overviewNote)
  assert.equal(dom['#listing'].innerHTML, listing)
  assert.equal(allTeams.length, new Set(allTeams).size)

  const names = allTeams.map(id => run('HSL.roster.clubs[' + JSON.stringify(id) + '].en'))
  assert.deepEqual(names, names.toSorted((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base', ignorePunctuation: true })))
  assert.equal(run('HSL.roster.clubs["vector-x"].en'), 'HyperYe')
  for (const name of names) assert.ok(listing.includes('>' + name.replaceAll('&', '&amp;') + '</a>'))
  for (const id of ['dut-future', 'pcms-hrg', 'seu-unirobot', 'geohbots', 'mountain', 'bigherox']) assert.ok(allTeams.includes(id))
  assert.ok(!allTeams.includes('csn'))
  assert.ok(!listed('', 'china-2026').includes('pcms-hrg'))
  assert.deepEqual(listed('', 'macao-2026'), ['pcms-hrg', 'zjudancer'])
  assert.deepEqual(choices(), ['Middle'])
  assert.deepEqual(listed('Large', 'macao-2026'), [])
  assert.deepEqual(listed('仁川 S'), listed('', 'world-2026', 'Small'))
  assert.deepEqual(listed('2026 RCAP 天津 中型组'), ['cau-mountain-sea', 'thmos'])
  assert.deepEqual(listed('RCAP Beijing 2026'), ['aurora', 'cau-mountain-sea', 'dd-fantasy', 'haoye', 'vector-x', 'i-kid', 'sc-rob-x', 'thmos', 'thu-hephaestus', 'water', 'yuxin-zhanqing'])
  assert.deepEqual(listed('北京大师赛 M'), ['aurora', 'cau-mountain-sea', 'haoye', 'vector-x', 'i-kid', 'sc-rob-x', 'thmos', 'yuxin-zhanqing'])
  run('HSL.search.setSelectedYears([])')
  assert.deepEqual(listed('Power Intelligence'), ['power-intelligence'])
  assert.deepEqual(listed('普瓦智能'), ['power-intelligence'])
  assert.deepEqual(listed('', 'beijing-2025'), ['cau-mountain-sea', 'geohbots', 'vector-x', 'i-kid', 'power-intelligence', 'thu-hephaestus', 'water'])
  run('HSL.teams.clearFilters()')
  assert.deepEqual(listed('中型组'), listed('', '', 'Middle'))
  assert.ok(Object.values(badges(dom['#listing'].innerHTML)).every(d => d === 'M'))
  assert.doesNotMatch(dom['#listing'].innerHTML, /2025|2024|2023/)

  const changsha = ['bigherox', 'hrt', 'jlu-aim', 'water']
  const advanced = ['bigherox', 'jlu-aim']
  assert.ok(run("HSL.roster.rows.filter(r=>r.event==='changsha-2026').every(r=>r.division==='Large' && Object.hasOwn(HSL.model.configurations,r.configuration))"))
  assert.deepEqual(listed('', 'changsha-2026'), changsha)
  assert.deepEqual(choices(), ['Foundation', 'Advanced'])
  assert.equal((dom['#listing'].innerHTML.match(/>L<\/abbr>/g) || []).length, 4)
  assert.match(dom['#listing'].innerHTML, /Foundation \/ Advanced/)
  assert.deepEqual(listed('Middle', 'changsha-2026'), [])
  assert.deepEqual(listed('', 'changsha-2026', 'Foundation'), changsha)
  assert.deepEqual(listed('', 'changsha-2026', 'Advanced'), advanced)
  assert.doesNotMatch(dom['#listing'].innerHTML, /Foundation/)
  assert.deepEqual(listed('长沙 L Foundation'), changsha)
  assert.deepEqual(listed('Advanced L', 'changsha-2026'), advanced)
  run('HSL.search.setSelectedYears([])')
  assert.deepEqual(listed('3v3'), ['bigherox', 'cau-mountain-sea', 'geohbots', 'hrt', 'vector-x', 'i-kid', 'jlu-aim', 'water'])
  assert.deepEqual(listed('5v5'), ['bigherox', 'cau-mountain-sea', 'i-kid', 'jlu-aim', 'power-intelligence', 'thu-hephaestus', 'water'])
  assert.deepEqual(listed('5对5'), ['bigherox', 'cau-mountain-sea', 'i-kid', 'jlu-aim', 'power-intelligence', 'thu-hephaestus', 'water'])
  run('HSL.teams.clearFilters()')
  assert.deepEqual(listed('Advanced', 'changsha-2026', 'Foundation'), [])
  assert.deepEqual(listed('CSN'), ['bigherox', 'jlu-aim'])
  assert.deepEqual(listed('浙江大学 M', 'macao-2026'), ['zjudancer'])
  assert.deepEqual(listed('ZJUDancer', 'world-2026', 'Middle'), [])
  assert.deepEqual(listed('Water L', 'changsha-2026'), ['water'])
  assert.deepEqual(listed('澳门 M', 'macao-2026'), ['pcms-hrg', 'zjudancer'])
  assert.deepEqual(listed('WHU United', 'world-2026', 'Large'), ['whuai-invic'])
  assert.deepEqual(listed('Invic'), ['whuai-invic'])
  assert.match(dom['#listing'].innerHTML, /href="#team\/whuai-invic">WHUAI-Invic<\/a>/)
  assert.deepEqual(Array.from(dom['#listing'].innerHTML.matchAll(/<abbr [^>]*>([SML])<\/abbr>/g), m => m[1]), ['S', 'M', 'L'])
  for (const [q, id] of Object.entries({ 'Vector X': 'vector-x', 'HyperYe': 'vector-x', 'WHUAI-Invic': 'whuai-invic', '550W': 'thmos', 'I-Teen': 'i-kid', 'PPT': 'namish1', 'Jinnan Vitality Team': 'namish1', 'HCL-Dancer': 'zjudancer', 'THU Hephaestus': 'thu-hephaestus', 'DUT_Future': 'dut-future' })) {
    assert.deepEqual(listed(q), [id], q)
  }
  assert.deepEqual(listed('unmatched', 'china-2026', 'Small'), [])
  assert.ok(!dom['#clear'].hidden)
  run('HSL.teams.clearFilters()')
  assert.equal(dom['#listing'].innerHTML, listing)
  assert.ok(dom['#clear'].hidden)
  assert.equal(dom['#region'].value, '')
  run('HSL.search.setSelectedYears([])')
  for (const ev of run('HSL.model.eventList()')) {
    assert.deepEqual(new Set(listed('', ev)), new Set(run('HSL.roster.rows.filter(r=>r.event===' + JSON.stringify(ev) + ').flatMap(HSL.model.participants)')))
  }
  run('HSL.teams.clearFilters()')

  openList('china')
  assert.equal(rowsShown(), 24)
  assert.equal(matchRows(), 36)
  const chinaGames = run('HSL.roster.events["china-2026"].games')
  for (const [division, games] of Object.entries(chinaGames)) {
    const teams = run(`HSL.roster.rows.filter(r=>r.event==='china-2026'&&r.division==='${division}')`)
    assert.equal(games.length, 12)
    for (const r of teams) assert.equal(games.filter(([, a, , b]) => [a, b].includes(r.entry)).length, 3)
    for (const [stage, a, score, b, , regular, extra] of games) {
      const [x, y] = score.split(':').map(Number)
      if (extra) {
        const [l, r] = regular.split(':').map(Number)
        const [u, v] = extra.split(':').map(Number)
        assert.equal(l, r)
        assert.deepEqual([x, y], [l + u, r + v])
      }
      const place = { Final: 1, Third: 3, Fifth: 5, Seventh: 7 }[stage]
      if (place) {
        const ranked = teams.slice().sort((p, q) => p.result - q.result)
        assert.deepEqual(Array.from(ranked.slice(place - 1, place + 1), r => r.entry), x > y ? [a, b] : [b, a])
      }
    }
  }
  assert.ok(!dom['#listing'].innerHTML.includes('pcms-hrg'))

  for (const [year, entries, places] of [
    [2023, ['Starkit', 'TH-MOS', 'SEU-Unirobot', 'ZJUDancer'], ['1', '2', '4', '5']],
    [2024, ['TH-MOS', 'SEU-Unirobot'], ['1', '2']],
    [2025, ['TH-MOS', 'ZJUDancer', 'SEU-Unirobot', 'I-Kid'], ['1', '2', '3', '4']]
  ]) {
    check('china/' + year)
    const records = run("HSL.roster.rows.filter(r=>r.event==='china-" + year + "').sort(HSL.model.byRank)")
    assert.deepEqual(Array.from(records, r => r.entry), entries)
    assert.deepEqual(Array.from(records, r => r.result ?? null), places)
    assert.equal(rowsShown(), entries.length)
    assert.match(dom['#main'].innerHTML, new RegExp('href="#china/' + year + '" aria-current="page"'))
    assert.match(dom['#listing'].innerHTML, /<h3>KidSize<\/h3>/)
    assert.doesNotMatch(dom['#listing'].innerHTML, /Online rank|线上赛排名|AdultSize/)
    if (year === 2023) {
      assert.match(dom['#listing'].innerHTML, /Starkit<\/span><b>8:0<\/b><span>ZJUDancer/)
      assert.match(dom['#listing'].innerHTML, /TH-MOS<\/span><b>2:0<\/b><span>ZJUDancer/)
      assert.doesNotMatch(dom['#listing'].innerHTML, /#team\/starkit|Institution \/ Country|学校 \/ 国家/)
    }
    if (year === 2025) assert.match(dom['#listing'].innerHTML, /推定|Inferred/)
  }

  for (const ev of run('HSL.model.eventList()')) {
    openList('results', ev)
    assert.equal(rowsShown(), run('HSL.roster.rows.filter(r=>r.event===' + JSON.stringify(ev) + ').length'))
    if (ev === 'germany-2025') {
      assert.equal(rowsShown(), 1)
      assert.equal(matchRows(), 1)
      const content = dom['#listing'].innerHTML
      assert.match(content, /<h3>AdultSize<\/h3>.*href="#team\/thu-hephaestus">Hephaestus<\/a>.*<strong>(冠军|1st)<\/strong>/)
      assert.match(content, /(决赛|Final)<\/span><span>Hephaestus<\/span><b>9:0<\/b><span>Sweaty<\/span><time datetime="2025-03-16">/)
      assert.match(content, /仅收录决赛比分|Only the final is listed/)
      assert.match(content, /robocup\.de\/news\/.*tsinghua\.edu\.cn\/info\/1182\/119130\.htm/)
      assert.doesNotMatch(content, /胜| W · |循环赛|round robin/)
    }
    if (ev === 'germany-2026' || ev === 'italy-2026') {
      assert.equal(rowsShown(), 1)
      assert.equal(matchRows(), ev === 'germany-2026' ? 6 : 5)
      assert.match(dom['#listing'].innerHTML, /<strong>(冠军|1st)<\/strong>/)
      assert.match(dom['#listing'].innerHTML, ev === 'germany-2026' ? /5 胜 1 平 0 负|5 W · 1 D · 0 L/ : /3 胜 1 平 1 负|3 W · 1 D · 1 L/)
      assert.match(dom['#listing'].innerHTML, /hsl\.robocup\.org\//)
    }
    if (run(`HSL.model.isChinaArchive('${ev}')`)) {
      assert.match(dom['#listing'].innerHTML, /<h3>KidSize<\/h3>/)
      assert.match(dom['#main'].innerHTML, /value="KidSize"/)
      assert.doesNotMatch(dom['#main'].innerHTML, /value="(Small|Middle|Large|AdultSize)"/)
      if (ev === 'china-2023') {
        listed('Moscow Institute of Physics and Technology', ev, 'KidSize')
        assert.equal(rowsShown(), 1)
        assert.match(dom['#listing'].innerHTML, /Starkit/)
        assert.match(dom['#listing'].innerHTML, lang === 'zh' ? /莫斯科物理技术学院/ : /Moscow Institute of Physics and Technology/)
      }
    }
    if (run(`HSL.model.isWorldArchive('${ev}')`)) {
      const getListing = () => dom['#listing'].innerHTML
      const [kid, adult] = { 'world-2023': [8, 0], 'world-2024': [9, 9], 'world-2025': [11, 16] }[ev]
      assert.equal(matchRows(), kid + adult)
      assert.match(getListing(), /humanoid\.robocup\.org/)
      assert.doesNotMatch(getListing(), /Drop.?in|Technical Challenge|技术挑战|ZJUNlict/i)
      assert.doesNotMatch(dom['#main'].innerHTML, /value="(Small|Middle|Large)"/)
      listed('', ev, 'KidSize')
      assert.equal(matchRows(), kid)
      assert.doesNotMatch(getListing(), /UT Austin Villa|HERoEHS<\/span>/)
      if (ev === 'world-2024') {
        assert.match(getListing(), /八强|Quarter-finals/)
        assert.match(getListing(), /十六强|Round of 16/)
        listed('', ev, 'AdultSize')
        assert.match(getListing(), /HERoEHS<\/span><b>5:1<\/b><span>Tsinghua Hephaestus/)
        assert.match(getListing(), /循环赛第 5|Round robin 5th/)
      }
      if (ev === 'world-2025') {
        assert.match(getListing(), /扩展点球|Extended penalties/)
        assert.match(getListing(), /ZJUDancer<\/span><b>1\*:0<\/b><span>PUMAS/)
        listed('', ev, 'AdultSize')
        assert.equal(matchRows(), adult)
        assert.equal((getListing().match(/Tsinghua Hephaestus<\/span><b>5:2<\/b><span>CAU Mountain&amp;Sea/g) || []).length, 1)
        listed('THMOS', ev, 'KidSize')
        assert.equal(matchRows(), 5)
        listed('THMOS', ev, 'AdultSize')
        assert.equal(matchRows(), 8)
        assert.doesNotMatch(getListing(), /Boosted HTWK/)
      }
    }
    if (ev === 'world-2026') {
      assert.equal(matchRows(), 94)
      const places = {
        Small: { ZJUDancer: 5, 'HUST-HRT': 6, 'I-Kid': 7, Mountain: 8, THMOS: 9 },
        Middle: { THMOS: 5, Invic: 6, 'CAU Mountain&Sea': 8 },
        Large: { 'PCMS-HRG': 6, 'DUT Future': 11, 'WHU United': 12 }
      }
      const results = run("HSL.roster.rows.filter(r=>r.event==='world-2026')")
      for (const r of results) assert.match(r.result, /^\d+$/)
      for (const [division, teams] of Object.entries(places)) {
        for (const [name, place] of Object.entries(teams)) {
          const entry = results.find(r => r.division === division && r.entry === name)
          assert.equal(entry?.result, String(place), division + ' ' + name)
        }
      }
    }
    if (ev === 'tianjin-2026') {
      assert.equal(matchRows(), 32)
      assert.equal((dom['#listing'].innerHTML.match(/class="extra-time"/g) || []).length, 1)
      assert.match(dom['#listing'].innerHTML, /TJArk/)
      assert.match(dom['#listing'].innerHTML, /CAU Mountain&amp;Sea<\/span><b>3:2<\/b><span>KURA/)
    }
    if (ev === 'beijing-2026') {
      assert.equal(matchRows(), 22)
      assert.match(dom['#listing'].innerHTML, lang === 'zh' ? /八强/ : /Quarter-finals/)
      assert.match(dom['#listing'].innerHTML, lang === 'zh' ? /十六强/ : /Round of 16/)
      assert.match(dom['#listing'].innerHTML, /Nongda Qinghe/)
      assert.match(dom['#listing'].innerHTML, /D\.D\.fantasy/)
      assert.match(dom['#listing'].innerHTML, /Aurora/)
    }
    if (ev === 'beijing-2025') {
      assert.equal(rowsShown(), 8)
      assert.equal(matchRows(), 39)
      const headings = Array.from(dom['#listing'].innerHTML.matchAll(/<h3>([^<]+)<\/h3>/g), m => m[1])
      assert.deepEqual(headings, ['AdultSize · Foundation (3v3)', 'AdultSize · Advanced (5v5)'])
      assert.match(dom['#listing'].innerHTML, /Power Intelligence|普瓦智能/)
      assert.match(dom['#listing'].innerHTML, /CAU_COE/)
      assert.match(dom['#listing'].innerHTML, /HTWK Robots \+ Nao Devils<\/span><b>0:1<\/b><span>Hephaestus/)
      listed('', ev, 'Foundation')
      assert.equal(rowsShown(), 4)
      assert.equal(matchRows(), 13)
      listed('', ev, 'Advanced')
      assert.equal(rowsShown(), 4)
      assert.equal(matchRows(), 26)
    }
    if (ev === 'china') {
      assert.equal(matchRows(), 36)
      assert.equal((dom['#listing'].innerHTML.match(/class="extra-time"/g) || []).length, 3)
      for (const [size, tab] of [['Small', 'altmul'], ['Middle', 'rvh8q2'], ['Large', 'ngxnvs']]) {
        listed('', ev, size)
        assert.equal(matchRows(), 12)
        assert.ok(dom['#listing'].innerHTML.includes('DU1NyZ0RuSWNDVWVG?tab=' + tab))
      }
      listed('THMOS', ev, 'Middle')
      assert.equal(matchRows(), 3)
      assert.match(dom['#listing'].innerHTML, /THMOS<\/span><b>10:9<\/b><span>SDU RoboCat/)
      assert.doesNotMatch(dom['#listing'].innerHTML, /BJPC Warriors/)
      listed('I-Kid', ev)
      assert.equal(matchRows(), 6)
    }
    if (ev === 'macao-2026') {
      assert.equal(matchRows(), 12)
      listed('', ev, 'U19 · Middle')
      assert.equal(matchRows(), 4)
      assert.match(dom['#listing'].innerHTML, /PCMS-HRG-Beta<\/span><b>8:9<\/b><span>PCMS-HRG-Gamma/)
      assert.match(dom['#listing'].innerHTML, /小组第 3 名|3rd in group/)
      assert.match(dom['#listing'].innerHTML, /最佳技术文档奖|Best Team Description Paper/)
      listed('', ev, 'Major · Middle')
      assert.equal(matchRows(), 8)
      assert.match(dom['#listing'].innerHTML, /HCL-Dancer<\/span><b>10:6<\/b><span>PCMS-HRG-Alpha/)
    }
    if (ev === 'changsha-2026') {
      assert.equal((dom['#listing'].innerHTML.match(/<td>CSN<small>/g) || []).length, 1)
      assert.equal(matchRows(), 19)
      assert.match(dom['#listing'].innerHTML, /瑞士轮第 7 名|Swiss rank 7/)
      assert.match(dom['#listing'].innerHTML, /MF3EMCW74E&amp;e=2026rcap/)
      const headings = Array.from(dom['#listing'].innerHTML.matchAll(/<h3>([^<]+)<\/h3>/g), m => m[1])
      const large = lang === 'zh' ? '大型组' : 'Large'
      assert.deepEqual(headings, [large + ' · Foundation (3v3)', large + ' · Advanced (5v5)'])
      for (const [division, count, played] of [['Large', 5, 19], ['Foundation', 4, 17], ['Advanced', 1, 2], ['Small', 0, 0]]) {
        listed('', ev, division)
        assert.equal(rowsShown(), count)
        assert.equal(matchRows(), played)
      }
      listed('BigHeroX', ev, 'Foundation')
      assert.equal(matchRows(), 5)
      assert.match(dom['#listing'].innerHTML, /BART LAB<\/span><b>0:0<\/b><span>BigHeroX/)
    }
  }

  for (const key of ['#query', '#division', '#region', '.directory']) delete dom[key]
  check('team/zjudancer')
  assert.match(dom['#main'].innerHTML, /ZJUDancer<\/td><td><b>4:1<\/b><\/td><td>Hamburg Bit-Bots/)
  assert.match(dom['#main'].innerHTML, /ZJUDancer<\/td><td><b>0:8<\/b><\/td><td>Starkit/)
  assert.match(dom['#main'].innerHTML, /ZJUDancer<\/td><td><b>0:2<\/b><\/td><td>TH-MOS/)
  assert.match(dom['#main'].innerHTML, /#results\/china-2025[\s\S]+#results\/china-2023/)
  check('team/thmos')
  assert.equal((dom['#main'].innerHTML.match(/<td>KidSize<\/td>/g) || []).length, 6)
  assert.equal((dom['#main'].innerHTML.match(/<td>AdultSize<\/td>/g) || []).length, 2)
  assert.match(dom['#main'].innerHTML, /THMOS<\/td><td><b>0:11<\/b><\/td><td>Boosted HTWK/)
  check('team/cau-mountain-sea')
  assert.match(dom['#main'].innerHTML, /CAU Mountain&amp;Sea<\/td><td><b>2:1<\/b><\/td><td>SPQR Team/)
  assert.match(dom['#main'].innerHTML, /CAU Mountain&amp;Sea<\/td><td><b>2:5<\/b><\/td><td>Tsinghua Hephaestus/)
  check('team/sdu-robocat')
  assert.match(dom['#main'].innerHTML, /7:7 · (加时|ET) 2:3.*SDU RoboCat<\/td><td><b>9:10<\/b><\/td><td>THMOS/)
  check('team/thu-hephaestus')
  assert.match(dom['#main'].innerHTML, /#results\/beijing-2025.*#results\/world-2025.*#results\/germany-2025.*#results\/world-2024/)
  assert.match(dom['#main'].innerHTML, /Hephaestus<\/td><td><b>9:0<\/b><\/td><td>Sweaty/)
  assert.match(dom['#main'].innerHTML, /仅收录决赛比分|Only the final is listed/)

  check('events')
  assert.match(dom['#main'].innerHTML, lang === 'zh' ? /<td>5 月 2–4 日<\/td><td><a class="" href="#china">2026 中国赛<\/a><\/td>/ : /<td>2–4 May<\/td><td><a class="" href="#china">RoboCup China Open 2026<\/a><\/td>/)
  const germanOpen = lang === 'zh' ? '2025 德国公开赛' : 'RoboCup German Open 2025'
  assert.ok(dom['#main'].innerHTML.includes('href="https://www.robocup.org/events/63" target="_blank" rel="noopener noreferrer">' + germanOpen + '</a>'))
  for (const [ev, path] of [['germany-2026', '2026-robocup-german-open'], ['italy-2026', 'robocup-italian-open-2026']]) {
    const url = 'https://hsl.robocup.org/' + path + '/'
    const name = run("HSL.model.eventShort('" + ev + "')")
    assert.ok(dom['#main'].innerHTML.includes('href="' + url + '" target="_blank" rel="noopener noreferrer">' + name + '</a>'))
  }
  for (const year of [2023, 2024, 2025]) assert.match(dom['#main'].innerHTML, new RegExp('href="#china/' + year + '"'))
  for (const page of ['world', 'events']) {
    check(page)
    if (page === 'world') assert.doesNotMatch(dom['#main'].innerHTML, /germany-2025/)
    for (const year of [2023, 2024, 2025]) assert.ok(dom['#main'].innerHTML.includes('href="#results/world-' + year + '"'))
  }
  for (const id of ['jlu-aim', 'bigherox']) {
    check('team/' + id)
    assert.match(dom['#main'].innerHTML, /CSN<\/td><td><b>1:6<\/b><\/td><td>TEAM BRAZIL/)
    assert.match(dom['#main'].innerHTML, /CSN<\/td><td><b>3:1<\/b><\/td><td>BART LAB/)
    assert.match(dom['#main'].innerHTML, /Advanced \(5v5\)/)
    assert.match(dom['#main'].innerHTML, /Foundation \(3v3\)/)
  }
  for (const id of ['i-kid', 'water']) {
    check('team/' + id)
    assert.match(dom['#main'].innerHTML, /Blaze<\/td><td><b>2:3<\/b><\/td><td>SPQR Team/)
    assert.match(dom['#main'].innerHTML, /Blaze<\/td><td><b>0:3<\/b><\/td><td>CAU_COE/)
  }
  check('team/vector-x')
  assert.match(dom['#main'].innerHTML, /i-Know Team<\/td><td><b>0:4<\/b><\/td><td>CAU Mountain&amp;Sea/)
  check('team/power-intelligence')
  assert.match(dom['#main'].innerHTML, lang === 'zh' ? /普瓦智能/ : /Power Intelligence/)
  assert.match(dom['#main'].innerHTML, /Power Intelligence<\/td><td><b>3:0<\/b><\/td><td>Dutch Nao Team/)
  console.log(lang, 'OK')
}
