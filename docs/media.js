'use strict';
globalThis.HSL = globalThis.HSL || {};
(() => {
  const { links, events } = HSL.roster;
  // Source pages are shared by the bilingual captions, news links and credits.
  const photoSources = {
    hnu: { url: links.changsha, by: ['湖南大学新闻网', 'Hunan University'] },
    buu: { url: links.buu, by: ['北京联合大学机器人学院', 'Beijing Union University'] },
    hust: { url: links.hust, by: ['华中科技大学新闻网', 'HUST News'] },
    booster: { url: links.booster, by: ['Booster Robotics', 'Booster Robotics'] },
    csn: { url: 'https://news.hnu.edu.cn/info/1004/40572.htm', by: ['湖南大学新闻网', 'Hunan University'] },
    pcmsMacao: { url: 'https://puiching-fablab.github.io/humanoid/pages/activities.html#act-rcap-moi', by: ['PCMS-HRG', 'PCMS-HRG'] },
    isar: { url: 'https://isarrobotics.de/en/gallery', by: ['Isar Robotics', 'Isar Robotics'] },
    hyperYe: { url: 'https://www.bipt.edu.cn/zyxw/1d4cd4e6e3f64451b4774a6bbcf431c4.htm', by: ['北京石油化工学院', 'Beijing Institute of Petrochemical Technology'] },
    thuBeijing: { url: 'https://www.tsinghua.edu.cn/info/1176/127969.htm', by: ['清华新闻网', 'Tsinghua News'] },
    invic: { url: 'https://news.whu.edu.cn/info/2301/499837.htm', by: ['武汉大学新闻网', 'Wuhan University'] },
    highTorqueIncheon: { url: 'https://www.hightorque.cn/news/robocup%E5%9B%BD%E9%99%85%E8%B5%9B%E5%85%AB%E5%BC%BA%E5%8D%A0%E5%8D%8A%E5%A3%81%E6%B1%9F%E5%B1%B1%EF%BC%81%E9%AB%98%E6%93%8E-mini-pi-plus-%E9%87%8D%E5%A1%91%E5%B0%8F%E5%9E%8B%E4%BA%BA%E5%BD%A2', by: ['高擎动力', 'HighTorque'] },
    pcmsIncheon: { url: 'https://puiching-fablab.github.io/humanoid/pages/activities.html#act-robocup', by: ['PCMS-HRG', 'PCMS-HRG'] },
    thuIncheon: { url: 'https://www.au.tsinghua.edu.cn/info/1305/4556.htm', by: ['清华大学自动化系', 'Tsinghua University'] },
    cri: { url: 'https://news.cri.cn/20260531/92c8a0ea-96b0-4c73-9ab3-f1207dc08f63.html', by: ['国际在线', 'CRI Online'] },
    thuChina: { url: 'https://www.tsinghua.edu.cn/info/1660/125945.htm', by: ['清华新闻网', 'Tsinghua News'] },
    buuAwards: { url: 'https://news.buu.edu.cn/art/2026/5/11/art_38207_827986.html', by: ['北京联合大学新闻网', 'Beijing Union University News'] },
    highTorqueCologne: { url: 'https://www.hightorque.cn/%E7%99%BB%E9%A1%B6robocup%E5%BE%B7%E5%9B%BD%E5%85%AC%E5%BC%80%E8%B5%9B%EF%BC%9Api%E5%B9%B3%E5%8F%B0%E5%8A%A9%E5%8A%9B%E6%B5%99%E5%A4%A7%E6%88%98%E9%98%9F%E5%A4%BA%E5%86%A0', by: ['高擎动力', 'HighTorque'] },
    germanOpen: { url: 'https://robocup.de/en/news/detail/robocup-german-open-2026-rekordbeteiligung-beim-groessten-ki-robotik-wettbewerb-europas', by: ['RoboCup Germany · Frank Erpinar', 'RoboCup Germany · Frank Erpinar'] },
    changshaMatch: { url: 'https://www.hunantoday.cn/news/xhn/202612/34567328.html', by: ['三湘都市报 · 新湖南 / 主办方供图', 'Sanxiang Metropolis Daily / New Hunan · Organizers'] }
  };
  const ccBySa = 'https://creativecommons.org/licenses/by-sa/4.0/';
  function bHuman(by, url) {
    const author = by + ' / B-Human';
    return { url, by: [author, author], license: ccBySa };
  }
  function photo(event, file, ratio, zh, en, source, preview, previewWidth = 970) {
    return { event, file, ratio, caption: [zh, en], source, preview, previewWidth };
  }

  const galleryPhotos = {
    china103192: photo('china-2026', './photos/china103192.jpg', '2400/1598', '中国赛 · 参赛队员与机器人合影', 'China Open · Participants with their robots', undefined, './photos/china103192-preview.jpg'),
    china100192: photo('china-2026', './photos/china100192.jpg', '2400/1598', '中国赛 · 参赛队员合影', 'China Open · Group photo of participants', undefined, './photos/china100192-preview.jpg'),
    incheon104: photo('world-2026', './photos/incheon104.jpg', '1264/1567', '仁川 · 半决赛，双方 3 号机器人争球', 'Incheon · The two No. 3 robots contest the ball in the semifinals', undefined, './photos/incheon104-preview.jpg'),
    incheon105: photo('world-2026', './photos/incheon105.jpg', '1264/1575', '仁川 · 瑞士轮第二天，ZJUDancer 的 4 号机器人', 'Incheon · ZJUDancer’s No. 4 on day two of the Swiss stage', undefined, './photos/incheon105-preview.jpg'),
    incheon106: photo('world-2026', './photos/incheon106.jpg', '1264/933', '仁川 · 红蓝双方在球门前争抢', 'Incheon · Red and blue robots battle for the ball in front of goal', undefined, './photos/incheon106-preview.jpg'),
    incheon107: photo('world-2026', './photos/incheon107.jpg', '1264/897', '仁川 · 武汉大学与 Hamburg Bit-Bots 队员及机器人合影', 'Incheon · Wuhan University and Hamburg Bit-Bots with their robots', undefined, './photos/incheon107-preview.jpg'),
    hnu0: photo('changsha-2026', './photos/hnu0.jpg', '1252/835', '长沙 · 大型组 Advanced（5v5）', 'Changsha · Large Advanced (5v5)', photoSources.hnu),
    changshaBall: photo('changsha-2026', './photos/changshaBall.jpg', '1080/719', '长沙 · 红黄双方争抢球权', 'Changsha · The red and yellow teams contest the ball in midfield', photoSources.changshaMatch, './photos/changshaBall-preview.jpg'),
    hnu1: photo('changsha-2026', './photos/hnu1.jpg', '1000/665', '长沙 · 参赛队伍入场', 'Changsha · Team parade', photoSources.hnu),
    hnu2: photo('changsha-2026', './photos/hnu2.jpg', '1000/666', '长沙 · 机器人列队入场', 'Changsha · Robots at the opening ceremony', photoSources.hnu),
    macaoSave: photo('macao-2026', './photos/macaoSave.webp', '2400/1600', '澳门 · 球门前，守门员倒地封堵射门', 'Macao · A diving save in the school gym', photoSources.pcmsMacao, './photos/macaoSave-preview.jpg'),
    macaoK1: photo('macao-2026', './photos/macaoK1.webp', '2400/1600', '澳门 · 开赛前，队员在场边检查 K1 机器人', 'Macao · Checking the K1 robots at the touchline', photoSources.pcmsMacao, './photos/macaoK1-preview.jpg'),
    macaoAlpha: photo('macao-2026', './photos/macaoAlpha.webp', '2400/1600', '澳门 · 中型组大学组颁奖，澳门培正 Alpha 队获亚军', 'Macao · PCMS-HRG-Alpha takes second in the Major Middle Division', photoSources.pcmsMacao, './photos/macaoAlpha-preview.jpg'),
    macaoPCMS: photo('macao-2026', './photos/macaoPCMS.webp', '2400/1802', '澳门 · 澳门培正师生与机器人在颁奖仪式后合影', 'Macao · PCMS-HRG students, teachers and robots after the awards', photoSources.pcmsMacao, './photos/macaoPCMS-preview.jpg'),
    italyPitch: photo('italy-2026', './photos/italyPitch.webp', '1440/960', '罗马 · 意大利公开赛，观众围在球场边看机器人对攻', 'Rome · Spectators follow the action at the Italian Open', photoSources.isar),
    beijingHyperYe: photo('beijing-2026', './photos/beijingHyperYe.jpg', '1420/1067', '北京大师赛 · 中型组 5v5，HyperYe 队与机器人在赛场合影', 'Beijing Masters · HyperYe with their robots on the Middle Division 5v5 pitch', photoSources.hyperYe, './photos/beijingHyperYe-preview.jpg'),
    beijingTrophy: photo('beijing-2026', './photos/beijingTrophy.jpg', '2400/1066', '北京大师赛 · 大型组 5v5，清华火神队的颁奖合影与冠军奖杯', 'Beijing Masters · Tsinghua Hephaestus at the Large 5v5 awards with the trophy', photoSources.thuBeijing, './photos/beijingTrophy-preview.jpg'),
    beijingClosing: photo('beijing-2026', './photos/beijingClosing.jpg', '2400/1800', '北京大师赛 · 闭幕式灯光下，机器人面向赛场挥手', 'Beijing Masters · Robots wave under the lights at the closing ceremony', bHuman('Ayleen Lührsen', 'https://www.b-human.de/b-log/world-humanoid-robot-games-2026/10-al-img-6609.html'), './photos/beijingClosing-preview.jpg', 650),
    beijingMedals: photo('beijing-2026', './photos/beijingMedals.jpg', '2400/1600', '北京大师赛 · B-Human 机器人戴着奖牌在奖杯旁列队', 'Beijing Masters · B-Human robots wearing medals alongside the trophy', bHuman('Ayleen Lührsen', 'https://www.b-human.de/b-log/world-humanoid-robot-games-2026/08-al-rcap-20260825-0352.html'), './photos/beijingMedals-preview.jpg', 650),
    match21: photo('world-2026', './photos/match21.jpg', '1656/972', '仁川 · 人形机器人足球比赛', 'Incheon · Humanoid soccer match', photoSources.booster, './photos/match21-preview.jpg'),
    incheonQuarterfinalists: photo('world-2026', './photos/incheonQuarterfinalists.jpg', '2400/1120', '仁川 · 小型组八强中的 HRT、Mountain、Hamburg Bit-Bots 与 ZJUDancer 合影', 'Incheon · Small quarterfinalists HRT, Mountain, Hamburg Bit-Bots and ZJUDancer', photoSources.highTorqueIncheon, './photos/incheonQuarterfinalists-preview.jpg'),
    incheonBlock: photo('world-2026', './photos/incheonBlock.jpg', '2400/1350', '仁川 · 小型组门前攻防，粉色球衣的机器人在门线前拦截', 'Incheon · A robot in pink blocks a shot on the goal line', photoSources.highTorqueIncheon, './photos/incheonBlock-preview.jpg'),
    incheonAttack: photo('world-2026', './photos/incheonAttack.jpg', '2400/1348', '仁川 · 小型组比赛，红方在禁区前寻找射门机会', 'Incheon · The red team lines up a shot in the Small Division', photoSources.highTorqueIncheon, './photos/incheonAttack-preview.jpg'),
    incheonSmall: photo('world-2026', './photos/incheonSmall.jpg', '2400/1380', '仁川 · 小型组比赛，5 号机器人迎球上前', 'Incheon · No. 5 moves toward the ball in a Small Division match', photoSources.highTorqueIncheon, './photos/incheonSmall-preview.jpg'),
    incheonCAU: photo('world-2026', './photos/incheonCAU.jpg', '2400/2238', '仁川 · B-Human 对阵中国农业大学山海队，足球腾空而起', 'Incheon · A high kick in B-Human’s match against CAU Mountain&Sea', bHuman('Tim Laue', 'https://www.b-human.de/b-log/robocup-2026/05-tl-img-5048.html'), './photos/incheonCAU-preview.jpg', 590),
    incheonWing: photo('world-2026', './photos/incheonWing.jpg', '2400/1600', '仁川 · B-Human 对阵 whIRLwind，从边路斜射球门', 'Incheon · B-Human shoots from the wing against whIRLwind', bHuman('Ayleen Lührsen', 'https://www.b-human.de/b-log/robocup-2026/12-al-rc2026-d5-bhumanwhirlwind-09.html'), './photos/incheonWing-preview.jpg', 650),
    incheonMiddle: photo('world-2026', './photos/incheonMiddle.jpg', '2400/1434', '仁川 · 中型组决赛结束，B-Human 与 HTWK Robots 一同庆祝', 'Incheon · B-Human and HTWK Robots celebrate after the Middle final', bHuman('Booster Robotics', 'https://www.b-human.de/b-log/robocup-2026/18-br-dsc00855.html'), './photos/incheonMiddle-preview.jpg', 650),
    incheonPCMS: photo('world-2026', './photos/incheonPCMS.jpg', '1600/1200', '仁川 · 澳门培正队员在边线旁调试机器人', 'Incheon · PCMS-HRG makes final adjustments at the touchline', photoSources.pcmsIncheon, './photos/incheonPCMS-preview.jpg'),
    game0: photo('world-2026', './photos/game0.jpg', '2400/1350', '仁川 · 大型组比赛', 'Incheon · Large Division match', photoSources.thuIncheon, './photos/game0-preview.jpg'),
    game1: photo('world-2026', './photos/game1.jpg', '2400/1604', '仁川 · 清华火神队场边调试', 'Incheon · Tsinghua Hephaestus at the touchline', photoSources.thuIncheon, './photos/game1-preview.jpg'),
    match1: photo('world-2026', './photos/match1.jpg', '2400/1350', '仁川 · 大型组颁奖', 'Incheon · Large Division awards', photoSources.thuIncheon, './photos/match1-preview.jpg'),
    incheonMascot: photo('world-2026', './photos/incheonMascot.jpg', '2400/1350', '仁川 · 清华火神队与仁川世界杯吉祥物合影', 'Incheon · Tsinghua Hephaestus with the RoboCup mascot', photoSources.thuIncheon, './photos/incheonMascot-preview.jpg'),
    incheonSongdo: photo('world-2026', './photos/incheonSongdo.jpg', '2400/1600', '仁川 · 比赛馆外，两台机器人在松岛街头挥手', 'Incheon · Two robots on the streets of Songdo outside the venue', bHuman('Ayleen Lührsen', 'https://www.b-human.de/b-log/robocup-2026/14-al-rc2026-d5-07.html'), './photos/incheonSongdo-preview.jpg', 650),
    china0: photo('china-2026', './photos/china0.jpg', '1000/666', '北京 · 机器人世界杯中国赛', 'Beijing · RoboCup China Open', photoSources.buu),
    china1: photo('china-2026', './photos/china1.jpg', '1888/800', '北京 · 小型组比赛', 'Beijing · Small Division matches', photoSources.hust),
    china2: photo('china-2026', './photos/china2.jpg', '1000/750', '北京 · 中国赛场边准备', 'Beijing · Preparing for a match', photoSources.buu),
    chinaDribble: photo('china-2026', './photos/chinaDribble.jpg', '2400/1600', '中国赛 · 大型组比赛，清华火神队机器人带球推进', 'China Open · A Tsinghua Hephaestus robot advances with the ball in Large', photoSources.thuChina, './photos/chinaDribble-preview.jpg'),
    chinaHephaestus: photo('china-2026', './photos/chinaHephaestus.jpg', '2400/1600', '中国赛 · 清华火神队在场边为机器人做赛前检查', 'China Open · Tsinghua Hephaestus checks the robots before kickoff', photoSources.thuChina, './photos/chinaHephaestus-preview.jpg'),
    chinaMidfield: photo('china-2026', './photos/chinaMidfield.jpg', '2400/1476', '中国赛 · 清华火神队与参赛机器人在场地中央合影', 'China Open · Tsinghua Hephaestus and their robots at midfield', photoSources.thuChina, './photos/chinaMidfield-preview.jpg'),
    chinaBUU: photo('china-2026', './photos/chinaBUU.jpg', '1808/1141', '中国赛 · 北京联合大学队员带着参赛机器人登台领奖', 'China Open · Beijing Union University brings its robots on stage at the awards', photoSources.buuAwards),
    chinaHRT: photo('china-2026', './photos/chinaHRT.jpg', '1340/800', '中国赛 · 小型组颁奖，华中科技大学 HRT 队夺冠', 'China Open · HUST’s HRT receives the Small Division title', photoSources.hust),
    germanyFinalists: photo('germany-2026', './photos/germanyFinalists.jpg', '1080/608', '科隆 · 小型组决赛两队 ZJUDancer 和 Hamburg Bit-Bots 合影', 'Cologne · Small finalists ZJUDancer and Hamburg Bit-Bots on the pitch', photoSources.highTorqueCologne),
    germanyPitch: photo('germany-2026', './photos/germanyPitch.jpg', '2400/1350', '科隆 · 德国公开赛中型组，观众围满球场', 'Cologne · Spectators surround the Middle Division pitch at the German Open', photoSources.germanOpen, './photos/germanyPitch-preview.jpg'),
    germanyShot: photo('germany-2026', './photos/germanyShot.jpg', '2400/1630', '科隆 · B-Human 对阵 HTWK Robots，前锋抢在防守队员前射门', 'Cologne · A B-Human striker scores before the HTWK Robots defender can intervene', bHuman('Tim Laue', 'https://www.b-human.de/b-log/robocup-german-open-2026/img-4998.html'), './photos/germanyShot-preview.jpg', 650),
    germanyTrophies: photo('germany-2026', './photos/germanyTrophies.jpg', '2400/1660', '科隆 · 中型组和大型组的冠军机器人与两座奖杯', 'Cologne · B-Human’s winning robots with their Middle and Large trophies', bHuman('Tim Laue', 'https://www.b-human.de/b-log/robocup-german-open-2026/tl-16-img-4466.html'), './photos/germanyTrophies-preview.jpg', 650)
  };

  const galleryKeys = Object.keys(galleryPhotos);
  const groupPhotos = ['china103192', 'china100192'];
  const heroKeys = [...groupPhotos, 'match21', 'game0', 'china0', 'hnu0'];
  const slideKeys = [...groupPhotos, 'game0', 'hnu0', 'china2', 'hnu2', 'game1'];

  // These covers belong to news stories only.
  const photos = {
    ...galleryPhotos,
    incheonInvic: photo('world-2026', './photos/incheonInvic.jpg', '2056/1542', '仁川 · 武汉大学 Invic 队在世界杯会场与国旗、校旗合影', 'Incheon · Wuhan University’s Invic with the national and university flags', photoSources.invic, './photos/incheonInvic-preview.jpg'),
    tianjinGoal: photo('tianjin-2026', './photos/tianjinGoal.jpg', '1473/816', '天津 · 机器人在球门前贴身争抢', 'Tianjin · Robots contest the ball in front of goal', photoSources.cri, './photos/tianjinGoal-preview.jpg'),
    changshaCSN: photo('changsha-2026', './photos/changshaCSN.jpg', '1269/846', '长沙 · 大型组 Advanced 颁奖，湖南大学与吉林大学联队 CSN 获季军', 'Changsha · CSN, the Hunan University and Jilin University joint team, takes bronze in Large Advanced', photoSources.csn, './photos/changshaCSN-preview.jpg')
  };

  const stories = [
    ['2026-12-22', 'changshaCSN', photoSources.csn.url, ['湖南大学与吉林大学组成 CSN 联队，获长沙站 5v5 季军', 'CSN takes third in Large Advanced in Changsha'], ['湖南大学和吉林大学联手参加大型组 Advanced 比赛，获得第三名。湖南大学计算机学院的陈涵栩获最佳裁判奖。', 'Hunan University and Jilin University teamed up as CSN to finish third in the 5v5 competition. Hunan University’s Chen Hanxu received the Best Referee award.']],
    ['2026-12-20', 'hnu0', links.closed, ['长沙邀请赛闭幕，HRT 获大型组 Foundation 季军', 'HRT takes third in Large Foundation at Changsha'], ['华中科技大学 HRT 在 Foundation（3v3）季军赛中以 3 比 2 获胜。湖南大学与吉林大学组成的 CSN 联队获 Advanced（5v5）季军。', 'HRT won the Foundation (3v3) third-place match 3–2. CSN, a joint team from Hunan University and Jilin University, took third in Advanced (5v5).']],
    ['2026-12-08', 'game0', 'https://hsl.robocup.org/robocup-2027/call-for-participation/', ['2027 年机器人世界杯人形足球组发布参赛通知', 'RoboCup 2027 opens applications for humanoid soccer'], ['国际联赛公布小型组、中型组和大型组的申请条件，参赛队需按组别分别提交材料。', 'The league has published requirements for all three divisions. Teams entering multiple divisions must apply separately.']],
    ['2026-11-29', 'macaoSave', 'https://mp.weixin.qq.com/s/s7wKL_66ZBuEVPbzqnCQ_Q', ['HCL-Dancer 联队夺得澳门邀请赛中型组冠军', 'HCL-Dancer wins the Major Middle title in Macao'], ['浙江大学-香港科技大学（广州）联队 HCL-Dancer 在大学组决赛中以 10 比 6 战胜澳门培正 PCMS-HRG-Alpha。', 'HCL-Dancer, a joint team from Zhejiang University and the Hong Kong University of Science and Technology (Guangzhou), beat PCMS-HRG-Alpha 10–6 in the Major final.']],
    ['2026-10-25', 'italyPitch', events['italy-2026'].url, ['中国农大山海队在罗马夺得意大利公开赛大型组冠军', 'CAU Mountain&Sea wins the Italian Open in Rome'], ['中国农业大学山海队在大型组双循环赛中积 7 分，排名第二。决赛再战榜首 SPQR Team，山海队以 2 比 1 取胜。', 'CAU finished second on seven points in the Large double round robin, then beat leaders SPQR Team 2–1 in the final.']],
    ['2026-08-31', 'beijingTrophy', photoSources.thuBeijing.url, ['清华火神队在北京卫冕大型组 5v5 冠军', 'Tsinghua Hephaestus defends its Large 5v5 title'], ['清华火神队在冰丝带参加 5v5 大型组比赛，决赛以 10 比 1 战胜意大利 SPQR 队。', 'Hephaestus defeated Italy’s SPQR Team 10–1 in the Large 5v5 final at the National Speed Skating Oval.']],
    ['2026-08-29', 'beijingHyperYe', photoSources.hyperYe.url, ['北京石油化工学院 HyperYe 闯入中型组四强', 'HyperYe reaches the Middle 5v5 semifinals in Beijing'], ['HyperYe 在 5v5 中型组四分之一决赛中以 4 比 3 战胜清华大学队，最终获得第四名。', 'Beijing Institute of Petrochemical Technology’s HyperYe edged Tsinghua University 4–3 in the quarterfinals and finished fourth.']],
    ['2026-07-08', 'incheonInvic', photoSources.invic.url, ['武汉大学 Invic 首战世界杯夺得小型组冠军', 'Invic wins Small on its RoboCup debut'], ['小型组决赛中，武汉大学 Invic 以 6 比 3 击败德国汉堡大学 Hamburg Bit-Bots，首次参加世界杯就登上最高领奖台。', 'Wuhan University’s Invic beat Hamburg Bit-Bots 6–3 in the Small Division final on its first trip to RoboCup.']],
    ['2026-07-07', 'match1', links.thu, ['清华火神队夺得世界杯大型组冠军', 'Tsinghua Hephaestus takes the Large Division title'], ['在韩国仁川举行的决赛中，清华火神队以 6 比 2 战胜中国农业大学山海队。', 'Tsinghua Hephaestus beat CAU Mountain&Sea 6–2 in the final in Incheon, South Korea.']],
    ['2026-05-31', 'tianjinGoal', events['tianjin-2026'].url, ['天津邀请赛收官，HRT 和山海队分获小型组、大型组冠军', 'HRT and CAU Mountain&Sea win titles in Tianjin'], ['华中科技大学 HRT 和中国农业大学山海队分别夺得小型组和大型组冠军。清华大学 550W 在中型组获得亚军。', 'HRT took first in Small and CAU Mountain&Sea won Large. Tsinghua University’s 550W placed second in Middle.']],
    ['2026-05-07', 'china1', links.hust, ['华中科技大学 HRT 队获中国赛小型组冠军', 'HUST HRT wins the Small Division in Beijing'], ['华中科技大学 HRT 队首次参加中国赛，在决赛中以 2 比 0 战胜浙江大学队。', 'HUST HRT beat Zhejiang University 2–0 in the final on its first appearance at the China Open.']],
    ['2026-05-07', 'china0', links.buu, ['北京联合大学赤宸队获中国赛中型组亚军', 'Beijing Union University takes second in the Middle Division'], ['北京联合大学两支队伍参加类人组比赛，赤宸队获中型组亚军，川熠队获大型组 3 对 3 第六名。', 'Beijing Union University finished second in the Middle Division and sixth in the Large Division 3-a-side competition.']],
    ['2026-05-07', 'chinaDribble', photoSources.thuChina.url, ['清华火神队淘汰赛三战全胜，拿下中国赛大型组冠军', 'Tsinghua Hephaestus wins Large in Beijing'], ['清华火神队先后以 4 比 1、7 比 2 淘汰农大青禾和上交数字山海，决赛以 8 比 2 战胜北京信息科技大学 I-Kid。', 'After 4–1 and 7–2 wins over CAU and SJTU, Hephaestus beat I-Kid 8–2 in the Large Division final.']],
    ['2026-04-21', 'china2', links.china, ['2026 中国赛赛程及报到须知发布', 'China Open publishes match schedules and check-in details'], ['中国自动化学会机器人竞赛与培训部发布各项目赛程、报到须知和安全承诺书。', 'The organizers released event schedules, team check-in instructions and safety documents for the 2026 competition.']],
    ['2026-03-14', 'germanyFinalists', events['germany-2026'].url, ['浙江大学 ZJUDancer 夺得德国公开赛小型组冠军', 'ZJUDancer takes the German Open Small title'], ['ZJUDancer 与 Hamburg Bit-Bots 在循环赛中战成 1 比 1。两队在决赛再次相遇，浙江大学以 4 比 1 取胜。', 'Zhejiang University’s ZJUDancer drew 1–1 with Hamburg Bit-Bots in the round robin and beat them 4–1 in the final in Cologne.']]
  ];

  HSL.media = { photoSources, galleryPhotos, galleryKeys, groupPhotos, heroKeys, slideKeys, photos, stories };
})();
