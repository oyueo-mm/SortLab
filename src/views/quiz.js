import { algorithmById } from '../algorithms.js';
import { generateData } from '../data.js';
import { $, $$, escapeHtml, number, prefersStill, toast } from '../dom.js';
import { SortEngine } from '../engine.js';
import { icon } from '../icons.js';
import { libraryInputSize } from '../library.js';
import { MotionSheet } from '../motion.js';
import { DAILY_LENGTH, KINDS, QUIZ_POOL, TELLS, endless, makeDaily, makeSet } from '../quiz.js';
import { dayKey, daysInRow, loadLog, saveLog, withDaily } from '../quiz-log.js';
import { prefs } from '../store.js';
import { BarView } from '../visual.js';

const KIND = {
  watch: { title: '어떤 정렬일까?', name: '이름 맞히기', about: '움직임만 보고', show: 'merge' },
  frozen: {
    title: '누가 여기까지 정렬했을까?',
    name: '멈춘 장면',
    about: '처음과 지금만 보고',
    show: 'insertion',
  },
  race: {
    title: '가장 먼저 끝날 정렬은?',
    name: '승자 예측',
    about: '배열만 보고',
    show: 'timsort',
  },
  next: {
    title: '다음에 자리를 바꿀 두 막대는?',
    name: '다음 한 수',
    about: '규칙을 읽고',
    show: 'bubble',
  },
  follow: {
    title: '내가 정렬이라면?',
    name: '끝까지 따라 하기',
    about: '한 수도 틀리지 않고',
    show: 'selection',
  },
};
const PRACTICE_LENGTH = 6;
const LIVES = 3;
const HOME = 'https://oyueo-mm.github.io/SortLab/#/quiz';

const name = (id) => escapeHtml(algorithmById[id].name);
const short = (id) => escapeHtml(algorithmById[id].name.split(' · ')[0]);
const tell = (id) => escapeHtml(TELLS[id]);
const dateOf = (day) => {
  const [, month, date] = day.split('-').map(Number);
  return `${month}월 ${date}일`;
};
const dots = (marks) =>
  `<span class="marks" role="img" aria-label="${marks.length}문제 중 ${marks.filter(Boolean).length}개 정답">${marks.map((right) => `<i class="${right ? 'right' : 'wrong'}"></i>`).join('')}</span>`;

export function mountQuiz(root, [mode = '']) {
  if (mode === 'daily' || mode === 'endless' || KINDS.includes(mode)) return play(root, mode);
  return lobby(root);
}

function lobby(root) {
  const log = loadLog();
  const today = dayKey();
  const done = log.day === today;
  const run = daysInRow(log, today);
  root.innerHTML = `<div class="quiz-home"><h1 tabindex="-1">퀴즈</h1>
    <div class="quiz-doors">
      <a class="quiz-door" href="#/quiz/daily"><canvas data-motion="quickHoare" aria-hidden="true"></canvas><b>오늘의 문제</b><span>${dateOf(today)}, 모두 같은 ${DAILY_LENGTH}문제</span>
        <em>${done ? dots(log.marks) : ''}${run > 1 ? `${run}일째` : done ? '' : '아직 안 풂'}</em></a>
      <a class="quiz-door" href="#/quiz/endless"><canvas data-motion="heap" aria-hidden="true"></canvas><b>끝없이</b><span>목숨 ${LIVES}개, 갈수록 낯선 정렬</span>
        <em>${log.best ? `최고 ${log.best}문제` : '기록 없음'}</em></a>
    </div>
    <section><h2>하나만 골라 연습</h2><div class="quiz-kinds">${KINDS.map((kind) => `<a href="#/quiz/${kind}"><canvas data-motion="${KIND[kind].show}" aria-hidden="true"></canvas><b>${KIND[kind].name}</b><span>${KIND[kind].about}</span></a>`).join('')}</div></section>
    <section><h2>알아본 정렬 <small>${log.known.length} / ${QUIZ_POOL.length}</small></h2>
      <ul class="known">${QUIZ_POOL.map((id) => (log.known.includes(id) ? `<li><a href="#/sort/${id}">${icon('check', 16)}${name(id)}</a></li>` : `<li><span>${name(id)}</span></li>`)).join('')}</ul></section></div>`;
  const sheet = new MotionSheet();
  sheet.addAll(root);
  return {
    frame: (dt, now) => sheet.frame(dt, now),
    unmount: () => sheet.clear(),
  };
}

