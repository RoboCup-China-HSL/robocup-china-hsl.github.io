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
let directory=seed.slice(),me={signed:false,admin:false},remoteError=false;
function pageKey(labels){
 const [top,slug]=routePieces();
 if(top==='team'||top==='teams'&&slug){
    const id=aliases.get(norm(slug||''));
    if(!id){history.replaceState(null,'','#teams');return 'teams'}
    if(route()!=='team/'+id)history.replaceState(null,'','#team/'+id);
    labels.team=esc(trName(id));return 'team'
 }
 if(['desk','results'].includes(top))return top;
 return Object.hasOwn(labels,route())?route():'home'
}
const externalDirectory=()=>'<p class="international">'+ext(src.directory,t('国外队伍请查看国际联赛队伍名录','International teams are listed in the HSL directory'))+'</p>';
const deskLink=(team='',what='file',name=t('上传报名资料','Upload documents'),id='')=>link('desk/'+(team||'choose')+'/'+what+(id?'/'+id:''),name,'pill');
function toolsBar(){
 return '<div class="toolsbar">'+deskLink()+' '+link('results',t('查询成绩','Results'))+' '+link('desk/mine',t('我的提交','My submissions'))+reviewLink()+'</div>'
}
function reviewLink(){return me.admin?link('review',labels().review):''}
function registrationIntro(){return h(t('中国队伍报名资料','Registration documents for Chinese teams'))+
 p(t('选择队伍、赛事和组别，上传报名文件。本站管理员可核对和接收材料。世界杯资格申请需另行提交至国际联赛系统。','Choose a team, event and division. The site administrator can review the files. Apply separately through the international portal for World Championship qualification.'))+toolsBar()}
const findControls=(withEvent=false)=>'<div class="filters teamfilter"><label class="find">'+t('队伍或学校','Team or institution')+'<input id="query" type="search" placeholder="'+t('搜索队名、曾用名或学校','Search names, aliases or institutions')+'" autocomplete="off"></label>'+(withEvent?'<label>'+t('赛事','Event')+'<select id="region">'+qs(routePieces()[1]||'china',[...Object.entries(eventNames()),...Array.from(new Set(directory.map(x=>x.event))).filter(x=>order(x)===-1).map(x=>[x,x])])+'</select></label>':'')+'<label>'+t('组别','Division')+'<select id="division">'+qs('',[['',t('全部组别','All divisions')],...Object.keys(stages).map(x=>[x,level(x)]),...(withEvent?Array.from(new Set(directory.map(x=>x.division))).filter(x=>!Object.hasOwn(stages,x)).map(x=>[x,level(x)]):[])])+'</select></label></div><div class="table-meta"><div id="total" aria-live="polite"></div><button class="bare" id="clear" hidden>'+t('清除筛选','Clear filters')+'</button></div><div id="listing"></div>';
function teamsPanel(chinaOnly=false){
 return '<div class="directory" data-scope="'+(chinaOnly?'china':'teams')+'">'+toolsBar()+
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
 $('#total').textContent=mode==='teams'||mode==='china'?t((count+Number(extra))+' 支中国队伍 · '+rows.length+' 条中国赛报名记录',(count+Number(extra))+' Chinese team'+(count+Number(extra)===1?'':'s')+' · '+rows.length+' China Open '+(rows.length===1?'entry':'entries')):t(count+' 支队伍，'+rows.length+' 条成绩',count+' team'+(count===1?'':'s')+' · '+rows.length+' result'+(rows.length===1?'':'s'));
 $('#clear').hidden=!query&&!div;
 $('#clear').onclick=()=>{$('#query').value='';$('#division').value='';filterTeams()};
 let html='';
 const groups=[...new Set([...Object.keys(stages),...rows.map(x=>x.division)])];
 for(const d of groups){
   const list=rows.filter(x=>x.division===d);
   if(!list.length)continue;
   if(mode==='results')list.sort(byRank);
   const head=ev==='china'?t(['报名队名','学校','线上赛排名','分组','比赛名次'],['Entry','Institution','Online rank','Group','Place']):t(['报名队名','学校','成绩'],['Entry','Institution','Result']);
   html+='<section class="roster-block"><h3>'+esc(level(d))+'</h3>'+tabular(head,list.map(r=>{
     const extraName=r.team==='sjtu-szsh'||r.team==='jlu-aim'||r.team==='cau-mountain-sea'||r.team==='zjudancer'||r.team==='pcms-hrg';
     const name=clubLink(r.team,entryName(r))+(extraName&&entryName(r)!==trName(r.team)?'<small>'+esc(trName(r.team))+'</small>':'');
     return [name,school(r.team),...(ev==='china'?[esc(r.online),esc(r.code)]:[]),'<strong>'+esc(resultText(r))+'</strong>']
   }))+'</section>'
 }
 if(extra)html+='<section class="also"><h3>'+t('其他中国队伍','Other Chinese teams')+'</h3>'+p(clubLink('pcms-hrg')+'　'+school('pcms-hrg'))+'</section>';
 if(!rows.length&&!extra)html=p(t('没有符合条件的记录。','No matching records.'));
 if(mode==='results')html+=p(sourceFor(ev))+(ev==='china'?externalDirectory():'')+p(ext(src.beijing,t('北京大师赛比赛记录','Beijing Masters match records')));
 $('#listing').innerHTML=html+(remoteError?p(t('仅显示初始数据，暂时无法加载审核后的更新。','Published updates could not be loaded. Showing initial records.')):'')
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
   r.evidence?ext(esc(r.evidence),t('来源','Source')):r.event==='changsha'?t('现场计分表','Scoreboard'):link('china',t('中国赛名单','China Open')),
   link('desk/'+id+'/record/'+encodeURIComponent(r.id),t('更正','Correct'))]);
 return h(t('参赛记录','Competition history'))+
 '<div class="history-table">'+tabular(t(['赛事','组别','参赛名','成绩','出处','维护'],['Event','Division','Entry','Result','Source','Edit']),records)+'</div>'+
 (remoteError?p(t('暂时无法读取审核后的更新。','Published updates are temporarily unavailable.')):'')+
 (games?h(t('逐场比分','Match scores'))+games:'')
}
function profile(){
 const id=routePieces()[1],main=trName(id);
 const aka=Array.from(new Set(seed.filter(r=>r.team===id).map(entryName))).filter(n=>n!==main);
 return '<div class="team-info">'+p(school(id))+(aka.length?'<p class="also-names">'+t('参赛用名　','Also entered as ')+aka.map(esc).join(' · ')+'</p>':'')+'</div>'+
 '<div class="toolsbar">'+deskLink(id)+' '+link('desk/'+id+'/record',t('补充成绩','Add result'))+link('desk/mine',t('我的提交','My submissions'))+reviewLink()+'</div>'+
 '<div id="team-records">'+profileRows(id)+'</div>'+p(link('teams',t('全部中国队伍','All Chinese teams')))
}

