'use strict';
const {clubs,rows:seed,sources}=roster;
const stages={Small:0,Middle:1,Large:2};
const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const trName=k=>en?clubs[k].en:clubs[k].cn;
const clubLink=(id,name=trName(id))=>link('team/'+id,esc(name));
const routePieces=()=>{try{return decodeURIComponent(route()).split('/')}catch{return []}};
const norm=s=>String(s).toLowerCase().replace(/[\s_.&·–-]/g,'');
// A joint entry counts once in the standings and belongs to every member's history.
const participants=r=>r.teams||[r.team];
const teamRecords=new Map(Object.keys(clubs).map(id=>[id,[]]));
for(const r of seed)for(const id of participants(r))teamRecords.get(id).push(r);

const aliases=new Map();
for(const [id,c] of Object.entries(clubs)){
 for(const n of [id,c.cn,c.en,...teamRecords.get(id).filter(r=>!r.teams).flatMap(r=>[r.entry,r.cn]).filter(Boolean)])aliases.set(norm(n),id)
}
for(const n of ['梧渊队','jlu-phoenix'])aliases.set(norm(n),'jlu-aim');
for(const n of ['数字山海','sjtu-szsh-1','sjtu-shanhai'])aliases.set(norm(n),'sjtu-szsh');
for(const n of ['农大青禾','农大云川','农大山海','cau-mountain-and-sea'])aliases.set(norm(n),'cau-mountain-sea');
// Full event labels for the filters and short labels for the directory.
const competitions={
 china:['2026 中国赛 · 北京','2026 China Open · Beijing','中国赛','China Open'],
 tianjin:['2026 RCAP 天津','2026 RCAP Tianjin','RCAP 天津','RCAP Tianjin'],
 incheon:['2026 世界杯 · 仁川','2026 RoboCup · Incheon','仁川世界杯','Incheon'],
 beijing:['2026 RCAP 北京大师赛','2026 RCAP Beijing Masters','RCAP 北京','RCAP Beijing'],
 macao:['2026 RCAP 澳门','2026 RCAP Macao','RCAP 澳门','RCAP Macao'],
 changsha:['2026 RCAP 长沙','2026 RCAP Changsha','RCAP 长沙','RCAP Changsha']
};
const eventList=()=>Object.keys(competitions);
const eventName=id=>Object.hasOwn(competitions,id)?t(competitions[id][0],competitions[id][1]):id;
const eventShort=id=>t(competitions[id][2],competitions[id][3]);
const eventSearch=Object.fromEntries(Object.entries(competitions).map(([ev,labels])=>{
 const keywords=[ev,...labels];
 if(labels[0].includes('RCAP'))keywords.push('亚太','Asia Pacific',ev==='beijing'?'北京大师赛':'邀请赛');
 if(ev==='macao')keywords.push('Macau');
 if(ev==='incheon')keywords.push('World Cup','World Championship','2026仁川');
 return [ev,norm(keywords.join('|'))]
}));
const configurations={Foundation:'3v3',Advanced:'5v5'};
const configurationLabel=key=>key+' ('+configurations[key]+')';
const sizeKeywords={Small:['s','small','小型','小型组','小尺寸','小尺寸组'],Middle:['m','middle','中型','中型组','中尺寸','中尺寸组'],Large:['l','large','大型','大型组','大尺寸','大尺寸组']};
const sizeTerms=new Map(Object.entries(sizeKeywords).flatMap(([size,terms])=>terms.map(term=>[term,size])));
const level=x=>Object.hasOwn(stages,x)?divisions()[stages[x]]:x==='Open Research Challenge'?t('开放研究挑战赛',x):x==='Major · Middle'?t('大学组 · 中型组',x):x==='U19 · Middle'?t('U19 · 中型组',x):x;
const entryLevel=r=>level(r.division)+(r.configuration?' · '+configurationLabel(r.configuration):'');
function ordinal(n){const m=n%100;return n+((m>=11&&m<=13)?'th':({1:'st',2:'nd',3:'rd'})[n%10]||'th')}
const rank=x=>x==='Best TDP'?t('最佳技术文档奖','Best Team Description Paper'):({'1':t('冠军','1st'),'2':t('亚军','2nd'),'3':t('季军','3rd')})[Number(x)]||(/^\d+(–\d+)?$/.test(x)?t('第 '+x+' 名',x.includes('–')?x:ordinal(x)):x);
const entryName=r=>en?r.entry:r.cn||r.entry;
const resultText=r=>!r.result?'—':r.swiss&&r.event==='changsha'&&r.result!=='3'?t('瑞士轮第 '+r.swiss+' 名','Swiss rank '+r.swiss):rank(r.result);
const order=x=>eventList().indexOf(x);
const qs=(x,vals)=>vals.map(([v,n])=>'<option value="'+esc(v)+'"'+(v===x?' selected':'')+'>'+esc(n)+'</option>').join('');
function pageKey(labels){
 const [top,slug]=routePieces();
 if(top==='team'||top==='teams'&&slug){
    const id=aliases.get(norm(slug||''));
    if(!id){history.replaceState(null,'','#teams');return 'teams'}
    if(route()!=='team/'+id)history.replaceState(null,'','#team/'+id);
    labels.team=esc(trName(id));return 'team'
 }
 if(top==='results')return top;
 return Object.hasOwn(labels,route())?route():'home'
}
const externalDirectory=()=>'<p class="international">'+ext(src.directory,t('国外队伍请查看国际联赛队伍名录','International teams are listed in the HSL directory'))+'</p>';
function findControls(mode){
 const teams=mode==='teams',results=mode==='results';
 const events=eventList().map(ev=>[ev,eventName(ev)]);
 if(teams)events.unshift(['',t('全部赛事','All events')]);
 const groups=Object.keys(stages).map(d=>[d,(teams?d[0]+' · ':'')+level(d)]);
 const configOptions=teams||results?'<optgroup label="'+t('大型组赛制','Large configurations')+'">'+
   qs('',Object.keys(configurations).map(key=>[key,configurationLabel(key)]))+'</optgroup>':'';
 if(results){
  for(const d of new Set(seed.map(r=>r.division)))if(!Object.hasOwn(stages,d))groups.push([d,level(d)])
 }
 const label=teams?t('关键词','Search'):t('队伍或学校','Team or institution');
 const placeholder=teams?t('队名、曾用名、学校、赛事或组别','Team, alias, school, event or division'):t('搜索队名、曾用名或学校','Search names, aliases or institutions');
 return '<div class="filters teamfilter"><label class="find">'+label+'<input id="query" type="search" placeholder="'+placeholder+'" autocomplete="off"></label>'+
   (mode==='china'?'':'<label>'+t('赛事','Event')+'<select id="region">'+qs(results?routePieces()[1]||'china':'',events)+'</select></label>')+
   '<label>'+t('组别','Division')+'<select id="division">'+qs('',[['',t('全部组别','All divisions')],...groups])+configOptions+'</select></label></div>'+
   '<div class="table-meta"><div id="total" aria-live="polite"></div><button class="bare" id="clear" hidden>'+t('清除筛选','Clear filters')+'</button></div><div id="listing"></div>'
}
function teamsPanel(chinaOnly=false){
 const mode=chinaOnly?'china':'teams';
 const resultsLink=link('results',t('查询各项赛事成绩','Browse results'));
 const intro=chinaOnly?p(resultsLink)+h(t('2026 中国赛参赛名单','2026 China Open entries')):
   '<div class="directory-intro">'+t('按英文队名 A–Z 排列','English team name, A–Z')+resultsLink+'</div>';
 return '<div class="directory" data-scope="'+mode+'">'+intro+findControls(mode)+externalDirectory()+'</div>'
}
function results(){
 return '<div class="directory" data-scope="results">'+p(t('点击队名查看参赛记录及逐场比分。仅列出已核实的成绩。','Open a team to view its history and match scores. Only verified results are listed.'))+findControls('results')+'</div>'
}
const school=id=>esc(en?clubs[id].uni:clubs[id].school);
const sizeOf=d=>d==='Major · Middle'||d==='U19 · Middle'?'Middle':d;
const matchesDivision=(r,filter)=>!filter||r.division===filter||sizeOf(r.division)===filter||r.configuration===filter;
const teamIds=Object.keys(clubs).sort((a,b)=>clubs[a].en.localeCompare(clubs[b].en,'en',{sensitivity:'base',ignorePunctuation:true}));
const teamSearch=new Map(teamIds.map(id=>[id,norm([
 id,...Object.values(clubs[id]),...teamRecords.get(id).flatMap(r=>[r.cn,r.entry]),
 ...Array.from(aliases).filter(([,team])=>team===id).map(([name])=>name)
].join('|'))]));

