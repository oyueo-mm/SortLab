import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { SortAudio } from '../src/audio.js';
class Param {
  constructor() {
    this.value = 0;
    this.ramps = [];
  }
  setValueAtTime(v, t) {
    this.ramps.push({ value: v, time: t, kind: 'set' });
  }
  exponentialRampToValueAtTime(v, t) {
    this.ramps.push({ value: v, time: t, kind: 'ramp' });
  }
}
class Node {
  constructor() {
    this.gain = new Param();
    this.connections = [];
  }
  connect(node) {
    this.connections.push(node);
  }
  disconnect() {}
}
class Osc extends Node {
  constructor() {
    super();
    this.frequency = new Param();
    this.started = false;
  }
  start() {
    this.started = true;
  }
  stop() {}
}
class Compressor extends Node {
  constructor() {
    super();
    for (const p of ['threshold', 'knee', 'ratio', 'attack', 'release']) this[p] = { value: 0 };
  }
}
class MockContext {
  constructor() {
    this.currentTime = 0;
    this.state = 'running';
    this.destination = {};
    this.nodes = [];
    this.oscs = [];
    MockContext.last = this;
  }
  createGain() {
    const node = new Node();
    this.nodes.push(node);
    return node;
  }
  createOscillator() {
    const node = new Osc();
    this.oscs.push(node);
    return node;
  }
  createDynamicsCompressor() {
    const node = new Compressor();
    this.nodes.push(node);
    return node;
  }
}
test('audio is louder by default and routes generated notes through the safety compressor', () => {
  const oldWindow = globalThis.window,
    oldDocument = globalThis.document;
  try {
    globalThis.window = { AudioContext: MockContext };
    globalThis.document = { hidden: false };
    const audio = new SortAudio();
    assert.equal(audio.volume, 0.7);
    audio.unlock();
    audio.note(50, 100, 's');
    const ctx = MockContext.last;
    assert.equal(ctx.oscs.length, 1);
    assert.equal(audio.limiter.threshold.value, -18);
    assert.equal(ctx.oscs[0].connections[0].connections[0], audio.master);
    assert.equal(audio.master.connections[0], audio.limiter);
    assert.equal(audio.limiter.connections[0], ctx.destination);
    const noteGain = ctx.oscs[0].connections[0].gain.ramps[1].value;
    assert.ok(noteGain > 0.08 && noteGain < 0.12, `peak ${noteGain}`);
  } finally {
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
  }
});
test('existing lower volume preferences remain audible while zero volume produces silence', () => {
  const oldWindow = globalThis.window,
    oldDocument = globalThis.document;
  try {
    globalThis.window = { AudioContext: MockContext };
    globalThis.document = { hidden: false };
    const audio = new SortAudio();
    audio.volume = 0.3;
    audio.unlock();
    audio.note(30, 100, 'c');
    const ctx = MockContext.last;
    const peak = ctx.oscs[0].connections[0].gain.ramps[1].value;
    assert.ok(peak > 0.03, `legacy slider peak ${peak}`);
    audio.volume = 0;
    audio.note(40, 100);
    assert.equal(ctx.oscs.length, 1);
    audio.volume = 0.7;
    audio.enabled = false;
    audio.note(40, 100);
    assert.equal(ctx.oscs.length, 1);
  } finally {
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
  }
});
test('first comparison event is audible immediately and fast repeated events are throttled', () => {
  const oldWindow = globalThis.window,
    oldDocument = globalThis.document;
  try {
    globalThis.window = { AudioContext: MockContext };
    globalThis.document = { hidden: false };
    const audio = new SortAudio();
    audio.unlock();
    const ctx = MockContext.last;
    audio.consume([{ value: 5, op: { t: 's' } }], 10);
    assert.equal(ctx.oscs.length, 1);
    audio.consume([{ value: 7, op: { t: 's' } }], 10);
    assert.equal(ctx.oscs.length, 1);
    ctx.currentTime = 0.05;
    audio.consume([{ value: 7, op: { t: 's' } }], 10);
    assert.equal(ctx.oscs.length, 2);
  } finally {
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
  }
});
