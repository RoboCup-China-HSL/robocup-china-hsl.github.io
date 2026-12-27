'use strict';
(() => {
  const { currentSeason, events, clubs, rows: seed } = HSL.roster;
  const { isEn, t, esc, norm, link, divisions } = HSL.core;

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
      const cn = season + ' RCAP ' + venue[0] + cnSuffix;
      const english = 'RCAP ' + venue[1] + enSuffix + ' ' + season;
      return [cn, english, cn, english];
    }
    const [cnName, enName] = seriesNames[series];
    const cn = season + ' ' + cnName;
    const english = enName + ' ' + season;
    return [cn + ' · ' + venue[0], english + ' · ' + venue[1], cn, english];
  }

  const eventIds = Object.keys(events);
  const availableYears = [...new Set(eventIds.map(id => events[id].season))].sort((a, b) => b - a);
  const latestYear = availableYears[0] ?? currentSeason;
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

  // Routes and ordering depend on calendar dates, never on object insertion order.
  const newestFirst = [...eventIds].sort((a, b) => events[b].start.localeCompare(events[a].start));
  const chinaIds = newestFirst.filter(id => events[id].series === 'china');
  const defaultEvent = chinaIds[0] || newestFirst[0];
  const legacyEvents = new Map(eventIds.filter(id => events[id].legacyId).map(id => [events[id].legacyId, id]));
  const resolveEvent = id => Object.hasOwn(events, id) ? id : legacyEvents.get(id);
  const chinaRoute = id => id === chinaIds[0] ? 'china' : 'china/' + events[id].season;
  const hasOnlineRanks = id => seed.some(r => r.event === id && r.online != null);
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

  const level = x => Object.hasOwn(stages, x) ? divisions()[stages[x]]
    : x === 'Open Research Challenge' ? t('开放研究挑战赛', x)
    : x === 'Major · Middle' ? t('大学组 · 中型组', x)
    : x === 'U19 · Middle' ? t('U19 · 中型组', x)
    : x;
  const entryLevel = r => level(r.division) + (r.configuration ? ' · ' + configurationLabel(r.configuration) : '');
  function ordinal(n) { const m = n % 100; return n + ((m >= 11 && m <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th'); }
  const rank = x => x === 'Quarter-finals' ? t('八强', x)
    : x === 'Round of 16' ? t('十六强', x)
    : x === 'Group stage' ? t('未进四强', x)
    : x === 'Best TDP' ? t('最佳技术文档奖', 'Best Team Description Paper')
    : ({ 1: t('冠军', '1st'), 2: t('亚军', '2nd'), 3: t('季军', '3rd') })[Number(x)]
      || (/^\d+(–\d+)?$/.test(x) ? t('第 ' + x + ' 名', String(x).includes('–') ? x : ordinal(x)) : x);
  const entryName = r => isEn() ? r.entry : r.cn || r.entry;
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
  const placing = r => parseInt(r.result) || ({ 'Quarter-finals': 8, 'Round of 16': 16 })[r.result] || 999;
  function byRank(a, b) { return placing(a) - placing(b); }
  // Match the division or configuration before the team. Some teams enter twice.
  const fixtureGroup = r => r.configuration || r.division;

  function archiveGames(ev, group, rows) {
    const entries = new Set(rows.filter(r => fixtureGroup(r) === group).map(r => r.entry));
    const games = events[ev]?.games?.[group] || [];
    return games.filter(([, a, , b]) => entries.has(a) || entries.has(b));
  }
  HSL.model = {
    stages, configurations, configurationLabel, competitions, currentSeason, availableYears, latestYear,
    eventIds, eventList, currentEventIds, archiveIds, chinaArchiveIds, worldArchiveIds, newestFirst,
    chinaIds, defaultEvent, resolveEvent, chinaRoute, hasOnlineRanks, isCurrentSeason, isArchive,
    isChinaArchive, isWorldArchive, eventName, eventShort, participants, teamRecords, teamIds,
    allClubIds, currentSeasonRecords, aliases, trName, clubLink, school, level, entryLevel,
    ordinal, rank, entryName, eventSize, matchesDivision, byRank, fixtureGroup, archiveGames
  };
})();
