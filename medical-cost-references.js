/* Verified reference links for the Medical emotional journey. No price is inferred from these sources. */
(function (root, factory) {
  const references = factory();
  if (typeof module === 'object' && module.exports) module.exports = references;
  if (root) root.MedicalCostReferences = references;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  return Object.freeze({
    checkedOn: '2026-12-14',
    annualCap: Object.freeze({
      title: '公營醫療全年收費上限',
      url: 'https://www.ha.org.hk/haho/ho/frm/asc_en.htm',
      note: '符合資格人士的指定公營醫療收費設全年上限；自費藥物及自費醫療器材不包括在內。'
    }),
    assistance: Object.freeze({
      title: '撒瑪利亞基金',
      url: 'https://www.ha.org.hk/haho/ho/sf/SF_tc.htm',
      note: '部分自費醫療項目可申請資助，須符合相關臨床及經濟審查條件，並經審批。'
    }),
    drugFormulary: Object.freeze({
      title: '醫管局藥物名冊',
      url: 'https://www.ha.org.hk/hadf/tc/Others/Search-Result.html',
      note: '可依藥物查詢類別與安全網資料；實際處方及資助須符合適用條件。'
    }),
    fundItems: Object.freeze({
      title: '撒瑪利亞基金及關愛基金涵蓋項目',
      url: 'https://www.ha.org.hk/haho/ho/sf/SF_Items_en.pdf',
      note: '以醫管局最新公布的項目、適應症及申請準則為準。'
    })
  });
});
