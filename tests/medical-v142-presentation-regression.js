const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const app=fs.readFileSync('app.js','utf8'),css=fs.readFileSync('styles.css','utf8'),sw=fs.readFileSync('sw.js','utf8');
const ctx={state:{official:{journeyContent:[{content_id:'V14-P02-doctor',title:'希望選擇合適醫生',enabled:true}]}},esc:String,isEnabled:()=>true,URL};
vm.createContext(ctx);vm.runInContext(app.slice(app.indexOf('function journeyV140Record('),app.indexOf('function emotionalText(')),ctx);
assert.equal(ctx.journeyV140Choices('P02',[['doctor','醫生']])[0].title,'可以選擇口碑好的醫生');
for(const key of ['doctor','time','treatment','ward'])assert.match(ctx.journeyChoiceImage('P02',key,'https://example.com/old.jpg'),/private-choice-.*\.png/);
for(const [key,file] of [['ward','public-ward-owner.jpeg'],['treatment','public-investigation-owner.jpeg'],['consult','public-consult-owner.jpeg']]){assert.match(ctx.journeyChoiceImage('M02',key,'https://example.com/old.jpg'),new RegExp(file));assert(sw.includes(file));}
assert.match(css,/object-fit: contain/);
assert.match(app,/state.directPlanEntry=true;state.planHubSection='claims'/);
assert.match(app,/\['premiums','保費參考'\],\['poster','一鍵客戶總結'\]/);
assert.doesNotMatch(app,/生成個人化 Poster/);
const cost=app.slice(app.indexOf('function medicalExpenseBlock(){'),app.indexOf('function medicalJourneyFinishRoute('));assert.doesNotMatch(cost,/費用屬參考示例|journeyMaterialNote\(row.price_context\)/);
for(const asset of ['doctor','time','opinion','ward']){const path='assets/journey/private-choice-'+asset+'.png';assert(fs.existsSync(path));assert(sw.includes(path))}
console.log('Medical v1.4.2 presentation and offline assets passed');