function matchingTeams(query,event,division){
 const words=query.trim().split(/\s+/).map(norm).filter(Boolean);
 const sizes=words.filter(w=>sizeTerms.has(w)).map(w=>sizeTerms.get(w));
 const terms=words.filter(w=>!sizeTerms.has(w));
 const venues=terms.includes('rcap')?terms.filter(w=>Object.values(eventSearch).some(text=>text.includes(w))):[];
 return teamIds.filter(id=>{
  // When a city follows RCAP, match the venue even if the school is in that city.
  const keywords=terms.filter(w=>venues.includes(w)||!teamSearch.get(id).includes(w));
  if(!event&&!division&&!keywords.length&&!sizes.length)return true;
  // Both filters refer to the same entry, even for multi-division teams.
  return teamRecords.get(id).some(r=>{
   const size=sizeOf(r.division);
   if(event&&event!==r.event)return false;
   if(!matchesDivision(r,division)||sizes.some(d=>d!==size))return false;
   const tags=eventSearch[r.event]+'|'+norm(r.division)+(r.configuration?
     '|'+norm(r.configuration)+'|'+configurations[r.configuration]+'|'+configurations[r.configuration].replace('v','对'):'');
   return keywords.every(w=>tags.includes(w))
  })
 })
}
function teamSummary(id,event,division){
 const club=clubs[id],entries=teamRecords.get(id).filter(r=>!event||r.event===event);
 const name=clubLink(id,club.en)+(!en&&club.cn!==club.en?'<small>'+esc(club.cn)+'</small>':'');
 const sizes=new Set(entries.map(r=>sizeOf(r.division)));
 const badges=Object.keys(stages).filter(d=>sizes.has(d)).map(d=>
   '<abbr title="'+level(d)+'">'+d[0]+'</abbr>').join('');
 const events=eventList().map(ev=>{
   const rows=entries.filter(r=>r.event===ev);
   if(!rows.length)return '';
   const played=Object.keys(configurations).filter(key=>rows.some(r=>r.configuration===key)&&
     (!Object.hasOwn(configurations,division)||division===key));
   const suffix=played.length?' ('+played.join(' / ')+')':'';
   return '<span title="'+esc(eventName(ev))+'">'+esc(eventShort(ev)+suffix)+'</span>'
 }).join('');
 return [name,school(id),'<div class="team-sizes">'+(badges||'—')+'</div>','<div class="team-events">'+events+'</div>']
}
function showDirectory(query,event,division){
 const ids=matchingTeams(query,event,division);
 $('#total').textContent=t(ids.length+' 支队伍',ids.length+(ids.length===1?' team':' teams'));
 const head=[t('队伍','Team'),t('学校','Institution'),t('参赛组别','Divisions'),t('参加过的赛事','Events')];
 $('#listing').innerHTML=ids.length?tabular(head,ids.map(id=>teamSummary(id,event,division))):
   p(t('没有匹配的队伍，请更换关键词或清除筛选。','No matching teams. Try another keyword or clear the filters.'))
}
function sourceFor(event){
 const refs={
  china:link('china',t('中国赛赛事信息','China Open information')),
  incheon:ext(sources.incheon,t('HSL 官方排名及比分','HSL standings and scores')),
  tianjin:ext(sources.tianjin,t('天津邀请赛获奖名单（PDF）','Tianjin award list (PDF)')),
  beijing:ext(sources.beijing,t('北京大师赛获奖名单（PDF）','Beijing Masters awards (PDF)'))+' · '+ext(src.beijing,t('国际队比赛记录','International tournament results')),
  macao:ext(sources.mo,t('澳门赛完整比分','Macao scores'))+' · '+ext(sources.pcms,t('培正中学获奖记录','Pui Ching awards')),
  changsha:ext(sources.changsha,t('长沙邀请赛赛事报道','Changsha tournament report'))};
 return Object.hasOwn(refs,event)?refs[event]:''
}
function byRank(a,b){return (parseInt(a.result)||999)-(parseInt(b.result)||999)}
function filterTeams(){
 const mode=$('.directory').dataset.scope,raw=$('#query').value,div=$('#division').value;
 const ev=mode==='china'?'china':$('#region').value;
 $('#clear').hidden=!raw&&!div&&!(mode==='teams'&&ev);
 $('#clear').onclick=()=>{
  $('#query').value='';$('#division').value='';
  if(mode==='teams')$('#region').value='';
  filterTeams()
 };
 if(mode==='teams')return showDirectory(raw,ev,div);
 if(mode==='results'&&route()!=='results/'+encodeURIComponent(ev)&&(!routePieces()[1]||eventList().includes(routePieces()[1])))history.replaceState(null,'','#results/'+encodeURIComponent(ev));
 const query=norm(raw);
 const rows=seed.filter(r=>r.event===ev&&matchesDivision(r,div)&&
   participants(r).some(id=>teamSearch.get(id).includes(query)));
 const count=new Set(rows.flatMap(participants)).size;
 $('#total').textContent=mode==='china'?t(count+' 支中国队伍 · '+rows.length+' 条中国赛参赛记录',count+' Chinese team'+(count===1?'':'s')+' · '+rows.length+' China Open '+(rows.length===1?'entry':'entries')):t(count+' 支队伍，'+rows.length+' 条成绩',count+' team'+(count===1?'':'s')+' · '+rows.length+' result'+(rows.length===1?'':'s'));
 let html='';
 // Each configuration has its own standings within the same size division.
 const groupKey=r=>r.configuration?r.division+' / '+r.configuration:r.division;
 const groups=[...new Set([...Object.keys(stages),...rows.map(groupKey)])];
 for(const d of groups){
   const list=rows.filter(x=>groupKey(x)===d);
   if(!list.length)continue;
   if(mode==='results')list.sort(byRank);
   const head=ev==='china'?t(['参赛队名','学校','线上赛排名','分组','比赛名次'],['Entry','Institution','Online rank','Group','Place']):t(['参赛队名','学校','成绩'],['Entry','Institution','Result']);
   html+='<section class="roster-block"><h3>'+esc(entryLevel(list[0]))+'</h3>'+tabular(head,list.map(r=>{
     const name=r.teams?esc(r.entry)+'<small>'+r.teams.map(id=>clubLink(id)).join(' · ')+'</small>':
       clubLink(r.team,entryName(r))+(entryName(r)!==trName(r.team)?'<small>'+esc(trName(r.team))+'</small>':'');
     return [name,participants(r).map(school).join(' · '),...(ev==='china'?[esc(r.online),esc(r.code)]:[]),'<strong>'+esc(resultText(r))+'</strong>']
   }))+'</section>'
 }
 if(!rows.length)html=p(t('没有符合条件的记录。','No matching records.'));
 if(mode==='results'){
  const note=ev==='incheon'?t('。官网以区间列出的名次，本站按区间内的队伍顺序逐一列出。','. For grouped places, individual ranks follow the order of teams in the HSL standings.'):'';
  html+=p(sourceFor(ev)+note)+(ev==='china'?externalDirectory():'')
 }
 $('#listing').innerHTML=html
}
function roundName(v){
 if(en)return v;
 if(v.startsWith('Round '))return '第 '+v.slice(6)+' 轮';
 return ({'Play-In':'附加赛','Quarter-Final':'四分之一决赛','Semi-Final':'半决赛','Third':'季军赛','Final':'决赛'})[v]||v
}
function scores(r){
 if(!r.games?.length)return '';
 const list=r.games.map(([stage,a,score,b])=>{
    const reversed=b===r.entry,display=reversed?score.split(':').reverse().join(':'):score;
    return [esc(roundName(stage)),esc(r.entry),'<b>'+esc(display)+'</b>',esc(reversed?a:b)]
 });
 return '<details class="fixtures"><summary>'+esc(eventName(r.event))+' · '+esc(entryLevel(r))+' · '+esc(r.entry)+' <span>'+t(r.games.length+' 场',r.games.length+' matches')+'</span></summary>'+
 tabular(t(['阶段','本队','比分','对手'],['Stage','Team','Score','Opponent']),list)+p(sourceFor(r.event))+'</details>'
}
function profileRows(id){
 const rows=teamRecords.get(id).slice().sort((a,b)=>order(b.event)-order(a.event));
 const games=rows.map(scores).join('');
 const records=rows.map(r=>[
   order(r.event)>=0?link('results/'+r.event,esc(eventName(r.event))):esc(r.event),
   esc(entryLevel(r))+(r.code?'<small>'+esc(r.code)+' · '+t('线上赛第 '+r.online+' 名','Online rank '+r.online)+'</small>':''),
   esc(entryName(r))+(r.teams?'<small>'+t('联队成员','Joint team')+' · '+r.teams.map(member=>clubLink(member)).join(' / ')+'</small>':''),'<strong>'+esc(resultText(r))+'</strong>',
   r.evidence?ext(esc(r.evidence),t('来源','Source')):r.event==='changsha'?t('现场计分表','Scoreboard'):link('china',t('中国赛名单','China Open'))]);
 return h(t('参赛记录','Competition history'))+
 '<div class="history-table">'+tabular(t(['赛事','组别','参赛名','成绩','出处'],['Event','Division','Entry','Result','Source']),records)+'</div>'+
 (games?h(t('逐场比分','Match scores'))+games:'')
}
function profile(){
 const id=routePieces()[1],main=trName(id);
 const aka=Array.from(new Set(teamRecords.get(id).map(entryName))).filter(n=>n!==main);
 return '<div class="team-info">'+(school(id)?p(school(id)):'')+(aka.length?'<p class="also-names">'+t('参赛用名　','Also entered as ')+aka.map(esc).join(' · ')+'</p>':'')+'</div>'+
 '<div id="team-records">'+profileRows(id)+'</div>'+p(link('teams',t('全部中国队伍','All Chinese teams')))
}
