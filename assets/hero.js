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
  const contact = workspace.querySelector('.nav-group--contact');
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
    const topLimit = canvas.clientWidth <= 359 ? 174 : 146;
    const bottomClearance = 110;
    const top = Math.max(topLimit, Math.min(height - heroHeight - bottomClearance, height * 0.36 - halfName));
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
    const compact = canvas.clientWidth < 700;
    const portraitHeight = Math.max(
      46,
      Math.min(compact ? 98 : 152, top - (innerWidth <= 375 ? 173 : compact ? 109 : 38)),
    );
    photo.style.height = portraitHeight + 'px';
    photo.style.bottom = heroHeight + 17 + 'px';
    const nav = contact.getBoundingClientRect();
    const clearance = base.top - portraitHeight - 24 < nav.bottom ? nav.left - base.left - 16 : base.width;
    photo.style.left =
      Math.min(clearance - portraitHeight * 0.9, base.width * (compact ? 0.71 : 0.69)) + 'px';
    const gap = workspace.getBoundingClientRect().bottom - (base.top + heroHeight);
    workspace.style.setProperty('--below-hero', gap + 'px');
    surface.style.setProperty('--hero-scroll-extent', Math.ceil(top + heroHeight + bottomClearance) + 'px');
  }

  document.fonts.ready.then(() => {
    layout();
    onFontLayout();
  });

  return { layout };
}
