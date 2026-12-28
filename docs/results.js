'use strict';
(() => {
  const { links } = HSL.roster;
  const { events } = HSL.catalog;
  const { $, t, isEn, esc, ext, link, p, h, norm, tabular, routePieces } = HSL.core;
  const {
    currentSeason, configurations, configurationLabel, stages, isArchive, isChinaArchive, eventName,
    level, entryLevel, entryName, trName, rank, ordinal, participants, school, clubLink, newestFirst,
    teamRecords, hasOnlineRanks, fixtureGroup, byRank, archiveGames, chinaRoute
  } = HSL.model;
  const { matchingEntries } = HSL.search;
  function resultCell(r) {
    const place = r.result ? rank(r.result) : isArchive(r.event) ? t('参赛', 'Participated') : '—';
    if (r.record) {
      const [w, d, l] = r.record;
      return '<strong>' + esc(place) + '</strong><small>' + esc(t(...r.pool)) + '</small><small>' +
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

  const externalDirectory = () => '<p class="international">' + ext(links.directory, t('国外队伍请查看国际联赛队伍名录', 'International teams are listed in the HSL directory')) + '</p>';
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
      const heading = t('逐场比分', 'Match scores') + (isChinaArchive(ev) && !info.note ? '' : ' · ' + label + ' · ' + matchCount(games.length));
      return '<h3 class="score-heading">' + esc(heading) + '</h3><ul class="archive-games">' + games.map(game => {
        const [, a, score, b, time] = game;
        return '<li><span>' + stageLabel(game) + '</span><span>' + esc(a) + '</span><b>' + esc(score) + '</b><span>' + esc(b) + '</span>' +
          (time ? '<time datetime="' + year + '-' + esc(time.replace('/', '-').replace(' ', 'T')) + '">' + esc(time) + '</time>' : '') + '</li>';
      }).join('') + '</ul>';
    }).join('');
    let note = info?.note
      ? esc(t(...info.note))
      : t('仅列中国队参加的正赛，时间为举办地当地时间。', 'Matches involving Chinese teams only. All times are local to the venue.');
    if (isChinaArchive(ev) && !info.note) {
      note = rows.some(r => r.inferred)
        ? t('第三、第四名根据两校赛报中的淘汰赛结果推定。', 'Third and fourth places are inferred from the knockout results in the university reports.')
        : t('本页仅收录部分参赛记录和比分。', 'This page lists selected entries and match scores.');
    }
    const division = rows.every(r => r.division === rows[0].division) ? rows[0].division : undefined;
    return '<p class="hint">' + note + '</p>' + matches +
      '<p class="hint">' + t('赛事资料', 'Sources') + ' · ' + sourceFor(ev, division) + '</p>';
  }

  function showResults(mode, ev, div, raw) {
    const rows = matchingEntries(ev, div, raw);
    const online = hasOnlineRanks(ev);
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
      const head = online
        ? t(['参赛队名', '学校', '线上赛排名', '分组', '比赛名次'], ['Entry', 'Institution', 'Online rank', 'Group', 'Place'])
        : t(['参赛队名', '学校', '成绩'], ['Entry', 'Institution', 'Result']);
      html += '<section class="roster-block"><h3>' + esc(entryLevel(list[0])) + '</h3>' + tabular(head, list.map(r => {
        if (r.guest) return [esc(r.entry), esc(t(...r.guest)), ...(online ? [esc(r.online), esc(r.code)] : []), resultCell(r)];
        const extraNames = r.teams ? [] : [trName(r.team)];
        if (online && !isEn()) extraNames.push(r.entry);
        const extra = extraNames.filter(n => norm(n) !== norm(entryName(r))).map(esc).join(' · ');
        const name = r.teams
          ? esc(r.entry) + '<small>' + r.teams.map(id => clubLink(id)).join(' · ') + '</small>'
          : clubLink(r.team, entryName(r)) + (extra ? '<small>' + extra + '</small>' : '');
        return [name, participants(r).map(school).join(' · '), ...(online ? [esc(r.online), esc(r.code)] : []), resultCell(r)];
      })) + '</section>';
    }
    if (!rows.length) html = p(t('没有符合条件的记录。', 'No matching records.'));
    else if (events[ev]?.games || archived) html += matchDetails(ev, rows);
    else if (mode === 'results') {
      const note = events[ev]?.resultsNote ? t(...events[ev].resultsNote) : '';
      html += p(sourceFor(ev) + note);
    }
    if (mode === 'results' && events[ev]?.series === 'china') html += p(link(chinaRoute(ev), t('中国赛赛事信息', 'China Open information'))) + externalDirectory();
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
    const games = archiveGames(r.event, fixtureGroup(r), [r]);
    if (!games?.length) return '';
    const note = events[r.event]?.note;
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
    if (url) return ext(esc(url), t('来源', 'Source'));
    if (ev.series === 'china') return link(chinaRoute(r.event), t('中国赛名单', 'China Open'));
    return link('results/' + r.event, t('赛事成绩', 'Results'));
  }

  function profileRows(id) {
    const rows = teamRecords.get(id).slice().sort((a, b) => newestFirst.indexOf(a.event) - newestFirst.indexOf(b.event));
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

  HSL.results = { showResults, profile, sourceFor, externalDirectory };
})();
