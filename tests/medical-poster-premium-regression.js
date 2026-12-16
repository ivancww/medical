const fs=require('node:fs');const vm=require('node:vm');const assert=require('node:assert/strict');require('../product-data.js');
const P=globalThis.AVAMedicalProductData;
const official={plans:[{record_id:'WISE',record_type:'PLAN',plan_name:'睿選'}],claimRules:[{plan_id:'WISE',illustration_method:'deductible_then_cover'}],premiumTables:{'睿選18000自付額':{'35':10000}}};
const app=fs.readFileSync('app.js','utf8');const source=app.slice(app.indexOf('function medicalPosterLines(){'),app.indexOf('function emotionalPosterBlock(){'));
const state={official,selectedPlan:'WISE',age:35,gender:'male',wiseConditions:{},flexiNonNetwork:false};const ctx={state,WISE_CONDITION_KEYS:[],effectiveComparisonItems:()=>[{item_name:'住院保障'}],planFeatureValue:()=>['按實際費用',''],window:{AVAMedicalProductData:P},productData:()=>P.getProductData(state.official),deductibleFor:()=>18000,money:n=>'HK$'+Number(n).toLocaleString('en-HK')};vm.createContext(ctx);vm.runInContext(source,ctx);
let lines=Array.from(ctx.medicalPosterLines());assert(lines.includes('年繳保費：HK$10,000'));assert(lines.includes('健康程式折扣後年繳（如符合資格）：HK$9,000'));assert(lines.includes('健康程式會費另計：HK$430/年'));assert(lines.includes('自付額：HK$18,000'));assert(lines.includes('住院保障：按實際費用'));
state.planVisibility={WISE:false};lines=Array.from(ctx.medicalPosterLines());assert(lines.includes('計劃：未有已核實計劃'));assert(!lines.includes('年繳保費：HK$10,000'));state.planVisibility={WISE:true};
state.age=36;lines=Array.from(ctx.medicalPosterLines());assert(lines.includes('年繳保費：資料未有'));assert(lines.includes('健康程式折扣後年繳（如符合資格）：資料未有'));assert(!lines.some(line=>line.includes('會費另計')));
console.log('Medical poster uses exact official premium table, distinguishes annual discount and annual fee, and fails safely when unavailable');
