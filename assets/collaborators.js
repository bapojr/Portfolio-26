import { messages } from './cursor-messages.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// The SVG hotspot is (2, 2). Only this wrapper tracks the pointer. The pill
// grows from the notch in the arrow, irrespective of the artwork below it.
function cursor(root, name, type) {
  const el = document.createElement('div');
  el.className = 'collaborator collaborator--' + type;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M2 2 21 12.1 11.8 14.1 6.4 22Z" fill="currentColor" stroke="white" stroke-width="1.4"/></svg><span><b></b><em></em></span>';
  const pill = el.lastChild,
    identity = pill.firstChild,
    line = pill.lastChild;
  identity.textContent = name;
  root.append(el);
  let x = 0,
    y = 0,
    width,
    height;
  let left = false,
    above = false;

  function orient() {
    // Keep a little hysteresis so small pointer movements at an edge don't
    // make the bubble oscillate between two sides.
    const rightRoom = innerWidth - x - 17;
    const bottomRoom = innerHeight - y - 19;
    left = rightRoom < width + (left ? 10 : 0) && x >= width + 4;
    above = bottomRoom < height + (above ? 10 : 0) && y >= height + 4;
    el.toggleAttribute('data-left', left);
    el.toggleAttribute('data-above', above);
  }
  function place(px, py) {
    x = px;
    y = py;
    el.style.transform = `translate3d(${x - 2}px,${y - 2}px,0)`;
    orient();
  }
  // Only the label contents are measured. While contracting, allow for
  // the previous width so the bubble cannot flip into the viewport edge.
  function measure() {
    const expanded = pill.hasAttribute('data-commenting');
    return {
      w: Math.max(identity.offsetWidth, expanded ? line.offsetWidth : 0) + 18,
      h: identity.offsetHeight + (expanded ? line.offsetHeight : 0) + 10,
    };
  }
  function reserve({ w, h }) {
    width = Math.max(w, pill.offsetWidth);
    height = Math.max(h, pill.offsetHeight);
    orient();
  }
  function size({ w, h }) {
    pill.style.width = w + 'px';
    pill.style.height = h + 'px';
  }
  function fit() {
    const dimensions = measure();
    reserve(dimensions);
    size(dimensions);
  }
  pill.addEventListener('transitionend', (event) => {
    if (event.target !== pill || pill.hasAttribute('data-commenting')) return;
    if (event.propertyName === 'width') width = pill.offsetWidth;
    if (event.propertyName === 'height') height = pill.offsetHeight;
  });
  let fade;
  function cancelSwap() {
    if (!fade) return;
    fade.onfinish = null;
    fade.cancel();
    fade = null;
  }
  fit();
  document.fonts.ready.then(fit);
  window.addEventListener('resize', fit);
  return {
    place,
    position: () => [x, y],
    show(value) {
      el.toggleAttribute('data-visible', value);
    },
    // The visitor has just one line. Replace it at the low point of a short
    // fade so there is never a second label or an empty frame.
    cancelSwap,
    hint(copy = name, immediate = false) {
      cancelSwap();
      identity.getAnimations().forEach((a) => a.cancel());
      if (identity.textContent === copy) return;
      const swap = () => {
        identity.textContent = copy;
        pill.toggleAttribute('data-hint', copy !== name);
        fit();
      };
      if (immediate || reduced.matches) return swap();
      const subdued = { opacity: 0.35, transform: 'translateY(1px)' };
      fade = identity.animate([{}, subdued], { duration: 55, easing: 'ease-in' });
      fade.onfinish = () => {
        fade = null;
        swap();
        identity.animate([subdued, { opacity: 1, transform: 'none' }], { duration: 110, easing: 'ease-out' });
      };
    },
    begin(message) {
      // Reserve an edge direction for the full line before typing starts.
      pill.setAttribute('data-commenting', '');
      line.textContent = message;
      reserve(measure());
      line.textContent = '';
      line.setAttribute('data-dots', '');
      size(measure());
    },
    type(copy) {
      if (line.textContent === copy) return;
      line.removeAttribute('data-dots');
      line.textContent = copy;
      size(measure());
    },
    collapse() {
      pill.removeAttribute('data-commenting');
      line.removeAttribute('data-dots');
      fit();
    },
    reset() {
      line.textContent = '';
      line.removeAttribute('data-dots');
      pill.removeAttribute('data-commenting');
      fit();
    },
  };
}

