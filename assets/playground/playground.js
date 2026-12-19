import { projects } from './projects.js';
import { arrow, draw, mountArtwork } from './artwork.js';
import { createStamps } from './stamps.js';

function makeCard(rail, project, phase) {
  const { id, name, description, action } = project;
  const card = document.createElement('article');
  card.className = 'pg-' + id;
  card.innerHTML = `
    <button class="art" aria-label="Preview ${name}" aria-pressed="false">
      <div class="pg-world" aria-hidden="true"></div>
      ${action ? '<span class="exit">' + arrow + '</span>' : ''}
    </button>
    <div class="meta"><div><h3>${name}</h3><p>${description}</p></div></div>`;
  const art = card.querySelector('.art');
  const world = card.querySelector('.pg-world');
  let link;
  if (action) {
    link = document.createElement(action.href ? 'a' : 'button');
    link.className = 'action';
    link.innerHTML = action.label + arrow;
    if (action.href) {
      link.href = action.href;
      link.setAttribute('aria-label', action.label + ' — ' + name);
      if (action.external) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
    } else {
      link.setAttribute('aria-haspopup', 'dialog');
    }
    card.querySelector('.meta').append(link);
  }
  rail.append(card);
  return { id, action, phase, card, art, world, link, p: 0, visible: false };
}

