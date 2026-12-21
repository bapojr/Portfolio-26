// Run against an HTTP server under /Portfolio-26/. Requires Playwright and sharp
// in the test environment only. Set BROWSER=webkit or CHROME=/path/to/chrome.
const assert = require('node:assert/strict');
const sharp = require('sharp');
const { chromium, webkit } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8397/Portfolio-26/';
const errors = [];
const name = '#hero-name',
  intro = '#hero-introduction',
  photo = '.hero__portrait';

async function run(browser) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const q = (s) => p.locator(s),
    box = (s) => q(s).boundingBox(),
    wait = (t) => p.waitForTimeout(t);
  const button = (t) => q('[data-toolbar] [data-tool="' + t + '"]');
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await p.goto(base, { waitUntil: 'domcontentloaded' });
  await q('[data-opening]').waitFor({ timeout: 5000 });
  await p.waitForFunction(
    () => {
      const title = document.querySelector('h1').textContent;
      return title.startsWith('Sus') && title !== 'Sushrut Baporikar';
    },
    null,
    { timeout: 4500 },
  );
  await p.reload({ waitUntil: 'domcontentloaded' });
  await q('[data-opening]').waitFor({ timeout: 5000 });
  await p.mouse.click(50, 471);
  await p.evaluate(() => document.fonts.ready);
  assert.equal(await q('h1').textContent(), 'Sushrut Baporikar');
  const original = await q(intro + ' p').textContent();
  async function drag(selector, dx, dy) {
    const b = await box(selector);
    const x = b.x + b.width / 2,
      y = b.y + b.height / 2;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + dx, y + dy, { steps: 7 });
    await p.mouse.up();
  }
  const state = (s) =>
    q(s).evaluate((el) => [el.style.translate, el.querySelector('[data-layer-text]')?.textContent]);
  const checkPanel = async () => {
    const test = await p.evaluate(() => {
      const el = document.querySelector('.workspace-design'),
        r = el.getBoundingClientRect();
      const s = document.querySelector('[data-selected] .canvas-layer__overlay').getBoundingClientRect();
      return (
        el.scrollHeight <= el.clientHeight + 1 &&
        (s.bottom < r.top || s.top > r.bottom || s.left > r.right || s.right < r.left)
      );
    });
    assert(test, 'Inspector clipped or covering selection');
  };
  async function rename(selector, value) {
    await q(selector).dblclick();
    await q(selector + ' [contenteditable]').waitFor({ timeout: 2000 });
    await p.keyboard.insertText(value);
    await p.mouse.click(52, 617);
    assert.equal((await state(selector))[1], value);
  }
  await drag(name, -297, 25);
  assert((await box(name)).x < 0);
  assert.equal((await state(name))[0], (await state('.hero__role'))[0]);
  await drag(intro, 182, 65);
  await drag(photo, -414, 202);
  await rename(name, 'Your canvas');
  await rename(intro, 'Trying out a new introduction.');
  const initialPhoto = await state(photo),
    initialIntro = await state(intro);
  const active = (s) => q(s + '[data-selected]').waitFor({ timeout: 11500 });
  await active(name);
  await checkPanel();
  await q(name + '[data-retyping]').waitFor();
  assert.deepEqual(await state(intro), initialIntro);
  assert.deepEqual(await state(photo), initialPhoto);
  await active(intro);
  assert.deepEqual(await state(name), ['', 'Sushrut Baporikar']);
  assert.deepEqual(await state(photo), initialPhoto);
  await q(intro + '[data-grabbed]').waitFor();
  await wait(310);
  await p.mouse.click(52, 617);
  const interrupted = await state(intro);
  await wait(240);
  assert.deepEqual(await state(intro), interrupted);
  await rename(intro, 'One more change.');
  await active(intro);
  await q(intro + '[data-retyping]').waitFor();
  await wait(430);
  const part = (await state(intro))[1];
  assert(original.startsWith(part) && part.length > 0 && part.length < original.length);
  assert.deepEqual(await state(photo), initialPhoto);
  await active(photo);
  assert.deepEqual(await state(intro), ['', original]);
  await q('[data-hero-action]').waitFor({ state: 'detached' });
  assert.equal((await state(photo))[0], '');
  console.log('Refresh, independent corrections, interruption, grouped copy, recovery passed');

  // Measure actual ink after moving the pointer off the marks. DOM counts alone
  // cannot catch a mark displaced by preceding SVG elements.
  const shot = async () =>
    sharp(await p.screenshot())
      .removeAlpha()
      .raw()
      .toBuffer();
  await p.mouse.move(43, 105);
  const blank = await shot();
  await button('stamp').click();
  await wait(210);
  for (const [i, id] of ['ball', 'birdie', 'pizza', 'pad', 'island'].entries()) {
    const img = q('#stamp-choices img[src$="/' + id + '.png"]');
    await img.click();
    const matchesPreview = await img.evaluate(async (image) => {
      await image.decode();
      const square = document.createElement('canvas');
      square.width = square.height = 48;
      const scale = 48 / Math.max(image.naturalWidth, image.naturalHeight);
      const w = scale * image.naturalWidth,
        h = scale * image.naturalHeight;
      square.getContext('2d').drawImage(image, 24 - w / 2, 24 - h / 2, w, h);
      return getComputedStyle(document.querySelector('.canvas')).cursor.includes(square.toDataURL());
    });
    assert(matchesPreview, 'Incorrect stamp cursor for ' + id);
    await p.mouse.click(590 + i * 122, 666);
    const item = q('.visitor-object').nth(i);
    assert((await item.locator('image').getAttribute('href')).endsWith('/' + id + '.png'));
    const b = await item.boundingBox();
    assert(Math.abs(b.y + 30 - 666) < 1 && Math.abs(b.x + 30 - (590 + i * 122)) < 1);
  }
  await button('marker').click();
  await wait(210);
  const colors = q('.swatch-choice').and(q('#marker-colors button'));
  const lines = [];
  for (let i = 0; i < 6; i++) {
    await colors.nth(i).click();
    const color = await colors
      .nth(i)
      .evaluate((el) => getComputedStyle(el).getPropertyValue('--swatch').trim());
    for (let j = 0; j < 3; j++) {
      await q('#marker-colors .stroke-choice').nth(j).click();
      const x = 65 + i * 215,
        y = 548 + j * 24;
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + 140, y, { steps: 6 });
      await p.mouse.up();
      lines.push({ x, y, color });
    }
  }
  await p.keyboard.press('Escape');
  await p.mouse.move(43, 105);
  await wait(250);
  assert.equal(await q('.visitor-object').count(), 23);
  const pixels = await shot();
  for (let i = 0; i < 5; i++) {
    let changed = 0;
    for (let y = 636; y < 696; y++)
      for (let x = 560 + i * 122; x < 620 + i * 122; x++) {
        const k = (1440 * y + x) * 3;
        if (Math.abs(pixels[k] - blank[k]) > 28) changed++;
      }
    assert(changed > 100, 'Invisible stamp ' + i);
  }
  for (const { x, y, color } of lines) {
    const rgb = Buffer.from(color.slice(1), 'hex');
    for (let t = x + 5; t < x + 136; t += 3) {
      const k = (y * 1440 + t) * 3;
      assert(
        rgb.every((v, i) => Math.abs(pixels[k + i] - v) < 12),
        'Missing stroke ' + [x, y, color, t],
      );
    }
  }
  await button('eraser').click();
  await p.mouse.click(590, 666);
  assert.equal(await q('.visitor-object').count(), 22);
  for (const [id, n] of [
    ['undo', 23],
    ['redo', 22],
    ['clear', 0],
    ['undo', 22],
    ['reset', 0],
  ]) {
    await button(id).click();
    assert.equal(await q('.visitor-object').count(), n);
  }
  assert.equal(await q('h1').textContent(), 'Sushrut Baporikar');
  assert.deepEqual(errors, []);
  console.log('All five visible stamps, 18 ink combinations, eraser, history and reset passed');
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
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
