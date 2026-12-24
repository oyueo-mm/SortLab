/*
 * Drives the real site in headless Chrome over the DevTools protocol, with no
 * packages. Set CHROME_BIN when the browser is not on PATH.
 */
import { strict as assert } from 'node:assert';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = process.cwd();
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false };
const PHONE = { width: 390, height: 844, deviceScaleFactor: 2, mobile: true };

const chrome =
  process.env.CHROME_BIN ||
  ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].find(
    (name) => spawnSync('which', [name]).status === 0,
  );
assert.ok(chrome, 'A headless Chrome or Chromium browser must be available.');

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const file = resolve(ROOT, `.${pathname === '/' ? '/index.html' : decodeURIComponent(pathname)}`);
  try {
    assert.ok(file.startsWith(ROOT + sep));
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});

const profile = await mkdtemp(join(tmpdir(), 'sortlab-'));
const problems = [];
let browser;
let socket;

async function until(what, probe, timeout = 15000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const found = await probe();
    if (found) return found;
    await sleep(60);
  }
  throw new Error(`Timed out waiting for ${what}`);
}

/** Opens one page and returns a function that sends protocol commands to it. */
async function connect() {
  browser = spawn(
    chrome,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  const port = await until(
    'Chrome',
    () =>
      readFile(join(profile, 'DevToolsActivePort'), 'utf8').then(
        (text) => text.split('\n')[0],
        () => '',
      ),
    45000,
  );
  const page = await until('a page', async () => {
    const targets = await fetch(`http://127.0.0.1:${port}/json`).then(
      (r) => r.json(),
      () => [],
    );
    return targets.find((target) => target.type === 'page');
  });
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = fail;
  });
  const waiting = new Map();
  let id = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown')
      problems.push(message.params.exceptionDetails.exception?.description || 'exception');
    if (message.method === 'Network.responseReceived' && message.params.response.status >= 400)
      problems.push(`${message.params.response.status} ${message.params.response.url}`);
    const reply = waiting.get(message.id);
    if (!reply) return;
    waiting.delete(message.id);
    if (message.error) reply.fail(new Error(message.error.message));
    else reply.done(message.result);
  };
  return (method, params = {}) =>
    new Promise((done, fail) => {
      waiting.set(++id, { done, fail });
      socket.send(JSON.stringify({ id, method, params }));
    });
}

