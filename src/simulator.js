import { algorithmById } from './algorithms.js';
import { SortAudio } from './audio.js';
import { ART_BY_ID, DEFAULT_ART_BY_MODE } from './art-presets.js';
import { generateData, patterns } from './data.js';
import { $, number, prefersStill, toast } from './dom.js';
import { SortEngine } from './engine.js';
import { GridSortView } from './grid-view.js';
import { icon } from './icons.js';
import { IMAGE_MODES, ImageSortView, imageCountFor, imageInputFor } from './image-sort.js';
import { choosePicture, choosePictureFile, picture } from './image-source.js';
import { Player, stepsPerSecond } from './player.js';
import { parseCustomArray, settingsMarkup } from './settings-ui.js';
import { prefs, save } from './store.js';
import { Timeline } from './timeline.js';
import { BarView } from './visual.js';

const SIZE_PRESETS = [24, 100, 500, 1000, 5000, 10000];

export const sound = new SortAudio();
sound.enabled = prefs.soundOn;
sound.volume = prefs.volume / 100;
sound.style = prefs.soundStyle;

const button = (action, glyph, label, extra = '') =>
  `<button type="button" class="tool" data-action="${action}" aria-label="${label}" title="${label}" ${extra}>${icon(glyph, 20)}</button>`;

const named = (action, glyph, label, name = label) =>
  `<button type="button" class="named" data-action="${action}" ${name === label ? '' : `aria-label="${name}"`} title="${name}">${icon(glyph, 20)}<span>${label}</span></button>`;

export function toolsMarkup() {
  return `${button('sound', 'volume', '소리', 'id="sound-button"')}${button('settings', 'settings', '배열과 화면 설정', 'id="settings-button"')}`;
}

export function transportMarkup() {
  return `<div class="transport"><div class="transport-main">
    ${named('shuffle', 'shuffle', '섞기', '새 배열로 섞기')}${named('reset', 'reset', '처음', '처음으로')}${named('step-back', 'step-back', '이전', '한 단계 뒤로')}
    <button type="button" class="play" data-action="play" id="play-button" aria-label="재생">${icon('play', 26)}</button>
    ${named('step-forward', 'step-forward', '다음', '한 단계 앞으로')}</div>
    <p class="step-count"><b id="step-now">0</b> / <span id="step-total">0</span> 단계</p>
    <div class="dials"><label class="dial" id="count-dial"><span>막대 <output id="dial-count"></output></span><input data-setting="dial" id="dial-range" type="range" min="5" max="120" value="24" aria-label="막대 수" /></label>
    <label class="dial"><span>속도 <output id="speed-label"></output></span><input data-setting="speed" type="range" min="1" max="200" aria-label="속도" /></label></div></div>`;
}

/** Names the kind of work an event is, honestly for sorts that read keys instead of comparing. */
export const readsKeys = (algorithm) =>
  algorithm.category === '분포·기수' || algorithm.id === 'bead';

/** Final consonants of the Sino-Korean digits, which decide the particle after a number. */
const CLOSED = { 0: true, 1: true, 3: true, 6: true, 7: true, 8: true };
export const particle = (value, closed, open) =>
  `${number(value)}${CLOSED[String(Math.round(value)).at(-1)] ? closed : open}`;

/** Says what just happened, by value: "12가 7보다 크다". `values` is the array after the event. */
export function describeEvent(op, algorithm, values) {
  if (!op) return '';
  const a = Math.abs(values[op.i]);
  const b = Math.abs(values[op.j]);
  if (op.t === 'c') {
    if (readsKeys(algorithm) || !Number.isFinite(b)) return `${particle(a, '을', '를')} 읽습니다`;
    if (a === b) return `${particle(a, '과', '와')} ${particle(b, '이', '가')} 같습니다`;
    return `${particle(a, '이', '가')} ${number(b)}보다 ${a > b ? '큽니다' : '작습니다'}`;
  }
  if (op.t === 's') return `${particle(a, '과', '와')} ${number(b)}의 자리를 바꿉니다`;
  if (op.t === 'w')
    return `${particle(Math.abs(op.v), '을', '를')} ${number(op.i + 1)}번째 자리에 놓습니다`;
  if (op.t === 'd') return `${particle(Math.abs(op.v), '을', '를')} 지웁니다`;
  if (op.t === 'p') return `${particle(a, '을', '를')} 기준으로 삼습니다`;
  return `${number(op.i + 1)}번째부터 ${number(op.j + 1)}번째까지 다룹니다`;
}

/**
 * Everything the single-sort page and the comparison share: input, playback,
 * settings, sound and scrubbing. Pages supply the canvases and react to frames.
 */
