const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync('gas/MedicalProductionFinal.gs', 'utf8');
const context = {};
vm.createContext(context);
vm.runInContext(code, context);
const pairs = [
  ['Config', '基本設定'], ['Pages', '流程頁面'], ['Options', '選項設定'],
  ['Plans', '醫療計劃'], ['Claim_Rules', '索償規則'], ['Claim_Cases', '索償例子'],
  ['Premium_Settings', '保費設定'], ['Plan_Comparison', '計劃比較'],
  ['Journey_Content', '醫療情境旅程'],
  ['OPCEO16000自付額', '其他方案16000自付額'], ['OPCEO25000自付額', '其他方案25000自付額']
];
const sheet = name => ({ name, getDataRange: () => ({ getValues: () => [['title', 'sort_order'], ['kept', 1]] }) });
for (const [en, zh] of pairs) {
  const english = sheet(en), chinese = sheet(zh);
  const workbook = map => ({ getSheetByName: name => map[name] || null });
  assert.equal(context.medicalResolveSheet_(workbook({ [en]: english }), en), english);
  assert.equal(context.medicalResolveSheet_(workbook({ [zh]: chinese }), en), chinese);
  assert.equal(context.medicalOfficialReadObjects_(workbook({ [zh]: chinese }), en, 'sort_order')[0].title, 'kept');
  assert.throws(() => context.medicalResolveSheet_(workbook({ [en]: english, [zh]: chinese }), en), /Duplicate Medical sheet tabs/);
}
const premiumSheet = {getDataRange: () => ({getValues: () => [['age', 'annual_premium'], [40, 1234]]})};
const premiumTables = context.readPremiumTables_({getSheetByName: name => name === '其他方案16000自付額' ? premiumSheet : null});
assert.equal(premiumTables.OPCEO16000自付額['40'], 1234, 'Renamed premium tab preserves original API lookup key');
console.log('Medical sheet aliases support English and Chinese names and reject duplicates');
