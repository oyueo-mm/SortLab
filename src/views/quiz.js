import { algorithmById } from '../algorithms.js';
import { algorithmDescriptions } from '../descriptions.js';
import { $, escapeHtml, prefersStill, sentence } from '../dom.js';
import { makeQuiz } from '../quiz.js';
import { prefs } from '../store.js';
import { tileInput } from '../tiles.js';
import { drawWeave, weaveFor } from '../weave.js';

const DRAW_MS = 2600;
const name = (id) => escapeHtml(algorithmById[id].name);

export function mountQuiz(root) {
  let rounds;
  let at;
  let score;
  let missed;
  let bitmap;
  let startedAt;
  let drawn;

  const ask = () => {
    const { answer, options } = rounds[at];
    bitmap = weaveFor(answer, tileInput(answer), { columns: 1200, palette: prefs.palette }).bitmap;
    startedAt = performance.now();
    drawn = -1;
    root.innerHTML = `<div class="quiz"><header><h1 tabindex="-1">이 무늬는 어떤 정렬일까?</h1><p>${at + 1} / ${rounds.length}<span>맞힌 개수 ${score}</span></p></header>
      <canvas id="quiz-canvas" role="img" aria-label="문제의 무늬"></canvas>
      <div class="quiz-options">${options.map((id, index) => `<button type="button" data-answer="${id}"><kbd>${index + 1}</kbd>${name(id)}</button>`).join('')}</div>
      <div class="quiz-verdict" id="quiz-verdict" role="status"></div></div>`;
  };
  const reply = (picked) => {
    const { answer } = rounds[at];
    if ($('[data-next]', root)) return;
    const right = picked === answer;
    if (right) score++;
    else missed.push(answer);
    for (const option of root.querySelectorAll('[data-answer]')) {
      option.disabled = true;
      if (option.dataset.answer === answer) option.classList.add('right');
      else if (option.dataset.answer === picked) option.classList.add('wrong');
    }
    startedAt = -Infinity;
    $('#quiz-verdict', root).innerHTML =
      `<p><b>${right ? '맞았습니다.' : `아쉽습니다. 정답은 ${name(answer)}.`}</b> ${escapeHtml(sentence(algorithmDescriptions[answer].summary))}</p><button type="button" class="button primary" data-next>${at + 1 === rounds.length ? '결과 보기' : '다음 무늬'}</button>`;
    $('[data-next]', root).focus({ preventScroll: true });
  };
  const finish = () => {
    bitmap = null;
    root.innerHTML = `<div class="quiz quiz-end"><h1 tabindex="-1">${rounds.length}개 중 ${score}개</h1><p>${score === rounds.length ? '무늬만 보고 다 알아보셨습니다.' : '놓친 무늬를 직접 재생해 보면 다음엔 알아볼 수 있습니다.'}</p>
      ${missed.length ? `<ul>${missed.map((id) => `<li><a href="#/sort/${id}">${name(id)}</a></li>`).join('')}</ul>` : ''}
      <div class="actions"><button type="button" class="button primary" data-again>다시 풀기</button><a class="button" href="#/atlas">도감에서 무늬 익히기</a></div></div>`;
    $('h1', root).focus({ preventScroll: true });
  };
  const start = () => {
    rounds = makeQuiz();
    at = 0;
    score = 0;
    missed = [];
    ask();
  };
  start();

  return {
    click(event) {
      const option = event.target.closest('[data-answer]');
      if (option && !option.disabled) reply(option.dataset.answer);
      else if (event.target.closest('[data-again]')) start();
      else if (event.target.closest('[data-next]')) {
        at++;
        if (at < rounds.length) ask();
        else finish();
      }
    },
    key(event) {
      const option = root.querySelectorAll('[data-answer]')[Number(event.key) - 1];
      if (!option || option.disabled) return false;
      reply(option.dataset.answer);
      return true;
    },
    frame(dt, now) {
      const canvas = $('#quiz-canvas', root);
      if (!canvas || !bitmap) return;
      const progress = prefersStill() ? 1 : Math.min(1, Math.max(0, (now - startedAt) / DRAW_MS));
      const key = `${progress}|${canvas.clientWidth}`;
      if (key === drawn) return;
      drawn = key;
      drawWeave(canvas, bitmap, progress);
    },
    unmount() {},
  };
}
