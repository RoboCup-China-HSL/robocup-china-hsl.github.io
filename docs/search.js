'use strict';
(() => {
  const { divisionChangeYear } = HSL.roster;
  const { events, clubs, rows: seed } = HSL.catalog;
  const { t, norm } = HSL.core;
  const {
    eventIds, competitions, isArchive, allClubIds, teamRecords, participants,
    stages, configurations, configurationLabel, availableYears, latestYear, eventSize, level, matchesDivision
  } = HSL.model;
  let selectedYears = new Set([latestYear]);
  const getSelectedYears = () => [...selectedYears].sort((a, b) => b - a);
  const setSelectedYears = years => {
    selectedYears = new Set((years || []).map(Number).filter(y => availableYears.includes(y)));
  };
  const formatYearLabel = (years = selectedYears) => {
    if (!years.size || years.size === availableYears.length) return t('全部年份', 'All years');
    const asc = [...years].sort((a, b) => a - b);
    const contiguous = asc.length > 1 && asc.every((y, i) => i === 0 || y === asc[i - 1] + 1);
    return contiguous ? asc[0] + '–' + asc[asc.length - 1] : asc.join(', ');
  };
  const eventSearch = Object.fromEntries(eventIds.map(id => {
    const ev = events[id];
    const labels = competitions[id];
    const keywords = [id, ev.legacyId || '', ...labels, ...(ev.searchAliases || [])];
    if (ev.series === 'rcap') keywords.push('亚太', 'Asia Pacific', ev.rcapSuffix ? ev.venue[0] + ev.rcapSuffix[0] : '邀请赛');
    if (ev.series === 'world') {
      keywords.push(ev.season + ' World Cup', ev.season + ' World Championship');
      if (isArchive(id) && ev.country) keywords.push(...ev.country);
    }
    return [id, norm(keywords.join('|'))];
  }));

  const sizeKeywords = {
    Small: ['s', 'small', '小型', '小型组', '小尺寸', '小尺寸组'],
    Middle: ['m', 'middle', '中型', '中型组', '中尺寸', '中尺寸组'],
    Large: ['l', 'large', '大型', '大型组', '大尺寸', '大尺寸组'],
    KidSize: ['kidsize'],
    AdultSize: ['adultsize']
  };
  const sizeTerms = new Map(Object.entries(sizeKeywords).flatMap(([size, terms]) => terms.map(term => [term, size])));
  const teamSearch = new Map(allClubIds.map(id => [id, norm([
    id,
    clubs[id].cn, clubs[id].en, clubs[id].school, clubs[id].uni,
    ...(clubs[id].aliases || []),
    ...teamRecords.get(id).flatMap(r => [r.cn, r.entry])
  ].join('|'))]));
  // A typed year temporarily overrides the picker. Clearing the query restores its manual selection.
  function queryYear(raw) {
    const year = Number(raw.match(/(?<!\d)20\d{2}(?!\d)/)?.[0]);
    return availableYears.includes(year) ? year : undefined;
  }
  function effectiveYears(raw, years = selectedYears) {
    const year = queryYear(raw);
    return year ? new Set([year]) : years;
  }
  function withoutYear(raw) {
    return raw.replace(/\bRoboCup\s*20\d{2}\b(?:\s*年)?/ig, 'World Cup')
      .replace(/(?<!\d)20\d{2}(?!\d)(?:\s*年)?/g, ' ').trim();
  }
  function searchWords(raw) {
    return raw.trim()
      .replace(/\bworld\s+(?:cup|championship)\b/gi, '世界杯')
      .replace(/\brobocup\s*(20\d{2})\b/ig, '世界杯 $1')
      .replace(/(?<!\d)(20\d{2})(?!\d)(?:\s*年)?/g, ' $1 ')
      .split(/\s+/).map(norm).filter(Boolean);
  }

  function matchingTeams(query, event, years = selectedYears) {
    const words = searchWords(query);
    const sizes = words.filter(w => sizeTerms.has(w)).map(w => sizeTerms.get(w));
    const terms = words.filter(w => !sizeTerms.has(w));
    // Resolve event words before looking up teams so an empty result keeps the event's menu.
    // A location in an event name (e.g. China Open) can also occur in a school name.
    const eventWords = terms.filter((w, i) => Object.values(eventSearch).some(text => text.includes(w)) &&
      (terms.includes('rcap') || terms[i + 1] === 'open' || !allClubIds.some(id => teamSearch.get(id).includes(w))));
    const chosen = effectiveYears(query, years);
    const yearSet = chosen.size ? new Set(chosen) : null;
    const inScope = id => (!yearSet || yearSet.has(events[id].season)) && (!event || event === id);
    const matchedEvents = new Set(event || eventWords.length
      ? eventIds.filter(id => inScope(id) && eventWords.every(w => eventSearch[id].includes(w))) : []);
    // A series spanning multiple years uses the overview badges. A single event uses its own rules.
    const explicitEvents = !!(event || sizes.length || (eventWords.length && matchedEvents.size <= 1));
    const teams = [];
    for (const id of allClubIds) {
      const keywords = terms.filter(w => eventWords.includes(w) || !teamSearch.get(id).includes(w));
      const scoped = !!(event || keywords.length || sizes.length);
      const records = teamRecords.get(id);
      const entries = records.filter(r => {
        if (!inScope(r.event)) return false;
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
    return years.some(y => y >= divisionChangeYear);
  }

  function filterBadgeSizes(sizes, explicitEvents, yearSet) {
    if (explicitEvents) return sizes;
    return hasModernSeason(yearSet) ? sizes.filter(d => Object.hasOwn(stages, d)) : sizes;
  }

  function directoryDivisions(matchedEvents, explicitEvents = false, yearSet = null) {
    // Use whole events (or selected year scope) for the menu, even if the query found only one team.
    const rows = seed.filter(r => {
      if (!participants(r).length) return false;
      if (explicitEvents || matchedEvents.size) return matchedEvents.has(r.event);
      if (yearSet) return yearSet.has(events[r.event].season);
      return true;
    });
    if (rows.length && rows.every(r => r.configuration)) {
      return Object.keys(configurations).filter(key => rows.some(r => r.configuration === key)).map(key => [key, configurationLabel(key)]);
    }
    const sizes = filterBadgeSizes(directorySizes(rows), explicitEvents, yearSet);
    return sizes.map(d => [d, Object.hasOwn(stages, d) ? d[0] + ' · ' + level(d) : d]);
  }
  function matchingEntries(event, division, raw) {
    const query = norm(raw);
    const rows = seed.filter(r => r.event === event);
    const exact = r => norm(r.entry) === query || (r.cn && norm(r.cn) === query);
    // Resolve the entry first, even when a division filter subsequently excludes it.
    const byEntry = query && rows.some(exact);
    return rows.filter(r => matchesDivision(r, division) && (!query || (byEntry ? exact(r)
      : r.guest ? norm([r.entry, ...r.guest].join('|')).includes(query)
        : participants(r).some(id => teamSearch.get(id).includes(query)))));
  }

  HSL.search = {
    getSelectedYears, setSelectedYears, formatYearLabel, queryYear, effectiveYears, withoutYear,
    matchingTeams, matchingEntries, directorySizes, hasModernSeason, filterBadgeSizes, directoryDivisions
  };
})();