export class Simulator {
  constructor(root, { ids, canvases, custom = null, compact = false, onLoad, onFrame, onInput }) {
    this.root = root;
    this.ids = ids;
    this.canvases = canvases;
    this.custom = custom;
    this.compact = compact;
    this.onLoad = onLoad;
    this.onFrame = onFrame;
    this.onInput = onInput;
    this.soundIndex = 0;
    this.shrink = 1;
    this.timeline = new Timeline($('.timeline-host', root), {
      onSeek: (step) => {
        this.player.playing = false;
        this.player.seek(step);
      },
    });
    this.onChange = (event) => this.handleInput(event);
    this.onSubmit = (event) => this.handleSubmit(event);
    root.addEventListener('input', this.onChange);
    root.addEventListener('change', this.onChange);
    root.addEventListener('submit', this.onSubmit);
    this.load(this.newInput());
    this.showSpeed();
    this.showSound();
    if (prefs.style === 'image') this.changePicture(prefs.imageTheme);
  }

  destroy() {
    this.player.playing = false;
    this.root.removeEventListener('input', this.onChange);
    this.root.removeEventListener('change', this.onChange);
    this.root.removeEventListener('submit', this.onSubmit);
  }

  /** The race keeps its own size and speed; a lone sort is watched slowly, a race is not. */
  get count() {
    return prefs[this.compact ? 'compareCount' : 'count'];
  }
  set count(value) {
    prefs[this.compact ? 'compareCount' : 'count'] = value;
  }
  get speedKey() {
    if (this.showsPicture) return 'pictureSpeed';
    return this.compact ? 'compareSpeed' : 'speed';
  }
  get speed() {
    return prefs[this.speedKey];
  }
  set speed(value) {
    prefs[this.speedKey] = value;
  }

  get algorithms() {
    return this.ids.map((id) => algorithmById[id]);
  }
  get showsPicture() {
    // A picture needs every fragment, so sorts that lose values fall back to bars.
    return (
      prefs.style === 'image' &&
      picture.asset &&
      !this.algorithms.some((a) => a.altersInput || a.id === 'burntPancake')
    );
  }
  get imageCount() {
    const limit = Math.min(...this.algorithms.map((a) => a.maxSize || Infinity));
    return imageCountFor(prefs.imageMode, prefs.imageCount, limit);
  }

  newInput() {
    this.shrink = 1;
    if (this.showsPicture)
      return imageInputFor(null, prefs.imageMode, this.imageCount, prefs.pattern);
    return this.custom ? [...this.custom] : generateData(this.count, prefs.pattern);
  }

  /** All engines get the same array, cut to the strictest limit among them. */
  fit(input) {
    let length = Math.min(input.length, ...this.algorithms.map((a) => a.maxSize || Infinity));
    if (this.algorithms.some((a) => a.powerOfTwo)) length = 2 ** Math.floor(Math.log2(length));
    if (length === input.length) return input;
    // Regenerating keeps the pattern's shape; cutting would leave a slice of it.
    if (!this.custom && !this.showsPicture) return generateData(length, prefs.pattern);
    return input.slice(0, Math.max(2, length));
  }

  load(input) {
    const data = this.fit(input);
    this.input = data;
    this.player = new Player(
      this.ids.map((id) => new SortEngine(id, data)),
      () => this.speed,
    );
    this.makeViews();
    this.player.record(24);
    this.afterRecording();
    this.limited =
      data.length <
      (this.custom && !this.showsPicture
        ? this.custom.length
        : this.showsPicture
          ? prefs.imageCount
          : this.count);
    this.onLoad?.(this);
    this.refreshPlay();
    this.showDials();
  }

  afterRecording() {
    const { player } = this;
    if (player.recorded && player.engines.some((engine) => engine.overflow)) {
      // This input needs more steps than can be kept, so try again with half of it.
      const half = Math.max(16, Math.floor(this.input.length / 2));
      toast(`연산이 너무 많아 배열을 ${number(half)}개로 줄였습니다.`);
      this.load(
        this.showsPicture
          ? imageInputFor(
              null,
              prefs.imageMode,
              imageCountFor(prefs.imageMode, half),
              prefs.pattern,
            )
          : this.custom
            ? this.input.slice(0, half)
            : generateData(half, prefs.pattern),
      );
      return;
    }
    this.timeline.setEngines(player.engines);
    const total = $('#step-total', this.root);
    if (total) total.textContent = player.recorded ? number(player.total) : '…';
  }

