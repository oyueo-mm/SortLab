import { ART_BY_ID, ART_PRESETS } from './art-presets.js';
import { escapeHtml } from './dom.js';
import { IMAGE_MODES, IMAGE_PIECES, IMAGE_THEMES } from './image-sort.js';
import { PALETTE_LABELS } from './palette.js';

const IMAGE_PATTERNS = ['random', 'ascending', 'descending', 'nearly'];
const SAMPLES = ['lake', 'sunset', 'aurora'];
const STYLE_LABELS = [
  ['bars', '막대'],
  ['dots', '점'],
  ['circle', '원형'],
  ['image', '이미지'],
];
const SOUND_LABELS = [
  ['retro', '레트로'],
  ['soft', '부드러운'],
  ['click', '기계음'],
  ['synth', '신시사이저'],
];

function choices(action, options, selected) {
  return `<div class="choices">${options
    .map(
      ([id, name]) =>
        `<button type="button" class="choice" data-action="${action}" data-value="${id}" aria-pressed="${String(id) === String(selected)}">${escapeHtml(name)}</button>`,
    )
    .join('')}</div>`;
}

const section = (label, body) =>
  `<div class="setting"><h3 class="setting-label">${label}</h3>${body}</div>`;

function arraySize(state, presets) {
  return `<div class="setting"><div class="setting-row"><label class="setting-label" for="count-range">배열 크기</label>
    <input class="size-number" id="count-number" data-setting="count-number" type="number" min="5" max="10000" step="1" value="${state.count}" aria-label="배열 크기 직접 입력" /></div>
    <input data-setting="count" id="count-range" type="range" min="5" max="1000" step="1" value="${state.count}" aria-label="배열 크기" />
    ${choices(
      'count-preset',
      presets.map((n) => [n, n.toLocaleString('ko-KR')]),
      state.custom ? '' : state.count,
    )}</div>`;
}

function imageSize(state) {
  const strips = state.imageMode === 'strips';
  const label = (n) => (strips ? String(n) : `${Math.sqrt(n)}×${Math.sqrt(n)}`);
  const applied = state.imageEffectiveCount ?? state.imageCount;
  const limited =
    applied < state.imageCount
      ? `<p class="setting-note image-size-limit" aria-live="polite">실제 적용 ${label(applied)} · 알고리즘 제한</p>`
      : '';
  return section(
    strips ? '세로 조각' : '타일 수',
    choices(
      'image-count',
      IMAGE_PIECES[state.imageMode].map((n) => [n, label(n)]),
      state.imageCount,
    ) + limited,
  );
}

function pictureSection(state, name) {
  const art = ART_BY_ID[state.imageTheme];
  const presets = ART_PRESETS.map(
    (preset) =>
      `<button type="button" class="art-preset" data-action="image-theme" data-value="${preset.id}" aria-pressed="${state.imageTheme === preset.id}" title="${escapeHtml(preset.creator)} · ${escapeHtml(preset.name)}"><img src="./${preset.url}" alt="" width="80" height="58" loading="lazy" /><span>${escapeHtml(preset.name)}</span></button>`,
  ).join('');
  const credit = art
    ? `<a class="art-credit" href="${escapeHtml(art.source)}" target="_blank" rel="noopener noreferrer">작품 출처 · ${escapeHtml(art.license)}</a>`
    : '';
  return section(
    '이미지',
    `<p class="image-source-name">${escapeHtml(name)}</p>
    <div class="art-presets">${presets}</div>${credit}
    <label class="button upload" for="image-upload">내 이미지 고르기<input id="image-upload" type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="이미지 파일 선택" /></label>
    <p class="setting-note">사진은 이 기기에서만 처리됩니다.</p>
    <details ${SAMPLES.includes(state.imageTheme) ? 'open' : ''}><summary>기존 풍경</summary>${choices(
      'image-theme',
      SAMPLES.map((id) => [id, IMAGE_THEMES[id]]),
      state.imageTheme,
    )}</details>`,
  );
}

function customSection(state) {
  const values = state.custom?.join(', ') ?? '';
  return `<details class="setting custom" ${values ? 'open' : ''}><summary>배열 직접 입력</summary>
    <form data-form="custom"><textarea id="custom-values" rows="2" inputmode="numeric" placeholder="5, 3, 8, 1" aria-label="정렬할 숫자, 쉼표나 띄어쓰기로 구분">${values}</textarea>
    <p class="setting-note" id="custom-note">1부터 9999까지의 정수 2–200개</p>
    <div class="setting-row"><button type="submit" class="button">이 배열로 정렬</button>${values ? '<button type="button" class="button quiet" data-action="custom-clear">지우기</button>' : ''}</div></form></details>`;
}

export function settingsMarkup(state, patterns, presets, imageName) {
  const image = state.style === 'image';
  const usable = image ? patterns.filter((p) => IMAGE_PATTERNS.includes(p.id)) : patterns;
  return `${section(
    '배열 형태',
    choices(
      'pattern',
      usable.map((p) => [p.id, p.name]),
      state.custom && !image ? '' : state.pattern,
    ),
  )}${image ? imageSize(state) : arraySize(state, presets)}${section('표현', choices('style', STYLE_LABELS, state.style))}${
    image
      ? section(
          '이미지 자르기',
          choices('image-mode', Object.entries(IMAGE_MODES), state.imageMode),
        ) + pictureSection(state, imageName)
      : section('색상', choices('palette', Object.entries(PALETTE_LABELS), state.palette))
  }<div class="setting"><div class="setting-row"><label class="setting-label" for="volume-range">소리 크기</label><output id="volume-label">${state.volume}%</output></div>
    <input data-setting="volume" id="volume-range" type="range" min="0" max="100" step="1" value="${state.volume}" />
    ${choices('sound-style', SOUND_LABELS, state.soundStyle)}</div>${image || state.hideCustom ? '' : customSection(state)}`;
}

/** Reads "5, 3 8" into numbers, or explains what is wrong with it. */
export function parseCustomArray(text) {
  const parts = String(text)
    .split(/[\s,]+/)
    .filter(Boolean);
  if (parts.length < 2) return { error: '숫자를 두 개 이상 적어 주세요.' };
  if (parts.length > 200) return { error: '200개까지 넣을 수 있습니다.' };
  const wrong = parts.find((part) => !/^\d{1,4}$/.test(part) || Number(part) < 1);
  if (wrong) return { error: `“${wrong.slice(0, 12)}”은 쓸 수 없습니다. 1–9999 정수만 됩니다.` };
  return { values: parts.map(Number) };
}