/** One small stage with a sort running on it. `until` stops it early; `loop` starts it over. */
class Lane {
  constructor(canvas, engine, { label, rate, until = Infinity, loop = false, wait = 0.8 }) {
    Object.assign(this, { engine, rate, until, loop, wait });
    this.pending = -wait * rate;
    this.view = new BarView(canvas, { palette: prefs.palette });
    this.view.headroom = label ? 56 : 30;
  }

  get still() {
    return this.engine.completed || this.engine.position >= this.until;
  }

  frame(dt, now, options = {}) {
    const { engine, rate } = this;
    if (!this.still) {
      this.pending += dt * rate;
      const steps = Math.min(Math.floor(this.pending), this.until - engine.position);
      if (steps > 0) {
        engine.run(steps, 4);
        this.pending -= steps;
      }
    } else if (this.loop && engine.completed && now - engine.finishedAt > 1600) {
      engine.seek(0);
      this.pending = -this.wait * rate;
    }
    this.view.draw(engine.values, {
      highlight: engine.highlight,
      completed: engine.completed && !engine.failed,
      finishedAt: prefersStill() ? 0 : engine.finishedAt,
      now,
      engine,
      rate,
      marks: false,
      ...options,
    });
  }
}

const recorded = (id, input) => {
  const engine = new SortEngine(id, input);
  engine.record();
  engine.seek(0);
  return engine;
};
const watchInput = ({ answer, seed }, id = answer) =>
  generateData(Math.min(16, libraryInputSize(algorithmById[id])), 'random', seed);

