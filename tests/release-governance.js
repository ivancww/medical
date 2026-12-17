const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict'),vm=require('node:vm');
const manifest=JSON.parse(fs.readFileSync('release-version.json','utf8'));
const ctx={};vm.runInNewContext(fs.readFileSync('medical-release.js','utf8'),ctx);
assert(ctx.MedicalRelease.validate(manifest),'Published Medical release manifest is valid');
assert(fs.readFileSync('app-build.js','utf8').includes(manifest.appVersion),'Visible version matches manifest');
for(const file of ['index.html','sw.js','.github/workflows/pages.yml'])assert(fs.readFileSync(file,'utf8').includes('medical-release.js'),file+' includes release support');
const base=process.env.RELEASE_BASE_SHA;
if(base&&/^[a-f0-9]{40}$/.test(base)&&!/^0+$/.test(base)){
 const changed=cp.execFileSync('git',['diff','--name-only',base,'HEAD'],{encoding:'utf8'}).trim().split('\n');
 const production=changed.some(p=>p&&!/^(tests\/|docs\/|\.github\/|AGENTS\.md$|README)/.test(p));
 if(production){
  const previous=JSON.parse(cp.execFileSync('git',['show',base+':release-version.json'],{encoding:'utf8'}));
  assert.equal(ctx.MedicalRelease.compare(manifest.appVersion,previous.appVersion),1,'Production changes require a newer public version');
  const current=manifest.releases.find(r=>r.version===manifest.appVersion);
  assert(current&&current.published&&current.changes.length,'New version requires published notes');
 }
}
console.log('Medical release governance passed');
