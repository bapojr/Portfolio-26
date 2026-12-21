const hints = {
  'hero-name': 'Double-click to rename me',
  designation: 'Try a different title',
  introduction: 'You can edit this too',
  portrait: 'Drag me around',
  board: 'Explore the layers',
  marker: 'Make your mark',
  stamp: 'Pick a favourite',
  eraser: 'Clean things up',
  undo: 'Take it back',
  redo: 'Bring it back',
  clear: 'Clear only your artwork',
  reset: 'Back to the original',
};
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

export function createCollaborators(root) {
  const you = cursor(root, 'You', 'visitor');
  const designer = cursor(root, 'Sushrut', 'designer');
  let last,
    delay,
    speaking = false;
  function dismiss() {
    clearTimeout(delay);
    last = null;
    you.hint(undefined, true);
  }
  function clear() {
    dismiss();
    you.show(false);
    root.removeAttribute('data-pointer');
  }
  function track(e) {
    const t = e.target;
    const canvas = t.closest('.canvas[data-canvas-tool="select"]');
    const button = t.closest('.tool-button, .nav-action--sidebar');
    if (e.pointerType !== 'mouse' || (!canvas && !button) || t.closest('[data-editing],.portrait-pin'))
      return clear();
    root.setAttribute('data-pointer', '');
    you.place(e.clientX, e.clientY);
    you.show(true);
    const key =
      button?.dataset.tool ?? (button ? 'board' : t.closest('[data-canvas-layer]')?.dataset.canvasLayer);
    const next = e.buttons || speaking ? null : hints[key];
    if (next === last) return;
    last = next;
    you.cancelSwap();
    clearTimeout(delay);
    // Grace on exit bridges the gap between adjacent layers.
    delay = setTimeout(() => you.hint(next || undefined), next ? 110 : 80);
  }
  root.addEventListener('pointermove', track);
  root.addEventListener('pointerover', track);
  root.addEventListener('pointercancel', clear);
  window.addEventListener('resize', clear);
  root.addEventListener('pointerup', track);
  root.addEventListener('pointerdown', clear, true);
  root.addEventListener('pointerleave', clear);
  root.addEventListener('focusin', clear);
  window.addEventListener('blur', clear);
  window.addEventListener('scroll', clear, { passive: true });
  return {
    ...designer,
    show(value) {
      speaking = value;
      dismiss();
      designer.reset();
      designer.show(value);
    },
  };
}
