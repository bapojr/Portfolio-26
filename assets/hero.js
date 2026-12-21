import { frameInk, measureInk } from './hero-ink.js';

export function createHero(canvas, onFontLayout) {
  // Measure only the original copy. Typing, edits and dragging never move adjacent layers.
  const live = canvas.querySelector('.hero');
  const hero = document.createElement('div');
  hero.className = 'hero hero--reference';
  hero.setAttribute('aria-hidden', 'true');
  hero.innerHTML =
    '<div class="hero__name"><div class="hero__heading"></div></div><div class="hero__introduction"><p data-layer-text></p></div>';
  live.after(hero);
  const heading = live.querySelector('.hero__name');
  const paragraph = live.querySelector('.hero__introduction');
  const role = live.querySelector('.hero__role');
  const photo = live.querySelector('.hero__portrait');
  const surface = hero.parentElement;
  const workspace = canvas.closest('.workspace');
  const toolbar = workspace.querySelector('[data-toolbar]');
  const name = hero.querySelector('.hero__name');
  const intro = hero.querySelector('.hero__introduction');
  const title = name.querySelector('.hero__heading');
  title.textContent = heading.querySelector('h1').textContent;
  const introduction = intro.querySelector('[data-layer-text]');
  introduction.textContent = paragraph.querySelector('p').textContent;
  const baseline = document.createElement('span');
  baseline.className = 'hero__baseline';
  title.append(baseline);
  const introBaseline = baseline.cloneNode();
  introduction.append(introBaseline);
  const metrics = document.createElement('canvas').getContext('2d');

  function layout() {
    const reference = parseFloat(getComputedStyle(hero).getPropertyValue('--type-size-home-hero'));
    hero.style.setProperty('--hero-name-size', reference + 'px');
    const textWidth = title.getBoundingClientRect().width;
    const availableText = hero.clientWidth - 24;
    const fitted = Math.max(1, Math.floor(((reference * availableText) / textWidth - 0.5) * 10) / 10);
    const size = textWidth > availableText ? fitted : reference;
    hero.style.setProperty('--hero-name-size', size + 'px');

    hero.style.setProperty('--hero-ink-offset', '0px');
    const nameInk = measureInk(title, baseline, metrics);
    const titleBox = title.getBoundingClientRect();
    const offset = (titleBox.top + titleBox.bottom - nameInk.top - nameInk.bottom) / 2;
    hero.style.setProperty('--hero-ink-offset', offset + 'px');
    nameInk.top += offset;
    nameInk.bottom += offset;
    const padding = Math.max(9, (16 * size) / reference);
    frameInk(name, nameInk, padding);
    const nameFrameBottom = nameInk.bottom + padding;

    // Preserve the approved gap between the measured title frame and the paragraph.
    hero.style.setProperty('--hero-gap', 28 + nameFrameBottom - name.getBoundingClientRect().bottom + 'px');
    frameInk(intro, measureInk(introduction, introBaseline, metrics), canvas.clientWidth <= 600 ? 7 : 10);

    const height = canvas.clientHeight;
    const heroHeight = hero.getBoundingClientRect().height;
    const halfName = name.getBoundingClientRect().height / 2;
    const topLimit = innerWidth <= 375 ? 178 : 146;
    const bottomClearance = 212;
    const top = Math.max(topLimit, Math.min(height - heroHeight - bottomClearance, height * 0.32 - halfName));
    const frameTop = nameInk.top - name.getBoundingClientRect().top - padding;
    hero.style.setProperty('--hero-top', top + 'px');
    live.style.cssText = hero.style.cssText;
    live.style.height = heroHeight + 'px';
    const base = hero.getBoundingClientRect();
    for (const [source, layer] of [
      [name, heading],
      [intro, paragraph],
    ]) {
      const box = source.getBoundingClientRect();
      layer.style.left = box.left - base.left + 'px';
      layer.style.top = box.top - base.top + 'px';
      for (const side of ['left', 'top', 'right', 'bottom']) {
        const key = '--frame-' + side;
        layer.style.setProperty(key, source.style.getPropertyValue(key));
      }
    }
    role.style.left = nameInk.left - base.left - padding + 'px';
    role.style.bottom = heroHeight - frameTop + 5 + 'px';
    // The instant print sits between the copy and the toolbar. Measure the
    // available space so the caption and the tilted edges stay clear of both.
    const gap = toolbar.getBoundingClientRect().top - base.bottom;
    const width = Math.max(
      76,
      Math.min(160, innerWidth < 560 ? canvas.clientWidth - 275 : base.width * 0.32, (gap - 38) * 0.98),
    );
    photo.style.width = width + 'px';
    photo.style.left = (innerWidth < 560 ? 6 : Math.max(12, base.width * 0.28 - width / 2)) + 'px';
    photo.style.top = heroHeight + Math.max(22, (gap - width * 0.91) * 0.48) + 'px';
    surface.style.setProperty('--hero-scroll-extent', Math.ceil(top + heroHeight + bottomClearance) + 'px');
  }

  document.fonts.ready.then(() => {
    layout();
    onFontLayout();
  });

  return { layout };
}
