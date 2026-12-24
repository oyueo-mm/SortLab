import { algorithmById } from '../algorithms.js';
import { generateData } from '../data.js';
import { algorithmDescriptions } from '../descriptions.js';
import { $, $$, escapeHtml, prefersStill, sentence } from '../dom.js';
import { SortEngine } from '../engine.js';
import { NEXT_RULES, makeNextQuestion, makeQuiz } from '../quiz.js';
import { libraryInputSize } from '../library.js';
import { prefs } from '../store.js';
import { BarView } from '../visual.js';

const ROUNDS = ['watch', 'bubble', 'watch', 'watch', 'selection', 'watch', 'cocktail', 'watch'];
const NEXT_LENGTH = 8;
const name = (id) => escapeHtml(algorithmById[id].name);

export function mountQuiz(root) {
  let rounds;
  let at;
  let score;
  let missed;
  let view;
  let engine;
  let pending;
  let rate;
  let chosen;
  let answered;

  const frameMarkup = (title, note, body) =>
    `<div class="quiz"><header><h1 tabindex="-1">${title}</h1><ol class="quiz-dots" aria-label="${rounds.length}문제 중 ${at + 1}번째">${rounds.map((round, index) => `<li class="${index === at ? 'now' : (round.result ?? '')}"></li>`).join('')}</ol></header>
      <p class="quiz-note">${note}</p><div class="quiz-stage"><canvas id="quiz-canvas" role="img" aria-label="문제의 막대"></canvas>${body}`;

  const ask = () => {
    const round = rounds[at];
    answered = false;
    chosen = [];
    pending = -8;
    if (round.kind === 'watch') {
      const small = libraryInputSize(algorithmById[round.answer]);
      engine = new SortEngine(
        round.answer,
        generateData(Math.min(16, small), 'random', round.seed),
      );
      engine.record();
      rate = Math.max(8, Math.min(60, engine.size / 9));
      root.innerHTML = frameMarkup(
        '어떤 정렬일까요?',
        '막대가 움직이는 순서를 잘 보세요.',
        `</div><div class="quiz-options">${round.options.map((id, index) => `<button type="button" data-answer="${id}"><kbd>${index + 1}</kbd>${name(id)}</button>`).join('')}</div><div class="quiz-verdict" id="quiz-verdict" role="status"></div></div>`,
      );
    } else {
      engine = round.engine;
      engine.seek(round.at);
      root.innerHTML = frameMarkup(
        '다음에 자리를 바꿀 두 막대는?',
        `<b>${name(round.answer)}</b> ${NEXT_RULES[round.answer]}`,
        `<div class="quiz-bars">${engine.values.map((value, index) => `<button type="button" data-bar="${index}" aria-pressed="false" aria-label="${index + 1}번째 막대, 값 ${value}"></button>`).join('')}</div></div><div class="quiz-verdict" id="quiz-verdict" role="status"></div></div>`,
      );
    }
    view = new BarView($('#quiz-canvas', root), { palette: prefs.palette });
    view.headroom = 44;
  };

  const settle = (right, explanation) => {
    const round = rounds[at];
    answered = true;
    round.result = right ? 'right' : 'wrong';
    if (right) score++;
    else if (!missed.includes(round.answer)) missed.push(round.answer);
    $('.quiz-dots .now', root).classList.add(round.result);
    $('#quiz-verdict', root).innerHTML =
      `<p><b>${right ? '맞았습니다.' : '아쉽습니다.'}</b> ${explanation}</p><button type="button" class="button primary" data-next>${at + 1 === rounds.length ? '결과 보기' : '다음 문제'}</button>`;
    $('[data-next]', root).focus({ preventScroll: true });
  };
  const reply = (picked) => {
    if (answered) return;
    const { answer } = rounds[at];
    for (const option of $$('[data-answer]', root)) {
      option.disabled = true;
      if (option.dataset.answer === answer) option.classList.add('right');
      else if (option.dataset.answer === picked) option.classList.add('wrong');
    }
    settle(
      picked === answer,
      `${picked === answer ? '' : `정답은 ${name(answer)}입니다. `}${escapeHtml(sentence(algorithmDescriptions[answer].summary))}`,
    );
  };
  const choose = (index) => {
    if (answered || index >= engine.values.length) return;
    if (chosen.includes(index)) chosen = chosen.filter((other) => other !== index);
    else chosen.push(index);
    for (const bar of $$('[data-bar]', root))
      bar.setAttribute('aria-pressed', String(chosen.includes(Number(bar.dataset.bar))));
    if (chosen.length < 2) return;
    const { pair } = rounds[at];
    const [a, b] = pair.map((slot) => engine.values[slot]);
    const right = pair.every((slot) => chosen.includes(slot));
    chosen = [];
    for (const bar of $$('[data-bar]', root)) bar.disabled = true;
    settle(right, `이번에는 ${a}, ${b} 두 막대가 자리를 바꿉니다.`);
  };
  const finish = () => {
    view = null;
    root.innerHTML = `<div class="quiz quiz-end"><h1 tabindex="-1">${rounds.length}개 중 ${score}개</h1><p>${score === rounds.length ? '움직임만 보고 다 알아보셨습니다.' : '놓친 정렬을 천천히 재생해 보면 다음엔 알아볼 수 있습니다.'}</p>
      ${missed.length ? `<ul>${missed.map((id) => `<li><a class="button" href="#/sort/${id}">${name(id)} 보기</a></li>`).join('')}</ul>` : ''}
      <div class="actions"><button type="button" class="button primary" data-again>다시 풀기</button><a class="button" href="#/atlas">도감 보기</a></div></div>`;
    $('h1', root).focus({ preventScroll: true });
  };
  const start = () => {
    const watch = makeQuiz(ROUNDS.filter((kind) => kind === 'watch').length);
    rounds = ROUNDS.map((kind) => {
      if (kind === 'watch') return { kind, seed: Math.random(), ...watch.pop() };
      // Some shuffles leave nothing to ask, so draw until one does.
      for (;;) {
        const { engine: next, starts } = makeNextQuestion(kind, generateData(NEXT_LENGTH));
        const early = starts.slice(0, 4);
        if (early.length)
          return {
            kind: 'next',
            answer: kind,
            engine: next,
            ...early[Math.floor(Math.random() * early.length)],
          };
      }
    });
    at = 0;
    score = 0;
    missed = [];
    ask();
  };
  start();

  return {
    click(event) {
      const option = event.target.closest('[data-answer]');
      const bar = event.target.closest('[data-bar]');
      if (option && !option.disabled) reply(option.dataset.answer);
      else if (bar && !bar.disabled) choose(Number(bar.dataset.bar));
      else if (event.target.closest('[data-again]')) start();
      else if (event.target.closest('[data-next]')) {
        at++;
        if (at < rounds.length) ask();
        else finish();
      }
    },
    key(event) {
      const digit = Number(event.key);
      if (!digit || answered || !view) return false;
      if (rounds[at].kind === 'next') choose(digit - 1);
      else {
        const option = $$('[data-answer]', root)[digit - 1];
        if (!option) return false;
        reply(option.dataset.answer);
      }
      return true;
    },
    frame(dt, now) {
      if (!view) return;
      const round = rounds[at];
      if (round.kind === 'watch') {
        pending += dt * rate;
        if (engine.completed && now - engine.finishedAt > 1600) {
          engine.seek(0);
          pending = -8;
        }
        const steps = Math.floor(pending);
        if (steps > 0 && !engine.completed) {
          engine.run(steps, 4);
          pending -= steps;
        }
      } else if (answered && engine.position <= engine.size) {
        // Show the move that was asked about.
        const target = round.at + 1;
        let goal = target;
        while (engine.eventAt(goal - 1)?.t !== 's') goal++;
        pending += dt * 5;
        if (pending > 0 && engine.position < goal) {
          engine.stepForward();
          pending -= 1;
        }
      }
      view.draw(engine.values, {
        highlight: round.kind === 'next' && !answered ? null : engine.highlight,
        completed: engine.completed && !engine.failed,
        finishedAt: prefersStill() ? 0 : engine.finishedAt,
        now,
        engine,
        rate: round.kind === 'watch' ? rate : 5,
        marks: false,
        picked: chosen.map((slot) => view.cast?.slots[slot]),
        signed: round.answer === 'burntPancake',
      });
    },
    unmount() {},
  };
}