// Document-level delegation also handles new cards, menu items and nested CTAs.
function messageFor(target) {
  const key = target.closest('[data-cursor]')?.dataset.cursor;
  if (key) return messages[key];
  const hero = target.closest('[data-tool], [data-canvas-layer]');
  if (hero) return messages['hero.' + (hero.dataset.tool ?? hero.dataset.canvasLayer)];
}

const nativePointer = [
  'input',
  'textarea',
  'select',
  '[contenteditable]',
  '[data-editing]',
  'dialog[open]',
  '.canvas:not([data-canvas-tool="select"])',
  '.portrait-pin',
  '#portrait-comment',
  '#about.drawing canvas',
  '.sticker.grab',
  '.ft-block[data-grabbed]',
].join(',');

let visitor;
export function createVisitorCursor() {
  if (visitor) return visitor;
  const you = cursor(document.body, 'You', 'visitor');
  const page = document.documentElement;
  let last,
    delay,
    frame,
    point,
    speaking = false;

  function suggest(next, immediate = false) {
    if (next === last && !immediate) return;
    last = next;
    you.cancelSwap();
    clearTimeout(delay);
    // Bridge small gaps between related targets without a flash of "You".
    if (immediate) you.hint(next, true);
    else delay = setTimeout(() => you.hint(next), next ? 110 : 80);
  }

  function hide() {
    if (!page.hasAttribute('data-pointer')) return;
    page.removeAttribute('data-pointer');
    you.show(false);
    suggest(undefined, true);
  }

  function clear() {
    point = null;
    hide();
  }

  function update(target) {
    if (!target || target.closest(nativePointer)) return hide();
    page.toggleAttribute('data-pointer', true);
    you.show(true);
    const quiet =
      point.buttons ||
      (speaking && target.closest('.workspace')) ||
      target.closest('[data-transforming], [data-browsing]');
    suggest(quiet ? undefined : messageFor(target));
  }

  // Re-hit-test a stationary pointer after scrolling, replacing the active
  // project, opening a panel or releasing pointer capture. Never move the pill.
  function refresh() {
    if (!point || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (point) update(document.elementFromPoint(point.x, point.y));
    });
  }

  function track(event) {
    if (event.pointerType !== 'mouse') return clear();
    const { clientX: x, clientY: y, buttons } = event;
    point = { x, y, buttons };
    you.place(x, y);
    update(event.target);
    if (event.type === 'pointerdown' || event.type === 'pointerup') refresh();
  }

  for (const type of ['pointermove', 'pointerover', 'pointerdown', 'pointerup']) {
    document.addEventListener(type, track, true);
  }
  page.addEventListener('pointerleave', clear);
  document.addEventListener('pointercancel', clear);
  document.addEventListener('visibilitychange', clear);
  window.addEventListener('blur', clear);
  window.addEventListener('resize', refresh);
  document.addEventListener('scroll', refresh, { capture: true, passive: true });
  new MutationObserver(refresh).observe(document.body, {
    subtree: true,
    attributeFilter: [
      'data-transforming',
      'data-browsing',
      'data-canvas-tool',
      'data-editing',
      'data-open',
      'aria-expanded',
      'inert',
      'hidden',
      'open',
      'data-cursor',
    ],
  });

  visitor = {
    designerActive(value) {
      speaking = value;
      if (point && value) suggest(undefined, true);
      refresh();
    },
  };
  return visitor;
}

export function createCollaborators(root) {
  const you = createVisitorCursor();
  const designer = cursor(root, 'Sushrut', 'designer');
  return {
    ...designer,
    show(value) {
      you.designerActive(value);
      designer.reset();
      designer.show(value);
    },
  };
}
