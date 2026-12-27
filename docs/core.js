'use strict';
globalThis.HSL = globalThis.HSL || {};
(() => {
  const { links } = HSL.roster;
  let en = false;
  try { en = localStorage.getItem('rc-hsl-lang') === 'en'; } catch {}

  const $ = q => document.querySelector(q);
  const all = q => [...document.querySelectorAll(q)];
  const isEn = () => en;
  const setEn = next => {
    en = !!next;
    try { localStorage.setItem('rc-hsl-lang', en ? 'en' : 'zh'); } catch {}
  };
  const t = (cn, eng) => en ? eng : cn;
  const esc = x => String(x ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const norm = s => String(s).toLowerCase().replace(/[\s_.&·–-]/g, '');
  const ext = (href, label, cl = '') => '<a class="' + cl + '" href="' + href + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
  const link = (id, label, cl = '') => '<a class="' + cl + '" href="#' + id + '">' + label + '</a>';
  const route = () => location.hash.slice(1) || 'home';
  const routePieces = () => route().split('/').map(part => {
    try { return decodeURIComponent(part); } catch { return ''; }
  });
  const ico = (path, width = 20) => '<svg aria-hidden="true" width="' + width + '" height="' + width + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
  const chevron = i => ico('<path d="' + (i > 0 ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7') + '"/>');
  const btn = (cl, name, content) => '<button class="' + cl + '" aria-label="' + name + '">' + content + '</button>';
  const logo = () => '<a class="logo" href="#home" aria-label="' + t('RoboCup China HSL 首页', 'RoboCup China HSL home') + '"><img alt="RoboCup" src="./photos/logo0.jpg"><span class="country"><span>C</span>hina HSL</span></a>';
  const flags = [
    '<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#de2910"/><g fill="#ffde00"><path d="M5 2 6.8 7.43 2.14 4.08H7.86L3.2 7.43Z"/><path id="s" d="M0-1 .59.81-.95-.31H.95L-.59.81Z"/><use href="#s" transform="translate(10 2) rotate(24)"/><use href="#s" transform="translate(12 4) rotate(44)"/><use href="#s" transform="translate(12 7) rotate(65)"/><use href="#s" transform="translate(10 9) rotate(20)"/></g></svg>',
    '<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#012169"/><path d="m0 0 30 20m0-20L0 20" stroke="white" stroke-width="4"/><path d="m0 0 30 20m0-20L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0v20M0 10h30" stroke="white" stroke-width="7"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="4"/></svg>'
  ];

  function textures(type) {
    let n = 812, paths = '', rnd = () => ((n = (n * 16807) % 2147483647) / 2147483647);
    for (let i = -18; i < 36; i++) {
      const y = i * 11 + 5, z = Math.round(55 * Math.sin(i * .1));
      const d = 'M-60 ' + y + ' C380 ' + (y + 50 + z) + ' 455 ' + (y + 15) + ' 740 ' + (y + 135) + ' S1130 ' + (y + 225 + z) + ' 1500 ' + (y + 245);
      const ds = Array.from({ length: 22 }, (_, j) => Math.round(6 + (j % 2 ? 55 : 135) * rnd() ** 1.3)).join(' ');
      paths += '<path stroke-dasharray="' + ds + '" d="' + d + '"/>';
    }
    const gradient = '<linearGradient id="pale" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fffcfb"/><stop offset="1" stop-color="#efd1ce"/></linearGradient><linearGradient id="wash"><stop offset=".29" stop-color="white"/><stop offset=".8" stop-color="white" stop-opacity=".06"/></linearGradient>';
    return '<svg class="lines" aria-hidden="true" viewBox="0 0 1360 310" preserveAspectRatio="none">' + (type === 0 ? '<defs>' + gradient + '</defs><rect width="1360" height="310" fill="url(#pale)"/>' : '') + '<g fill="none" stroke="' + (type === 1 ? '#efaaa5' : 'white') + '" stroke-width="' + (type === 1 ? 6 : 3) + '">' + paths + '</g>' + (type === 0 ? '<rect width="1360" height="310" fill="url(#wash)"/>' : '') + '</svg>';
  }

  const labels = () => ({
    home: t('首页', 'Home'),
    events: t('赛事日历', 'Event calendar'),
    china: t('中国赛', 'China Open'),
    world: t('世界杯', 'World Championship'),
    regional: t('亚太赛事', 'Asia-Pacific events'),
    leagues: t('联赛与组别', 'League divisions'),
    resources: t('技术资源', 'Technical resources'),
    teams: t('中国参赛队伍', 'Teams in China'),
    results: t('比赛成绩', 'Results'),
    media: t('赛事影像', 'Photos and video'),
    news: t('新闻公告', 'News'),
    organization: t('组织机构', 'Organization'),
    partners: t('合作伙伴', 'Partners'),
    about: t('联赛介绍', 'About the league'),
    contact: t('联系方式', 'Contact'),
    credits: t('图片来源', 'Photo credits')
  });

  const divisions = () => t(['小型组', '中型组', '大型组'], ['Small', 'Middle', 'Large']);

  function social() {
    const paths = [
      ['ig', 'Instagram', '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4.7"/><circle cx="18" cy="6" r=".55"/>'],
      ['yt', 'YouTube', '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M3 4Q12 3 21 4C25 4 25 20 21 20Q12 21 3 20C-1 20-1 4 3 4M10 8v8l7-4Z"/>'],
      ['list', t('HSL 邮件列表', 'HSL mailing list'), '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 7 9-7"/>'],
      ['chat', 'Discord', '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M5 5l4-1 1 2h4l1-2 4 1q4 6 4 13l-5 2-2-2 2-1q-6 2-12 0l2 1-2 2-5-2q0-7 4-13M6 13a2 2.4 0 1 0 4 0 2 2.4 0 1 0-4 0m8 0a2 2.4 0 1 0 4 0 2 2.4 0 1 0-4 0"/>']
    ];
    return '<div class="social">' + paths.map(([k, title, path]) => '<a href="' + links[k] + '" title="' + title + '" aria-label="' + title + '" target="_blank" rel="noopener noreferrer">' + ico(path, 30) + '</a>').join('') + '</div>';
  }

  function tabular(head, rows) {
    return '<div class="scrolltable"><table><thead><tr>' + head.map(col => '<th scope="col">' + col + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(val => '<td>' + val + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  const h = s => '<h2>' + s + '</h2>';
  const p = s => '<p>' + s + '</p>';
  const row = (...items) => '<div class="ctas">' + items.join('') + '</div>';

  HSL.core = {
    $, all, isEn, setEn, t, esc, norm, ext, link, route, routePieces,
    ico, chevron, btn, logo, flags, textures, labels, divisions, social,
    tabular, h, p, row
  };
})();
