/* App-owned release notices and verified shell updates. Official data is independent. */
(function(root){
  'use strict';
  const ACK='ava.medical.release.ack.v1', RELOAD='ava.medical.release.reload.v1';
  const parseVersion=v=>typeof v==='string'&&/^v\d+\.\d+\.\d+$/.test(v)?v.slice(1).split('.').map(Number):null;
  function compare(a,b){
    const x=parseVersion(a),y=parseVersion(b);if(!x||!y)return null;
    for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i]?1:-1;
    return 0;
  }
  function validate(m){
    if(!m||m.appId!=='medical'||m.published!==true||!parseVersion(m.appVersion)||!Array.isArray(m.releases))return false;
    const ids=new Set(),versions=new Set();
    for(const r of m.releases){
      if(!r||typeof r.id!=='string'||!r.id||ids.has(r.id)||!parseVersion(r.version)||versions.has(r.version)||
        !/^\d{4}-\d{2}-\d{2}$/.test(r.date)||typeof r.title!=='string'||!r.title.trim()||
        !Array.isArray(r.changes)||!r.changes.length||!r.changes.every(c=>typeof c==='string'&&c.trim())||r.published!==true)return false;
      ids.add(r.id);versions.add(r.version);
    }
    return m.releases.some(r=>r.version===m.appVersion);
  }
  function unread(m,ack,current){
    if(!validate(m)||!ack||!parseVersion(ack.version)||compare(current,ack.version)!==1)return [];
    return m.releases.filter(r=>compare(r.version,ack.version)===1&&compare(r.version,current)<=0)
      .sort((a,b)=>compare(b.version,a.version));
  }
  root.MedicalRelease={compare,validate,unread,start};
  function start({version,hasDraft=()=>false,saveDraft=()=>{},cancelDraft=()=>{}}){
    let dialog=null,required=null,checking=false,updating=false,manifest=null;
    const read=(store,key)=>{try{return JSON.parse(store.getItem(key)||'null')}catch(_){return null}};
    const write=(store,key,value)=>{try{store.setItem(key,JSON.stringify(value));return true}catch(_){return false}};
    const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
    function close(){if(dialog){dialog.close();dialog.remove();dialog=null}}
    function show(kind,records){
      close();
      const previous=document.activeElement;
      const d=el('dialog');dialog=d;d.className='medical-release-dialog';d.setAttribute('aria-labelledby','medicalReleaseTitle');
      const title=el('h2',kind==='required'?'必須更新':kind==='history'?'更新紀錄':'更新通知');title.id='medicalReleaseTitle';d.append(title);
      d.append(el('p','AVA Medical · '+(kind==='required'?required.appVersion:version)));
      const list=el('div');list.className='medical-release-list';
      for(const r of records){
        const section=el('section');section.append(el('h3',r.version+' · '+r.title),el('p',r.date));
        const ul=el('ul');r.changes.forEach(c=>ul.append(el('li',c)));section.append(ul);list.append(section);
      }
      d.append(list);
      const status=el('p');status.setAttribute('role','status');d.append(status);
      const actions=el('div');actions.className='medical-release-actions';d.append(actions);
      function button(label,fn){const b=el('button',label);b.type='button';b.className='ava-button ava-button--secondary';b.onclick=fn;actions.append(b);return b}
      function dismiss(){
        if(kind==='notice')write(localStorage,ACK,{version,id:records[0].id});
        close();previous?.focus?.();
      }
      if(kind==='required'){
        const update=button('立即更新',async()=>{
          if(updating)return;
          if(hasDraft()){
            status.textContent='請先處理尚未儲存的編輯。';
            if(!actions.querySelector('[data-draft]')){
              for(const [label,fn] of [['Save Local',saveDraft],['取消編輯',cancelDraft]]){
                const b=button(label,()=>{fn();status.textContent=hasDraft()?'仍有未儲存編輯。':'可以開始更新。';});b.dataset.draft='true';
              }
            }
            return;
          }
          updating=true;update.disabled=true;status.textContent='正在準備更新…';
          try{
            const target=required.appVersion;
            if(read(sessionStorage,RELOAD)?.version===target)throw Error('已嘗試更新，請稍後重新開啟 App。');
            if(!('serviceWorker' in navigator))throw Error('此瀏覽器未支援離線更新，請重新開啟網站。');
            const reg=await navigator.serviceWorker.getRegistration('./');
            if(!reg)throw Error('未找到更新服務，請重新開啟網站。');
            await reg.update();
            const worker=reg.installing||reg.waiting;
            if(worker&&worker.state!=='activated'){
              await new Promise((resolve,reject)=>{
                const timer=setTimeout(()=>reject(Error('更新逾時，請重試。')),20000);
                const done=()=>{if(worker.state==='activated'){clearTimeout(timer);resolve()}else if(worker.state==='redundant'){clearTimeout(timer);reject(Error('更新未完成，請重試。'))}};
                worker.addEventListener('statechange',done);done();
              });
            }
            if(hasDraft())throw Error('請先處理尚未儲存的編輯。');
            if(!write(sessionStorage,RELOAD,{version:target}))throw Error('未能安全記錄更新狀態，請重新開啟網站。');
            root.location.reload();
          }catch(e){status.textContent=e.message||'更新失敗，請重試。';updating=false;update.disabled=false}
        });
      }else{
        button(kind==='notice'?'了解，開始使用':'關閉',dismiss);
        if(kind==='notice')button('更新紀錄',()=>{write(localStorage,ACK,{version,id:records[0].id});show('history',manifest.releases)});
      }
      d.addEventListener('cancel',e=>{e.preventDefault();if(kind!=='required')dismiss()});
      document.body.append(d);d.showModal();
    }
    function accept(m){
      if(!validate(m))return;
      manifest=m;
      const ack=read(localStorage,ACK),cmp=compare(m.appVersion,version);
      if(cmp===1){
        required=m;
        if(!dialog||!dialog.matches(':modal')||!document.getElementById('medicalReleaseTitle')?.textContent.includes('必須更新'))
          show('required',m.releases.filter(r=>compare(r.version,version)===1).sort((a,b)=>compare(b.version,a.version)).slice(0,6));
      }else if(cmp===0){
        required=null;
        if(read(sessionStorage,RELOAD)?.version===version){try{sessionStorage.removeItem(RELOAD)}catch(_){}}
        if(!ack){write(localStorage,ACK,{version,id:m.releases.find(r=>r.version===version).id});return}
        const changes=unread(m,ack,version);
        if(changes.length&&!dialog)show('notice',changes.slice(0,6));
      }
    }
    async function check(){
      if(checking||!parseVersion(version))return;
      checking=true;
      try{
        const response=await fetch(new URL('./release-version.json',document.baseURI),{cache:'no-store',credentials:'same-origin'});
        if(!response.ok)throw Error('manifest unavailable');
        accept(await response.json());
      }catch(_){
        if(required){required=null;close()}
        // Cached notes may provide history offline, but never force an update.
        try{
          const cached=await caches.match(new URL('./release-version.json',document.baseURI).href);
          const m=cached&&await cached.json();
          if(validate(m)&&m.appVersion===version)accept(m);
        }catch(__){}
      }
      finally{checking=false}
    }
    const history=document.getElementById('medicalReleaseHistory');
    if(history)history.onclick=()=>{if(manifest&&!required)show('history',manifest.releases.slice().sort((a,b)=>compare(b.version,a.version)))};
    check();
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
    root.addEventListener('online',check);
    root.setInterval(()=>{if(!document.hidden)check()},300000);
  }
})(typeof window!=='undefined'?window:globalThis);
