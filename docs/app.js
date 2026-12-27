'use strict';
globalThis.HSL = globalThis.HSL || {};
(() => {
  const { links, events } = HSL.roster;
  const { photos, galleryKeys, groupPhotos, heroKeys, slideKeys, stories: rawStories } = HSL.media;
  const { $, all, isEn, setEn, t, esc, ext, link, ico, chevron, btn, logo, flags, textures, labels, divisions, social, tabular, h, p, row } = HSL.core;
  const {
    currentEventIds, eventName, chinaEvent, divisionOptions,
    getSelectedYears, setSelectedYears, syncYearPickerDom,
    pageKey, teamsPanel, chinaPanel, results, filterTeams, clearFilters, profile,
    calendarData, worldHistoryIds
  } = HSL.teams;

  let hero = 0, slide = 0, current = 0, newsPage = 0, clock = 0;
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pageSize = () => innerWidth < 768 ? 1 : innerWidth < 1024 ? 2 : 3;

  function stories() {
    return rawStories.map(([date, cover, url, title, text]) => [date, cover, url, t(...title), t(...text)]);
  }

  function img(key, { cl = '', lazy = true, preview = false, responsive = false, sizes = '100vw', defer = false } = {}) {
    const { file, ratio, caption, preview: small } = photos[key];
    const classes = groupPhotos.includes(key) ? ('group-photo ' + cl).trim() : cl;
    const alt = esc(t(...caption));
    const srcUrl = preview && small ? small : file;
    const srcsetAttr = responsive && small ? small + ' 970w, ' + file + ' 2400w' : '';
    if (defer) {
      return '<img style="--ratio:' + ratio + '" decoding="async" class="' + classes + '" alt="' + alt + '" data-src="' + srcUrl + '"' +
        (srcsetAttr ? ' data-srcset="' + srcsetAttr + '" sizes="' + sizes + '"' : '') + '>';
    }
    const loading = cl === 'on' ? 'fetchpriority="high" ' : lazy ? 'loading="lazy" ' : '';
    return '<img style="--ratio:' + ratio + '" ' + loading + 'decoding="async" class="' + classes + '" alt="' + alt + '" src="' + srcUrl + '"' +
      (srcsetAttr ? ' srcset="' + srcsetAttr + '" sizes="' + sizes + '"' : '') + '>';
  }

  function hydrateImage(el) {
    if (!el || !el.dataset?.src) return;
    if (el.dataset.srcset) {
      el.setAttribute('srcset', el.dataset.srcset);
      delete el.dataset.srcset;
    }
    el.setAttribute('src', el.dataset.src);
    delete el.dataset.src;
  }

  function menuData() {
    return [
      [t('关于我们', 'About us'), 'game1', t('了解人形机器人足球联赛。', 'Meet the Humanoid Soccer League.'), [['RoboCup China HSL', 'about', 'leagues'], [t('组织与联系', 'People'), 'organization', 'contact'], [t('合作与致谢', 'Acknowledgements'), 'partners', 'credits']]],
      [t('赛事活动', 'Events'), 'china0', t('查看赛事影像', 'Photos and video'), [
        [t('赛事系列', 'Competitions'), 'china', 'regional', 'world'],
        [t('快速查询', 'Quick links'), 'events', 'teams', 'results', 'media']
      ], 'media'],
      ['RoboCup 2027', 'game0', t('2027 年 6 月 15 日至 21 日，德国纽伦堡。', '15–21 June 2027 in Nuremberg, Germany.'), [[t('赛事信息', 'Tournament'), 'world', 'leagues'], [t('竞赛公告', 'Notices'), 'news', [links.cfp, t('参赛通知全文', 'Call for participation')]], [t('参赛资料', 'For teams'), 'resources', 'contact']]],
      [t('联赛组别', 'Leagues'), 'match21', t('小型组、中型组和大型组。', 'Small, Middle and Large Divisions.'), [[t('竞赛组别', 'Divisions'), 'leagues', [links.rules, t('竞赛规则', 'Rulebook')]], [t('队伍与成绩', 'Competition'), 'teams', 'results'], [t('开发工具', 'Development'), 'resources', [links.gc, 'GameController'], [links.sim, 'RCSSServerMJ']]]],
      [t('参赛队伍', 'Teams'), 'teams'],
      [t('新闻动态', 'News'), 'hnu0', t('赛事报道与官方通知。', 'Competition reports and announcements.'), [[t('最新动态', 'Latest'), 'news', [links.invite, t('世界杯参赛通知', 'World Championship call')]], [t('赛事回顾', 'Highlights'), 'media', 'results'], [t('订阅', 'Follow'), [links.list, t('联赛邮件列表', 'HSL mailing list')], [links.yt, 'YouTube']]]]
    ];
  }

  function header() {
    const l = labels();
    l.regional = t('亚太赛（RCAP）', 'RoboCup Asia-Pacific (RCAP)');
    const lang = '<button type="button" class="language" title="' + t('切换到英文', 'Switch to Chinese') + '" aria-label="' + t('切换到英文', 'Switch to Chinese') + '">' + flags[isEn() ? 0 : 1] + '<span lang="' + t('en', 'zh-CN') + '">' + t('EN', '中文') + '</span></button>';
    const nav = menuData().map(([name, key, desc, groups, photoLink], i) => {
      if (!groups) return '<li>' + link(key, name, 'nav-item') + '</li>';
      const item = m => typeof m === 'string' ? link(m, l[m], m === photoLink ? 'compact-link' : '') : ext(...m);
      const list = groups.map(([title, ...items]) => '<section><h3>' + title + '</h3>' + items.map(item).join('') + '</section>').join('');
      const photo = photoLink
        ? link(photoLink, img(key, { preview: true }) + '<span>' + desc + ico('<path d="M3 12H21M14 5L21 12L14 19"/>', 23) + '</span>', 'menu-photo')
        : img(key, { preview: true }) + '<figcaption>' + desc + '</figcaption>';
      return '<li><button class="nav-item" aria-expanded="false" aria-controls="menu-' + i + '">' + name + '</button><div hidden id="menu-' + i + '" class="mega' + (photoLink ? ' events-menu' : '') + '"><div class="frame mega-inner"><figure>' + photo + '</figure><div class="grouping">' + list + '</div></div></div></li>';
    }).join('');
    $('header').innerHTML = '<div class="frame mast">' + logo() + '<div class="header-right">' + lang + '<button class="burger" aria-controls="nav" aria-expanded="false" aria-label="' + t('导航菜单', 'Menu') + '">☰</button><nav id="nav" class="main-nav" aria-label="' + t('主导航', 'Main navigation') + '"><ul class="nav-list">' + nav + '</ul></nav></div></div>';
    const columns = [['RoboCup China HSL', 'about', 'organization', 'partners'], [t('赛事信息', 'Competitions'), 'events', 'teams', 'results'], [t('联赛资料', 'Information'), 'resources', 'news', 'media', 'credits']];
    $('footer').innerHTML = '<div class="foot-row"><nav aria-label="' + t('页脚导航', 'Footer navigation') + '">' + columns.map(([head, ...rows]) => '<section><h3>' + head + '</h3><ul>' + rows.map(r => '<li>' + link(r, l[r]) + '</li>').join('') + '</ul></section>').join('') + '</nav><div class="end-logo">' + logo() + '<strong>RoboCup China HSL</strong>' + social() + '</div></div>';
    $('.skip').textContent = t('跳至正文', 'Skip to content');
  }

  function navReset(mobile = true) {
    all('.mega').forEach(m => m.hidden = true);
    all('.nav-item[aria-expanded]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    if (mobile) {
      $('#nav').classList.remove('open');
      $('.burger').setAttribute('aria-expanded', 'false');
      $('.burger').textContent = '☰';
    }
  }

  function notice() {
    return '<section class="notice">' + textures(0) + '<div class="frame feature-row"><div><h2>' + t('RoboCup 2027<span class="wide-only"> 机器人世界杯</span><br>人形机器人足球联赛<span class="wide-only">参赛通知</span>', 'RoboCup 2027 Humanoid Soccer<br class="optional"> League in Nuremberg') + '</h2><p>' + t('<span class="wide-only">比赛时间：2027 年 6 月 15 日至 21 日，德国纽伦堡。<br>预申请截止：2026 年 12 月 27 日（AoE）。<br>完整材料提交截止：2027 年 1 月 24 日（AoE）。</span><span class="narrow-only">德国纽伦堡 · 2027 年 6 月 15–21 日<br>预申请截止　2026.12.27（AoE）<br>材料截止　　2027.01.24（AoE）</span>', '<span class="wide-only">15–21 June 2027, Nuremberg, Germany.<br>Pre-application deadline: 27 December 2026 (AoE).<br>Full application deadline: 24 January 2027 (AoE).</span><span class="narrow-only">Nuremberg · 15–21 June 2027<br>Pre-apply by 27 Dec 2026 (AoE)<br>Apply by 24 Jan 2027 (AoE)</span>') + '</p></div><div class="notice-acts">' + link('world', t('RoboCup 2027 赛事信息', 'RoboCup 2027 details'), 'pill') + link('results', t('比赛成绩', 'Results'), 'pill gold') + '</div></div></section>';
  }

  function film() {
    return '<section class="lead"><div class="film">' +
      heroKeys.map((k, i) => img(k, { cl: hero === i ? 'on' : '', lazy: false, responsive: true, sizes: '100vw', defer: hero !== i })).join('') +
      link('events', t('查看赛事日历', 'Event calendar'), 'pill') +
      '<button class="pause"></button></div><div class="frame identity"><h1>RoboCup China HSL</h1><p>' + t('中国人形机器人足球联赛', 'Humanoid Soccer League in China') + '</p></div></section>';
  }

  function play() {
    clearInterval(clock);
    const b = $('.pause');
    if (!b) return;
    b.title = paused ? t('播放图片', 'Play slideshow') : t('暂停图片', 'Pause slideshow');
    b.setAttribute('aria-label', b.title);
    b.innerHTML = ico(paused ? '<path d="M7 4v16l13-8Z" fill="currentColor"/>' : '<path d="M8 5v14M16 5v14" stroke-width="4"/>', 16);
    b.onclick = () => { paused = !paused; play(); };
    const imgs = all('.film>img');
    imgs.forEach((el, i) => el.setAttribute('aria-hidden', i !== hero));
    const preloadNext = () => hydrateImage(imgs[(hero + 1) % imgs.length]);
    if (!paused && imgs.length > 1) {
      if (imgs[hero]?.complete) preloadNext();
      else imgs[hero]?.addEventListener?.('load', preloadNext, { once: true });
      clock = setInterval(() => {
        if (document.hidden || !$('.film') || $('.film').getBoundingClientRect().bottom < 0 || $('dialog').open) return;
        const next = (hero + 1) % imgs.length;
        hydrateImage(imgs[next]);
        if (!imgs[hero].complete || !imgs[next].complete) return;
        hero = next;
        imgs.forEach((im, i) => {
          im.classList.toggle('on', i === hero);
          im.setAttribute('aria-hidden', i !== hero);
        });
        preloadNext();
      }, 6800);
    }
  }

  function intro() {
    return '<p>' + t('球传到脚下，前方有两名对手。带球、传给队友，还是直接射门？', 'A pass reaches a robot with two defenders ahead. Should it dribble, find a teammate or shoot?') + '</p>' +
      '<p>' + t('在 RoboCup 人形机器人足球比赛中，场上的机器人自己做决定。它们通过摄像头寻找球和球门，判断队友与对手的位置，在跑动中完成传接球和射门。', 'In RoboCup humanoid soccer, the players make these decisions on their own. They use cameras to find the ball and the goal, locate teammates and opponents, and time each pass or shot while running.') + '</p>' +
      '<p>' + t('场边的队员负责设计机器人、编写程序和调试设备。比赛开始后，机器人自主完成攻防，队员不能遥控它们。', 'Teams build the robots, develop the software and test their systems at the touchline. During play, the robots attack and defend without remote control.') + '</p>' +
      '<p>' + t('2026 年，原类人组与标准平台组合并为人形机器人足球联赛（HSL），在韩国仁川首次举行合并后的世界杯比赛。', 'The Humanoid League and Standard Platform League joined to form the Humanoid Soccer League (HSL). The first HSL World Championship took place in Incheon, South Korea, in 2026.') + '</p>';
  }

  function highlight() {
    return '<section class="frame feature"><h2>' + t('RoboCup 2027 将在德国纽伦堡举行', 'Nuremberg will host RoboCup 2027') + '</h2><p class="subject">' + t('人形机器人足球设小型、中型、大型三个组别。', 'Humanoid soccer will feature Small, Middle and Large Divisions.') + '</p><p>' + ext(links.cfp, t('查看国际联赛参赛通知', 'Read the call for participation')) + '</p><div class="ctas">' + link('leagues', t('竞赛组别', 'Divisions'), 'pill gold') + link('teams', t('参赛队伍', 'Teams'), 'pill wine') + link('results', t('历年成绩', 'Results'), 'pill gold') + link('resources', t('规则与技术资源', 'Rules and resources'), 'pill') + '</div></section>';
  }

  function carousel() {
    return '<section class="frame photo-show" aria-label="' + t('比赛照片轮播', 'Tournament photo carousel') + '"><button class="stage">' +
      img(slideKeys[slide], { lazy: true, responsive: true, sizes: '(max-width: 1280px) 100vw, 1200px' }) +
      '</button><div class="dots">' + btn('back', t('上一张', 'Previous image'), chevron(-1)) +
      slideKeys.map((_, i) => btn('dot', t('照片 ', 'Photo ') + (i + 1), '')).join('') +
      btn('forward', t('下一张', 'Next image'), chevron(1)) + '</div></section>';
  }

  function setSlide(i, eager = false) {
    slide = (i + slideKeys.length) % slideKeys.length;
    $('.stage').innerHTML = img(slideKeys[slide], { lazy: !eager, responsive: true, sizes: '(max-width: 1280px) 100vw, 1200px' });
    all('.dot').forEach((b, j) => b.setAttribute('aria-pressed', j === slide));
  }

  function promo() {
    return '<section class="promo">' + textures(1) + '<div class="frame"><div><h2>' + t('中国队伍<br>历年参赛记录', 'Chinese teams<br>and results') + '</h2>' + link('teams', t('查看队伍名录', 'Team directory'), 'pill') + '</div>' + logo() + '</div></section>';
  }

  function newsBlock() {
    return '<section class="news"><div class="frame"><h2>' + t('新闻公告', 'News') + '</h2><p class="sub">' + t('最新赛事通知与比赛报道', 'Latest announcements and match reports') + '</p></div><div class="newsback">' + textures(2) + '<div class="frame"><div class="track">' + btn('circle prev', t('上一页', 'Previous page'), chevron(-1)) + '<div class="news-row" aria-live="polite"></div>' + btn('circle next', t('下一页', 'Next page'), chevron(1)) + '</div></div></div></section>';
  }

  function updateNews(page) {
    const a = stories(), size = pageSize(), last = Math.ceil(a.length / size) - 1;
    newsPage = Math.max(0, Math.min(page, last));
    $('.prev').disabled = !newsPage;
    $('.next').disabled = newsPage === last;
    $('.news-row').innerHTML = a.slice(newsPage * size, (newsPage + 1) * size).map(([d, k, url, title, txt]) =>
      ext(url, img(k, { lazy: true, preview: true }) + '<div class="story-body"><time datetime="' + d + '">' +
        new Date(d + 'T12:00:00Z').toLocaleDateString(t('zh-CN', 'en-GB'), { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }) +
        '</time><h3>' + esc(title) + '</h3><p>' + esc(txt) + '</p><b>' + t('阅读全文', 'Read more') + '</b></div>', 'story')
    ).join('');
  }

  function gallery() {
    return '<section class="frame gallery"><h2>' + t('2026 人形机器人足球赛场掠影', 'Humanoid soccer in 2026 – Impressions') + '</h2><div class="wall">' +
      galleryKeys.map((k, i) => '<button data-view="' + i + '">' + img(k, { preview: true }) + '</button>').join('') +
      '</div><div class="after-gallery">' + ext(links.yt, t('国际联赛比赛视频', 'HSL match videos')) + link('credits', labels().credits) + '</div></section>';
  }

  const viewer = $('#viewer');
  function showPhoto(i) {
    current = (i + galleryKeys.length) % galleryKeys.length;
    const key = galleryKeys[current], { file, caption, source } = photos[key];
    const creditLinks = [ext(file, t('查看原图', 'View original'))];
    if (source) creditLinks.push(photoCredit(source));
    const label = esc(t(...caption)) + '<div class="photo-links">' + creditLinks.join(' · ') + '</div>';
    viewer.innerHTML = btn('close', t('关闭', 'Close'), '×') + img(key, { lazy: false }) +
      '<div class="lightbar">' + btn('lprev', t('上一张', 'Previous'), chevron(-1)) +
      '<div id="caption">' + label + '</div>' +
      btn('lnext', t('下一张', 'Next'), chevron(1)) + '</div>';
    if (!viewer.open) viewer.showModal();
    document.body.classList.add('lock');
    viewer.querySelector('.close').focus({ preventScroll: true });
  }
  viewer.addEventListener('close', () => document.body.classList.remove('lock'));

  function photoCredit({ url, by, license }) {
    return ext(url, esc(t(...by))) + (license ? ' · ' + ext(license, 'CC BY-SA 4.0') : '');
  }

  function photoCredits() {
    const rows = [];
    for (const event of currentEventIds.slice().reverse()) {
      const creditSet = new Set();
      for (const photo of Object.values(photos)) {
        if (photo.event !== event || !photo.source) continue;
        creditSet.add(photoCredit(photo.source));
      }
      if (creditSet.size) rows.push([eventName(event), [...creditSet].join('<br>')]);
    }
    rows.push([t('RoboCup 标识', 'RoboCup mark'), ext(links.brand, 'RoboCup Korea')]);
    return tabular(t(['影像内容', '图片来源'], ['Images', 'Photo source']), rows) +
      p(t('各图片的版权归原作者或相应机构所有。', 'Images belong to their respective authors or institutions.'));
  }

  function eventTable(rows) {
    return tabular(
      t(['年份', '日期', '赛事', '举办地'], ['Year', 'Date', 'Competition', 'Venue']),
      rows.map(item => [
        item.year,
        item.dates,
        item.route ? link(item.route, item.name) : ext(item.url, item.name),
        item.location
      ])
    );
  }

  function resources() {
    const list = [
      ['rules', t('HSL 竞赛规则', 'HSL rulebook'), t('竞赛规则、场地尺寸与机器人要求。', 'Game rules, pitch dimensions and robot specifications.')],
      ['gc', 'GameController', t('裁判端比赛控制程序。', 'Referee software for controlling match states.')],
      ['sim', 'RCSSServerMJ', t('基于 MuJoCo 的机器人足球仿真服务器。', 'MuJoCo simulation server for robot soccer.')],
      ['program', t('RoboCup 人形机器人计划', 'RoboCup Humanoid Robot Program'), t('可选机器人平台与参加计划的厂商。', 'Available robot platforms and participating manufacturers.')],
      ['archive', t('国际联赛资料', 'International league resources'), t('联赛文档及新队伍参赛指南。', 'League documents and information for new teams.')]
    ];
    return tabular(t(['项目', '内容'], ['Resource', 'Description']), list.map(([k, a, b]) => [ext(links[k], a), b]));
  }

  function content(key) {
    const l = labels();
    switch (key) {
      case 'events':
        return eventTable(calendarData()) + p(ext(links.calendar, t('国际联赛赛事日历', 'International HSL calendar'))) + row(link('teams', l.teams, 'pill'), link('results', l.results, 'pill gold'));
      case 'regional':
        return eventTable(calendarData().filter(r => r.regional)) + p(link('results', l.results));
      case 'china':
        if (chinaEvent() !== 'china') return chinaPanel();
        return chinaPanel() + p(link('results/china', t('按名次查看 2026 中国赛成绩', 'View the RoboCup China Open 2026 standings'))) +
          p(ext(links.china, t('中国自动化学会公布的赛程与报到须知', 'Schedules and check-in instructions from the Chinese Association of Automation'))) +
          h(t('中国赛报道', 'Chinese university reports')) +
          p(ext(links.hust, t('华中科技大学 HRT 队获小型组冠军', 'HUST HRT wins the Small Division'))) +
          p(ext(links.buu, t('北京联合大学赤宸队获中型组亚军', 'Beijing Union University finishes second in the Middle Division'))) +
          row(link('media', l.media, 'pill'));
      case 'world':
        return h('RoboCup 2027') +
          p(t('2027 年 6 月 15 日至 21 日，德国纽伦堡。', '15–21 June 2027, Nuremberg, Germany.')) +
          p(t('世界杯人形机器人足球比赛分为小型组、中型组和大型组。队伍须根据参赛机器人的身高与重量选择组别。', 'The World Championship has three humanoid soccer divisions. Robot height and weight determine the division.')) +
          row(ext(links.world, t('RoboCup 2027 赛事主页', 'RoboCup 2027 event page'), 'pill'), ext(links.cfp, t('参赛通知全文', 'Call for participation'), 'pill gold')) +
          h(t('中国队历届世界杯成绩', 'Chinese teams at the World Championship')) +
          worldHistoryIds().map(id => p(link('results/' + id, eventName(id)))).join('') +
          p(ext(links.directory, t('2026 世界杯完整队伍名录', 'RoboCup 2026 team directory')));
      case 'team': return profile();
      case 'about': return intro() + row(link('leagues', l.leagues, 'pill'), ext(links.league, t('国际联赛官网', 'International HSL website'), 'pill wine'));
      case 'leagues':
        return h(t('2027 世界杯人形足球组别', 'RoboCup 2027 divisions')) +
          p(t('每台机器人参加符合身高和重量上限的最小组别。以下标准来自国际联赛的世界杯参赛通知。', 'Robots must play in the smallest division for which they meet both limits. These limits come from the international call for participation.')) +
          tabular(t(['组别', '身高上限', '重量上限', '每队场上球员上限'], ['Division', 'Max. height', 'Max. weight', 'Players per side']), divisions().map((d, i) => [d, [110, 125, 190][i] + ' cm', [15, 25, 80][i] + ' kg', [7, 5, 5][i]])) +
          p(ext(links.cfp, t('参赛通知', 'Call for participation')) + ' · ' + ext(links.rules, t('HSL 竞赛规则', 'HSL rulebook'))) +
          row(link('resources', l.resources, 'pill'));
      case 'resources': return resources();
      case 'teams': return teamsPanel();
      case 'results': return results();
      case 'organization':
        return h(t('2027 世界杯国际联赛委员会', 'International league committees for 2027')) +
          p(t('国际联赛设执行委员会、技术委员会和组织委员会。', 'The international league has an Executive Committee, a Technical Committee and an Organizing Committee.')) +
          p(ext(links.org, t('国际联赛委员名单与分工', 'International committee membership'))) +
          row(link('contact', l.contact, 'pill'));
      case 'contact':
        return h(t('2027 世界杯国际联赛联系方式', 'International contacts for RoboCup 2027')) +
          p(t('技术委员会', 'Technical Committee') + ' (TC)　' + ext('mailto:hsl_tc@lists.robocup.org', 'hsl_tc@lists.robocup.org')) +
          p(t('组织委员会', 'Organizing Committee') + ' (OC)　' + ext('mailto:hsl_oc@lists.robocup.org', 'hsl_oc@lists.robocup.org')) +
          p(ext(links.org, t('联赛委员会', 'League committees')) + ' · ' + ext(links.list, t('公告邮件列表', 'Mailing list'))) + social();
      case 'partners': return '<!-- Domestic partner names and logos are intentionally blank. -->';
      case 'credits': return photoCredits();
      default: return '';
    }
  }

  function home() {
    return notice() + film() + '<section class="frame intro">' + intro() + '</section>' + social() + highlight() + carousel() + promo() + newsBlock() + gallery();
  }

  function render(keep = false) {
    const old = keep ? ['#query', '#division', '#region'].map(q => $(q)?.value) : [];
    const l = labels(), key = pageKey(l);
    const where = keep ? [...document.querySelectorAll('main>section,footer')].map((e, i) => [e.getBoundingClientRect().top, i]).filter(([top]) => top <= 8).at(-1) : null;
    clearInterval(clock);
    if (viewer.open) viewer.close();
    document.documentElement.lang = isEn() ? 'en' : 'zh-CN';
    document.title = (key === 'home' ? t('人形机器人足球联赛', 'Humanoid Soccer League') : l[key]) + ' | RoboCup China HSL';
    $('meta[name=description]').content = t('中国人形机器人足球联赛。赛事日历、规则、队伍、成绩与比赛影像。', 'Humanoid soccer in China. Events, rules, teams, results and photographs.');
    header();
    const head = '<section class="frame inner"><div class="crumb">' + link('home', l.home) + '<span>/</span>' + (key === 'team' ? link('teams', l.teams) + '<span>/</span>' : '') + l[key] + '</div><h1>' + l[key] + '</h1>';
    $('#main').innerHTML = (key === 'home'
      ? home()
      : key === 'news' || key === 'media'
        ? '<div class="frame inner" style="min-height:0"><div class="crumb">' + link('home', l.home) + '<span>/</span>' + l[key] + '</div></div>' + (key === 'news' ? newsBlock() : gallery())
        : head + content(key) + '</section>') + '<div class="fade">' + textures(2) + '</div>';
    if ($('.news-row')) updateNews(newsPage);
    if ($('.stage')) { setSlide(slide, false); play(); }
    if (key === 'results') {
      $('#region').onchange = () => {
        $('#division').innerHTML = divisionOptions($('#region').value);
        $('#division').value = '';
        filterTeams();
      };
    }
    if ($('#query')) {
      ['#query', '#division', '#region'].forEach((q, i) => {
        if (!$(q)) return;
        if (old[i]) $(q).value = old[i];
        $(q).oninput = () => filterTeams();
      });
      const picker = $('#years-picker');
      if (picker) {
        picker.addEventListener('change', e => {
          const box = e.target.closest('input[data-year]');
          if (!box) return;
          const next = new Set(getSelectedYears());
          const y = Number(box.dataset.year);
          if (box.checked) next.add(y);
          else next.delete(y);
          setSelectedYears([...next]);
          syncYearPickerDom();
          filterTeams();
        });
      }
      filterTeams(old[1]);
    }
    if (!keep) window.scrollTo(0, 0);
    else if (where) {
      const el = all('main>section,footer')[where[1]];
      if (el) window.scrollBy(0, el.getBoundingClientRect().top - where[0]);
    }
  }

  document.addEventListener('click', e => {
    const o = e.target, b = o.closest('button,a');
    const picker = $('#years-picker');
    if (picker?.open && !o.closest('#years-picker')) picker.open = false;
    if (!o.closest('.main-nav,.burger') || o.closest('a')) navReset();
    if (b?.matches('.skip')) { e.preventDefault(); $('#main').focus(); $('#main').scrollIntoView(); return; }
    if (!b) { if (o === viewer) viewer.close(); return; }
    if (b.matches('.years-all')) { setSelectedYears([]); syncYearPickerDom(); filterTeams(); return; }
    if (b.matches('a[href^="#"]') && b.hash === location.hash) { window.scrollTo(0, 0); return; }
    if (b.matches('#clear')) { clearFilters(); return; }
    if (b.matches('.language')) { setEn(!isEn()); render(true); $('.language').focus({ preventScroll: true }); }
    if (b.matches('.burger')) { const open = !$('#nav').classList.contains('open'); navReset(); $('#nav').classList.toggle('open', open); b.textContent = open ? '×' : '☰'; b.setAttribute('aria-expanded', open); }
    if (b.matches('.nav-item[aria-controls]')) { const panel = document.getElementById(b.getAttribute('aria-controls')), open = panel.hidden; navReset(false); panel.hidden = !open; b.setAttribute('aria-expanded', open); }
    if (b.matches('.dot')) setSlide(all('.dot').indexOf(b), true);
    if (b.matches('.forward,.back')) setSlide(slide + (b.matches('.forward') ? 1 : -1), true);
    if (b.matches('.stage')) showPhoto(galleryKeys.indexOf(slideKeys[slide]));
    if (b.matches('[data-view]')) showPhoto(+b.dataset.view);
    if (b.matches('.close')) viewer.close();
    if (b.matches('.lprev,.lnext')) showPhoto(current + (b.matches('.lnext') ? 1 : -1));
    if (b.matches('.prev,.next')) updateNews(newsPage + (b.matches('.next') ? 1 : -1));
  });

  document.addEventListener('keydown', e => {
    if (viewer.open) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') showPhoto(current + (e.key === 'ArrowRight' ? 1 : -1)); return; }
    if (e.key === 'Escape') {
      const picker = $('#years-picker');
      if (picker?.open) { picker.open = false; picker.querySelector('summary')?.focus(); return; }
      const f = $('.nav-item[aria-expanded=true]') || $('.burger[aria-expanded=true]');
      navReset(!f || f.matches('.burger'));
      f?.focus();
    }
  });

  document.addEventListener('focusin', e => { if (!e.target.closest('header')) navReset(); });
  let breakpoint = pageSize();
  window.addEventListener('resize', () => {
    const next = pageSize();
    if (next !== breakpoint) {
      navReset();
      if ($('.news-row')) updateNews(Math.floor(newsPage * breakpoint / next));
      breakpoint = next;
    }
  });
  window.addEventListener('hashchange', () => { newsPage = 0; render(); $('#main').focus({ preventScroll: true }); });

  HSL.app = { render, stories, photoCredits, showPhoto, setSlide, hydrateImage };
  render();
})();
