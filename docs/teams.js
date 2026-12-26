'use strict';
const {clubs,rows:seed,sources}=roster;
const stages={Small:0,Middle:1,Large:2};
const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const trName=k=>en?clubs[k].en:clubs[k].cn;
const clubLink=(id,name=trName(id))=>link('team/'+id,esc(name));
const routePieces=()=>{try{return decodeURIComponent(route()).split('/')}catch{return []}};
const norm=s=>String(s).toLowerCase().replace(/[\s_.&–-]/g,'');
const aliases=new Map();
for(const [id,c] of Object.entries(clubs)){
 for(const n of [id,c.cn,c.en,...seed.filter(r=>r.team===id).flatMap(r=>[r.entry,r.cn]).filter(Boolean)])aliases.set(norm(n),id)
}
for(const n of ['梧渊队','jlu-phoenix'])aliases.set(norm(n),'jlu-aim');
for(const n of ['数字山海','sjtu-szsh-1','sjtu-shanhai'])aliases.set(norm(n),'sjtu-szsh');
for(const n of ['农大青禾','农大云川','农大山海','cau-mountain-and-sea'])aliases.set(norm(n),'cau-mountain-sea');
const eventNames=()=>({
 china:t('2026 中国赛 · 北京','2026 China Open · Beijing'),
 tianjin:t('2026 RCAP 天津','2026 RCAP Tianjin'),
 incheon:t('2026 世界杯 · 仁川','2026 RoboCup · Incheon'),
 macao:t('2026 RCAP 澳门','2026 RCAP Macao'),
 changsha:t('2026 RCAP 长沙','2026 RCAP Changsha')
});
const eventName=x=>Object.hasOwn(eventNames(),x)?eventNames()[x]:x;
const level=x=>Object.hasOwn(stages,x)?divisions()[stages[x]]:x==='Open Research Challenge'?t('开放研究挑战赛',x):x==='Major · Middle'?t('大学组 · 中型组',x):x==='U19 · Middle'?t('U19 · 中型组',x):x;
function ordinal(n){const m=n%100;return n+((m>=11&&m<=13)?'th':({1:'st',2:'nd',3:'rd'})[n%10]||'th')}
const rank=x=>x==='Best TDP'?t('最佳技术文档奖','Best Team Description Paper'):({'1':t('冠军','1st'),'2':t('亚军','2nd'),'3':t('季军','3rd')})[Number(x)]||(/^\d+(–\d+)?$/.test(x)?t('第 '+x+' 名',x.includes('–')?x:ordinal(x)):x);
const entryName=r=>en?r.entry:r.cn||r.entry;
const resultText=r=>r.swiss&&r.event==='changsha'&&r.result!=='3'?t('瑞士轮第 '+r.swiss+' 名','Swiss rank '+r.swiss):rank(r.result);
const eventList=()=>Object.keys(eventNames());
const order=x=>eventList().indexOf(x);
const qs=(x,vals)=>vals.map(([v,n])=>'<option value="'+esc(v)+'"'+(v===x?' selected':'')+'>'+esc(n)+'</option>').join('');
const directory=seed;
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
const findControls=(withEvent=false)=>'<div class="filters teamfilter"><label class="find">'+t('队伍或学校','Team or institution')+'<input id="query" type="search" placeholder="'+t('搜索队名、曾用名或学校','Search names, aliases or institutions')+'" autocomplete="off"></label>'+(withEvent?'<label>'+t('赛事','Event')+'<select id="region">'+qs(routePieces()[1]||'china',[...Object.entries(eventNames()),...Array.from(new Set(directory.map(x=>x.event))).filter(x=>order(x)===-1).map(x=>[x,x])])+'</select></label>':'')+'<label>'+t('组别','Division')+'<select id="division">'+qs('',[['',t('全部组别','All divisions')],...Object.keys(stages).map(x=>[x,level(x)]),...(withEvent?Array.from(new Set(directory.map(x=>x.division))).filter(x=>!Object.hasOwn(stages,x)).map(x=>[x,level(x)]):[])])+'</select></label></div><div class="table-meta"><div id="total" aria-live="polite"></div><button class="bare" id="clear" hidden>'+t('清除筛选','Clear filters')+'</button></div><div id="listing"></div>';
function teamsPanel(chinaOnly=false){
 return '<div class="directory" data-scope="'+(chinaOnly?'china':'teams')+'">'+p(link('results',t('查询各项赛事成绩','Browse results')))+
 h(t('2026 中国赛参赛名单','2026 China Open entries'))+findControls()+externalDirectory()+'</div>'
}
function results(){
 return '<div class="directory" data-scope="results">'+p(t('点击队名查看参赛记录及逐场比分。仅列出已核实的成绩。','Open a team to view its history and match scores. Only verified results are listed.'))+findControls(true)+'</div>'
}
function searchData(id){
 const c=clubs[id];return norm([id,...Object.values(c),...directory.filter(x=>x.team===id).flatMap(r=>[r.cn,r.entry]),...Array.from(aliases).filter(x=>x[1]===id).map(x=>x[0])].join('|'))
}
function sourceFor(event){
 const refs={
  china:link('china',t('中国赛赛事信息','China Open information')),
  incheon:ext(sources.incheon,t('HSL 官方排名及比分','HSL standings and scores')),
  tianjin:ext(sources.tianjin,t('天津邀请赛获奖名单（PDF）','Tianjin award list (PDF)')),
  macao:ext(sources.mo,t('澳门赛完整比分','Macao scores'))+' · '+ext(sources.pcms,t('培正中学获奖记录','Pui Ching awards')),
  changsha:ext(sources.changsha,t('长沙邀请赛赛事报道','Changsha tournament report'))};
 return Object.hasOwn(refs,event)?refs[event]:''
}
function byRank(a,b){return (parseInt(a.result)||999)-(parseInt(b.result)||999)}
const school=id=>esc(en?clubs[id].uni:clubs[id].school);
function filterTeams(){
 const mode=$('.directory').dataset.scope,query=norm($('#query').value),div=$('#division').value,ev=$('#region')?.value||'china';
 if(mode==='results'&&route()!=='results/'+encodeURIComponent(ev)&&(!routePieces()[1]||order(routePieces()[1])>=0||directory.some(r=>r.event===routePieces()[1])))history.replaceState(null,'','#results/'+encodeURIComponent(ev));
 const include=id=>!query||searchData(id).includes(query);
 const inDiv=d=>!div||d===div||(['Major · Middle','U19 · Middle'].includes(d)&&div==='Middle');
 let rows=directory.filter(r=>r.event===ev&&include(r.team)&&inDiv(r.division));
 const extra=mode==='teams'&&include('pcms-hrg')&&directory.some(x=>x.team==='pcms-hrg'&&inDiv(x.division));
 const count=new Set(rows.map(x=>x.team)).size;
 $('#total').textContent=mode==='teams'||mode==='china'?t((count+Number(extra))+' 支中国队伍 · '+rows.length+' 条中国赛参赛记录',(count+Number(extra))+' Chinese team'+(count+Number(extra)===1?'':'s')+' · '+rows.length+' China Open '+(rows.length===1?'entry':'entries')):t(count+' 支队伍，'+rows.length+' 条成绩',count+' team'+(count===1?'':'s')+' · '+rows.length+' result'+(rows.length===1?'':'s'));
 $('#clear').hidden=!query&&!div;
 $('#clear').onclick=()=>{$('#query').value='';$('#division').value='';filterTeams()};
 let html='';
 const groups=[...new Set([...Object.keys(stages),...rows.map(x=>x.division)])];
 for(const d of groups){
   const list=rows.filter(x=>x.division===d);
   if(!list.length)continue;
   if(mode==='results')list.sort(byRank);
   const head=ev==='china'?t(['参赛队名','学校','线上赛排名','分组','比赛名次'],['Entry','Institution','Online rank','Group','Place']):t(['参赛队名','学校','成绩'],['Entry','Institution','Result']);
   html+='<section class="roster-block"><h3>'+esc(level(d))+'</h3>'+tabular(head,list.map(r=>{
     const extraName=r.team==='sjtu-szsh'||r.team==='jlu-aim'||r.team==='cau-mountain-sea'||r.team==='zjudancer'||r.team==='pcms-hrg';
     const name=clubLink(r.team,entryName(r))+(extraName&&entryName(r)!==trName(r.team)?'<small>'+esc(trName(r.team))+'</small>':'');
     return [name,school(r.team),...(ev==='china'?[esc(r.online),esc(r.code)]:[]),'<strong>'+esc(resultText(r))+'</strong>']
   }))+'</section>'
 }
 if(extra)html+='<section class="also"><h3>'+t('其他中国队伍','Other Chinese teams')+'</h3>'+p(clubLink('pcms-hrg')+'　'+school('pcms-hrg'))+'</section>';
 if(!rows.length&&!extra)html=p(t('没有符合条件的记录。','No matching records.'));
 if(mode==='results')html+=p(sourceFor(ev))+(ev==='china'?externalDirectory():'')+p(ext(src.beijing,t('北京大师赛比赛记录','Beijing Masters match records')));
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
 return '<details class="fixtures"><summary>'+esc(eventName(r.event))+' · '+esc(level(r.division))+' · '+esc(r.entry)+' <span>'+t(r.games.length+' 场',r.games.length+' matches')+'</span></summary>'+
 tabular(t(['阶段','本队','比分','对手'],['Stage','Team','Score','Opponent']),list)+p(sourceFor(r.event))+'</details>'
}
function profileRows(id){
 const rows=directory.filter(x=>x.team===id).sort((a,b)=>order(b.event)-order(a.event));
 const games=rows.map(scores).join('');
 const records=rows.map(r=>[
   order(r.event)>=0?link('results/'+r.event,esc(eventName(r.event))):esc(r.event),
   esc(level(r.division))+(r.code?'<small>'+esc(r.code)+' · '+t('线上赛第 '+r.online+' 名','Online rank '+r.online)+'</small>':''),
   esc(entryName(r)),'<strong>'+esc(resultText(r))+'</strong>',
   r.evidence?ext(esc(r.evidence),t('来源','Source')):r.event==='changsha'?t('现场计分表','Scoreboard'):link('china',t('中国赛名单','China Open'))]);
 return h(t('参赛记录','Competition history'))+
 '<div class="history-table">'+tabular(t(['赛事','组别','参赛名','成绩','出处'],['Event','Division','Entry','Result','Source']),records)+'</div>'+
 (games?h(t('逐场比分','Match scores'))+games:'')
}
function profile(){
 const id=routePieces()[1],main=trName(id);
 const aka=Array.from(new Set(seed.filter(r=>r.team===id).map(entryName))).filter(n=>n!==main);
 return '<div class="team-info">'+p(school(id))+(aka.length?'<p class="also-names">'+t('参赛用名　','Also entered as ')+aka.map(esc).join(' · ')+'</p>':'')+'</div>'+
 '<div id="team-records">'+profileRows(id)+'</div>'+p(link('teams',t('全部中国队伍','All Chinese teams')))
}
