import { IMAGE_MODES, IMAGE_PIECES, IMAGE_THEMES } from './image-sort.js';
import { PALETTE_LABELS } from './palette.js';
import { ART_PRESETS, ART_BY_ID } from './art-presets.js';
export function escapeSettingsHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (v) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[v],
  );
}
export function settingsMarkup(state, patterns, SIZE_PRESETS, imageAssetName) {
  const imageMode = state.style === 'image',
    currentModes = imageMode
      ? patterns.filter((p) => ['random', 'ascending', 'descending', 'nearly'].includes(p.id))
      : patterns;
  const appliedCount = state.imageEffectiveCount ?? state.imageCount,
    limited = imageMode && appliedCount < state.imageCount,
    appliedLabel =
      state.imageMode === 'strips'
        ? String(appliedCount)
        : Math.round(Math.sqrt(appliedCount)) + '×' + Math.round(Math.sqrt(appliedCount));
  const sizeSection = imageMode
    ? `<div class="setting-section"><span class="setting-label">${state.imageMode === 'strips' ? '세로 조각' : '타일 수'}</span><div class="size-presets image-piece-options">${IMAGE_PIECES[state.imageMode].map((n) => `<button type="button" class="size-preset ${n === state.imageCount ? 'active' : ''}" data-action="image-count" data-value="${n}" aria-pressed="${n === state.imageCount}">${state.imageMode === 'strips' ? n : Math.round(Math.sqrt(n)) + '×' + Math.round(Math.sqrt(n))}</button>`).join('')}</div>${limited ? `<span class="image-size-limit" aria-live="polite">실제 적용 ${appliedLabel} · 알고리즘 제한</span>` : ''}</div>`
    : `<div class="setting-section"><div class="setting-row"><label class="setting-label" for="count-range">배열</label><input class="setting-value size-number" id="count-number" data-setting="count-number" type="number" min="5" max="10000" step="1" value="${state.count}" aria-label="배열 크기 직접 입력" /></div><input class="setting-range" data-setting="count" id="count-range" type="range" min="5" max="10000" step="1" value="${state.count}" aria-label="배열 크기" /><div class="size-presets">${SIZE_PRESETS.map((n) => `<button type="button" class="size-preset ${state.count === n ? 'active' : ''}" data-action="count-preset" data-value="${n}">${n.toLocaleString('ko-KR')}</button>`).join('')}</div></div>`;
  const styleOptions = [
    ['bars', '막대'],
    ['dots', '점'],
    ['circle', '원형'],
    ['image', '이미지'],
  ];
  const styleSection = `<div class="setting-section"><span class="setting-label">표현</span><div class="button-group">${styleOptions.map(([id, name]) => `<button type="button" class="choice ${state.style === id ? 'active' : ''}" data-action="style" data-value="${id}" aria-pressed="${state.style === id}">${name}</button>`).join('')}</div></div>`;
  const artCards = ART_PRESETS.map(
    (art) =>
      `<button type="button" class="art-preset ${state.imageTheme === art.id ? 'active' : ''}" data-action="image-theme" data-value="${art.id}" aria-pressed="${state.imageTheme === art.id}" title="${escapeSettingsHtml(art.creator)} · ${escapeSettingsHtml(art.name)}"><img src="./${art.url}" alt="" width="80" height="58" loading="lazy"/><span>${escapeSettingsHtml(art.name)}</span></button>`,
  ).join('');
  const sampleButtons = ['lake', 'sunset', 'aurora']
    .map(
      (id) =>
        `<button type="button" class="choice ${state.imageTheme === id ? 'active' : ''}" data-action="image-theme" data-value="${id}" aria-pressed="${state.imageTheme === id}">${IMAGE_THEMES[id]}</button>`,
    )
    .join('');
  const art = ART_BY_ID[state.imageTheme];
  const artCredit = art
    ? `<a class="art-credit" href="${escapeSettingsHtml(art.source)}" target="_blank" rel="noopener noreferrer">작품 출처 · ${escapeSettingsHtml(art.license)}</a>`
    : '';
  const imageSettings = imageMode
    ? `<div class="setting-section"><span class="setting-label">이미지 정렬</span><div class="button-group">${Object.entries(
        IMAGE_MODES,
      )
        .map(
          ([id, name]) =>
            `<button type="button" class="choice ${state.imageMode === id ? 'active' : ''}" data-action="image-mode" data-value="${id}" aria-pressed="${state.imageMode === id}">${name}</button>`,
        )
        .join(
          '',
        )}</div></div><div class="setting-section"><span class="setting-label">이미지</span><div class="image-source"><canvas id="image-source-preview" width="144" height="90" role="img" aria-label="선택한 이미지 미리보기"></canvas><span class="image-source-name">${escapeSettingsHtml(imageAssetName)}</span></div><div class="art-presets-grid">${artCards}</div>${artCredit}<div class="image-other"><label class="choice image-upload-label ${state.imageTheme === 'upload' ? 'active' : ''}" for="image-upload">내 이미지<input id="image-upload" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden aria-label="이미지 파일 선택" /></label><details class="legacy-samples" ${['lake', 'sunset', 'aurora'].includes(state.imageTheme) ? 'open' : ''}><summary>기존 풍경</summary><div class="button-group">${sampleButtons}</div></details></div><span class="image-local-note">사진은 기기에서만 처리됩니다.</span></div>`
    : `<div class="setting-section"><span class="setting-label">색상</span><div class="button-group">${Object.entries(
        PALETTE_LABELS,
      )
        .map(
          ([id, name]) =>
            `<button type="button" class="choice ${state.palette === id ? 'active' : ''}" data-action="palette" data-value="${id}" aria-pressed="${state.palette === id}">${name}</button>`,
        )
        .join('')}</div></div>`;
  const patternSection = `<div class="setting-section"><span class="setting-label">배열 형태</span><div class="button-group">${currentModes.map((p) => `<button type="button" class="choice ${state.pattern === p.id ? 'active' : ''}" data-action="pattern" data-value="${p.id}">${p.name}</button>`).join('')}</div></div>`;
  return `<div class="settings-panel" role="dialog" aria-label="정렬 설정"><div class="setting-row"><span class="setting-label">설정</span><button type="button" class="icon-btn" data-action="settings" aria-label="닫기">×</button></div>${styleSection}${imageSettings}${sizeSection}<div class="setting-section"><div class="setting-row"><label class="setting-label" for="speed-range">속도</label><span class="setting-value" id="speed-label">${state.speed}×</span></div><input class="setting-range" data-setting="speed" id="speed-range" type="range" min="1" max="200" step="1" value="${state.speed}" aria-label="정렬 속도" /></div>${patternSection}<hr class="setting-line"/><div class="setting-row"><span class="setting-label">사운드</span><button class="toggle ${state.soundOn ? 'on' : ''}" role="switch" aria-checked="${state.soundOn}" data-action="sound" aria-label="사운드 켜기 또는 끄기"></button></div><div class="setting-section"><div class="setting-row"><label class="setting-label" for="volume-range">볼륨</label><span class="setting-value" id="volume-label">${state.volume}%</span></div><input class="setting-range" data-setting="volume" id="volume-range" type="range" min="0" max="100" step="1" value="${state.volume}" /></div><div class="setting-section"><span class="setting-label">음색</span><div class="button-group">${[
    ['retro', '레트로'],
    ['soft', '부드러운'],
    ['click', '기계음'],
    ['synth', '신시사이저'],
  ]
    .map(
      ([id, name]) =>
        `<button type="button" class="choice ${state.soundStyle === id ? 'active' : ''}" data-action="sound-style" data-value="${id}">${name}</button>`,
    )
    .join('')}</div></div></div>`;
}
