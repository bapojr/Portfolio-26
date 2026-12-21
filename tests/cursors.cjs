// Use the same server and Playwright installation as tests/hero.cjs.
// Set CAPTURE to an external directory for optional screenshots and video.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8397/Portfolio-26/';
const dir = process.env.CAPTURE;

async function run(browser) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    recordVideo: dir ? { dir, size: { width: 1152, height: 720 } } : undefined,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.setDefaultTimeout(14000);
  const wait = (ms) => page.waitForTimeout(ms);
  const mouse = page.mouse;
  const q = (s) => page.locator(s);
  const capture = async (id) => {
    if (dir) await page.screenshot({ path: dir + '/' + id + '.png' });
  };
  const title = '#hero-name',
    intro = '#hero-introduction',
    photo = '.hero__portrait';
  const blue = '.collaborator--visitor b';
  const hover = async (s, msg) => {
    await q(s).hover();
    await wait(480);
    assert.equal(await q(blue).textContent(), msg);
  };
  async function drag(s, dx, dy) {
    const r = await q(s).boundingBox();
    const x = r.x + r.width * 0.45,
      y = r.y + r.height / 2;
    await mouse.move(x, y);
    await mouse.down();
    await mouse.move(x + dx, y + dy, { steps: 10 });
    await mouse.up();
  }
  await page.goto(base);
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.fonts.ready);
  // Sample rendered frames, including intermediate sizes and direction changes.
  await page.evaluate(() => {
    const trace = (window.trace = {
      errors: new Set(),
      hints: [],
      typed: [],
      dots: 0,
      grabs: [],
      current: false,
    });
    function sample() {
      for (const el of document.querySelectorAll('.collaborator[data-visible]')) {
        const a = el.querySelector('svg').getBoundingClientRect(),
          pill = el.querySelector('span'),
          r = pill.getBoundingClientRect();
        const x = el.hasAttribute('data-left') ? r.right - a.left : r.left - a.left - 15;
        const y = el.hasAttribute('data-above') ? r.bottom - a.top : r.top - a.top - 17;
        if (Math.abs(x) > 0.6 || Math.abs(y) > 0.6) trace.errors.add('Detached label');
        if (
          a.x >= 0 &&
          a.y >= 0 &&
          a.x < innerWidth &&
          a.y < innerHeight &&
          (r.x < -0.5 || r.y < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)
        )
          trace.errors.add('Clipped label');
        const name = pill.firstChild.textContent;
        if (el.classList.contains('collaborator--visitor')) {
          if (trace.hints.at(-1) !== name) trace.hints.push(name);
          continue;
        }
        if (name !== 'Sushrut') trace.errors.add('Missing author');
        const grabbed = document.querySelector('[data-grabbed]'),
          line = pill.lastChild;
        if (grabbed) {
          const id = grabbed.dataset.canvasLayer,
            b = grabbed.querySelector('.canvas-layer__overlay').getBoundingClientRect();
          if (trace.grabs.at(-1) !== id) {
            trace.grabs.push(id);
            trace.offset = [a.x - b.x, a.y - b.y];
          }
          if (Math.hypot(a.x - b.x - trace.offset[0], a.y - b.y - trace.offset[1]) > 1)
            trace.errors.add('Grab offset changed');
        }
        if (pill.hasAttribute('data-commenting')) {
          if (document.querySelector('[data-retyping],[data-grabbed],[data-correcting]'))
            trace.errors.add('Comment during correction');
          if (line.hasAttribute('data-dots') && !trace.current) trace.dots++;
          trace.current = true;
          if (line.textContent && line.textContent !== trace.typed.at(-1)) trace.typed.push(line.textContent);
        } else trace.current = false;
      }
      requestAnimationFrame(sample);
    }
    sample();
  });
  const nameHint = 'Double-click to rename me',
    introHint = 'You can edit this too';
  await hover(title, nameHint);
  await capture('name');
  await hover(intro, introHint);
  await capture('intro');
  assert.deepEqual(await page.evaluate(() => trace.hints.slice(-2)), [nameHint, introHint]);
  for (let i = 0; i < 6; i++) {
    await mouse.move(680, 300);
    await mouse.move(680, 456);
    await mouse.move(110, 593);
  }
  await wait(470);
  assert.equal(await q(blue).textContent(), 'You');
  await capture('rapid');
  console.log('A–D hover, direct switch and rapid crossings passed');
  const reset = () =>
    page.evaluate(() => {
      trace.grabs = [];
      trace.typed = [];
      trace.dots = 0;
    });
  const quiet = async () => q('[data-hero-action]').waitFor({ state: 'detached' });
  const comment = async (id, expected) => {
    await q('[data-dots]').waitFor();
    await capture(id + '-dots');
    await page.waitForFunction(() => trace.typed.length > 2);
    await capture(id + '-typing');
    await wait(1550);
    await capture(id + '-read');
    await quiet();
    const state = await page.evaluate(() => ({
      grabs: trace.grabs,
      dots: trace.dots,
      typed: trace.typed,
      errors: [...trace.errors],
    }));
    assert.deepEqual(state.errors, []);
    assert.deepEqual(state.grabs, expected);
    assert.equal(state.dots, 1);
    assert(state.typed.length >= 5 && state.typed.every((s) => state.typed.at(-1).startsWith(s)));
    console.log(id, state.grabs, state.typed.length, 'prefixes', state.typed.at(-1));
    await reset();
  };
  const rename = async (s, text) => {
    await q(s).dblclick();
    await q(s + ' [contenteditable]').waitFor();
    await page.keyboard.insertText(text);
    await mouse.click(80, 590);
    await q('[data-retyping]').waitFor();
    await wait(520);
    await capture(s.slice(1) + '-retyping');
  };
  await drag(title, 91, -59);
  await mouse.move(85, 590);
  await q('[data-grabbed]').waitFor();
  await capture('grab');
  await comment('E', ['hero-name']);
  await rename(title, 'Visitor name');
  await comment('F', []);
  await rename(intro, 'Hello, world.');
  await comment('G', []);
  await drag(photo, 196, -65);
  await mouse.move(85, 590);
  await comment('H', ['portrait']);
  await drag(title, -1100, 20);
  await mouse.move(85, 590);
  assert((await q(title).boundingBox()).x < -600);
  await q('[data-grabbed]').waitFor();
  await capture('edge-grab');
  await comment('I', ['hero-name']);
  await drag(title, -253, -43);
  await drag(intro, 170, 32);
  await drag(photo, 170, -18);
  await mouse.move(85, 590);
  await capture('three');
  await comment('J', ['hero-name', 'introduction', 'portrait']);
  await drag(intro, 190, 29);
  await q('[data-grabbed]').waitFor();
  await wait(320);
  await mouse.click(73, 533);
  const position = () => q(intro).evaluate((el) => el.style.translate);
  const stopped = await position();
  await wait(310);
  assert(stopped && stopped === (await position()));
  await capture('interrupted');
  await reset();
  await q('[data-dots]').waitFor();
  await page.waitForFunction(() => trace.typed.length > 2);
  await mouse.click(80, 590);
  await wait(1850);
  assert.equal(await position(), '');
  assert.equal(await q('[data-hero-action],[data-commenting]').count(), 0);
  console.log('K interruption during drag, recovery and cancellation during live typing passed');
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1024, 768],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await wait(260);
    await hover(title, nameHint);
    await capture('layout' + width);
    for (const [x, y] of [
      [25, 25],
      [width - 4, 25],
      [width - 4, height - 4],
      [25, height - 4],
    ]) {
      await mouse.move(x, y);
      await wait(55);
      if (width === 1366) await capture('edge' + x + '-' + y);
      await q(title).hover();
      await wait(340);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.deepEqual(await page.evaluate(() => [...trace.errors]), []);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await hover(intro, introHint);
  await drag(photo, 50, -70);
  await wait(2050);
  assert.equal(await q(photo).evaluate((el) => el.style.translate), '');
  assert.equal(await q('[data-commenting]').count(), 0);
  assert.deepEqual(errors, []);
  console.log('L edges, responsive layouts, reduced motion, no console or asset errors');
  await page.close();
}
(async () => {
  const browser =
    process.env.BROWSER === 'webkit'
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROME });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