function play(root, mode) {
  const today = dayKey();
  const lives = mode === 'endless';
  let log = loadLog();
  let source;
  let questions;
  let marks;
  let question;
  let lanes;
  let chosen;
  let move;
  let answered;
  let asked;
  const sheet = new MotionSheet();

  const bars = () => question.kind === 'next' || question.kind === 'follow';
  const lost = () => marks.filter((right) => !right).length;
  const over = () => (lives ? lost() === LIVES : marks.length === questions.length);

  const progress = () => {
    if (lives) {
      const left = LIVES - lost();
      return `<div class="quiz-state"><b>${marks.length - lost()}</b><span class="lives" role="img" aria-label="목숨 ${left}개">${Array.from({ length: LIVES }, (_, i) => `<i class="${i < left ? '' : 'gone'}"></i>`).join('')}</span></div>`;
    }
    const now = answered ? marks.length - 1 : marks.length;
    return `<ol class="quiz-dots" aria-label="${questions.length}문제 중 ${now + 1}번째">${questions.map((_, i) => `<li class="${i in marks ? (marks[i] ? 'right' : 'wrong') : ''} ${i === now ? 'now' : ''}"></li>`).join('')}</ol>`;
  };
  const showProgress = () => {
    $('#quiz-progress', root).innerHTML = progress();
  };

  /** Puts stages side by side: [{ label, engine, … }]. A single one takes the full width. */
  const stage = (list) => {
    const host = $('#quiz-stage', root);
    host.classList.toggle('split', list.length > 1);
    host.innerHTML = list
      .map(
        ({ label, mark = '' }) =>
          `<div class="quiz-lane ${mark}">${label ? `<p><b>${label}</b><span></span></p>` : ''}<canvas role="img" aria-label="${label || '문제의'} 막대"></canvas></div>`,
      )
      .join('');
    lanes = $$('canvas', host).map((canvas, i) => new Lane(canvas, list[i].engine, list[i]));
  };

  const ask = () => {
    question = lives ? source.next().value : questions[marks.length];
    answered = false;
    chosen = [];
    move = 0;
    const { kind, input, options } = question;
    const note = {
      watch: '막대가 움직이는 순서',
      frozen: '왼쪽이 처음, 오른쪽이 지금',
      race: question.note,
      next: `<b>${name(question.answer)}</b> ${question.rule}`,
      follow: `<b>${name(question.answer)}</b> ${question.rule}`,
    }[kind];
    root.innerHTML = `<div class="quiz"><header><h1 tabindex="-1">${KIND[kind].title}</h1><div id="quiz-progress"></div></header>
      <p class="quiz-note">${note}</p>
      <div class="quiz-stage" id="quiz-stage"></div>
      ${options ? `<div class="quiz-options" style="--n:${options.length}">${options.map((id, i) => `<button type="button" data-answer="${id}"><kbd>${i + 1}</kbd>${name(id)}</button>`).join('')}</div>` : ''}
      <div class="quiz-verdict" id="quiz-verdict" role="status"></div></div>`;
    showProgress();
    if (kind === 'watch') {
      const engine = recorded(question.answer, watchInput(question));
      stage([{ engine, rate: Math.max(8, Math.min(60, engine.size / 9)), loop: true }]);
    } else if (kind === 'frozen') {
      const engine = recorded(question.answer, input);
      const now = recorded(question.answer, input);
      now.seek(question.at);
      stage([
        { label: '처음', engine, rate: 1, until: 0 },
        { label: '지금', engine: now, rate: 1, until: question.at },
      ]);
    } else if (kind === 'race') {
      stage([{ engine: recorded(question.answer, input), rate: 1, until: 0 }]);
    } else {
      const engine = recorded(question.answer, input);
      engine.seek(question.moves[0].at);
      stage([{ engine, rate: 6, until: question.moves[0].at, wait: 0 }]);
      $('#quiz-stage', root).insertAdjacentHTML('beforeend', '<div class="quiz-bars"></div>');
      showBars();
    }
  };

  const showBars = () => {
    const { values } = lanes[0].engine;
    $('.quiz-bars', root).innerHTML = values
      .map(
        (value, i) =>
          `<button type="button" data-bar="${i}" aria-pressed="false" aria-label="${i + 1}번 막대, 값 ${value}"></button>`,
      )
      .join('');
  };

  const settle = (right, head, words = '') => {
    answered = true;
    marks.push(right);
    // Predicting a race is not recognising a sort.
    const recognised = right && question.options && question.kind !== 'race';
    if (recognised && !log.known.includes(question.answer)) {
      log = { ...log, known: [...log.known, question.answer] };
      saveLog(log);
    }
    if (mode === 'daily' && over()) {
      log = withDaily(log, today, marks);
      saveLog(log);
    }
    showProgress();
    $('#quiz-verdict', root).innerHTML =
      `<p><b>${right ? '딩동댕!' : '땡!'} ${head}</b><span>${words}</span></p><button type="button" class="button primary" data-next>${over() ? '결과 보기' : '다음 문제'}</button>`;
    $('[data-next]', root).focus({ preventScroll: true });
  };

  const reply = (picked) => {
    const { kind, answer, options, input, sizes } = question;
    const right = picked === answer;
    for (const option of $$('[data-answer]', root)) {
      option.disabled = true;
      if (option.dataset.answer === answer) option.classList.add('right');
      else if (option.dataset.answer === picked) option.classList.add('wrong');
    }
    if (kind === 'race') {
      const rate = Math.min(...sizes) / 3;
      stage(
        options.map((id) => ({
          label: short(id),
          engine: recorded(id, input),
          rate,
          mark: id === answer ? 'first' : '',
        })),
      );
      const ranked = options
        .map((id, i) => [id, sizes[i]])
        .sort((a, b) => a[1] - b[1])
        .map(([id, size]) => `${short(id)} ${number(size)}단계`);
      return settle(right, `1등은 ${short(answer)}`, ranked.join(', '));
    }
    if (!right) {
      // Seeing both on the same bars explains the difference better than words do.
      const both = [
        [answer, '정답', 'first'],
        [picked, '내 답', ''],
      ];
      stage(
        both.map(([id, tag, mark]) => {
          const engine = recorded(id, input || watchInput(question, id));
          return {
            label: `${tag} · ${short(id)}`,
            engine,
            rate: Math.max(8, engine.size / 8),
            loop: true,
            mark,
          };
        }),
      );
    } else if (kind === 'frozen') {
      const engine = recorded(answer, input);
      stage([{ engine, rate: Math.max(8, engine.size / 7), loop: true }]);
    }
    return settle(right, `${right ? '' : '정답은 '}${name(answer)}`, tell(answer));
  };

  const choose = (index) => {
    const [lane] = lanes;
    // Wait for the last move to land before taking the next one.
    if (!lane.still || index >= lane.engine.values.length) return;
    if (chosen.includes(index)) chosen = chosen.filter((other) => other !== index);
    else chosen.push(index);
    for (const bar of $$('[data-bar]', root))
      bar.setAttribute('aria-pressed', String(chosen.includes(Number(bar.dataset.bar))));
    if (chosen.length < 2) return;
    const { pair, to } = question.moves[move];
    const [a, b] = pair.map((slot) => lane.engine.values[slot]);
    const right = pair.every((slot) => chosen.includes(slot));
    chosen = [];
    lane.until = to;
    lane.pending = 0;
    if (question.kind === 'follow') lane.engine.seek(to);
    move++;
    if (right && move < question.moves.length) {
      showBars();
      $('#quiz-verdict', root).innerHTML =
        `<p><b>${a} ↔ ${b}</b><span>${move}번째 교환 성공</span></p>`;
      return;
    }
    for (const bar of $$('[data-bar]', root)) bar.disabled = true;
    if (right && question.kind === 'follow') lane.until = Infinity;
    if (question.kind !== 'follow') settle(right, `${a} ↔ ${b}`);
    else if (right) settle(right, `교환 ${move}번으로 끝`);
    else settle(right, `${move}번째 교환은 ${a} ↔ ${b}`);
  };

  const finish = () => {
    const score = marks.length - lost();
    lanes = null;
    let headline = `${marks.length}개 중 ${score}개`;
    let note = '';
    if (lives) {
      headline = `${score}문제`;
      note = score > log.best ? '새 기록' : `최고 기록 ${log.best}문제`;
      if (score > log.best) log = { ...log, best: score };
      saveLog(log);
    } else if (mode === 'daily') {
      const run = daysInRow(log, today);
      note = `${dateOf(today)}${run > 1 ? `, ${run}일째` : ''}`;
    }
    const review = asked
      .map((id, i) => [id, marks[i]])
      .filter(([, right]) => !right)
      .map(([id]) => id)
      .filter((id, i, list) => list.indexOf(id) === i);
    root.innerHTML = `<div class="quiz quiz-end"><h1 tabindex="-1">${headline}</h1><p>${note} ${lives ? '' : dots(marks)}</p>
      <div class="actions">${mode === 'daily' ? '<button type="button" class="button primary" data-share>결과 공유</button><a class="button" href="#/quiz/endless">끝없이 풀기</a>' : '<button type="button" class="button primary" data-again>한 번 더</button>'}<a class="button" href="#/quiz">퀴즈 처음으로</a></div>
      ${review.length ? `<h2>다시 볼 정렬</h2><ul class="review">${review.map((id) => `<li><a href="#/sort/${id}"><canvas data-motion="${id}" aria-hidden="true"></canvas><b>${name(id)}</b><span>${tell(id)}</span></a></li>`).join('')}</ul>` : ''}</div>`;
    sheet.addAll(root);
    $('h1', root).focus({ preventScroll: true });
  };

  const share = async () => {
    const squares = marks.map((right) => (right ? '🟩' : '⬛')).join('');
    const text = `SortLab 오늘의 문제 ${dateOf(today)}\n${squares} ${marks.length - lost()}/${marks.length}\n${HOME}/daily`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches)
        await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        toast('결과 복사됨');
      }
    } catch (error) {
      if (error.name !== 'AbortError') toast('복사 실패');
    }
  };

  const next = () => {
    if (marks.length && over()) return finish();
    ask();
    return asked.push(question.answer);
  };
  const start = () => {
    sheet.clear();
    marks = [];
    asked = [];
    if (lives) source = endless();
    else
      questions = mode === 'daily' ? makeDaily(today) : makeSet(Array(PRACTICE_LENGTH).fill(mode));
    next();
  };
  start();

  return {
    click(event) {
      const option = event.target.closest('[data-answer]');
      const bar = event.target.closest('[data-bar]');
      if (option && !answered) reply(option.dataset.answer);
      else if (bar && !answered) choose(Number(bar.dataset.bar));
      else if (event.target.closest('[data-next]')) next();
      else if (event.target.closest('[data-again]')) start();
      else if (event.target.closest('[data-share]')) share();
    },
    key(event) {
      const digit = Number(event.key);
      if (!digit || answered || !lanes) return false;
      if (bars()) choose(digit - 1);
      else {
        const option = $$('[data-answer]', root)[digit - 1];
        if (!option) return false;
        reply(option.dataset.answer);
      }
      return true;
    },
    frame(dt, now) {
      if (!lanes) return sheet.frame(dt, now);
      lanes.forEach((lane) => {
        const waiting = !answered && (bars() ? lane.still && !move : question.kind !== 'watch');
        lane.frame(dt, now, {
          highlight: waiting || lane.engine.position === 0 ? null : lane.engine.highlight,
          picked: bars() ? chosen.map((slot) => lane.view.cast?.slots[slot]) : undefined,
        });
      });
      if (question.kind === 'race' && answered)
        $$('.quiz-lane span', root).forEach((out, i) => {
          const { engine } = lanes[i];
          const text = `${number(engine.position)}${engine.completed ? '단계 끝' : ''}`;
          if (out.textContent !== text) out.textContent = text;
        });
    },
    unmount: () => sheet.clear(),
  };
}
