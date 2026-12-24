import { icon } from './icons.js';
import { groupCatalogAlgorithms, CATEGORY_TITLES } from './catalog.js';
function guideEscapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
}
export function guideIndexMarkup(algorithms, selected, query = '') {
  const key = query.toLocaleLowerCase('ko').trim();
  const filtered = algorithms.filter((a) =>
    (a.name + ' ' + a.en + ' ' + a.category).toLocaleLowerCase('ko').includes(key),
  );
  const grouped = groupCatalogAlgorithms(filtered);
  return grouped.length
    ? grouped
        .map(
          (group) =>
            `<div class="guide-index-chapter"><h2>${guideEscapeHtml(group.title)}</h2>${group.items.map((a) => `<button type="button" class="guide-index-item ${selected === a.id ? 'active' : ''}" data-action="guide-select" data-id="${guideEscapeHtml(a.id)}" ${selected === a.id ? 'aria-current="true"' : ''}><span>${guideEscapeHtml(a.name)}</span></button>`).join('')}</div>`,
        )
        .join('')
    : '<div class="guide-empty">검색 결과가 없습니다.</div>';
}
export function guideArticleMarkup(entry) {
  if (!entry) return '<div class="guide-empty">알고리즘을 선택해주세요.</div>';
  const { algo, summary, detail, steps, strength, weakness, related, best, worst } = entry;
  const facts = [
    ['평균 시간', algo.avg],
    ['보조 공간', algo.space],
    ['안정성', algo.stable ? '안정 정렬' : '비안정 정렬'],
    ...(best ? [['최선 시간', best]] : []),
    ...(worst ? [['최악 시간', worst]] : []),
  ];
  return `<div class="guide-article-inner"><header class="guide-article-heading"><div><span class="guide-article-category">${guideEscapeHtml(CATEGORY_TITLES[algo.category] || algo.category)}</span><h2>${guideEscapeHtml(algo.name)}</h2><p class="guide-article-en">${guideEscapeHtml(algo.en)}</p></div><button type="button" class="guide-visual-link" data-action="guide-visual">시각화 ${icon('arrow', 15)}</button></header><div class="guide-article-content"><section class="guide-section"><h3>개요</h3><p class="guide-article-summary">${guideEscapeHtml(summary)}</p><p>${guideEscapeHtml(detail)}</p></section><section class="guide-section"><h3>작동 원리</h3><ol class="guide-steps">${steps.map((step, i) => `<li><span aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><p>${guideEscapeHtml(step)}</p></li>`).join('')}</ol></section><section class="guide-section guide-demo"><div class="guide-demo-head"><h3>정렬 과정</h3><span>실제 엔진</span></div><div class="guide-demo-canvas"><canvas id="guide-canvas" role="img" aria-label="${guideEscapeHtml(algo.name)} 알고리즘 정렬 애니메이션"></canvas></div><div class="guide-demo-controls"><button type="button" data-action="guide-new" aria-label="새 배열" title="새 배열">${icon('shuffle', 18)}</button><button type="button" data-action="guide-back" aria-label="한 단계 뒤로" title="한 단계 뒤로">${icon('step-back', 18)}</button><button type="button" class="guide-demo-play" data-action="guide-play" id="guide-play" aria-label="일시정지" title="일시정지">${icon('pause', 19)}</button><button type="button" data-action="guide-step" aria-label="한 단계 앞으로" title="한 단계 앞으로">${icon('step-forward', 18)}</button><button type="button" data-action="guide-reset" aria-label="처음부터" title="처음부터">${icon('reset', 18)}</button></div></section><section class="guide-section"><h3>복잡도</h3><div class="guide-facts">${facts.map(([label, value]) => `<div><span>${guideEscapeHtml(label)}</span><strong>${guideEscapeHtml(value)}</strong></div>`).join('')}</div></section><section class="guide-section"><h3>장점과 한계</h3><div class="guide-merits"><div><span>장점</span><p>${guideEscapeHtml(strength)}</p></div><div><span>한계</span><p>${guideEscapeHtml(weakness)}</p></div></div></section>${related.length ? `<section class="guide-section"><h3>관련 알고리즘</h3><div class="guide-related">${related.map((a) => `<button type="button" data-action="guide-related" data-id="${guideEscapeHtml(a.id)}">${guideEscapeHtml(a.name)} ${icon('arrow', 13)}</button>`).join('')}</div></section>` : ''}</div></div>`;
}
