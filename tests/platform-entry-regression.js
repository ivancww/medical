const fs=require('fs');
const index=fs.readFileSync('index.html','utf8');
const app=fs.readFileSync('app.js','utf8');
const sw=fs.readFileSync('sw.js','utf8');
const renderEntry=app.slice(app.indexOf('function renderEntry'),app.indexOf('function isEnabled'));
const medicalUpdateContract=/navigator\.serviceWorker\.register\(\s*['"]sw\.js['"]/.test(app)&&/scope:\s*['"]\.\/['"]/.test(app)&&/updateViaCache:\s*['"]none['"]/.test(app)&&/registration\s*=>\s*registration\.update\(\)/.test(app)&&/addEventListener\(\s*['"]controllerchange['"]/.test(app)&&/refreshing/.test(app)&&/window\.location\.reload\(\)/.test(app);
const checks=[
  ['bare/frontend entries default to Frontstage', /function avaEntry\(\)\{[\s\S]*return \['user','admin'\]\.includes\(value\)\?value:'frontend'\}/.test(app)],
  ['user entry opens the real Frontstage in Edit mode without choosing a journey', /renderHome\(\);if\(state\.entry==='user'\)setMode\('edit'\)/.test(renderEntry)&&!/startJourney/.test(renderEntry)],
  ['Unified journey and direct plans remain accessible with collection-safe startup', /data-journey="emotional"/.test(index)&&/id="directPlansBtn"/.test(index)&&!(/data-journey="ready"|data-journey="notready"/.test(index))&&/\$\$\('\[data-journey\]'\)\.forEach/.test(app)],
  ['user mode does not create a workspace copy', !/userWorkspace|User Workspace|duplicated/i.test(index+app)],
  ['Preview and Save Local use the existing mode flow', /\$\('#previewBtn'\)\.onclick=\(\)=>setMode\('preview'\)/.test(app)&&/\$\('#saveBtn'\)\.onclick=saveOverrides/.test(app)],
  ['User overrides remain separate from Official cache', /CACHE_KEY='ava\.medical\.official\.v1',OVERRIDE_KEY='ava\.medical\.user\.overrides\.v1'/.test(app)&&/localStorage\.setItem\(OVERRIDE_KEY/.test(app)],
  ['Return to AVA preserves Admin surface', /href="https:\/\/ivancww\.github\.io\/avaplatform\/">返回 AVA<\/a>/.test(index)&&/function avaPlatformReturnUrl\(\)\{return avaEntry\(\)==='admin'\?AVA_PLATFORM_URL\+'\?avaSurface=admin':AVA_PLATFORM_URL\}/.test(app)],
  ['Back is in the lower journey navigation', !/id="prevBtn"|上一步/.test(index+app)&&/<\/article><div class="nav-actions medical-journey-navigation">[\s\S]*id="backBtn"/.test(index)],
  ['simple choices use Direct Advance and complex pages retain Next', /DIRECT_ADVANCE_PAGES=\['R01','R02','N01','N02','N05','N07'\]/.test(app)&&/navigateJourney\(1\)/.test(app)&&/\$\('#nextBtn'\)\.hidden=returnedN07\?false:\(isDirectAdvancePage\(id\)\|\|state\.index===ps\.length-1\)/.test(app)],
  ['customer Frontstage hides Official Data status', /\$\('#status'\)\.hidden=state\.entry==='frontend'/.test(app)],
  ['Medical App version is separate from Official Data', /APP_VERSION=window\.AVA_MEDICAL_VERSION\|\|'v1\.4\.6',APP_BUILD=window\.AVA_MEDICAL_BUILD\|\|'local'/.test(app)&&/id="appVersion"/.test(index)&&/app-build\.js/.test(index+sw)&&/\$\('#appVersion'\)\.textContent=APP_VERSION/.test(app)&&!/appVersion'\)\.textContent=.*APP_BUILD/.test(app)&&/app\.js\?v=1\.4\.6/.test(index)&&/medical-admin-auth\.js\?v=1\.4\.6/.test(index)&&/medical-official-sync\.js\?v=1\.4\.6/.test(index)&&/ava-admin-connector\.mjs\?v=1\.4\.6/.test(sw)],
  ['claim bars distinguish deductible from other customer costs', /\['deductible',deductiblePaid,'自付額（自己支付）'\]/.test(app)&&/\['company',companyPaid,'公司醫保'\]/.test(app)&&/\['plan',plan,includeCompany/.test(app)&&/\['customer',hasDeductible\?otherPaid:customer/.test(app)],
  ['Admin entry is explicit and authenticated', /\['user','admin'\]\.includes\(value\)/.test(app)&&/authorizeAdmin\(\)/.test(app)&&/MedicalAdminAuth\.hasSession\(\)/.test(app)],
  ['invalid entries safely fall back to Frontstage', /\['user','admin'\]\.includes\(value\)\?value:'frontend'/.test(app)],
  ['installed PWA shell cache is refreshed', /const CACHE='ava-medical-shell-v1\.4\.6'/.test(sw)&&/fetch\(event\.request,\{cache:'no-store'\}\)/.test(sw)&&/product-data\.js/.test(sw)&&/app-build\.js/.test(sw)&&/release-version\.json/.test(sw)&&/medical-admin-auth\.js\?v=1\.4\.6/.test(sw)&&/medical-firebase-bootstrap\.js\?v=1\.4\.6/.test(sw)&&/medical-official-sync\.js\?v=1\.4\.6/.test(sw)&&/ava-admin-connector\.mjs\?v=1\.4\.6/.test(sw)&&/medical-firebase-module\.js\?v=1\.4\.6/.test(sw)&&/cache\.put\('\.\/index\.html'/.test(sw)&&/key\.startsWith\('ava-medical-shell'\)/.test(sw)],
  ['Medical worker uses explicit uncached update discovery', medicalUpdateContract],
  ['fixed Official pages remain protected', /function allPages\(\)\{return \(state\.official\?\.pages\|\|\[\]\)\.filter\(p=>isFixed\(p\)\|\|isEnabled\(p\)\)\}/.test(app)]
];
console.table(checks.map(([name,pass])=>({name,pass})));
if(checks.some(([,pass])=>!pass))throw Error('Platform entry regression failed');