export function createPlayground(root) {
  const find = (selector) => root.querySelector(selector);
  const rail = find('#pg-rail');
  const pause = find('#pg-pause');
  const dialog = find('dialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover)');
  const cards = projects.map((project, i) => makeCard(rail, project, i));
  find('.line b').textContent = '[' + String(cards.length).padStart(2, '0') + ']';

  let paused = reduced.matches,
    active,
    pinned,
    moving = false;
  let clock = 0,
    previous = 0,
    frame = 0;
  // Keep the original 740/600 ms reversible playhead separate from ambient time.
  function tick(now) {
    frame = 0;
    const dt = previous ? Math.min((now - previous) / 1000, 0.05) : 1 / 60;
    previous = now;
    if (!paused) clock += dt;
    for (const item of cards) {
      if (!item.visible || !item.pieces) continue;
      const target = active === item ? 1 : 0;
      item.p = paused ? target : target ? Math.min(1, item.p + dt / 0.74) : Math.max(0, item.p - dt / 0.6);
      draw(item, clock);
    }
    if (!paused) frame = requestAnimationFrame(tick);
  }

  function refresh() {
    if (document.hidden || dialog.open || !cards.some((item) => item.visible && item.pieces)) {
      cancelAnimationFrame(frame);
      frame = previous = 0;
    } else if (!frame) {
      frame = requestAnimationFrame(tick);
    }
  }
  function setMotion(value) {
    paused = value;
    root.classList.toggle('paused', paused);
    pause.querySelector('span').textContent = paused ? 'Play motion' : 'Pause motion';
    refresh();
  }
  pause.addEventListener('click', () => setMotion(!paused));
  reduced.addEventListener('change', (event) => setMotion(event.matches));
  document.addEventListener('visibilitychange', refresh);
  setMotion(paused);

  // Defer the 24 image layers until the rail approaches the viewport.
  const nearby = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      nearby.disconnect();
      cards.forEach((item, i) => {
        Object.assign(item, mountArtwork(item.world, projects[i]));
        draw(item, clock);
      });
      refresh();
    },
    { rootMargin: '100% 0px' },
  );
  nearby.observe(rail);
  const visibility = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const item = cards.find((c) => c.art === entry.target);
      item.visible = entry.isIntersecting;
      item.world.classList.toggle('in-view', item.visible);
      if (!item.visible) {
        if (active === item) activate(null);
        item.p = 0;
        if (item.pieces) draw(item, clock);
      }
    }
    refresh();
  });

  function activate(item, lock = false) {
    if (active === item && pinned === lock) return;
    if (active) {
      active.card.classList.remove('on');
      active.art.setAttribute('aria-pressed', 'false');
    }
    active = item;
    pinned = lock;
    if (item) {
      item.card.classList.add('on');
      item.art.setAttribute('aria-pressed', String(lock));
    }
    refresh();
  }

  let openStamps;
  function showStamps(trigger) {
    activate(null);
    openStamps ??= createStamps(dialog, () => paused, refresh);
    openStamps(trigger);
  }
  for (const item of cards) {
    const { art, link, action } = item;
    visibility.observe(art);
    if (action?.experience === 'stamps') {
      link.addEventListener('click', () => showStamps(link));
    }
    art.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'mouse' && !moving && active !== item) activate(item);
    });
    art.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse' && active === item && !pinned) activate(null);
    });
    art.addEventListener('focus', () => {
      if (art.matches(':focus-visible')) activate(item);
    });
    art.addEventListener('blur', () => {
      if (active === item) activate(null);
    });
    art.addEventListener('click', (event) => {
      // A touch always previews. Only the separate action navigates on touch.
      if (event.pointerType === 'mouse' || (!event.pointerType && event.detail && mouse.matches)) {
        if (!link) activate(item);
        else if (action.experience === 'stamps') showStamps(art);
        else link.click();
      } else if (active === item && pinned) activate(null);
      else activate(item, true);
    });
  }

  const back = find('.back'),
    next = find('.next');
  const indicator = find('.track i'),
    position = find('#pg-position');
  let stops, offsets, current, max, width, viewport, endMove;
  function sync() {
    const x = Math.max(0, Math.min(rail.scrollLeft, max));
    current = stops.reduce((best, stop, i) => (Math.abs(stop - x) < Math.abs(stops[best] - x) ? i : best), 0);
    const focused = document.activeElement;
    back.disabled = x < 2;
    next.disabled = x >= max - 2;
    if (focused === next && next.disabled) back.focus({ preventScroll: true });
    if (focused === back && back.disabled) next.focus({ preventScroll: true });
    indicator.style.left = (100 * x) / (viewport + max) + '%';
    const seen = offsets.flatMap((left, i) =>
      Math.min(x + viewport, left + width) - Math.max(x, left) > width * 0.58 ? [i + 1] : [],
    );
    // On a narrow screen a swipe can leave two half-visible cards.
    if (!seen.length) seen.push(current + 1);
    const range = seen.length > 1 ? seen[0] + '–' + seen.at(-1) : seen[0];
    const label = range + ' / ' + cards.length;
    if (position.textContent !== label) position.textContent = label;
  }
  function layout() {
    viewport = rail.clientWidth;
    width = cards[0].card.offsetWidth;
    max = Math.max(0, rail.scrollWidth - viewport);
    offsets = cards.map((item) => item.card.offsetLeft - rail.offsetLeft);
    stops = [...new Set(offsets.map((left) => Math.min(max, left - offsets[0])))];
    const zoom = cards[0].art.clientWidth / 960;
    cards.forEach((item) => item.world.style.setProperty('--zoom', zoom));
    indicator.style.width = (100 * viewport) / (max + viewport) + '%';
    find('.hint').textContent = mouse.matches ? 'Hover to preview' : 'Tap to preview';
    sync();
  }
  function go(dir) {
    const index = Math.max(0, Math.min(current + dir, stops.length - 1));
    if (index === current) return;
    activate(null);
    rail.scrollTo({ left: stops[index], behavior: paused ? 'instant' : 'smooth' });
  }
  back.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  rail.addEventListener(
    'scroll',
    () => {
      moving = true;
      activate(null);
      sync();
      clearTimeout(endMove);
      endMove = setTimeout(() => {
        moving = false;
        const focused = cards.find((item) => item.art.matches(':focus-visible'));
        if (focused?.visible) activate(focused);
      }, 125);
    },
    { passive: true },
  );
  root.addEventListener('keydown', (event) => {
    if (dialog.open) {
      if (event.key === 'Escape') event.stopPropagation();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      activate(null);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      go(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  const size = new ResizeObserver(layout);
  size.observe(rail);
  size.observe(cards[0].art);
  mouse.addEventListener('change', layout);
  layout();
}
