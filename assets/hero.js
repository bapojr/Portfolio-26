export function createHero(canvas, onFontLayout) {
  const hero = canvas.querySelector('.hero');
  const surface = hero.parentElement;
  const name = hero.querySelector('.hero__name');
  const title = name.querySelector('h1');
  const baseline = title.querySelector('.hero__baseline');
  const metrics = document.createElement('canvas').getContext('2d');

  function layout() {
    hero.style.removeProperty('--hero-name-size');
    const reference = parseFloat(getComputedStyle(hero).getPropertyValue('--type-size-home-hero'));
    hero.style.setProperty('--hero-name-size', reference + 'px');
    const width = name.getBoundingClientRect().width;
    const textWidth = title.getBoundingClientRect().width;
    const availableText = hero.clientWidth - (width - textWidth);

    if (textWidth > availableText) {
      const fitted = Math.floor((reference * availableText / textWidth - .5) * 10) / 10;
      hero.style.setProperty('--hero-name-size', Math.max(1, fitted) + 'px');
    }

    // Place the visible ascenders and descenders around the frame centre.
    const font = getComputedStyle(title);
    metrics.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
    const { actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } =
      metrics.measureText(title.textContent);
    const line = title.getBoundingClientRect();
    const inkCentre = baseline.getBoundingClientRect().top - line.top + (descent - ascent) / 2;
    hero.style.setProperty('--hero-ink-offset', (line.height / 2 - inkCentre) + 'px');

    const height = canvas.clientHeight;
    const heroHeight = hero.getBoundingClientRect().height;
    const halfName = name.getBoundingClientRect().height / 2;
    const topLimit = canvas.clientWidth <= 359 ? 140 : 110;
    const bottomClearance = 110;
    const top = Math.max(topLimit, Math.min(height - heroHeight - bottomClearance, height * .36 - halfName));
    hero.style.setProperty('--hero-top', top + 'px');
    surface.style.setProperty('--hero-scroll-extent', Math.ceil(top + heroHeight + bottomClearance) + 'px');
  }

  document.fonts.load('700 135px Manrope', title.textContent).then(() => {
    layout();
    onFontLayout();
  }).catch(() => {
    // Keep the responsive layout available if the self-hosted font cannot be loaded.
  });

  return { layout };
}
