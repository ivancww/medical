const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const app=fs.readFileSync('app.js','utf8'),index=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8'),css=fs.readFileSync('styles.css','utf8');
const ids=['ELITE','WISE','FLEXI'],items=Array.from({length:8},(_,i)=>({item_key:'item'+i,item_name:'項目'+i,sort_order:i}));
const state={official:{},age:40,gender:'male',premiumMode:'annual',planVisibility:{},wiseConditions:{hospital:true,networkDoctor:true,preapproval:true}};
const ctx={state,window:{AVAMedicalProductData:{lookupPremium:()=>10000,calculatePremium:()=>({period:'year',charged:10000})}},WISE_CONDITION_KEYS:['hospital','networkDoctor','preapproval'],productData:()=>ids.map(id=>({id,name:id,rule:{illustration_method:id==='FLEXI'?'percentage':'deductible_then_cover'}})),deductibleFor:()=>16000,money:n=>'HK$'+n,esc:String,effectiveComparisonItems:()=>items,planFeatureValue:(item,id)=>[id+item.item_key,'條款']};
vm.createContext(ctx);vm.runInContext(app.slice(app.indexOf('function medicalPosterData(){'),app.indexOf('function hasCompanyMedical()')),ctx);
let d=ctx.medicalPosterData();assert.equal(d.plans.length,3);
for(const p of d.plans){assert.equal(p.features.length,8);assert(p.rows.some(x=>x.startsWith('房級：')));assert(p.features[7].includes(p.id+'item7'))}
assert.equal(d.plans[1].conditions.length,3);
assert.deepEqual(Array.from(ctx.medicalPosterPages(d.plans),p=>p.length),[2,1]);
state.wiseConditions.preapproval=false;state.planVisibility.ELITE=false;d=ctx.medicalPosterData();assert(d.plans[0].rows.includes('房級：普通房'));assert.equal(d.plans[0].conditions[2].met,false);
assert.match(index,/<\/article><div class="nav-actions medical-journey-navigation"><div class="card-back-action"><button type="button" id="backBtn"/);
for(const file of ['public-ward-owner.jpeg','public-investigation-owner.jpeg','public-consult-owner.jpeg']){assert(fs.existsSync('assets/journey/'+file));assert(sw.includes(file))}
assert.match(css,/height: auto;[\s\S]*object-fit: contain/);
assert.doesNotMatch(app,/Northwick Park Hospital|英國公營醫院病房照片/);
console.log('Complete summary, room classes, image assets and card navigation passed');

async function verifyCanvasLayout(){
 const drawn=[];
 const canvasContext={
  font:'',scale(){},createLinearGradient(){return {addColorStop(){}}},
  fillRect(){},beginPath(){},roundRect(){},fill(){},
  measureText(value){return {width:[...value].length*12}},
  fillText(value,x,y){drawn.push({value,x,y,font:this.font})}
 };
 ctx.document={createElement:()=>({getContext:()=>canvasContext,toBlob:callback=>callback({})})};
 const plans=ctx.medicalPosterData().plans;
 state.planVisibility.ELITE=true;state.wiseConditions.preapproval=true;
 const all=ctx.medicalPosterData().plans;
 await ctx.renderMedicalPosterPage(ctx.medicalPosterData(),all.slice(0,2),1,2);
 const first=drawn.find(x=>x.value==='ELITE'),second=drawn.find(x=>x.value==='WISE');
 assert(first&&second&&first.x<second.x&&first.y===second.y,'Plan titles use separate columns');
 const row=drawn.find(x=>x.value==='自付額：HK$16000');
 assert(row&&row.y>first.y+27,'First detail starts below the plan name');
 assert(drawn.some(x=>x.value.includes('item7')),'Last comparison item is drawn');
 drawn.length=0;
 await ctx.renderMedicalPosterPage(ctx.medicalPosterData(),all.slice(2),2,2);
 assert(drawn.some(x=>x.value==='FLEXI'));
}
verifyCanvasLayout().catch(error=>{console.error(error);process.exitCode=1});
