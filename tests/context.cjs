// Same Playwright setup as tests/cursors.cjs. CAPTURE stays outside the website.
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
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.setDefaultTimeout(8000);
  const q = (selector) => page.locator(selector);
  const wait = (ms) => page.waitForTimeout(ms);
  const scroll = async (selector) => {
    await q(selector).evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await wait(330);
  };
  const cursor = q('.collaborator--visitor');
  async function expectHint(expected) {
    await page.waitForFunction(
      (text) => document.querySelector('.collaborator--visitor b').textContent === text,
      expected,
      { timeout: 1800 },
    );
    await wait(285);
    assert.equal(await cursor.count(), 1);
    const actual = await cursor.evaluate((el) => {
      const arrow = el.getBoundingClientRect();
      const pill = el.querySelector('span').getBoundingClientRect();
      const target = document.elementFromPoint(arrow.x + 2, arrow.y + 2);
      return {
        text: el.querySelector('b').textContent,
        visible: el.hasAttribute('data-visible'),
        cursor: getComputedStyle(target).cursor,
        attached:
          Math.abs((el.hasAttribute('data-left') ? pill.right : pill.left - 15) - arrow.x) < 1 &&
          Math.abs((el.hasAttribute('data-above') ? pill.bottom : pill.top - 17) - arrow.y) < 1,
        inside: pill.left >= 0 && pill.top >= 0 && pill.right <= innerWidth && pill.bottom <= innerHeight,
      };
    });
    assert.deepEqual(actual, { text: expected, visible: true, cursor: 'none', attached: true, inside: true });
  }
  async function hover(selector, expected) {
    await q(selector).hover();
    await expectHint(expected);
  }
  await page.goto(base);
  await page.mouse.click(65, 400);
  await page.evaluate(() => document.fonts.ready);
  await hover('#board-trigger', 'Take a look around');
  await q('#board-trigger').press('ArrowDown');
  await hover('.dropdown a[href="#selected-work"]', "Things I've worked on");
  await page.keyboard.press('Escape');
  await hover('#contact-trigger', "Let's talk");
  await hover('#hero-name', 'Double-click to rename me');
  await q('.portrait-pin').hover();
  assert.equal(await q('.portrait-pin').getAttribute('aria-expanded'), 'true');
  await scroll('.marquee');
  await hover('.marquee', 'Things I work with');
  await expectHint('Things I work with');
  console.log('Board, keyboard, contact, hero, portrait and ticker passed');
  await scroll('#selected-work');
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll('.work-preview')).every((el) => el.childElementCount),
  );
  await hover('.work-intro h3', 'Some of my favourite problems');
  const spread = await q('.back-sheet').evaluate((el) => getComputedStyle(el).rotate);
  assert(!['none', '0deg'].includes(spread));
  const projects = [
    'Human or AI?',
    'From ideas to visuals',
    'Take a closer look',
    'Follow the evidence',
    'Everything in one place',
  ];
  const stops = await q('.work-stop').evaluateAll((nodes) =>
    nodes.map((el) => Math.round(el.getBoundingClientRect().top + scrollY)).sort((a, b) => a - b),
  );
  const jump = async (top) => page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), top);
  for (const [i, msg] of projects.entries()) {
    await q('.work-bar a').nth(i).hover();
    await expectHint(msg);
    await hover('.work-project:not([inert]) .work-preview', msg);
    if (i < projects.length - 1) {
      await jump((stops[i] + stops[i + 1]) / 2);
      await expectHint('You');
      await jump(stops[i + 1]);
      await expectHint(projects[i + 1]);
    }
  }
  await hover('.work-project:not([inert]) .work-action', 'Working on this one');
  console.log('Five nav links, pinned previews, stationary pointer transitions and unavailable CTA passed');
  await scroll('#playground');
  await hover('#pg-title', 'Things I built for fun');
  assert.notEqual(await q('#pg-title svg').evaluate((el) => getComputedStyle(el).scale), 'none');
  await hover('.pg-health .art', 'Healthcare, reimagined');
  await hover('.pg-illustrate .art', 'Make it your own');
  await hover('.pg-illustrate .action', 'Try it yourself');
  await hover('.pg-illustrate .meta h3', 'Make it your own');
  await hover('#playground .next', "There's more");
  await q('#playground .next').click();
  await wait(850);
  await hover('.pg-agent .art', "Let's find some answers");
  await hover('.pg-agent .action', 'Try it yourself');
  await q('#playground .next').click();
  await wait(850);
  await hover('.pg-folio .art', 'A peek behind the canvas');
  await hover('.pg-folio .action', 'Make your mark');
  await hover('#playground .back', 'Go back');
  await q('#playground .back').click();
  await wait(800);
  console.log('Carousel and nested actions passed');
  await scroll('#about');
  await hover('#about-title', 'The person behind the pixels');
  assert(await q('.eyes svg').evaluate((el) => el.getBoundingClientRect().width > 20));
  assert(await q('.pupils').evaluate((el) => !!el.style.translate));
  await q('#about.ready').waitFor();
  await hover('#about-portrait', "Hey, that's me!");
  for (const [id, msg] of Object.entries({
    ball: 'Always up for a match',
    birdie: 'Up for a rally?',
    pizza: 'Always room for pizza',
    pad: 'One more game?',
  })) {
    await hover('[data-cursor="about.' + id + '"]', msg);
  }
  await hover('#about .more', 'Get to know me better');
  await hover('#about-invite', 'Your turn to draw');
  await q('#about-invite').click();
  await page.mouse.move(440, 450);
  await wait(100);
  assert.equal(await cursor.getAttribute('data-visible'), null);
  await page.keyboard.press('Escape');
  await page.mouse.move(32, 300);
  await scroll('#contact');
  await wait(900);
  await q('.ft-intro h2').hover();
  assert(await q('.palm').evaluate((el) => el.getAnimations().length > 0));
  await expectHint("Let's make something happen");
  await q('.ft-hint[data-visible]').waitFor();
  await hover('.ft-figma', 'Give these a throw');
  await page.mouse.down();
  await page.mouse.move(500, 600, { steps: 6 });
  assert.equal(await cursor.getAttribute('data-visible'), null);
  await page.mouse.up();
  await hover('.ft-info a', 'Back to the canvas');
  await hover('.ft-contact p', 'You');
  assert.equal(await q('[data-entered]').count(), 4);
  console.log('About, stickers, drawing handoff, footer wave, physics and default state passed');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await q('.ft-info a').click();
  await wait(300);
  assert.equal(await page.evaluate(() => scrollY), 0);
  await page.mouse.move(32, 300);
  await scroll('#contact');
  await hover('.ft-intro h2', "Let's make something happen");
  assert.equal(await q('.palm').evaluate((el) => el.getAnimations().length), 0);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Back to top, reduced motion, console and asset checks passed', base);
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
