const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('medical-release.js','utf8');
const manifest=JSON.parse(fs.readFileSync('release-version.json','utf8'));
const release=vm.runInNewContext(source+'; MedicalRelease',{});
assert(release.validate(manifest));
assert.equal(release.compare('v1.10.0','v1.9.9'),1);
assert.equal(release.compare('v1.4.5','v1.4.5'),0);
assert.equal(release.compare('bad','v1.4.5'),null);
for(const invalid of [{...manifest,published:false},{...manifest,appId:'other'},{...manifest,releases:[]},{...manifest,releases:[{...manifest.releases[0],changes:[]}]}])assert(!release.validate(invalid));
assert.equal(release.unread(manifest,null,manifest.appVersion).length,0);
assert.equal(release.unread(manifest,{version:'v1.4.5'},manifest.appVersion).length,3);
assert.equal(release.unread(manifest,{version:manifest.appVersion},manifest.appVersion).length,0);
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.events={};this.textContent=''}
 append(...nodes){this.children.push(...nodes)}
 setAttribute(k,v){this[k]=v}
 addEventListener(k,v){this.events[k]=v}
 showModal(){this.open=true}
 close(){this.open=false}
 remove(){this.removed=true}
 matches(){return this.open}
 focus(){}
 querySelector(s){return this.children.find(n=>n.dataset?.draft)}
}
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
async function run(){
 let response=manifest,draft=false,saved=0,reloads=0;
 const body=new Element('body'),history=new Element('button'),localStorage=storage(),sessionStorage=storage();
 const document={body,baseURI:'https://example.test/medical/',activeElement:new Element('button'),hidden:false,
  createElement:t=>new Element(t),getElementById:id=>id==='medicalReleaseHistory'?history:null,addEventListener(){}};
 const ctx={document,localStorage,sessionStorage,URL,fetch:async()=>({ok:true,json:async()=>response}),
  caches:{match:async()=>null},navigator:{serviceWorker:{getRegistration:async()=>({update:async()=>{}})}},
  location:{reload:()=>reloads++},addEventListener(){},setInterval(){},setTimeout,clearTimeout};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(source,ctx);
 ctx.MedicalRelease.start({version:manifest.appVersion,hasDraft:()=>draft,saveDraft:()=>{draft=false;saved++}});
 const flush=()=>new Promise(resolve=>setImmediate(resolve));await flush();
 assert.equal(body.children.length,0,'first visit establishes a baseline');
 history.onclick();assert.equal(body.children.at(-1).children[0].textContent,'更新紀錄');
 localStorage.setItem('ava.medical.release.ack.v1',JSON.stringify({version:'v1.4.5'}));
 const ctx2={...ctx,document:{...document,body:new Element('body')}};
 ctx2.window=ctx2;vm.createContext(ctx2);vm.runInContext(source,ctx2);
 ctx2.MedicalRelease.start({version:manifest.appVersion});await flush();
 let dialog=ctx2.document.body.children.at(-1);assert.equal(dialog.children[0].textContent,'更新通知');
 dialog.children.at(-1).children[0].onclick();
 assert.equal(JSON.parse(localStorage.getItem('ava.medical.release.ack.v1' )).version,manifest.appVersion);
 response={...manifest,appVersion:'v1.4.9',releases:[{...manifest.releases[0],id:'medical-v1.4.9',version:'v1.4.9'},...manifest.releases]};
 const ctx3={...ctx,document:{...document,body:new Element('body')}};ctx3.window=ctx3;vm.createContext(ctx3);vm.runInContext(source,ctx3);
 draft=true;ctx3.MedicalRelease.start({version:manifest.appVersion,hasDraft:()=>draft,saveDraft:()=>{draft=false;saved++}});await flush();
 dialog=ctx3.document.body.children.at(-1);assert.equal(dialog.children[0].textContent,'必須更新');
 const actions=dialog.children.at(-1);await actions.children[0].onclick();assert.equal(reloads,0);
 actions.children[1].onclick();assert.equal(saved,1);await actions.children[0].onclick();assert.equal(reloads,1);
 console.log('Medical release manifest, baseline, history, acknowledgement and draft-safe update passed');
}
run().catch(e=>{console.error(e);process.exitCode=1});
