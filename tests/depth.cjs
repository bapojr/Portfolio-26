// Run alongside context.cjs. Pass the Pages URL as the first argument for a live check.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8397/Portfolio-26/';

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const q = (s) => page.locator(s);
  const wait = (ms) => page.waitForTimeout(ms);
  await page.goto(base);
  await page.mouse.click(50, 400);
  await page.evaluate(() => document.fonts.ready);
  const work = q('#selected-work');
  await work.evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.work-preview')].every((el) => el.childElementCount),
  );
  const links = q('.work-bar a');
  const total = await links.count();
  const last = total - 1;
  const stops = async () =>
    q('.work-stop').evaluateAll((nodes) =>
      nodes.map((n) => Math.round(n.getBoundingClientRect().top + scrollY)).sort((a, b) => a - b),
    );
  let positions = await stops();
  async function go(index, t = 0) {
    const offset = t
      ? (0.18 + (index === last - 1 ? 0.82 : 0.75) * t) * (positions[index + 1] - positions[index])
      : 0;
    await page.evaluate(async (top) => {
      scrollTo({ top: Math.round(top), behavior: 'instant' });
      // Wait for native scroll delivery and the coalesced stack paint.
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
    }, positions[index] + offset);
  }
  async function snapshot() {
    return page.evaluate(() => {
      const scene = document.querySelector('.stack-scene');
      const layers = [...scene.querySelectorAll('.stack-plane')];
      const transforms = layers.map((el) => getComputedStyle(el).transform);
      const copy = document.querySelector('.work-project:not([inert]) .work-copy').getBoundingClientRect();
      const intro = document.querySelector('.work-intro p').getBoundingClientRect();
      const planes = transforms.map((transform) => new DOMMatrix(transform));
      const first = planes[0], second = planes[1];
      const gap = first.m42 - second.m42;
      const parallel = planes.every((m, i) =>
        m.m11 === first.m11 && m.m12 === first.m12 &&
        m.m21 === first.m21 && m.m22 === first.m22 &&
        m.m41 === first.m41 && Math.abs(first.m42 - m.m42 - i * gap) < 0.02);
      const angle = (x, y) => Math.atan2(y, x) * 180 / Math.PI;
      const outside = layers.some((layer) => {
        const r = layer.getBoundingClientRect();
        return r.left < copy.right || r.top < intro.bottom || r.right > innerWidth || r.bottom > innerHeight;
      });
      return {
        transforms, parallel, gap,
        long: angle(first.m11, first.m12),
        short: angle(first.m21, first.m22),
        outside,
        active: document.querySelector('.work-bar [aria-current]').hash,
        overflow: document.documentElement.scrollWidth - innerWidth,
        columns: scene.querySelectorAll('.stack-column').length,
      };
    });
  }
  for (let i = 0; i < last; i++) {
    await go(i);
    const thumbnail = q('.work-preview').nth(i);
    await thumbnail.hover();
    await wait(580);
    assert.equal(await thumbnail.getAttribute('aria-pressed'), 'true');
    const frames = [];
    for (const t of [0.16, 0.36, 0.49, 0.67, 0.84]) {
      await go(i, t);
      assert.equal(await q('.work-stage[data-transforming]').count(), 1);
      const f = await snapshot();
      assert.equal(f.active, await links.nth(i + Number(t > 0.5)).getAttribute('href'));
      assert.equal(f.overflow, 0);
      assert.equal(f.outside, false);
      assert.equal(f.columns, 12);
      assert.equal(f.transforms.length, 6);
      assert(f.transforms.every((s) => s.startsWith('matrix3d(')));
      assert(f.parallel && f.gap > 0, 'Planes must lift at regular intervals without horizontal drift');
      if (t >= 0.34 && t <= 0.66) {
        assert(Math.abs(f.long + 21.64) < 2 && Math.abs(f.short - 41.06) < 2);
      }
      assert.equal(await q('.work-preview[aria-pressed=true]').count(), 0);
      frames.push(f);
    }
    await go(i + 1);
    await wait(300);
    assert.equal(
      await q('.work-preview')
        .nth(i + 1)
        .getAttribute('aria-pressed'),
      'true',
    );
    for (const t of [0.84, 0.67, 0.49, 0.36, 0.16]) {
      await go(i, t);
      const expected = frames.pop();
      const actual = await snapshot();
      assert.equal(actual.active, expected.active);
      assert(
        actual.transforms.every((matrix, k) => matrix === expected.transforms[k]),
        'Reverse geometry at ' + i + ' / ' + t,
      );
    }
    await go(i);
    await wait(240);
    assert.equal(await thumbnail.getAttribute('aria-pressed'), 'true');
    await page.mouse.move(46, 450);
    console.log('Forward, reverse, projection, hover lock and recovery', i + 1);
  }
  for (const i of [4, 0, 3, 1, 4]) {
    if (i === 3) await links.nth(i).press('Enter');
    else await links.nth(i).click();
    await wait(240);
    assert.equal(await links.nth(i).getAttribute('aria-current'), 'location');
    assert.equal(await q('[data-transforming]').count(), 0);
  }
  const gap = async () => q('#playground').evaluate((e) => e.getBoundingClientRect().top - innerHeight);
  await q('.work-preview').last().hover();
  await wait(450);
  assert(Math.abs(await gap()) < 1);
  await page.mouse.wheel(0, 75);
  await wait(260);
  assert(Math.abs((await gap()) + 75) < 2);
  await page.mouse.wheel(0, -75);
  await wait(260);
  assert(Math.abs(await gap()) < 1);
  console.log('Direct tabs, final exit and reverse entry passed');
  await page.mouse.move(35, 380);
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    await wait(270);
    positions = await stops();
    for (const [i, t] of [
      [2, 0.65],
      [0, 0.36],
      [3, 0.48],
      [1, 0.52],
    ]) {
      await go(i, t);
      const f = await snapshot();
      assert(!f.outside && !f.overflow);
    }
    console.log('Resize and fast reversal', width, height);
  }
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await wait(250);
    assert.equal(await q('[data-pinned],[data-transforming]').count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await wait(220);
  assert.equal(await q('[data-pinned],[data-transforming]').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Natural narrow flow and reduced motion passed', base);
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
