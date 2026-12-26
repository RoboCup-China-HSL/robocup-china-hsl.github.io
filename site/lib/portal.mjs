import base from './roster.json' with { type: "json" };
const noStore = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie'};
const json=(obj,status=200)=>Response.json(obj,{status,headers:noStore});
const error=(code,status=400)=>json({error:code},status);
const max=25*1024*1024;
const part=(x,limit)=>typeof x==='string' && x.trim().length<=limit && !/[\u0000-\u001f\u007f]/.test(x) ? x.trim() : '';
const key=id=>'registrations/'+id;
const signatures={pdf:'255044462d',png:'89504e470d0a1a0a',jpg:'ffd8ff',jpeg:'ffd8ff',docx:'504b0304',xlsx:'504b0304',zip:'504b0304',pptx:'504b0304',mp4:'66747970'};
function isSource(s){
 try{const url=new URL(s);return /^https:\/\//i.test(s)&&url.protocol==='https:'&&!url.username&&!url.password&&!!url.hostname}catch{return false}
}
async function validFile(f){
 const ext=f.name.split('.').pop().toLowerCase();
 if(!Object.hasOwn(signatures,ext)||!f.name.includes('.'))return false;
 const magic=Array.from(new Uint8Array(await f.slice(0,12).arrayBuffer()),v=>v.toString(16).padStart(2,'0')).join('');
 return magic.startsWith(signatures[ext],ext==='mp4'?8:0);
}
const readFields='id,team,kind,event,division,entry,result,evidence,filename,bytes,status,created,target,note';
const visibleFields='id,team,version,event,division,entry,result,evidence';
export async function servePortal(req, env, user){
 try{
   const db=env.DB,bucket=env.BUCKET;
   const url=new URL(req.url), query=url.searchParams;
   const stmt=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql);
   const uid=user?.userId;
   const admin=!!(uid&&user.email&&env.HSL_REVIEWER_EMAIL&&user.email.trim().toLowerCase()===env.HSL_REVIEWER_EMAIL.trim().toLowerCase());
   if(req.method==='GET'&&query.has('public')){
      const {results}=await stmt('SELECT '+visibleFields+' FROM history ORDER BY changed ASC').all();
      return json({rows:results});
   }
   if(req.method==='GET'&&query.has('session')) return json({signed:!!uid,admin});
   if(!uid)return error('auth',401);
   if(req.method==='GET'){
     if(query.has('download')){
       const doc=await stmt("SELECT owner,id,filename FROM submissions WHERE kind='file' AND id=? AND status<>'withdrawn'",query.get('download')).first();
       if(!doc||(!admin&&uid!==doc.owner))return error('missing',404);
       const obj=await bucket.get(key(doc.id));
       if(!obj)return error('missing',404);
       return new Response(obj.body,{headers:{...noStore,'Content-Type':'application/octet-stream','Content-Security-Policy':'sandbox',"Content-Disposition":"attachment; filename*=UTF-8''"+encodeURIComponent(doc.filename).replace(/['()*]/g,ch=>'%'+ch.charCodeAt(0).toString(16))}});
     }
     const review=query.has('review');
     if(review&&!admin)return error('denied',403);
     const page=Math.max(0,Math.min(100000,Number.parseInt(query.get('page'))||0));
     const rows=review?
       await stmt("SELECT "+readFields+",contact FROM submissions ORDER BY (status='pending') DESC, created DESC LIMIT 31 OFFSET ?",page*30).all():
       await stmt('SELECT '+readFields+' FROM submissions WHERE owner=? ORDER BY created DESC LIMIT 31 OFFSET ?',uid,page*30).all();
     return json({admin,rows:rows.results.slice(0,30),more:rows.results.length>30});
   }
   if(req.method!=='POST'||req.headers.get('X-HSL-Form')!=='1')return error('denied',403);
   const origin=req.headers.get('origin');
   if((origin&&origin!==url.origin&&req.headers.get('sec-fetch-site')!=='same-origin')||
     (req.headers.has('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin'))return error('denied',403);
   const length=Number(req.headers.get('content-length')||0);
   if(length>max+65536)return error('large',413);
   if(!req.headers.get('Content-Type')?.startsWith('multipart/form-data;'))return error('fields');
   let form;try{form=await req.formData()}catch{return error('fields')}
   const field=(name,limit=90)=>part(form.get(name),limit);
   const action=field('action'),id=field('id');
   if(action==='withdraw'){
      const rec=await stmt("SELECT id,kind FROM submissions WHERE owner=? AND id=? AND status='pending'",uid,id).first();
      if(!rec)return error('missing',404);
      const ret=await stmt("UPDATE submissions SET status='withdrawn', filename='', contact='', bytes=0 WHERE id=? AND owner=? AND status='pending'",id,uid).run();
      if(!ret.meta.changes)return error('changed',409);
      if(rec.kind==='file')await bucket.delete(key(id));
      return json({ok:true});
   }
   if(['approve','return'].includes(action)){
     if(!admin)return error('denied',403);
     const rec=await stmt("SELECT * FROM submissions WHERE id=? AND status='pending'",id).first();
     if(!rec)return error('changed',409);
     const note=field('note',260);
     const finish=stmt("UPDATE submissions SET status=?, note=? WHERE id=? AND status='pending'",
       action==='return'?'returned':rec.kind==='file'?'received':'published',note,id);
     if(action==='return'||rec.kind==='file'){
        const ret=await finish.run();
        return ret.meta.changes?json({ok:true}):error('changed',409);
     }
     const dest=rec.target||id;
     const existing=await stmt('SELECT version FROM history WHERE id=?',dest).first();
     if((existing?.version||'')!==rec.previous)return error('changed',409);
     // D1 batch is atomic. Only mark as published when the expected revision was updated.
     const put=stmt("INSERT INTO history (id,version,team,event,division,entry,result,evidence,changed) SELECT ?,id,team,event,division,entry,result,evidence,? FROM submissions WHERE id=? AND status='pending' ON CONFLICT(id) DO UPDATE SET version=excluded.version,event=excluded.event,division=excluded.division,entry=excluded.entry,result=excluded.result,evidence=excluded.evidence,changed=excluded.changed WHERE history.version=? AND history.team=excluded.team",dest,Date.now(),id,rec.previous);
     const mark=stmt("UPDATE submissions SET status='published',note=? WHERE id=? AND status='pending' AND EXISTS(SELECT 1 FROM history WHERE id=? AND version=?)",note,id,dest,id);
     const [update]=await db.batch([put,mark]);
     return update.meta.changes?json({ok:true}):error('changed',409);
   }
   if(!['file','record'].includes(action))return error('fields');
   const team=field('team'),event=field('event'),division=field('division',55),entry=field('entry'),result=field('result',70),evidence=field('evidence',600);
   if(!Object.hasOwn(base.clubs,team)||!event||!division||!entry)return error('fields');
   const target=action==='record'?field('target'):'';
   let previous='';
   if(action==='record'){
     if(!result||!isSource(evidence))return error('evidence');
     if(target){
       const orig=await stmt('SELECT team,version FROM history WHERE id=?',target).first()||base.rows.find(x=>x.id===target);
       if(!orig||orig.team!==team)return error('fields');
       previous=orig.version||'';
       if(field('previous')!==previous)return error('changed',409);
     }
   }
   const count=await stmt("SELECT COUNT(*) AS n FROM submissions WHERE owner=? AND (status='pending' OR created>?)",uid,Date.now()-86400000).first();
   if(count.n>=50&&!admin)return error('limit',429);
   const uuid=crypto.randomUUID(),file=form.get('file');
   let filename='',bytes=0;
   if(action==='file'){
     if(!file?.size||!file.name)return error('file');
     if(file.size>max)return error('large',413);
     filename=part(file.name,160).replace(/[\\/\u202a-\u202e\u2066-\u2069]/g,'_');
     if(!filename||!(await validFile(file)))return error('file');
     bytes=file.size;
     await bucket.put(key(uuid),await file.arrayBuffer(),{httpMetadata:{contentType:'application/octet-stream'}});
   }
   try{
     await stmt("INSERT INTO submissions (id,owner,contact,team,kind,event,division,entry,result,evidence,filename,bytes,status,created,target,previous,note) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'pending',?,?,?,'')",uuid,uid,user.email,team,action,event,division,entry,action==='record'?result:'',action==='record'?evidence:'',filename,bytes,Date.now(),target,previous).run();
   }catch(e){if(filename)await bucket.delete(key(uuid));throw e}
   return json({ok:true,id:uuid},201);
 }catch{return error('service',503)}
}

