/* Medical emotional journey: pure state and content helpers. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MedicalEmotionalJourney = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const pages = Object.freeze([
    { id: 'M01', title: '引發思考' },
    { id: 'M02', title: '公立醫療真實情境' },
    { id: 'M03', title: '公立醫療自費開支' },
    { id: 'M04', title: '醫療自主權' },
    { id: 'M05', title: '現有醫療安排' },
    { id: 'M06', title: '醫療索償例子' },
    { id: 'M07', title: '自付額' },
    { id: 'M08', title: '靈活計劃' },
    { id: 'M09', title: '個人化保障 Poster' }
  ].map(Object.freeze));
  const allowedSelectionPages = new Set(['M02', 'M04', 'M05']);
  function toggleSelection(answers, pageId, optionId) {
    if (!allowedSelectionPages.has(pageId) || typeof optionId !== 'string' || !optionId.trim()) throw new TypeError('Invalid journey selection');
    const current = Array.isArray(answers?.[pageId]) ? answers[pageId].filter(value => typeof value === 'string') : [];
    const selected = current.includes(optionId);
    return { ...(answers || {}), [pageId]: selected ? current.filter(value => value !== optionId) : [...current, optionId] };
  }
  function contentRows(rows, pageId) {
    return (Array.isArray(rows) ? rows : []).filter(row => row && row.page_id === pageId && (row.enabled === true || String(row.enabled).toUpperCase() === 'TRUE'))
      .slice().sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  }
  function orderedPages(rows) {
    const source = Array.isArray(rows) ? rows : [];
    return pages.map((page, index) => {
      const record = source.find(row => row && row.kind === 'page' && row.content_id === page.id && row.page_id === page.id);
      const number = record && record.sort_order !== '' && record.sort_order != null ? Number(record.sort_order) : NaN;
      return { page, index, order: Number.isFinite(number) ? number : index + 1 };
    }).sort((a, b) => a.order - b.order || a.index - b.index).map(entry => entry.page);
  }
  return Object.freeze({ pages, toggleSelection, contentRows, orderedPages });
});
