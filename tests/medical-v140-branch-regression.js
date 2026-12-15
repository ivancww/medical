const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const app=fs.readFileSync('app.js','utf8'),index=fs.readFileSync('index.html','utf8');
const source=app.slice(app.indexOf('function journeyPages(j){'),app.indexOf('function optsFor(p)'));
const context={state:{answers:{}}};vm.createContext(context);vm.runInContext(source,context);
const ids=()=>Array.from(context.journeyPages('emotional'),page=>page.page_id);
assert.deepEqual(ids(),['M01']);context.state.answers.medicalBranch='public';assert.deepEqual(ids(),['M01','M02','M03','M04']);context.state.answers.medicalBranch='private';assert.deepEqual(ids(),['M01','P02','P03','P04','P05']);
assert.match(index,/data-journey="emotional"/);assert.match(index,/id="directPlansBtn"/);assert.doesNotMatch(index,/data-journey="ready"|data-journey="notready"/);
assert.match(app,/data-medical-branch="public"/);assert.match(app,/data-medical-branch="private"/);assert.match(app,/autonomyYes/);assert.match(app,/autonomyNo/);
console.log('Medical V1.4 public/private branch order and direct Plan Hub entrance passed');
