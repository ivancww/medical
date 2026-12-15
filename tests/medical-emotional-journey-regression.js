const assert = require('node:assert/strict');
const journey = require('../medical-emotional-journey.js');
assert.deepEqual(journey.pages.map(page => page.id), Array.from({length: 9}, (_, index) => `M0${index + 1}`));
let answers = journey.toggleSelection({}, 'M04', 'doctor');
answers = journey.toggleSelection(answers, 'M04', 'time');
assert.deepEqual(answers.M04, ['doctor', 'time']);
answers = journey.toggleSelection(answers, 'M04', 'doctor');
answers = journey.toggleSelection(answers, 'M04', 'time');
assert.deepEqual(answers.M04, []);
assert.throws(() => journey.toggleSelection({}, 'M03', 'x'));
assert.deepEqual(journey.contentRows([{page_id:'M02',enabled:true,sort_order:2},{page_id:'M02',enabled:'TRUE',sort_order:1},{page_id:'M02',enabled:false,sort_order:0},{page_id:'M01',enabled:true,sort_order:0}], 'M02').map(row => row.sort_order), [1,2]);
console.log('Medical emotional journey state checks passed');

assert.deepEqual(journey.orderedPages([{kind:'page',content_id:'M02',page_id:'M02',sort_order:0}]).map(p=>p.id),['M02','M01','M03','M04','M05','M06','M07','M08','M09']);
assert.equal(journey.orderedPages([{kind:'page',content_id:'M01',page_id:'M01',enabled:false,sort_order:1}]).length,9,'fixed calculation pages remain available');
assert.deepEqual(journey.orderedPages(null).map(p=>p.id),journey.pages.map(p=>p.id),'older official data preserves journey order');