  makeViews() {
    const former = this.views || [];
    this.root.classList.toggle('shows-picture', Boolean(this.showsPicture));
    this.views = this.canvases.map((canvas, index) => {
      delete canvas.dataset.viewType;
      const options = { compact: this.compact, palette: prefs.palette, style: prefs.style };
      if (this.showsPicture)
        return new ImageSortView(canvas, {
          asset: picture.asset,
          mode: prefs.imageMode,
          compact: this.compact,
        });
      if (algorithmById[this.ids[index]].grid && prefs.style !== 'circle' && prefs.style !== 'dots')
        return new GridSortView(canvas, options);
      const view = new BarView(
        canvas,
        prefs.style === 'image' ? { ...options, style: 'bars' } : options,
      );
      // The same bars rearrange themselves when only the array changed.
      const { cast, engine, at } = former[index] || {};
      if (this.compact) view.headroom = 42;
      if (cast?.slots.length === this.input.length) Object.assign(view, { cast, engine, at });
      return view;
    });
  }

  restyle() {
    this.makeViews();
    this.timeline.setEngines(this.player.engines);
  }

  async changePicture(theme) {
    try {
      if (theme !== 'upload' && !(await choosePicture(theme))) return;
    } catch {
      toast('그림을 불러오지 못했습니다. 다른 그림을 골라 주세요.');
      if (picture.asset) return;
      await choosePicture('lake');
    }
    if (!this.root.isConnected) return;
    this.load(this.newInput());
    this.renderSettings();
  }

  renderSettings() {
    const host = $('.settings-host', this.root);
    if (!host) return;
    host.hidden = !this.settingsOpen;
    this.root.classList.toggle('with-settings', Boolean(this.settingsOpen));
    const toggle = $('#settings-button', this.root);
    toggle?.setAttribute('aria-expanded', String(Boolean(this.settingsOpen)));
    if (!this.settingsOpen) return host.replaceChildren();
    const scroll = host.scrollTop;
    const focused = host.contains(document.activeElement) ? document.activeElement : null;
    const key = focused && { action: focused.dataset.action, value: focused.dataset.value };
    host.innerHTML = `<div class="settings-head"><h2>설정</h2>${button('settings', 'close', '설정 닫기')}</div>${settingsMarkup(
      {
        ...prefs,
        count: this.count,
        custom: this.custom,
        hideCustom: this.compact,
        imageEffectiveCount: this.imageCount,
      },
      patterns,
      SIZE_PRESETS,
      picture.asset?.name || '',
    )}`;
    host.scrollTop = scroll;
    if (key?.action)
      host
        .querySelector(
          `[data-action="${key.action}"]${key.value ? `[data-value="${key.value}"]` : ''}`,
        )
        ?.focus({ preventScroll: true });
  }

  showSpeed() {
    const label = $('#speed-label', this.root);
    if (label)
      label.textContent = `초당 ${number(stepsPerSecond(this.input.length, this.speed))}단계`;
    $('[data-setting="speed"]', this.root).value = this.speed;
  }
  showDials() {
    $('#count-dial', this.root).hidden = this.showsPicture;
    $('#dial-count', this.root).textContent = `${number(this.input.length)}개`;
    $('#dial-range', this.root).value = this.input.length;
    this.showSpeed();
  }
  showSound() {
    const toggle = $('#sound-button', this.root);
    if (!toggle) return;
    toggle.innerHTML = icon(prefs.soundOn ? 'volume' : 'mute', 20);
    toggle.setAttribute('aria-pressed', String(prefs.soundOn));
  }
  refreshPlay() {
    const toggle = $('#play-button', this.root);
    if (!toggle || this.shownPlaying === this.player.playing) return;
    this.shownPlaying = this.player.playing;
    toggle.innerHTML = icon(this.player.playing ? 'pause' : 'play', 22);
    toggle.setAttribute('aria-label', this.player.playing ? '일시정지' : '재생');
  }

