const fs=require('node:fs');const assert=require('node:assert/strict');
const snapshot=JSON.parse(fs.readFileSync(process.env.MEDICAL_LIVE_OFFICIAL_PATH,'utf8'));
const rows=snapshot.journeyContent;assert(Array.isArray(rows),'Live Official payload must contain Journey_Content');
const ids=['M01','M02','M03','M04','P02','P03','P04','P05'].map(id=>'V14-'+id).concat(['public','private'].map(key=>'V14-M01-'+key),['doctor','time','treatment','ward'].map(key=>'V14-P02-'+key),['bank','plans','retirement'].map(key=>'V14-P05-'+key),['endoscopy','pci','cancer'].map(key=>'V14-P03-'+key),['targeted','immunotherapy'].map(key=>'V14-M03-cancer-'+key));
for(const id of ids)assert(rows.some(row=>row.content_id===id),`Live Official data missing ${id}`);
for(const id of ['M01','M02','M03','M04','M05','M06','M07','M08','M09','M03-cancer'])assert(rows.some(row=>row.content_id===id),`Existing record missing ${id}`);
assert(rows.find(row=>row.content_id==='V14-M03-cancer-targeted').price_label.includes('每月'));
assert(rows.find(row=>row.content_id==='V14-M03-cancer-immunotherapy').price_label.includes('星期'));
console.log('Live GAS returns legacy and V1.4 Journey_Content records and cancer cost units');
