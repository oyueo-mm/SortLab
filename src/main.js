import { algorithmById } from './algorithms.js';
import { $, $$, toast } from './dom.js';
import { icon } from './icons.js';
import { parseRoute } from './router.js';
import { openSearch, searchDialogMarkup, wireSearch } from './search-dialog.js';
import { prefs } from './store.js';
import { applyTheme, onSystemTheme, theme, toggleTheme } from './theme.js';
import { mountAtlas } from './views/atlas.js';
import { mountCompare } from './views/compare.js';
import { mountHome } from './views/home.js';
import { mountQuiz } from './views/quiz.js';
import { mountSort } from './views/sort.js';

const VIEWS = {
  home: mountHome,
  atlas: mountAtlas,
  sort: mountSort,
  compare: mountCompare,
  quiz: mountQuiz,
};
const NAV = [
  ['atlas', '도감', 'book'],
  ['sort', '시뮬레이터', 'bars'],
  ['compare', '겨루기', 'compare'],
  ['quiz', '퀴즈', 'quiz'],
];
const LOGO = `<svg class="logo" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">${[
  ['#3f4fc0', 9],
  ['#2ab8a0', 15],
  ['#f5c748', 21],
  ['#f06248', 27],
]
  .map(
    ([fill, tall], i) =>
      `<rect x="${1.5 + i * 7.5}" y="${30 - tall}" width="6" height="${tall}" rx="2" fill="${fill}"/>`,
  )
  .join('')}</svg>`;

applyTheme();
$('#app').innerHTML = `<a class="skip" href="#screen">본문으로 건너뛰기</a>
  <header class="bar"><a class="brand" href="#/" aria-label="SortLab 홈">${LOGO}<span>SortLab</span></a>
    <nav aria-label="주 메뉴">${NAV.map(([page, label, glyph]) => `<a href="#/${page}" data-nav="${page}">${icon(glyph, 22)}<span>${label}</span></a>`).join('')}</nav>
    <div class="bar-end"><button type="button" class="find" data-open-search aria-label="정렬 찾기">${icon('search', 18)}<span>정렬 찾기</span><kbd>/</kbd></button><button type="button" class="tool" id="theme-toggle"></button></div></header>
  <main id="screen" tabindex="-1"></main>
  <footer class="foot"><p>SortLab은 MIT 라이선스로 공개한 정렬 알고리즘 도감입니다.</p><p><a href="https://github.com/oyueo-mm/SortLab" rel="noopener">GitHub</a><a href="https://github.com/oyueo-mm/SortLab/blob/main/assets/art/SOURCES.md" rel="noopener">명화 출처</a></p></footer>
  ${searchDialogMarkup}<div class="toast" id="toast" role="status" aria-live="polite"></div>`;
wireSearch();

let view = null;
let host = null;

function show() {
  const route = parseRoute(location.hash, prefs.algo);
  view?.unmount();
  $('#search').close();
  // A fresh element per visit, so no listener of the previous view can survive.
  host = document.createElement('div');
  host.className = `view view-${route.page}`;
  $('#screen').replaceChildren(host);
  scrollTo(0, 0);
  view = VIEWS[route.page](host, route.args, { openSearch });
  view.afterMount?.();
  document.body.dataset.page = route.page;
  for (const link of $$('[data-nav]')) {
    if (link.dataset.nav === route.page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const titles = {
    home: 'SortLab · 정렬 알고리즘 도감과 시뮬레이터',
    atlas: '정렬 도감 · SortLab',
    sort: `${algorithmById[route.args[0]]?.name} · SortLab`,
    compare: '정렬 겨루기 · SortLab',
    quiz: '정렬 퀴즈 · SortLab',
  };
  document.title = titles[route.page];
  if (route.unknown) toast('없는 주소라서 대신 여기를 열었습니다.');
}

function showTheme() {
  const label = theme.dark ? '밝은 화면으로' : '어두운 화면으로';
  const toggle = $('#theme-toggle');
  toggle.innerHTML = icon(theme.dark ? 'sun' : 'moon', 20);
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
}

addEventListener('hashchange', () => {
  if (location.hash === '#screen') return;
  show();
  $('h1', host)?.focus({ preventScroll: true });
});
document.addEventListener('click', (event) => {
  if (event.target.closest('[data-open-search]')) openSearch();
  else if (event.target.closest('.skip')) {
    event.preventDefault();
    $('#screen').focus();
  } else if (event.target.closest('#theme-toggle')) {
    toggleTheme();
    showTheme();
    view.redraw?.();
  } else if (host.contains(event.target)) view.click?.(event);
});
document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || $('#search').open) return;
  const { target } = event;
  const typing = target.matches('input:not([type="range"]), textarea, select');
  if (event.key === '/' && !typing) {
    event.preventDefault();
    openSearch();
    return;
  }
  if (typing || target.matches('input[type="range"]')) return;
  // Space and Enter belong to a control reached by keyboard, not to one just clicked.
  if (
    (event.key === ' ' || event.key === 'Enter') &&
    target.closest('button, a, summary')?.matches(':focus-visible')
  )
    return;
  if (target.closest('pre')) return;
  if (view.key?.(event)) event.preventDefault();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) view.pause?.();
});
onSystemTheme(() => {
  applyTheme();
  showTheme();
  view.redraw?.();
});

showTheme();
show();

let last = 0;
function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  view.frame?.(dt, now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