const apiPath='/api/portal';
const messageFor=code=>({
 auth:t('请先登录。','Please sign in.'),
 denied:t('当前账号无权进行此操作。','You do not have permission for this action.'),
 evidence:t('请填写成绩和有效的 HTTPS 公开来源。','Enter the result and a public HTTPS reference.'),
 missing:t('记录不存在或已撤回。','Record unavailable or withdrawn.'),
 changed:t('记录已更新，请刷新页面后重新核对。','The record has changed. Reload to check the latest version.'),
 file:t('请检查文件格式和文件名。','Check the file format and filename.'),
 fields:t('请检查队伍、赛事、组别和报名队名。','Check the team, event, division and entry name.'),
 large:t('单个文件不能超过 25 MB。','Please use a file of 25 MB or less.'),
 limit:t('提交数量已达上限，请稍后再试。','Submission limit reached. Try again later.')
})[code]||t('服务暂时不可用，请稍后重试。','Service temporarily unavailable. Please try again.');
async function api(q='',data){
 const ret=await fetch(apiPath+q,{cache:'no-store',credentials:'same-origin',...(data?{method:'POST',headers:{'X-HSL-Form':'1'},body:data}:{})});
 const body=await ret.json();
 if(!ret.ok)throw Error(body.error||'service');return body
}
function mergePublished(rows){
 const changes=new Map(rows.map(x=>[x.id,x]));
 directory=seed.map(r=>{
   const edit=changes.get(r.id);
   if(!edit)return r;
   changes.delete(r.id);
   const same=r.entry===edit.entry&&r.event===edit.event&&r.division===edit.division;
   return {...r,...edit,...(same?{}:{cn:null,games:[],swiss:null,code:'',online:''}),...(edit.result!==r.result?{swiss:null}:{})}
 }).concat([...changes.values()])
}
const pathForLogin=()=>'/signin-with-chatgpt?return_to='+encodeURIComponent('/#'+route());
const isTeam=k=>Object.hasOwn(clubs,k);
function portalPage(key){
 if(key==='team')return profile();
 return '<section id="work-area" aria-live="polite"><p>'+t('正在读取资料…','Loading…')+'</p></section>'
}
function submitMenu(id){
 const links=[
  ['desk/'+(id||'choose')+'/file',t('上传报名资料','Upload documents')],
  ['desk/'+(id||'choose')+'/record',t('补充或更正成绩','Add or correct results')],
  ['desk/mine',t('我的提交','My submissions')]
 ];
 if(me.admin)links.push(['review',labels().review]);
 return '<nav class="desk-nav">'+links.map(([k,n])=>link(k,n,route()===k||k.startsWith('desk/')&&k.endsWith('/record')&&route().startsWith(k+'/')?'selected':'')).join('')+(me.signed?'<a target="_top" href="/signout-with-chatgpt?return_to=%2F%23teams">'+t('退出','Sign out')+'</a>':'')+'</nav>'
}
const privacy=()=>'<p class="hint">'+t('报名文件仅提交者和本站管理员可见。管理员可查看登录邮箱以核对身份。上传至本站不代表已向赛事主办方报名。','Only the submitter and the site administrator can access uploaded files. The administrator sees your account email for verification. Uploading here does not register you with an event organizer.')+'</p>';
function showDesk(){
 const [base,slug,action,target]=routePieces(),id=isTeam(slug)?slug:'',review=base==='review',mine=slug==='mine';
 const area=$('#work-area');
 if(!area)return;
 const existing=directory.find(x=>x.id===target&&x.team===id);
 const isRecord=action==='record';
 const title=review?t('待审与已处理记录','Review submissions'):mine?t('我的提交','My submissions'):isRecord?existing?t('更正成绩','Correct result'):t('补充成绩','Add result'):t('上传报名资料','Upload documents');
 let html=submitMenu(id)+h(title)+(id?p(clubLink(id)+'　'+school(id)):'');
 if(!me.signed){
   area.innerHTML=html+(!isRecord?privacy():p(t('提交公开成绩与来源，管理员核对后将在队伍主页更新。','Submit the result and public source for review before publication.')))+
    '<div class="toolsbar"><a class="pill" target="_top" href="'+esc(pathForLogin())+'">'+t('使用 ChatGPT 登录','Sign in with ChatGPT')+'</a>'+link('teams',t('返回队伍列表','Back to teams'))+'</div>';return
 }
 if(review&&!me.admin){area.innerHTML=html+p(messageFor('denied'));return}
 if(mine||review){
   area.innerHTML=html+'<div id="work-list"></div>';loadList(review,0);return
 }
 if(target&&!existing){area.innerHTML=html+p(messageFor('missing'));return}
 const select=(name,cap,values,value='',fixed=false)=>'<label>'+cap+'<select name="'+name+'" required '+(fixed?'disabled':'')+'>'+qs(value,values)+'</select></label>';
 const input=(key,label,initial='',max=90,params='')=>'<label>'+label+'<input required name="'+key+'" maxlength="'+max+'" value="'+esc(initial)+'" '+params+'></label>';
 const fixedEvent=existing?existing.event:'',evKeys=[['',t('选择赛事','Choose event')],...(isRecord?[]:[['RoboCup 2027',t('2027 世界杯 · 纽伦堡','2027 RoboCup · Nuremberg')]]),...Object.entries(eventNames()).reverse(),['other',t('其他赛事（含年份）','Other event with year')]];
 const custom=fixedEvent&&order(fixedEvent)===-1;
 const typ=existing?.division||'';
 const opts=[['',t('选择队伍','Choose team')],...Object.keys(clubs).map(k=>[k,trName(k)+' · '+(en?clubs[k].uni:clubs[k].school)])];
 html+=isRecord?p(t('请提供可公开访问的成绩链接。管理员核对后，成绩、报名队名和来源将显示在队伍主页。','Link to a public result. Once reviewed, the result, entry name and source will appear on the team page.')):privacy();
 html+='<form id="upload" class="edit-form" method="post" enctype="multipart/form-data">'+
 select('team',t('队伍','Team'),opts,id,!!existing)+
 (isRecord?'<label>'+t('要维护的记录','Record to update')+'<select id="revise"></select></label>':'')+
 select('eventKey',t('赛事','Event'),evKeys,custom?'other':fixedEvent)+
 '<div id="custom-event">'+input('event',t('赛事全称及年份','Competition and year'),custom?fixedEvent:'')+'</div>'+
 '<div class="pair">'+input('division',t('组别','Division'),typ,55,'list="categories" placeholder="Small / Middle / Large / 3v3 / 5v5"')+
 '<datalist id="categories">'+['Small','Middle','Large','3v3','5v5','Major · Middle','U19 · Middle'].map(d=>'<option value="'+d+'">'+esc(level(d))+'</option>').join('')+'</datalist>'+
 input('entry',t('报名队名','Entry name'),existing?.entry||(id?clubs[id].en:''))+'</div>'+
 (isRecord?input('result',t('成绩或奖项','Result or award'),existing?.result||'',70,'placeholder="'+t('例：2 或 5–8','e.g. 2 or 5–8')+'"')+input('evidence',t('公开成绩链接','Public result URL'),existing?.evidence||'',600,'type="url" placeholder="https://"'):
 '<label>'+t('选择文件','Choose a file')+'<input name="file" type="file" required accept=".pdf,.docx,.xlsx,.pptx,.zip,.png,.jpg,.jpeg,.mp4"></label><p class="hint">'+t('每次提交一个文件，最大 25 MB。支持 PDF、Word、Excel、PowerPoint、ZIP、PNG、JPG 和 MP4。','One file per submission, up to 25 MB. PDF, DOCX, XLSX, PPTX, ZIP, PNG, JPG and MP4.'))+
 '<button type="submit" class="pill">'+(isRecord?t('提交审核','Submit for review'):t('上传并提交','Upload and submit'))+'</button><div class="response" role="status"></div></form>';
 area.innerHTML=html;
 const f=$('#upload'),fields=f.elements;
 const sync=()=>{$('#custom-event').hidden=fields.eventKey.value!=='other'; fields.event.disabled=$('#custom-event').hidden};
 fields.eventKey.onchange=sync;sync();
 const setRecordOptions=()=>{
   const k=fields.team.value;
   if(isRecord)$('#revise').innerHTML=qs(existing?.id||'',[['',t('新增一条记录','Add a new record')],...directory.filter(r=>r.team===k).map(r=>[r.id,[eventName(r.event),level(r.division),entryName(r),resultText(r)].join(' · ')])]);
 };
 fields.team.onchange=()=>{fields.entry.value=fields.team.value?clubs[fields.team.value].en:'';setRecordOptions()};
 setRecordOptions();
 if(isRecord)$('#revise').onchange=()=>{const v=$('#revise').value;location.hash='desk/'+fields.team.value+'/record'+(v?'/'+encodeURIComponent(v):'')};
 f.onsubmit=async e=>{
   e.preventDefault();
   const out=f.querySelector('.response'),submit=f.querySelector('button');
   const fd=new FormData(f);
   fd.set('team',fields.team.value);
   if(fields.eventKey.value!=='other')fd.set('event',fields.eventKey.value);
   fd.set('action',isRecord?'record':'file');fd.delete('eventKey');
   if(existing){fd.set('target',existing.id);fd.set('previous',existing.version||'')}
   if(!isRecord&&fields.file.files[0]?.size>25*1024*1024){out.textContent=messageFor('large');return}
   submit.disabled=true;out.textContent=t('正在提交，请勿关闭页面…','Submitting. Keep this page open…');
   try{
    const answer=await api('',fd);
    if(!area.isConnected)return;
    area.innerHTML=submitMenu(fields.team.value)+h(t('已提交，等待审核','Submitted for review'))+
     p(esc(fd.get('entry'))+' · '+esc(eventName(fd.get('event')))+' · '+esc(level(fd.get('division'))))+
     p(t('提交编号 ','Submission ID ')+esc(answer.id))+
     '<div class="toolsbar">'+link('desk/mine',t('查看提交状态','Check status'),'pill')+clubLink(fields.team.value)+
     '<button id="again" class="bare">'+t('继续提交','Submit another')+'</button></div>';
    $('#again').onclick=()=>{const hash='desk/'+fields.team.value+'/'+(isRecord?'record':'file');if(hash===route())showDesk();else location.hash=hash};
    area.scrollIntoView()
   }catch(e){out.textContent=messageFor(e.message);submit.disabled=false}
 }
}
const stateNames=()=>({pending:t('待审核','Pending'),received:t('材料已接收','File received'),published:t('已发布','Published'),returned:t('已退回','Returned'),withdrawn:t('已撤回','Withdrawn')});
function taskItem(r,review){
 const old=r.target?directory.find(s=>s.id===r.target):null;
 const file=r.kind==='file';
 const btnAct=(a,txt)=>'<button type="button" class="mini" data-act="'+a+'">'+txt+'</button>';
 let html='<article class="task" data-id="'+esc(r.id)+'"><div class="tasktop"><strong>'+clubLink(r.team)+' · '+(file?t('报名资料','Documents'):r.target?t('成绩更正','Correction'):t('新增成绩','New result'))+'</strong><b>'+stateNames()[r.status]+'</b></div>'+
 p([eventName(r.event),level(r.division),r.entry].map(esc).join(' · '))+
 (old?p(t('现有记录　','Current record · ')+[eventName(old.event),level(old.division),old.entry,resultText(old)].map(esc).join(' · ')):'')+
 (file?r.filename?p('<a href="'+apiPath+'?download='+esc(r.id)+'" download>'+esc(r.filename)+'</a>　'+Math.ceil(r.bytes/1024)+' KB'):'':p(esc(rank(r.result))+'　'+ext(esc(r.evidence),esc(r.evidence))))+
 '<p class="hint">'+(review?esc(r.contact)+' · ':'')+new Date(r.created).toLocaleString(t('zh-CN','en-GB'))+' · '+esc(r.id)+'</p>'+
 (r.note?p(t('审核意见　','Reviewer note · ')+esc(r.note)):'');
 if(r.status==='pending'){
   html+='<div class="actions">'+(review?'<input class="note" maxlength="260" placeholder="'+t('审核意见（选填）','Optional review note')+'" aria-label="'+t('审核意见','Review note')+'">'+btnAct('approve',file?t('确认收件','Confirm receipt'):t('审核并发布','Approve and publish'))+btnAct('return',t('退回','Return')):btnAct('withdraw',t('撤回','Withdraw')))+'</div>'
 }
 if(r.status==='returned')html+=link('desk/'+r.team+'/'+(file?'file':'record')+(r.target?'/'+r.target:''),t('重新提交','Resubmit'));
 return html+'<div role="status"></div></article>'
}
async function loadList(review,page){
 const box=$('#work-list');
 try{
 const data=await api('?'+(review?'review':'mine')+'&page='+page);
 if(!box?.isConnected)return;
 box.innerHTML=(data.rows.length?data.rows.map(x=>taskItem(x,review)).join(''):p(t('暂无提交记录。','No submissions yet.')))+
 '<div class="toolsbar">'+(page?'<button class="bare" id="older">'+t('上一页','Previous')+'</button>':'')+(data.more?'<button class="bare" id="newer">'+t('下一页','Next')+'</button>':'')+'</div>';
 if($('#older'))$('#older').onclick=()=>{loadList(review,page-1);box.scrollIntoView()};
 if($('#newer'))$('#newer').onclick=()=>{loadList(review,page+1);box.scrollIntoView()};
 for(const button of all('[data-act]'))button.onclick=async()=>{
    const act=button.dataset.act;
    if(act==='withdraw'&&!confirm(t('撤回本次提交并删除所附文件？','Withdraw this submission and delete its file?')))return;
    const el=button.closest('.task'),d=new FormData();
    d.set('action',act);d.set('id',el.dataset.id);d.set('note',el.querySelector('.note')?.value||'');
    el.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{await api('',d);if(act==='approve')await refreshPublished();if(box.isConnected)await loadList(review,page)}
    catch(e){el.querySelector('[role=status]').textContent=messageFor(e.message);el.querySelectorAll('button').forEach(b=>b.disabled=false)}
 };
 }catch(e){if(box)box.innerHTML=p(messageFor(e.message))}
}
async function refreshPublished(){
 try{const data=await api('?public');mergePublished(data.rows);remoteError=false}catch{remoteError=true}
}
let serial=0;
async function portalInit(key){
 const stamp=++serial;
 if(!['team','teams','china','results','desk','review','registration'].includes(key))return;
 if(['desk','review'].includes(key)){
   try{const [who]=await Promise.all([api('?session'),refreshPublished()]);if(stamp!==serial)return;me=who;showDesk()}
   catch{if(stamp===serial)$('#work-area').innerHTML=p(messageFor('service'))}
   return
 }
 if(key==='registration')return;
 await refreshPublished();if(stamp!==serial)return;
 if(key==='team'){
   const area=$('#team-records');if(area&&!area.querySelector('[open]'))area.innerHTML=profileRows(routePieces()[1])
 }else if($('#query')){
   const sel=$('#region');
   if(sel){
     const pick=routePieces()[1],allEvents=[...new Set([...eventList(),...directory.map(r=>r.event)])];
     sel.innerHTML=qs(pick,allEvents.map(x=>[x,eventName(x)]));
     sel.onchange=()=>{ $('#division').value='';filterTeams() };
   }
   filterTeams()
 }
}

