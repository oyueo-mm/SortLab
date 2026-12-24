import { $, $$, escapeHtml } from './dom.js';
import { familyOf, parodies, standard } from './families.js';
import { searchAlgorithms } from './search.js';

let onPick = null;
let pool = [];
let active = 0;

export const searchDialogMarkup = `<dialog id="search" aria-labelledby="search-title"><form method="dialog" class="search-head"><h2 id="search-title">정렬 찾기</h2><button class="button quiet" value="close">닫기</button></form>
  <input id="search-query" type="search" placeholder="버블, quick, ㅂㅎ, 파이썬" aria-label="정렬 이름" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="search-results" /><ul id="search-results" role="listbox" aria-label="찾은 정렬"></ul></dialog>`;

function render() {
  const items = searchAlgorithms(pool, $('#search-query').value);
  active = 0;
  $('#search-results').innerHTML = items.length
    ? items
        .map(
          (a, index) =>
            `<li id="hit-${index}" role="option" aria-selected="${index === 0}" data-pick="${a.id}"><b>${escapeHtml(a.name)}</b><span lang="en">${escapeHtml(a.en)}</span><small>${familyOf(a).name}</small></li>`,
        )
        .join('')
    : '<li class="nothing">맞는 정렬이 없습니다. 영어 이름이나 초성으로도 찾을 수 있습니다.</li>';
  $('#search-results').scrollTop = 0;
  $('#search-query').setAttribute('aria-activedescendant', items.length ? 'hit-0' : '');
}

function move(offset) {
  const items = $$('[data-pick]', $('#search-results'));
  if (!items.length) return;
  items[active].setAttribute('aria-selected', 'false');
  active = (active + offset + items.length) % items.length;
  items[active].setAttribute('aria-selected', 'true');
  items[active].scrollIntoView({ block: 'nearest' });
  $('#search-query').setAttribute('aria-activedescendant', items[active].id);
}

function pick(id) {
  $('#search').close();
  onPick(id);
}

export function openSearch({ title = '정렬 찾기', parody = true, onPick: handler } = {}) {
  const dialog = $('#search');
  if (dialog.open) return;
  onPick = handler || ((id) => (location.hash = `#/sort/${id}`));
  pool = parody ? [...standard, ...parodies] : standard;
  $('#search-title').textContent = title;
  $('#search-query').value = '';
  dialog.showModal();
  render();
  $('#search-query').focus();
}

export function wireSearch() {
  const dialog = $('#search');
  $('#search-query').addEventListener('input', render);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
    const hit = event.target.closest('[data-pick]');
    if (hit) pick(hit.dataset.pick);
  });
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.isComposing) return;
    if (event.key === 'ArrowDown') move(1);
    else if (event.key === 'ArrowUp') move(-1);
    else if (event.key === 'Enter' && event.target.id === 'search-query') {
      const hit = $$('[data-pick]', dialog)[active];
      if (hit) pick(hit.dataset.pick);
    } else return;
    event.preventDefault();
  });
}
