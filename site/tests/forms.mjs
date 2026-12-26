// Render the form builder with synthetic data without network calls or real identities.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import roster from '../lib/roster.json' with { type: 'json' }
const script=readFileSync('public/portal.js','utf8');
const inputs={eventKey:{value:'china'},event:{},team:{value:'hrt'},entry:{},file:{}};
for (const hash of ['desk/hrt/file','desk/hrt/record','desk/hrt/record/cn-A2','desk/choose/file']){
 const area={innerHTML:''},form={elements:inputs},elements={'#work-area':area,'#upload':form,'#custom-event':{},'#revise':{}};
 const ctx={roster,route:()=>hash,$:k=>elements[k],en:false,t:(c,e)=>c,p:c=>'<p>'+c+'</p>',h:c=>'<h2>'+c+'</h2>',link:(id,label)=>label,labels:()=>({review:'review'}),divisions:()=>['小型组','中型组','大型组']};
 vm.runInNewContext(script+'\nme={signed:true,admin:false};showDesk();',ctx);
 assert.match(area.innerHTML,/id="upload"/);
 assert.equal(typeof form.onsubmit,'function');
 assert.match(area.innerHTML,hash.includes('/file')?/type="file"/:/name="evidence"/);
 if(hash.includes('cn-A2'))assert.match(area.innerHTML,/name="result" maxlength="70" value="1"/);
}
console.log('Passed new upload, result addition and pre-filled correction form render tests.')

