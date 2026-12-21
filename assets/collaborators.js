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
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function cursor(root, name, type) {
  const el = document.createElement('div');
  el.className = 'collaborator collaborator--' + type;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M2 2 21 12.1 11.8 14.1 6.4 22Z" fill="currentColor" stroke="white" stroke-width="1.4"/></svg><span></span>';
  const label = el.lastChild;
  root.append(el);
  let x = 0,
    y = 0,
    w,
    h;
  let avoid = [];
  function place(left = x, top = y) {
    x = left;
    y = top;
    el.style.transform = `translate3d(${x - 2}px,${y - 2}px,0)`;
    const right = x + w + 28 <= innerWidth;
    const below = y + h + 33 <= innerHeight;
    const offsets = [
      [right, below],
      [!right, below],
      [right, !below],
      [!right, !below],
    ].map(([east, south]) => [east ? 16 : -w - 8, south ? 20 : -h - 8]);
    // A large heading can occupy all four quadrants around the pointer.
    // Offer the closest free edge of the layer as another label position.
    const boxes = avoid.map((el) => el.getBoundingClientRect());
    for (const r of boxes) {
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const side = right ? 16 : -w - 8;
      offsets.push([side, r.top - y - h - 12], [side, r.bottom - y + 12]);
    }
    let best = Infinity;
    let leftOffset, topOffset;
    for (const [horizontal, vertical] of offsets) {
      const dx = clamp(horizontal, 9 - x, innerWidth - w - 8 - x);
      const dy = clamp(vertical, 9 - y, innerHeight - h - 8 - y);
      const penalty =
        boxes.reduce(
          (sum, b) =>
            sum +
            Math.max(0, Math.min(b.right, x + dx + w) - Math.max(b.left, x + dx)) *
              Math.max(0, Math.min(b.bottom, y + dy + h) - Math.max(b.top, y + dy)),
          0,
        ) + (dx < 8 && dx + w > -4 && dy < 15 && dy + h > -3 ? 1e6 : 0);
      if (penalty < best) {
        leftOffset = dx;
        topOffset = dy;
        best = penalty;
        if (!best) break;
      }
    }
    label.style.left = leftOffset + 'px';
    label.style.top = topOffset + 'px';
  }
  function say(message = name) {
    if (label.textContent === message) return;
    const oldWidth = label.offsetWidth,
      oldHeight = label.offsetHeight;
    label.getAnimations().forEach((a) => a.cancel());
    label.style.width = label.style.height = '';
    const copy = document.createElement('b');
    copy.textContent = message;
    label.replaceChildren(copy);
    w = label.offsetWidth;
    h = label.offsetHeight;
    avoid =
      message === name
        ? []
        : [
            ...root.querySelectorAll(
              '.nav-group, [data-toolbar], .workspace-design[data-open], [data-layer-text], .hero-caret, .hero__portrait, [data-selected] .canvas-layer__dimensions',
            ),
          ].filter((node) => !node.closest('.hero--reference'));
    place();
    if (oldWidth && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const expanding = message !== name;
      label.animate(
        [
          { width: oldWidth + 'px', height: oldHeight + 'px', opacity: 0.74, translate: '0 2px' },
          { width: w + 'px', height: h + 'px', opacity: 1, translate: 'none' },
        ],
        { duration: expanding ? 340 : 285, easing: 'cubic-bezier(.22,.7,.28,1)' },
      );
    }
  }
  say();
  return {
    place,
    position: () => [x, y],
    say,
    show(value) {
      el.toggleAttribute('data-visible', value);
    },
  };
}

export function createCollaborators(root) {
  const you = cursor(root, 'You', 'visitor');
  const designer = cursor(root, 'Sushrut', 'designer');
  let last,
    delay,
    speaking = false;
  function clear() {
    clearTimeout(delay);
    last = null;
    you.say();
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
      e.buttons || speaking
        ? null
        : (button?.dataset.tool ??
          (button ? 'board' : t.closest('[data-canvas-layer]')?.dataset.canvasLayer));
    if (key === last) return;
    last = key;
    clearTimeout(delay);
    you.say();
    if (hints[key]) delay = setTimeout(() => you.say(hints[key]), 320);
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
    place: designer.place,
    position: designer.position,
    show(value) {
      speaking = value;
      clearTimeout(delay);
      last = null;
      you.say();
      designer.say();
      designer.show(value);
    },
    say: designer.say,
  };
}
