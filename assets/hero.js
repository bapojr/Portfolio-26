import { frameInk, measureInk } from './hero-ink.js';

export function createHero(canvas, onFontLayout) {
  const hero = canvas.querySelector('.hero');
  const surface = hero.parentElement;
  const name = hero.querySelector('.hero__name');
  const intro = hero.querySelector('.hero__introduction');
  const title = name.querySelector('h1');
  const introduction = intro.querySelector('[data-layer-text]');
  const baseline = title.querySelector('.hero__baseline');
  const introBaseline = baseline.cloneNode();
  introduction.append(introBaseline);
  const metrics = document.createElement('canvas').getContext('2d');

  function layout() {
    const reference = parseFloat(getComputedStyle(hero).getPropertyValue('--type-size-home-hero'));
    hero.style.setProperty('--hero-name-size', reference + 'px');
    const textWidth = title.getBoundingClientRect().width;
    const availableText = hero.clientWidth - 24;
    const fitted = Math.max(1, Math.floor((reference * availableText / textWidth - .5) * 10) / 10);
    const size = textWidth > availableText ? fitted : reference;
    hero.style.setProperty('--hero-name-size', size + 'px');

    hero.style.setProperty('--hero-ink-offset', '0px');
    const nameInk = measureInk(title, baseline, metrics);
    const titleBox = title.getBoundingClientRect();
    const offset = (titleBox.top + titleBox.bottom - nameInk.top - nameInk.bottom) / 2;
    hero.style.setProperty('--hero-ink-offset', offset + 'px');
    nameInk.top += offset;
    nameInk.bottom += offset;
    const padding = Math.max(9, 16 * size / reference);
    frameInk(name, nameInk, padding);
    const nameFrameBottom = nameInk.bottom + padding;

    // Preserve the approved gap between the measured title frame and the paragraph.
    hero.style.setProperty('--hero-gap', 28 + nameFrameBottom - name.getBoundingClientRect().bottom + 'px');
    frameInk(intro, measureInk(introduction, introBaseline, metrics), canvas.clientWidth <= 600 ? 7 : 10);

    const height = canvas.clientHeight;
    const heroHeight = hero.getBoundingClientRect().height;
    const halfName = name.getBoundingClientRect().height / 2;
    const topLimit = canvas.clientWidth <= 359 ? 140 : 110;
    const bottomClearance = 110;
    const top = Math.max(topLimit, Math.min(height - heroHeight - bottomClearance, height * .36 - halfName));
    hero.style.setProperty('--hero-top', top + 'px');
    surface.style.setProperty('--hero-scroll-extent', Math.ceil(top + heroHeight + bottomClearance) + 'px');
  }

  document.fonts.ready.then(() => {
    layout();
    onFontLayout();
  });

  return { layout };
}
