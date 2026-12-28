'use strict';
(() => {
  const { worldInfo } = HSL.roster;
  const { events, clubs, rows: seed, upcoming, isRegional } = HSL.catalog;
  const { $, t, esc, link, isEn, h, p, tabular } = HSL.core;
  const {
    eventIds, eventName, eventShort, availableYears, latestYear, chinaIds, chinaRoute,
    stages, configurations, configurationLabel, clubLink, school, level, eventSize,
    matchesDivision, newestFirst, resolveEvent
  } = HSL.model;
  const {
    getSelectedYears, setSelectedYears, formatYearLabel, effectiveYears, withoutYear, matchingTeams,
    directorySizes, hasModernSeason, filterBadgeSizes, directoryDivisions
  } = HSL.search;
  const { chinaEvent, resultsEvent, saveFilters } = HSL.router;
  const { showResults, externalDirectory } = HSL.results;
  const qs = (x, vals) => vals.map(([v, n]) => '<option value="' + esc(v) + '"' + (v === x ? ' selected' : '') + '>' + esc(n) + '</option>').join('');
  function divisionOptions(event) {
    const entries = seed.filter(r => r.event === event);
    const divs = [...new Set(entries.map(r => r.division))];
    if (divs.some(d => d !== eventSize(d)) && !divs.includes('Middle')) divs.unshift('Middle');
    const groups = divs.map(d => [d, level(d)]);
    const configOptions = entries.some(r => r.configuration)
      ? '<optgroup label="' + t('赛制', 'Configurations') + '">' +
        qs('', Object.keys(configurations).filter(key => entries.some(r => r.configuration === key)).map(key => [key, configurationLabel(key)])) + '</optgroup>'
      : '';
    return qs('', [['', t('全部组别', 'All divisions')], ...groups]) + configOptions;
  }

  function yearPickerMarkup(selectedYears) {
    const checkboxes = availableYears.map(y =>
      '<label><input type="checkbox" data-year="' + y + '"' + (selectedYears.has(y) ? ' checked' : '') + '><span>' + y + '</span></label>'
    ).join('');
    return '<div class="year-filter"><span class="filter-label" id="years-label">' + t('参赛年份', 'Years') + '</span>' +
      '<details id="years-picker" class="years-picker">' +
      '<summary id="years-summary" aria-labelledby="years-label years-summary">' + esc(formatYearLabel(selectedYears)) + '</summary>' +
      '<div class="years-menu" role="group" aria-labelledby="years-label">' + checkboxes +
      '<button type="button" class="bare years-all">' + t('全部年份', 'All years') + '</button></div></details></div>';
  }

  function eventOptionsForYears(years, selectedEvent = '') {
    const list = eventIds.filter(ev => !years.size || years.has(events[ev].season));
    return qs(selectedEvent, [['', t('全部赛事', 'All events')], ...list.map(ev => [ev, eventName(ev)])]);
  }

  function findControls(mode) {
    const teams = mode === 'teams';
    const selectedYears = effectiveYears('');
    const event = teams ? '' : mode === 'china' ? chinaEvent() : resultsEvent();
    const options = teams ? eventOptionsForYears(selectedYears) : qs(event, eventIds.map(id => [id, eventName(id)]));
    const label = teams ? t('关键词', 'Search') : t('队伍或学校', 'Team or institution');
    const placeholder = teams
      ? t('队名、曾用名、学校、赛事或组别', 'Team, alias, school, event or division')
      : t('搜索队名、曾用名或学校', 'Search names, aliases or institutions');
    return '<div class="filters teamfilter"><label class="find">' + label + '<input id="query" type="search" placeholder="' + placeholder + '" autocomplete="off"></label>' +
      (teams ? yearPickerMarkup(selectedYears) : '') +
      (mode === 'china' ? '' : '<label>' + t('赛事', 'Event') + '<select id="region">' + options + '</select></label>') +
      '<label>' + t('组别', 'Division') + '<select id="division">' + (teams ? '' : divisionOptions(event)) + '</select></label></div>' +
      '<div class="table-meta"><div id="total" aria-live="polite"></div><button class="bare" id="clear" hidden>' + t('清除筛选', 'Clear filters') + '</button></div><div id="listing"></div>';
  }

  function teamsPanel() {
    const intro = '<div class="directory-intro"><span id="division-note"></span>' + link('results', t('查询各项赛事成绩', 'Browse results')) + '</div>';
    return '<div class="directory" data-scope="teams">' + intro + findControls('teams') + externalDirectory() + '</div>';
  }

  function chinaPanel() {
    const ev = chinaEvent();
    const years = chinaIds.map(id =>
      '<a href="#' + chinaRoute(id) + '"' + (id === ev ? ' aria-current="page"' : '') + '>' + events[id].season + '</a>'
    ).join('');
    const nav = '<nav class="china-years" aria-label="' + t('中国赛年份', 'China Open year') + '">' + years + '</nav>';
    return '<div class="directory" data-scope="china">' + nav + h(eventName(ev)) + findControls('china') + '</div>';
  }

  function results() {
    return '<div class="directory" data-scope="results">' + p(t('点击队名查看参赛记录及逐场比分。', 'Open a team to view its history and match scores.')) + findControls('results') + '</div>';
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

  function syncYearPickerDom(selectedYears) {
    const summary = $('#years-summary');
    if (summary) summary.textContent = formatYearLabel(selectedYears);
    const picker = $('#years-picker');
    if (picker?.querySelectorAll) {
      for (const box of picker.querySelectorAll('input[data-year]')) {
        box.checked = selectedYears.has(Number(box.dataset.year));
      }
    }
  }
  function changeYears(years) {
    const input = $('#query');
    input.value = withoutYear(input.value);
    setSelectedYears(years);
    filterTeams();
  }

  function clearFilters() {
    if (!$('#query')) return;
    $('#query').value = '';
    $('#division').value = '';
    if ($('.directory').dataset.scope === 'teams') {
      setSelectedYears([latestYear]);
      $('#region').value = '';
    }
    filterTeams();
  }

  function filterTeams(selected = $('#division').value, restoredEvent) {
    const mode = $('.directory').dataset.scope, raw = $('#query').value;
    const region = $('#region');
    let ev = mode === 'china' ? chinaEvent() : resolveEvent(restoredEvent ?? region.value) || '';
    let matches;
    if (mode === 'teams') {
      const years = effectiveYears(raw);
      syncYearPickerDom(years);
      if (ev && years.size && !years.has(events[ev].season)) ev = '';
      const menu = eventOptionsForYears(years);
      if (region.innerHTML !== menu) region.innerHTML = menu;
      region.value = ev;
      matches = matchingTeams(raw, ev);
      const filter = $('#division'), choices = directoryDivisions(matches.events, matches.explicitEvents, matches.yearSet);
      const options = qs(null, [['', t('全部组别', 'All divisions')], ...choices]);
      if (filter.innerHTML !== options) filter.innerHTML = options;
      filter.value = choices.length > 1 && choices.some(([id]) => id === selected) ? selected : '';
    }
    const div = $('#division').value;
    const years = mode === 'teams' ? getSelectedYears() : null;
    const custom = years && (years.length !== 1 || years[0] !== latestYear);
    $('#clear').hidden = !raw && !div && !(mode === 'teams' && (ev || custom));
    saveFilters(mode, { query: raw, division: div, event: ev, years });
    if (mode === 'teams') showDirectory(matches, div);
    else showResults(mode, ev, div, raw);
  }

  function formatLocation(venue, country) {
    return t(country[0] + venue[0], venue[1] + ', ' + country[1]);
  }

  function calendarData() {
    const scheduled = [...upcoming];
    if (!newestFirst.some(id => events[id].series === 'world' && events[id].season === worldInfo.season)) {
      scheduled.push({ ...worldInfo, name: [worldInfo.season + ' 世界杯', 'RoboCup ' + worldInfo.season] });
    }
    const upcomingRows = scheduled.map(item => ({
      year: String(item.season),
      dates: t(...item.dates),
      name: t(...item.name),
      location: formatLocation(item.venue, item.country),
      route: item.calendarRoute,
      url: item.url,
      regional: isRegional(item)
    }));

    const eventRows = newestFirst.map(id => {
      const ev = events[id];
      return {
        id,
        year: String(ev.season),
        dates: t(...ev.dates),
        name: eventShort(id),
        location: formatLocation(ev.venue, ev.country),
        route: ev.series === 'china' ? chinaRoute(id) : ev.calendarRoute,
        url: ev.calendarUrl || ev.url,
        regional: isRegional(ev)
      };
    });
    return [...upcomingRows, ...eventRows];
  }

  function worldHistoryIds() {
    return newestFirst.filter(id => events[id].series === 'world');
  }

  HSL.teams = {
    teamSummary, divisionOptions, teamsPanel, chinaPanel, results, filterTeams, clearFilters,
    changeYears, calendarData, worldHistoryIds
  };
})();
