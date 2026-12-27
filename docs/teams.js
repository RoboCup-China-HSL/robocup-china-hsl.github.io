'use strict';
globalThis.HSL = globalThis.HSL || {};
(() => {
  const { currentSeason, links, upcoming, events, clubs, rows: seed } = HSL.roster;
  const { $, isEn, t, esc, norm, ext, link, route, routePieces, divisions, tabular, h, p } = HSL.core;

  const stages = { Small: 0, Middle: 1, Large: 2 };
  const configurations = { Foundation: '3v3', Advanced: '5v5' };
  const configurationLabel = key => key + ' (' + configurations[key] + ')';

  const seriesNames = {
    china: ['中国赛', 'RoboCup China Open'],
    world: ['世界杯', 'RoboCup'],
    germany: ['德国公开赛', 'RoboCup German Open'],
    italy: ['意大利公开赛', 'RoboCup Italian Open']
  };

  function buildEventLabels(ev) {
    const { season, series, venue, rcapSuffix } = ev;
    if (series === 'rcap') {
      const [cnSuffix = '', enSuffix = ''] = rcapSuffix || [];
      const cn = season + ' RCAP ' + venue[0];
      const english = 'RCAP ' + venue[1];
      return [cn + cnSuffix, english + enSuffix + ' ' + season, cn, english + ' ' + season];
    }
    const [cnName, enName] = seriesNames[series];
    const cn = season + ' ' + cnName;
    const english = enName + ' ' + season;
    return [cn + ' · ' + venue[0], english + ' · ' + venue[1], cn, english];
  }

  const eventIds = Object.keys(events);
  const availableYears = [...new Set(eventIds.map(id => events[id].season))].sort((a, b) => b - a);
  const latestYear = availableYears[0] ?? currentSeason;
  let selectedYears = new Set([latestYear]);
  const getSelectedYears = () => [...selectedYears].sort((a, b) => b - a);
  const setSelectedYears = years => {
    selectedYears = new Set((years || []).map(Number).filter(y => availableYears.includes(y)));
  };
  const activeYearsList = () => selectedYears.size ? getSelectedYears() : availableYears;
  const formatYearLabel = (years = selectedYears) => {
    if (!years.size || years.size === availableYears.length) return t('全部年份', 'All years');
    const asc = [...years].sort((a, b) => a - b);
    const contiguous = asc.length > 1 && asc.every((y, i) => i === 0 || y === asc[i - 1] + 1);
    return contiguous ? asc[0] + '–' + asc[asc.length - 1] : asc.join(', ');
  };
  const isCurrentSeason = id => Object.hasOwn(events, id) && events[id].season === currentSeason;
  const isArchive = id => Object.hasOwn(events, id) && events[id].season < currentSeason;
  const isChinaArchive = id => isArchive(id) && events[id].series === 'china';
  const isWorldArchive = id => isArchive(id) && events[id].series === 'world';
  const currentEventIds = eventIds.filter(isCurrentSeason);
  const archiveIds = eventIds.filter(isArchive);
  const chinaArchiveIds = archiveIds.filter(isChinaArchive);
  const worldArchiveIds = archiveIds.filter(isWorldArchive);
  const competitions = Object.fromEntries(eventIds.map(id => [id, buildEventLabels(events[id])]));

  const eventList = () => eventIds;
  const eventName = id => Object.hasOwn(competitions, id) ? t(competitions[id][0], competitions[id][1]) : id;
  const eventShort = id => Object.hasOwn(competitions, id) ? t(competitions[id][2], competitions[id][3]) : id;

  const eventSearch = Object.fromEntries(eventIds.map(id => {
    const ev = events[id];
    const labels = competitions[id];
    const keywords = [id, ...labels, ...(ev.searchAliases || [])];
    if (ev.series === 'rcap') keywords.push('亚太', 'Asia Pacific', ev.rcapSuffix ? ev.venue[0] + ev.rcapSuffix[0] : '邀请赛');
    if (ev.series === 'world') {
      keywords.push(ev.season + ' World Cup', ev.season + ' World Championship');
      if (isArchive(id) && ev.country) keywords.push(...ev.country);
    }
    return [id, norm(keywords.join('|'))];
  }));

  const chinaEvent = () => {
    const id = 'china-' + routePieces()[1];
    return isChinaArchive(id) ? id : 'china';
  };

  const trName = k => isEn() ? clubs[k].en : clubs[k].cn;
  const clubLink = (id, name = trName(id)) => link('team/' + id, esc(name));
  // A joint entry counts once in the standings and belongs to every member's history.
  // Guest teams appear in China Open standings only.
  const participants = r => r.guest ? [] : r.teams || [r.team];
  const teamRecords = new Map(Object.keys(clubs).map(id => [id, []]));
  for (const r of seed) for (const id of participants(r)) teamRecords.get(id).push(r);

  const aliases = new Map();
  for (const [id, c] of Object.entries(clubs)) {
    const names = [
      id, c.cn, c.en,
      ...(c.aliases || []),
      ...teamRecords.get(id).filter(r => !r.teams).flatMap(r => [r.entry, r.cn]).filter(Boolean)
    ];
    for (const n of names) aliases.set(norm(n), id);
  }

  const sizeKeywords = {
    Small: ['s', 'small', '小型', '小型组', '小尺寸', '小尺寸组'],
    Middle: ['m', 'middle', '中型', '中型组', '中尺寸', '中尺寸组'],
    Large: ['l', 'large', '大型', '大型组', '大尺寸', '大尺寸组'],
    KidSize: ['kidsize'],
    AdultSize: ['adultsize']
  };
  const sizeTerms = new Map(Object.entries(sizeKeywords).flatMap(([size, terms]) => terms.map(term => [term, size])));

  const level = x => Object.hasOwn(stages, x) ? divisions()[stages[x]]
    : x === 'Open Research Challenge' ? t('开放研究挑战赛', x)
    : x === 'Major · Middle' ? t('大学组 · 中型组', x)
    : x === 'U19 · Middle' ? t('U19 · 中型组', x)
    : x;
  const entryLevel = r => level(r.division) + (r.configuration ? ' · ' + configurationLabel(r.configuration) : '');
  function ordinal(n) { const m = n % 100; return n + ((m >= 11 && m <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th'); }
  const rank = x => x === 'Best TDP' ? t('最佳技术文档奖', 'Best Team Description Paper')
    : ({ 1: t('冠军', '1st'), 2: t('亚军', '2nd'), 3: t('季军', '3rd') })[Number(x)]
      || (/^\d+(–\d+)?$/.test(x) ? t('第 ' + x + ' 名', x.includes('–') ? x : ordinal(x)) : x);
  const entryName = r => isEn() ? r.entry : r.cn || r.entry;

  function resultCell(r) {
    const place = r.result ? rank(r.result) : isArchive(r.event) ? t('参赛', 'Participated') : '—';
    if (r.record) {
      const [w, d, l] = r.record;
      const finish = ({ 'Quarter-finals': t('八强', 'Quarter-finals'), 'Round of 16': t('十六强', 'Round of 16'), 'Group stage': t('未进四强', 'Group stage') })[r.result] || place;
      return '<strong>' + esc(finish) + '</strong><small>' + esc(t(...r.pool)) + '</small><small>' +
        t(w + ' 胜 ' + d + ' 平 ' + l + ' 负', w + ' W · ' + d + ' D · ' + l + ' L') + '</small>';
    }
    let text = place;
    const notes = [];
    if (r.swiss) {
      const swissRank = t('瑞士轮第 ' + r.swiss + ' 名', 'Swiss rank ' + r.swiss);
      if (Number(r.swiss) > 4) text = swissRank;
      else notes.push(swissRank);
    }
    if (r.groupRank) notes.push(t('小组第 ' + r.groupRank + ' 名', ordinal(r.groupRank) + ' in group'));
    if (r.points != null) notes.push(t(r.points + ' 分', r.points + ' pts'));
    if (r.inferred) notes.push(t('推定', 'Inferred'));
    if (r.award === 'Second Prize') notes.push(t('二等奖', 'Second prize'));
    return '<strong>' + esc(text) + '</strong>' + (notes.length ? '<small>' + notes.join(' · ') + '</small>' : '');
  }

  const order = id => isCurrentSeason(id) ? currentEventIds.indexOf(id) : -1 - archiveIds.indexOf(id);
  const qs = (x, vals) => vals.map(([v, n]) => '<option value="' + esc(v) + '"' + (v === x ? ' selected' : '') + '>' + esc(n) + '</option>').join('');

  function pageKey(labels) {
    const [top, slug] = routePieces();
    if (top === 'team' || (top === 'teams' && slug)) {
      const id = aliases.get(norm(slug || ''));
      if (!id) { history.replaceState(null, '', '#teams'); return 'teams'; }
      if (route() !== 'team/' + id) history.replaceState(null, '', '#team/' + id);
      labels.team = esc(trName(id));
      return 'team';
    }
    if (top === 'results') return top;
    if (top === 'china' && isChinaArchive('china-' + slug)) return top;
    return Object.hasOwn(labels, route()) ? route() : 'home';
  }

  const externalDirectory = () => '<p class="international">' + ext(links.directory, t('国外队伍请查看国际联赛队伍名录', 'International teams are listed in the HSL directory')) + '</p>';

  function divisionOptions(event) {
    const entries = seed.filter(r => r.event === event);
    const divs = [...new Set(entries.map(r => r.division))];
    if (divs.some(d => d !== eventSize(d)) && !divs.includes('Middle')) divs.unshift('Middle');
    const groups = divs.map(d => [d, level(d)]);
    const configOptions = entries.some(r => r.configuration)
      ? '<optgroup label="' + t('赛制', 'Configurations') + '">' +
        qs('', Object.keys(configurations).map(key => [key, configurationLabel(key)])) + '</optgroup>'
      : '';
    return qs('', [['', t('全部组别', 'All divisions')], ...groups]) + configOptions;
  }

  function yearPickerMarkup() {
    const checkboxes = availableYears.map(y =>
      '<label><input type="checkbox" data-year="' + y + '"' + (selectedYears.has(y) ? ' checked' : '') + '><span>' + y + '</span></label>'
    ).join('');
    return '<div class="year-filter"><span class="filter-label" id="years-label">' + t('参赛年份', 'Years') + '</span>' +
      '<details id="years-picker" class="years-picker">' +
      '<summary id="years-summary" aria-labelledby="years-label years-summary">' + esc(formatYearLabel()) + '</summary>' +
      '<div class="years-menu" role="group" aria-labelledby="years-label">' + checkboxes +
      '<button type="button" class="bare years-all">' + t('全部年份', 'All years') + '</button></div></details></div>';
  }

  function eventOptionsForYears(years, selectedEvent = '') {
    const list = eventIds.filter(ev => !years.size || years.has(events[ev].season));
    return qs(selectedEvent, [['', t('全部赛事', 'All events')], ...list.map(ev => [ev, eventName(ev)])]);
  }

  function findControls(mode) {
    const teams = mode === 'teams';
    const eventOpts = teams
      ? [['', t('全部赛事', 'All events')], ...eventIds.filter(ev => !selectedYears.size || selectedYears.has(events[ev].season)).map(ev => [ev, eventName(ev)])]
      : eventIds.map(ev => [ev, eventName(ev)]);
    const event = teams ? '' : mode === 'china' ? chinaEvent() : routePieces()[1] || 'china';
    const label = teams ? t('关键词', 'Search') : t('队伍或学校', 'Team or institution');
    const placeholder = teams
      ? t('队名、曾用名、学校、赛事或组别', 'Team, alias, school, event or division')
      : t('搜索队名、曾用名或学校', 'Search names, aliases or institutions');
    return '<div class="filters teamfilter"><label class="find">' + label + '<input id="query" type="search" placeholder="' + placeholder + '" autocomplete="off"></label>' +
      (teams ? yearPickerMarkup() : '') +
      (mode === 'china' ? '' : '<label>' + t('赛事', 'Event') + '<select id="region">' + qs(event, eventOpts) + '</select></label>') +
      '<label>' + t('组别', 'Division') + '<select id="division">' + (teams ? '' : divisionOptions(event)) + '</select></label></div>' +
      '<div class="table-meta"><div id="total" aria-live="polite"></div><button class="bare" id="clear" hidden>' + t('清除筛选', 'Clear filters') + '</button></div><div id="listing"></div>';
  }

  function teamsPanel() {
    const intro = '<div class="directory-intro"><span id="division-note"></span>' + link('results', t('查询各项赛事成绩', 'Browse results')) + '</div>';
    return '<div class="directory" data-scope="teams">' + intro + findControls('teams') + externalDirectory() + '</div>';
  }

  function chinaPanel() {
    const ev = chinaEvent();
    const years = ['china', ...chinaArchiveIds].map(id => {
      const year = events[id].season;
      const suffix = id === 'china' ? '' : '/' + year;
      return '<a href="#china' + suffix + '"' + (id === ev ? ' aria-current="page"' : '') + '>' + year + '</a>';
    }).join('');
    const nav = '<nav class="china-years" aria-label="' + t('中国赛年份', 'China Open year') + '">' + years + '</nav>';
    return '<div class="directory" data-scope="china">' + nav + h(eventName(ev)) + findControls('china') + '</div>';
  }

  function results() {
    return '<div class="directory" data-scope="results">' + p(t('点击队名查看参赛记录及逐场比分。', 'Open a team to view its history and match scores.')) + findControls('results') + '</div>';
  }

  const school = id => esc(isEn() ? clubs[id].uni : clubs[id].school);
  const eventSize = d => d === 'Major · Middle' || d === 'U19 · Middle' ? 'Middle' : d;
  const matchesDivision = (r, filter) => !filter || r.division === filter || eventSize(r.division) === filter || r.configuration === filter;

  // History never changes roster membership or the default division badges.
  const currentSeasonRecords = new Map();
  for (const [id, records] of teamRecords) {
    const current = records.filter(r => isCurrentSeason(r.event));
    if (current.length) currentSeasonRecords.set(id, current);
  }
  const allClubIds = Object.keys(clubs).sort((a, b) =>
    clubs[a].en.localeCompare(clubs[b].en, 'en', { sensitivity: 'base', ignorePunctuation: true })
  );
  const teamIds = [...currentSeasonRecords.keys()].sort((a, b) =>
    clubs[a].en.localeCompare(clubs[b].en, 'en', { sensitivity: 'base', ignorePunctuation: true })
  );
  const teamSearch = new Map(allClubIds.map(id => [id, norm([
    id,
    clubs[id].cn, clubs[id].en, clubs[id].school, clubs[id].uni,
    ...(clubs[id].aliases || []),
    ...teamRecords.get(id).flatMap(r => [r.cn, r.entry]),
    ...Array.from(aliases).filter(([, team]) => team === id).map(([name]) => name)
  ].join('|'))]));

  // A name identifies a team. All other terms must match the same entry.
  function matchingTeams(query, event, years = selectedYears) {
    // Keep "RoboCup 2026" together so it doesn't also match "RoboCup China Open 2026".
    const words = query.trim().replace(/\brobocup\s+(\d{4})\b/ig, 'RoboCup$1').split(/\s+/).map(norm).filter(Boolean);
    const sizes = words.filter(w => sizeTerms.has(w)).map(w => sizeTerms.get(w));
    const terms = words.filter(w => !sizeTerms.has(w));
    // Resolve event words before looking up teams so an empty result keeps the event's menu.
    // A location in an event name (e.g. China Open) can also occur in a school name.
    const eventWords = terms.filter((w, i) => Object.values(eventSearch).some(text => text.includes(w)) &&
      (terms.includes('rcap') || terms[i + 1] === 'open' || !allClubIds.some(id => teamSearch.get(id).includes(w))));
    const explicitEvents = !!(event || eventWords.length);
    const matchedEvents = new Set(event ? [event] : eventWords.length ? eventIds.filter(ev => eventWords.every(w => eventSearch[ev].includes(w))) : []);
    // Year filter applies unless user explicitly targeted a specific event via dropdown or keyword.
    const yearSet = !explicitEvents && years && years.size ? new Set(years) : null;
    const teams = [];
    for (const id of allClubIds) {
      const keywords = terms.filter(w => eventWords.includes(w) || !teamSearch.get(id).includes(w));
      const scoped = !!(event || keywords.length || sizes.length);
      const records = teamRecords.get(id);
      const entries = records.filter(r => {
        if (yearSet && !yearSet.has(events[r.event].season)) return false;
        if (event && event !== r.event) return false;
        if (!scoped) return true;
        const tags = eventSearch[r.event] + '|' + norm(r.division) + (r.configuration
          ? '|' + norm(r.configuration) + '|' + configurations[r.configuration] + '|' + configurations[r.configuration].replace('v', '对')
          : '');
        return keywords.every(w => tags.includes(w)) && sizes.every(d => d === eventSize(r.division));
      });
      if (scoped && !event && !eventWords.length) for (const r of entries) matchedEvents.add(r.event);
      if (entries.length) teams.push({ id, entries, scoped, explicitEvents });
    }
    return { teams, events: matchedEvents, explicitEvents, yearSet };
  }

  const directorySizes = entries => {
    const sizes = new Set(entries.map(r => eventSize(r.division)));
    return Object.keys(sizeKeywords).filter(d => sizes.has(d));
  };

  function hasModernSeason(yearSet) {
    const years = yearSet ? [...yearSet] : availableYears;
    return years.some(y => y >= 2026);
  }

  function filterBadgeSizes(sizes, explicitEvents, yearSet) {
    if (explicitEvents) return sizes;
    return hasModernSeason(yearSet) ? sizes.filter(d => Object.hasOwn(stages, d)) : sizes;
  }

  function directoryDivisions(matchedEvents, explicitEvents = false, yearSet = null) {
    // Use whole events (or selected year scope) for the menu, even if the query found only one team.
    const rows = seed.filter(r => {
      if (!participants(r).length) return false;
      if (matchedEvents.size) return matchedEvents.has(r.event);
      if (yearSet) return yearSet.has(events[r.event].season);
      return true;
    });
    if (rows.length && rows.every(r => r.configuration)) {
      return Object.keys(configurations).filter(key => rows.some(r => r.configuration === key)).map(key => [key, configurationLabel(key)]);
    }
    const sizes = filterBadgeSizes(directorySizes(rows), explicitEvents, yearSet);
    return sizes.map(d => [d, Object.hasOwn(stages, d) ? d[0] + ' · ' + level(d) : d]);
  }

  function teamSummary({ id, entries, explicitEvents = false }, yearSet = null) {
    const club = clubs[id];
    const name = clubLink(id, club.en) + (!isEn() && club.cn !== club.en ? '<small>' + esc(club.cn) + '</small>' : '');
    const badgeList = filterBadgeSizes(directorySizes(entries), explicitEvents, yearSet);
    const badges = badgeList.map(d =>
      Object.hasOwn(stages, d) ? '<abbr title="' + level(d) + '">' + d[0] + '</abbr>' : '<span>' + d + '</span>'
    ).join('');
    const eventLabels = eventIds.map(ev => {
      const rows = entries.filter(r => r.event === ev);
      if (!rows.length) return '';
      const played = Object.keys(configurations).filter(key => rows.some(r => r.configuration === key));
      const suffix = played.length ? ' (' + played.join(' / ') + ')' : '';
      return '<span title="' + esc(eventName(ev)) + '">' + esc(eventShort(ev) + suffix) + '</span>';
    }).filter(Boolean).join(' · ');
    return [name, school(id), '<div class="team-sizes">' + (badges || '—') + '</div>', '<div class="team-events">' + eventLabels + '</div>'];
  }

  function showDirectory({ teams, events: matchedEvents, explicitEvents, yearSet }, division) {
    const yearNote = yearSet
      ? formatYearLabel(yearSet)
      : t('全部年份', 'all years');
    $('#division-note').textContent = explicitEvents || division
      ? t('按英文队名 A–Z 排列 · 组别以当届赛事为准', 'Teams A–Z · Divisions reflect each event’s rules')
      : t('按英文队名 A–Z 排列 · 统计范围：' + yearNote + (hasModernSeason(yearSet) ? '（组别显示 S / M / L）' : ''),
          'Teams A–Z · Years: ' + yearNote + (hasModernSeason(yearSet) ? ' (showing S / M / L divisions)' : ''));
    const rows = [];
    for (const match of teams) {
      const entries = division ? match.entries.filter(r => matchesDivision(r, division)) : match.entries;
      if (entries.length) rows.push(teamSummary({ id: match.id, entries, explicitEvents: explicitEvents || !!division }, yearSet));
    }
    $('#total').textContent = t(rows.length + ' 支队伍', rows.length + (rows.length === 1 ? ' team' : ' teams'));
    const head = [t('队伍', 'Team'), t('学校', 'Institution'), t('参赛组别', 'Divisions'), t('参加过的赛事', 'Events')];
    $('#listing').innerHTML = rows.length
      ? tabular(head, rows)
      : p(t('没有匹配的队伍，请更换关键词或清除筛选。', 'No matching teams. Try another keyword or clear the filters.'));
  }

  function sourceFor(event, division) {
    const ev = events[event];
    if (!ev) return '';
    if (ev.divisionSources) {
      const sizes = division ? [division] : Object.keys(ev.divisionSources);
      return sizes.map(size => ext(esc(ev.divisionSources[size]), level(size) + t('对阵表', ' fixtures'))).join(' · ');
    }
    if (ev.reports?.length) {
      return ev.reports.map(([cn, en, url]) => ext(esc(url), esc(t(cn, en)))).join(' · ');
    }
    return '';
  }

  const placing = r => parseInt(r.result) || ({ 'Quarter-finals': 8, 'Round of 16': 16 })[r.result] || 999;
  function byRank(a, b) { return placing(a) - placing(b); }
  // Match the division or configuration before the team. Some teams enter twice.
  const fixtureGroup = r => r.configuration || r.division;

  function archiveGames(ev, group, rows) {
    const entries = new Set(rows.filter(r => fixtureGroup(r) === group).map(r => r.entry));
    const games = events[ev]?.games?.[group] || [];
    return games.filter(([, a, , b]) => entries.has(a) || entries.has(b));
  }

  const matchCount = n => t(n + ' 场', n + (n === 1 ? ' match' : ' matches'));
  const matchStage = (stage, score) => roundName(stage) + (score.includes('*') ? t(' · 扩展点球', ' · Extended penalties') : '');
  const oriented = (score, reverse) => reverse ? score.split(':').reverse().join(':') : score;

  function stageLabel([stage, , score, , , regular, extra], reverse = false) {
    const label = esc(matchStage(stage, score));
    if (!extra) return label;
    return label + '<small class="extra-time">' + t('常规 ', 'FT ') + esc(oriented(regular, reverse)) +
      ' · ' + t('加时 ', 'ET ') + esc(oriented(extra, reverse)) + '</small>';
  }

  function matchDetails(ev, rows) {
    const info = events[ev];
    const year = info?.season || currentSeason;
    const matches = [...new Set(rows.map(fixtureGroup))].map(group => {
      const games = archiveGames(ev, group, rows);
      if (!games.length) return '';
      const label = Object.hasOwn(configurations, group) ? configurationLabel(group) : level(group);
      const heading = t('逐场比分', 'Match scores') + (isChinaArchive(ev) ? '' : ' · ' + label + ' · ' + matchCount(games.length));
      return '<h3 class="score-heading">' + esc(heading) + '</h3><ul class="archive-games">' + games.map(game => {
        const [, a, score, b, time] = game;
        return '<li><span>' + stageLabel(game) + '</span><span>' + esc(a) + '</span><b>' + esc(score) + '</b><span>' + esc(b) + '</span>' +
          (time ? '<time datetime="' + year + '-' + esc(time.replace('/', '-').replace(' ', 'T')) + '">' + esc(time) + '</time>' : '') + '</li>';
      }).join('') + '</ul>';
    }).join('');
    let note = info?.note
      ? esc(t(...info.note))
      : t('仅列中国队参加的正赛，时间为举办地当地时间。', 'Matches involving Chinese teams only. All times are local to the venue.');
    if (isChinaArchive(ev)) {
      note = rows.some(r => r.inferred)
        ? t('第三、第四名根据两校赛报中的淘汰赛结果推定。', 'Third and fourth places are inferred from the knockout results in the university reports.')
        : t('本页仅收录部分参赛记录和比分。', 'This page lists selected entries and match scores.');
    }
    const division = rows.every(r => r.division === rows[0].division) ? rows[0].division : undefined;
    return '<p class="hint">' + note + '</p>' + matches +
      '<p class="hint">' + t('赛事资料', 'Sources') + ' · ' + sourceFor(ev, division) + '</p>';
  }

  function isDefaultYears() {
    return selectedYears.size === 1 && selectedYears.has(latestYear);
  }

  function syncYearPickerDom() {
    const summary = $('#years-summary');
    if (summary) summary.textContent = formatYearLabel();
    const picker = $('#years-picker');
    if (picker?.querySelectorAll) {
      for (const box of picker.querySelectorAll('input[data-year]')) {
        box.checked = selectedYears.has(Number(box.dataset.year));
      }
    }
  }

  function clearFilters() {
    if (!$('#query')) return;
    $('#query').value = '';
    $('#division').value = '';
    if ($('.directory')?.dataset.scope === 'teams') {
      selectedYears = new Set([latestYear]);
      syncYearPickerDom();
      if ($('#region')) {
        $('#region').innerHTML = eventOptionsForYears(selectedYears, '');
        $('#region').value = '';
      }
    }
    filterTeams();
  }

  function filterTeams(selected = $('#division').value) {
    const mode = $('.directory').dataset.scope, raw = $('#query').value;
    let ev = mode === 'china' ? chinaEvent() : $('#region').value;
    let matches;
    if (mode === 'teams') {
      const regionEl = $('#region');
      if (regionEl) {
        const expectedEvents = eventOptionsForYears(selectedYears, ev);
        if (regionEl.innerHTML !== expectedEvents) regionEl.innerHTML = expectedEvents;
        const stillValid = !ev || !selectedYears.size || selectedYears.has(events[ev]?.season);
        if (!stillValid) {
          ev = '';
          regionEl.value = '';
        }
      }
      matches = matchingTeams(raw, ev, selectedYears);
      const filter = $('#division'), choices = directoryDivisions(matches.events, matches.explicitEvents, matches.yearSet);
      const options = qs(null, [['', t('全部组别', 'All divisions')], ...choices]);
      if (filter.innerHTML !== options) filter.innerHTML = options;
      filter.value = choices.length > 1 && choices.some(([id]) => id === selected) ? selected : '';
    }
    const div = $('#division').value;
    $('#clear').hidden = !raw && !div && !(mode === 'teams' && (ev || !isDefaultYears()));
    if (mode === 'teams') return showDirectory(matches, div);
    if (mode === 'results' && route() !== 'results/' + encodeURIComponent(ev) && (!routePieces()[1] || eventIds.includes(routePieces()[1]))) {
      history.replaceState(null, '', '#results/' + encodeURIComponent(ev));
    }
    const query = norm(raw);
    const rows = seed.filter(r => r.event === ev && matchesDivision(r, div) &&
      (r.guest ? norm([r.entry, ...r.guest].join('|')).includes(query) : participants(r).some(id => teamSearch.get(id).includes(query))));
    const count = new Set(rows.flatMap(r => r.guest ? [r.id] : participants(r))).size;
    const archived = isArchive(ev);
    $('#total').textContent = archived
      ? t('已收录 ' + count + ' 支队伍', count + (count === 1 ? ' team listed' : ' teams listed'))
      : mode === 'china'
        ? t(count + ' 支中国队伍 · ' + rows.length + ' 条中国赛参赛记录', count + ' Chinese team' + (count === 1 ? '' : 's') + ' · ' + rows.length + ' China Open ' + (rows.length === 1 ? 'entry' : 'entries'))
        : t(count + ' 支队伍，' + rows.length + ' 条成绩', count + ' team' + (count === 1 ? '' : 's') + ' · ' + rows.length + ' result' + (rows.length === 1 ? '' : 's'));
    let html = '';
    // Each configuration has its own standings within the same size division.
    const groups = [...new Set([...Object.keys(stages), ...rows.map(fixtureGroup)])];
    for (const d of groups) {
      const list = rows.filter(x => fixtureGroup(x) === d);
      if (!list.length) continue;
      if (mode === 'results' || archived) list.sort(byRank);
      const head = ev === 'china'
        ? t(['参赛队名', '学校', '线上赛排名', '分组', '比赛名次'], ['Entry', 'Institution', 'Online rank', 'Group', 'Place'])
        : t(['参赛队名', '学校', '成绩'], ['Entry', 'Institution', 'Result']);
      html += '<section class="roster-block"><h3>' + esc(entryLevel(list[0])) + '</h3>' + tabular(head, list.map(r => {
        if (r.guest) return [esc(r.entry), esc(t(...r.guest)), resultCell(r)];
        const extraNames = r.teams ? [] : [trName(r.team)];
        if (ev === 'china' && !isEn()) extraNames.push(r.entry);
        const extra = extraNames.filter(n => norm(n) !== norm(entryName(r))).map(esc).join(' · ');
        const name = r.teams
          ? esc(r.entry) + '<small>' + r.teams.map(id => clubLink(id)).join(' · ') + '</small>'
          : clubLink(r.team, entryName(r)) + (extra ? '<small>' + extra + '</small>' : '');
        return [name, participants(r).map(school).join(' · '), ...(ev === 'china' ? [esc(r.online), esc(r.code)] : []), resultCell(r)];
      })) + '</section>';
    }
    if (!rows.length) html = p(t('没有符合条件的记录。', 'No matching records.'));
    else if (archived || events[ev]?.games) html += matchDetails(ev, rows);
    else if (mode === 'results') {
      const note = events[ev]?.resultsNote ? t(...events[ev].resultsNote) : '';
      html += p(sourceFor(ev) + note);
    }
    if (mode === 'results' && ev === 'china') html += p(link('china', t('中国赛赛事信息', 'China Open information'))) + externalDirectory();
    $('#listing').innerHTML = html;
  }

  function roundName(v) {
    if (isEn()) return ({ Third: 'Third-place match', Fifth: 'Fifth-place match', Seventh: 'Seventh-place match' })[v] || v;
    if (v === '5th–8th semi-final') return '5–8 名排位赛半决赛';
    if (v === 'Fifth') return '第 5 名排位赛';
    if (v === 'Seventh') return '第 7 名排位赛';
    if (v.includes(' · ')) return v.split(' · ').map(roundName).join(' · ');
    if (/^Group [A-Z]$/.test(v)) return v.slice(-1) + ' 组';
    if (v === 'Round of 16') return '八分之一决赛';
    if (v.startsWith('Round robin')) return ({ 'Round robin': '循环赛', 'Round robin 1': '第一轮循环赛', 'Round robin 2': '第二轮循环赛' })[v] || v;
    if (v.startsWith('Round ')) return '第 ' + v.slice(6) + ' 轮';
    return ({ 'Group stage': '小组赛', 'Play-In': '附加赛', 'Quarter-Final': '四分之一决赛', 'Semi-Final': '半决赛', 'Third': '季军赛', 'Final': '决赛', 'Final (a.e.t.)': '决赛（加时）' })[v] || v;
  }

  function scores(r) {
    const games = r.games || archiveGames(r.event, fixtureGroup(r), [r]);
    if (!games?.length) return '';
    const note = isArchive(r.event) ? events[r.event]?.note : undefined;
    const list = games.map(game => {
      const [, a, score, b] = game, reversed = b === r.entry;
      return [stageLabel(game, reversed), esc(r.entry), '<b>' + esc(oriented(score, reversed)) + '</b>', esc(reversed ? a : b)];
    });
    return '<details class="fixtures"><summary>' + esc(eventName(r.event)) + ' · ' + esc(entryLevel(r)) + ' · ' + esc(r.entry) + ' <span>' + matchCount(games.length) + '</span></summary>' +
      tabular(t(['阶段', '本队', '比分', '对手'], ['Stage', 'Team', 'Score', 'Opponent']), list) +
      (note ? p(esc(t(...note))) : '') + p(sourceFor(r.event, r.division)) + '</details>';
  }

  function entrySource(r) {
    const ev = events[r.event];
    const url = r.evidence || ev?.divisionSources?.[r.division] || ev?.url;
    return url ? ext(esc(url), t('来源', 'Source')) : link('china', t('中国赛名单', 'China Open'));
  }

  function profileRows(id) {
    const rows = teamRecords.get(id).slice().sort((a, b) => order(b.event) - order(a.event));
    const games = rows.map(scores).join('');
    const records = rows.map(r => [
      link('results/' + r.event, esc(eventName(r.event))),
      esc(entryLevel(r)) + (r.code ? '<small>' + esc(r.code) + ' · ' + t('线上赛第 ' + r.online + ' 名', 'Online rank ' + r.online) + '</small>' : ''),
      esc(entryName(r)) + (r.teams ? '<small>' + t('联队成员', 'Joint team') + ' · ' + r.teams.map(member => clubLink(member)).join(' / ') + '</small>' : ''),
      resultCell(r),
      entrySource(r)
    ]);
    return h(t('参赛记录', 'Competition history')) +
      '<div class="history-table">' + tabular(t(['赛事', '组别', '参赛名', '成绩', '出处'], ['Event', 'Division', 'Entry', 'Result', 'Source']), records) + '</div>' +
      (games ? h(t('逐场比分', 'Match scores')) + games : '');
  }

  function profile() {
    const id = routePieces()[1], main = trName(id);
    const aka = Array.from(new Set(teamRecords.get(id).map(entryName))).filter(n => n !== main);
    return '<div class="team-info">' + (school(id) ? p(school(id)) : '') + (aka.length ? '<p class="also-names">' + t('参赛用名　', 'Also entered as ') + aka.map(esc).join(' · ') + '</p>' : '') + '</div>' +
      '<div id="team-records">' + profileRows(id) + '</div>' + p(link('teams', t('全部中国队伍', 'All Chinese teams')));
  }

  function formatLocation(venue, country) {
    return t(country[0] + venue[0], venue[1] + ', ' + country[1]);
  }

  function calendarData() {
    const upcomingRows = (upcoming || []).map(item => ({
      year: String(item.season),
      dates: t(...item.dates),
      name: t(...item.name),
      location: formatLocation(item.venue, item.country),
      route: item.calendarRoute,
      url: item.url,
      regional: !!item.regional
    }));
    const orderedIds = [...currentEventIds.slice().reverse(), ...archiveIds];
    const eventRows = orderedIds.map(id => {
      const ev = events[id];
      return {
        id,
        year: String(ev.season),
        dates: t(...ev.dates),
        name: eventShort(id),
        location: formatLocation(ev.venue, ev.country),
        route: ev.calendarRoute,
        url: ev.calendarUrl || ev.url,
        regional: !!ev.regional
      };
    });
    return [...upcomingRows, ...eventRows];
  }

  function worldHistoryIds() {
    return [...currentEventIds.filter(id => events[id].series === 'world').reverse(), ...worldArchiveIds];
  }

  HSL.teams = {
    stages, configurations, competitions, currentSeason, availableYears, latestYear,
    getSelectedYears, setSelectedYears, formatYearLabel, syncYearPickerDom,
    eventList, currentEventIds, archiveIds, chinaArchiveIds, worldArchiveIds,
    isCurrentSeason, isArchive, isChinaArchive, isWorldArchive,
    eventName, eventShort, chinaEvent, participants, teamIds, currentSeasonRecords,
    matchingTeams, teamSummary, divisionOptions, sourceFor, byRank, archiveGames,
    pageKey, teamsPanel, chinaPanel, results, filterTeams, clearFilters, profile,
    calendarData, worldHistoryIds
  };
})();