try {
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const site = `http://127.0.0.1:${server.address().port}/`;
  const send = await connect();
  for (const domain of ['Page', 'Runtime', 'Network']) await send(`${domain}.enable`);

  const run = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || expression);
    return result.value;
  };
  const text = (selector) =>
    run(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? ''`);
  const count = (selector) => run(`document.querySelectorAll(${JSON.stringify(selector)}).length`);
  const click = (selector) => run(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const key = async (name, code = name) => {
    const press = { key: name, code, ...(name === ' ' ? { text: ' ' } : {}) };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...press });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...press });
  };
  const open = async (hash, ready) => {
    await run(`location.hash = ${JSON.stringify(hash)}`);
    await until(`${hash} to show ${ready}`, () => count(ready));
  };
  const step = async () => Number((await text('#step-now')).replaceAll(',', ''));
  const stage = () => run(`document.querySelector('#main-canvas').toDataURL()`);
  const checks = [];
  const check = (name, body) => checks.push([name, body]);

  check('home plays a sort and links every family', async () => {
    assert.match(await text('h1'), /107가지 방법/);
    assert.equal(await count('.family'), 9);
    const before = await text('#stage-line');
    await until('a move', async () => (await text('#stage-line')) !== before);
    await click('[data-situation="1"]');
    assert.match(await text('#situation-body'), /계수 정렬/);
  });

  check('bars can be sorted by hand from the keyboard', async () => {
    await click('#stage-hand');
    // Insertion by hand: carry the smallest remaining bar to the front.
    const said = () => run(`document.querySelector('#stage-says').textContent`);
    let at = -1;
    const go = async (index) => {
      while (at !== index) {
        await key(at < index ? 'ArrowRight' : 'ArrowLeft');
        at = Number((await said()).match(/^\d+/)[0]) - 1;
      }
    };
    for (let target = 0; target < 12; target++) {
      if (/끝/.test(await text('#stage-line'))) break;
      let index = target;
      for (; index < 12; index++) {
        await go(index);
        if (new RegExp(`값 ${target + 1}$`).test(await said())) break;
      }
      if (index === target) continue;
      await key(' ', 'Space');
      await go(target);
      await key(' ', 'Space');
    }
    assert.match(await text('#stage-line'), /끝/);
  });

  check('atlas lists all sorts and filters them', async () => {
    await open('#/atlas', '.card');
    assert.equal(await count('.card'), 107);
    await run(
      `{const i=document.querySelector('.atlas-tools input');i.value='ㅂㅂ';i.dispatchEvent(new Event('input',{bubbles:true}))}`,
    );
    await until('the filter', async () => (await count('.card')) < 10);
    assert.match(await text('.card'), /버블/);
  });

  check('simulator plays, steps back, jumps to the end and starts over', async () => {
    await open('#/sort/quickHoare', '#main-canvas');
    await until('the recording', () => count('.timeline.ready'));
    const before = await stage();
    await until('playback on its own', async () => (await step()) > 8);
    await key(' ', 'Space');
    const paused = await step();
    await key('ArrowLeft');
    await until('one step back', async () => (await step()) === paused - 1);
    assert.notEqual(await stage(), before);
    await key('End');
    await until('the result', () => run(`!document.querySelector('#result').hidden`));
    assert.match(await text('#result'), /정렬 끝/);
    await key('Home');
    await until('the start', async () => (await step()) === 0);
  });

  check('a typed array lives in the address', async () => {
    await open('#/sort/merge/5-3-8-1', '#main-canvas');
    await until('four bars', async () => (await text('.step-count')).length > 3);
    await key('End');
    await until('the end', () => run(`!document.querySelector('#result').hidden`));
    assert.equal(await run('location.hash'), '#/sort/merge/5-3-8-1');
  });

  check('pictures are cut up and drawn', async () => {
    await open('#/sort/heap', '#main-canvas');
    await click('#settings-button');
    const bars = await stage();
    await click('[data-action="style"][data-value="image"]');
    await until(
      'the picture',
      async () => (await count('.art-preset')) === 7 && (await stage()) !== bars,
    );
    await click('[data-action="style"][data-value="bars"]');
  });

  check('growth is measured on the entry', async () => {
    await open('#/sort/merge', '#main-canvas');
    await until('the chart', () => count('svg.growth'), 20000);
    assert.equal(await count('.pattern-row .meter'), 7);
  });

  check('four sorts race and get places', async () => {
    await open('#/compare/bubble,merge,heap,shell', '#compare-3');
    await until('the recording', () => count('.timeline.ready'));
    await key('End');
    await until('places', async () => /등/.test(await text('#place-0')));
    assert.match(await text('#place-0'), /4등/);
  });

  check('the daily quiz can be finished with the keyboard and is remembered', async () => {
    await open('#/quiz', '.quiz-doors');
    await click('a[href="#/quiz/daily"]');
    for (let round = 0; round < 6; round++) {
      await until('a question', () => count('.quiz-stage canvas'));
      await until('a verdict', async () => {
        await key('1');
        if (await count('.quiz-bars')) await key('2');
        return count('[data-next]');
      });
      await click('[data-next]');
    }
    assert.match(await text('.quiz-end h1'), /6개 중/);
    await open('#/quiz', '.quiz-doors');
    assert.equal(await count('.quiz-door .marks i'), 6);
  });

  check('endless play ends after three misses', async () => {
    await open('#/quiz/endless', '.quiz-stage canvas');
    for (let round = 0; round < 60 && !(await count('.quiz-end')); round++) {
      await until('a verdict', async () => {
        await key('1');
        if (await count('.quiz-bars')) await key('2');
        return count('[data-next]');
      });
      await click('[data-next]');
    }
    assert.match(await text('.quiz-end h1'), /^\d+문제$/);
  });

  check('search opens a sort', async () => {
    await key('/', 'Slash');
    await until('the dialog', () => run(`document.querySelector('#search').open`));
    await send('Input.insertText', { text: 'ㅍㅋㅇㅋ' });
    await key('Enter');
    await until('pancake', async () => (await run('location.hash')).includes('pancake'));
  });

  check('dark theme repaints and is remembered', async () => {
    const paper = () => run('getComputedStyle(document.body).backgroundColor');
    const light = await paper();
    await click('#theme-toggle');
    assert.notEqual(await paper(), light);
    await send('Page.reload');
    await until('the page', () => count('h1').catch(() => 0));
    assert.notEqual(await paper(), light);
  });

  check('no page is wider than a phone', async () => {
    await send('Emulation.setDeviceMetricsOverride', PHONE);
    for (const hash of ['#/', '#/atlas', '#/sort/timsort', '#/compare', '#/quiz', '#/quiz/race']) {
      await open(hash, 'h1');
      await sleep(200);
      assert.equal(await run('document.documentElement.scrollWidth'), PHONE.width, hash);
    }
  });

  await send('Emulation.setDeviceMetricsOverride', DESKTOP);
  await send('Page.navigate', { url: site });
  await until('the first page', () => count('h1').catch(() => 0));
  for (const [name, body] of checks) {
    await body();
    assert.deepEqual(problems, [], name);
    console.log(`ok  ${name}`);
  }
} finally {
  socket?.close();
  if (browser) {
    const closed = new Promise((done) => browser.once('exit', done));
    browser.kill();
    await closed;
  }
  server.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5 });
}