  /** Handles a click on any shared control. Returns true when it was one. */
  handle(action, value) {
    const { player } = this;
    switch (action) {
      case 'play':
        player.toggle();
        if (player.playing) sound.unlock();
        break;
      case 'step-forward':
        player.step(1);
        break;
      case 'step-back':
        player.step(-1);
        break;
      case 'reset':
        player.playing = false;
        player.seek(0);
        break;
      case 'shuffle':
        this.custom = null;
        this.load(this.newInput());
        this.renderSettings();
        break;
      case 'settings':
        this.settingsOpen = !this.settingsOpen;
        prefs.settingsOpen = this.settingsOpen;
        this.renderSettings();
        break;
      case 'sound':
        prefs.soundOn = !prefs.soundOn;
        sound.setEnabled(prefs.soundOn);
        this.showSound();
        break;
      case 'sound-style':
        prefs.soundStyle = value;
        sound.style = value;
        this.renderSettings();
        break;
      case 'pattern':
        prefs.pattern = value;
        this.custom = null;
        this.load(this.newInput());
        this.renderSettings();
        break;
      case 'count-preset':
        this.setCount(value);
        break;
      case 'custom-clear':
        this.custom = null;
        this.load(this.newInput());
        this.renderSettings();
        this.onInput?.();
        break;
      case 'style': {
        const wasPicture = prefs.style === 'image';
        prefs.style = value;
        if (value === 'image') {
          if (!['random', 'ascending', 'descending', 'nearly'].includes(prefs.pattern))
            prefs.pattern = 'random';
          this.changePicture(
            prefs.imageTheme === 'upload' && !picture.asset ? 'greatwave' : prefs.imageTheme,
          );
        } else if (wasPicture) this.load(this.newInput());
        else this.restyle();
        this.renderSettings();
        break;
      }
      case 'palette':
        prefs.palette = value;
        this.restyle();
        this.renderSettings();
        break;
      case 'image-mode':
        if (!IMAGE_MODES[value]) break;
        prefs.imageMode = value;
        prefs.imageCount = imageCountFor(value, value === 'strips' ? 512 : 1024);
        if (ART_BY_ID[prefs.imageTheme]) this.changePicture(DEFAULT_ART_BY_MODE[value]);
        else {
          this.load(this.newInput());
          this.renderSettings();
        }
        break;
      case 'image-count':
        prefs.imageCount = Number(value);
        this.load(this.newInput());
        this.renderSettings();
        break;
      case 'image-theme':
        this.changePicture(value);
        break;
      default:
        return false;
    }
    save();
    this.refreshPlay();
    return true;
  }

  setCount(raw) {
    this.count = Math.max(5, Math.min(10000, Math.round(Number(raw) || 24)));
    this.custom = null;
    save();
    this.load(this.newInput());
    this.renderSettings();
    this.onInput?.();
  }

  handleInput({ target, type }) {
    const setting = target.dataset.setting;
    if (target.id === 'image-upload' && type === 'change' && target.files?.[0])
      return this.upload(target.files[0]);
    if (setting === 'speed') {
      this.speed = Number(target.value);
      this.showSpeed();
      save();
    } else if (setting === 'volume') {
      prefs.volume = Number(target.value);
      sound.volume = prefs.volume / 100;
      $('#volume-label', this.root).textContent = `${prefs.volume}%`;
      save();
    } else if (setting === 'dial') {
      if (Number(target.value) !== this.input.length || this.custom) this.setCount(target.value);
    } else if (setting === 'count' && type === 'input')
      $('#count-number', this.root).value = target.value;
    else if ((setting === 'count' || setting === 'count-number') && type === 'change')
      this.setCount(target.value);
  }

  handleSubmit(event) {
    if (event.target.dataset.form !== 'custom') return;
    event.preventDefault();
    const { values, error } = parseCustomArray($('#custom-values', this.root).value);
    if (error) {
      const note = $('#custom-note', this.root);
      note.textContent = error;
      note.classList.add('error');
      return;
    }
    this.custom = values;
    this.load(this.newInput());
    this.renderSettings();
    this.onInput?.();
  }

  async upload(file) {
    try {
      if (!(await choosePictureFile(file))) return;
      this.load(this.newInput());
      this.renderSettings();
    } catch (error) {
      toast(error.message);
    }
  }

  key(event) {
    const moves = {
      ' ': 'play',
      ArrowRight: 'step-forward',
      ArrowLeft: 'step-back',
      Home: 'reset',
    };
    if (event.key === 'End') this.player.seek(this.player.total);
    else if (moves[event.key]) this.handle(moves[event.key]);
    else return false;
    this.refreshPlay();
    return true;
  }

  frame(dt, now) {
    const { player } = this;
    if (player.record(player.playing ? 5 : 12)) this.afterRecording();
    const wasFinished = player.finished;
    const played = this.player.frame(dt);
    const heard = this.player.engines[this.soundIndex];
    if (played?.[this.soundIndex]?.length) sound.consume(played[this.soundIndex], this.peak());
    if (played && !wasFinished && this.player.finished && !heard.failed) sound.complete();
    this.player.engines.forEach((engine, index) =>
      this.views[index].draw(engine.values, {
        highlight: engine.highlight,
        completed: engine.completed && !engine.failed,
        finishedAt: prefersStill() ? 0 : engine.finishedAt,
        now,
        sequence: engine.position,
        engine,
        rate: player.playing ? player.rate : 5,
        signed: engine.id === 'burntPancake',
      }),
    );
    this.timeline.draw(this.player.position);
    this.refreshPlay();
    const step = $('#step-now', this.root);
    const label = number(this.player.position);
    if (step && step.textContent !== label) step.textContent = label;
    this.onFrame?.(this);
  }

  peak() {
    if (this.peakOf !== this.input) {
      this.peakOf = this.input;
      this.peakValue = this.input.reduce((a, b) => Math.max(a, b), 1);
    }
    return this.peakValue;
  }
}
