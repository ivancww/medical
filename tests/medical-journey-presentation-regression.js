const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const app = fs.readFileSync('app.js', 'utf8');
const section = (start, end) => app.slice(app.indexOf(start), app.indexOf(end));
require('../claim-engine.js');
const context = {
  window: { AVAMedicalClaimEngine: globalThis.AVAMedicalClaimEngine },
  state: { official: { journeyContent: [] } },
  esc: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
  money: value => 'HK$' + value,
  selectOptions: () => '',
  journeyDefaultImage: (id, key) => './assets/journey/' + key + '.webp',
  journeyImage: (url, fallback) => '<img src="' + (url || fallback) + '">',
  isEnabled: row => row.enabled === undefined || row.enabled === true
};
vm.createContext(context);
for (const source of [
  section('const PRIVATE_CHOICE_IMAGES=', 'function emotionalText('),
  section('function journeyMaterialNote(', 'function emotionalText('),
  section('function medicalExpenseBlock(){', 'function medicalJourneyFinishRoute('),
  section('function claimCard(', 'function readyClaimIllustrationBlock(')
]) vm.runInContext(source, context);

context.state.official.journeyContent = [
  { content_id: 'V14-P02-doctor', page_id: 'P02', image_url: 'https://example.com/old.webp' },
  { content_id: 'V14-P02-time', page_id: 'P02', image_url: 'https://example.com/old.webp' },
  { content_id: 'M03-heart', page_id: 'M03', kind: 'cost', title: '心臟', price_label: 'HK$30,000', source_url: 'https://example.com/source', subtitle: '來源文字', enabled: true },
  { content_id: 'M03-cancer', page_id: 'M03', kind: 'cost', title: '癌症治療', price_label: 'HK$140,000', enabled: true },
  { content_id: 'V14-M03-cancer-targeted', title: '標靶藥物', price_label: '每月 HK$25,000', source_url: 'https://example.com/drug', enabled: true }
];
assert.match(context.journeyChoiceImage('P02', 'doctor', 'https://example.com/old.webp'), /private-choice-doctor.png/);
assert.match(context.journeyChoiceImage('P02', 'time', 'https://example.com/old.webp'), /private-choice-time.png/);
const idForImage=(page,key)=>page==='P05'?'private-concern-'+key:key;
for (const [page, key] of [['P02','doctor'], ['P02','time'], ['P02','treatment'], ['M04','doctor'], ['M04','time'], ['M04','treatment'], ['P05','planning'], ['P05','lifestyle'], ['P05','family'], ['P05','reserves']]) {
  const image = context.journeyChoiceImage(page, key, 'https://example.com/unique.webp');
  assert.match(image, new RegExp(page === 'P02' ? 'private-choice-' + (key === 'treatment' ? 'opinion' : key) + '\\.png' : (idForImage(page,key)) + '\\.webp'));
  assert.doesNotMatch(image, /private-choice-ward.png/);
}
assert.match(context.journeyChoiceImage('P02', 'ward', 'https://example.com/ward.webp'), /private-choice-ward.png/);
const original = JSON.stringify(context.state.official);
const costs = context.medicalExpenseBlock();
assert.equal((costs.match(/<details/g) || []).length, 1);
assert.match(costs, /每月 HK\$25,000/);
assert.doesNotMatch(costs, /example.com|來源文字|<a /);
assert.equal(JSON.stringify(context.state.official), original);
assert.match(context.journeyMaterialNote('須符合資格及經審批'), /須符合資格及經審批/);
assert.equal(context.journeyMaterialNote('一般介紹文字'), '');
const product = { id: 'WISE', name: '睿選', rule: {
  plan_id: 'WISE', illustration_method: 'deductible_then_cover', default_rate: 1, deductible_enabled: true
} };
const card = context.claimCard(product, 100000, 16000, 5000, true);
assert.match(card, /class="deductible" style="width:11%/);
assert.match(card, /自付額（自己支付） HK\$11000/);
assert.match(card, /公司醫保 HK\$5000/);
assert.match(card, /個人醫療計劃 HK\$84000/);
assert(card.indexOf('class="deductible"') < card.indexOf('class="company"'));
const lowCost = context.claimCard(product, 3000, 16000, 1000, true);
assert.match(lowCost, /自付額（自己支付） HK\$2000/);
const coinsurance = context.claimCard({ ...product, rule: { ...product.rule, default_rate: 0.8 } }, 100000, 16000, 5000, true);
assert.match(coinsurance, /其他自己支付/);
const flexi = context.claimCard({ id: 'FLEXI', name: '靈活', rule: {
  plan_id: 'FLEXI', illustration_method: 'percentage', default_rate: 0.85
} }, 100000, undefined, 5000, true);
assert.doesNotMatch(flexi, /class="deductible"|自付額（自己支付）/);
const sw = fs.readFileSync('sw.js', 'utf8');
for (const asset of ['choice-doctor', 'choice-time', 'choice-treatment', 'private-concern-planning', 'private-concern-lifestyle', 'private-concern-family', 'private-concern-reserves']) {
  assert.ok(fs.existsSync('assets/journey/' + asset + '.webp'));
  assert.ok(sw.includes('./assets/journey/' + asset + '.webp'));
}
console.log('Medical presentation, Official data isolation, deductible allocation and offline assets passed');
