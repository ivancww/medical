const CACHE='ava-medical-shell-v1.4.8';
const ASSETS=['./assets/journey/private-concern-planning.webp','./assets/journey/private-concern-lifestyle.webp','./assets/journey/private-concern-family.webp','./assets/journey/private-concern-reserves.webp','./assets/journey/public-doctor-choice.webp','./assets/journey/public-autonomy-doctor.webp','./assets/journey/public-autonomy-treatment.webp','./assets/journey/public-autonomy-time.webp','./assets/journey/public-autonomy-ward.webp','./assets/journey/public-ward-owner.jpeg','./assets/journey/public-investigation-owner.jpeg','./assets/journey/public-consult-owner.jpeg','./assets/journey/private-choice-doctor.png','./assets/journey/private-choice-time.png','./assets/journey/private-choice-opinion.png','./assets/journey/private-choice-ward.png','./','./assets/journey/choice-doctor.webp','./assets/journey/choice-time.webp','./assets/journey/choice-treatment.webp','./assets/journey/asset-bank.webp','./assets/journey/asset-plan.webp','./assets/journey/public-lobby.webp','./assets/journey/public-xray.webp','./assets/journey/public-counter.webp','./assets/journey/public-ward-interior.webp','./assets/journey/private-consult.webp','./assets/journey/private-ward.webp','./assets/journey/savings.webp','./assets/journey/retirement.webp','./assets/journey/heart-care.webp','./assets/journey/brain-care.webp','./assets/journey/joint-care.webp','./assets/journey/cancer-care.webp','./assets/journey/endoscopy-care.webp','./assets/journey/private-endoscopy.webp','./assets/journey/private-cardiac.webp','./assets/journey/private-cancer.webp','./index.html','./recruit-return.js','./styles.css','./ready-product.css','./app.js?v=1.4.8','./medical-admin-auth.js?v=1.4.8','./medical-firebase-bootstrap.js?v=1.4.8','./medical-firebase.js?v=1.4.8','./medical-official-sync.js?v=1.4.8','./medical-firebase-module.js?v=1.4.8','./ava-admin-connector.mjs?v=1.4.8','./medical-emotional-journey.js','./medical-cost-references.js','./claim-engine.js','./product-data.js','./app-build.js','./medical-release.js','./release-version.json','./manifest.json'];
const cached=request=>caches.open(CACHE).then(cache=>cache.match(request));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('ava-medical-shell')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==location.origin)return;
  if(url.pathname.endsWith('/release-version.json')){event.respondWith(fetch(event.request,{cache:'no-store'}));return}
  if(event.request.mode==='navigate'){
    event.respondWith(fetch(event.request,{cache:'no-store'}).then(response=>{
      if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put('./index.html',copy)))}
      return response;
    }).catch(()=>cached('./index.html')));
    return;
  }
  event.respondWith(fetch(event.request,{cache:'no-store'}).then(response=>{
    if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request,copy)))}
    return response;
  }).catch(()=>cached(event.request)));
});



