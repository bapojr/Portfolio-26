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
  function place(left = x, top = y) {
    x = left;
    y = top;
    el.style.transform = `translate3d(${x - 2}px,${y - 2}px,0)`;
    const dx = x + w + 28 > innerWidth ? -w - 6 : 16;
    const above =
      y + h + 33 > innerHeight ||
      (type === 'designer' &&
        (y > innerHeight * 0.55 || (innerWidth <= 600 && y > h + 135 && label.textContent !== name)));
    label.style.left = clamp(dx, 8 - x, innerWidth - w - 8 - x) + 'px';
    label.style.top = clamp(above ? -h - 5 : 19, 8 - y, innerHeight - h - 8 - y) + 'px';
  }
  function say(message = name) {
    if (label.textContent === message) return;
    label.textContent = message;
    w = label.offsetWidth;
    h = label.offsetHeight;
    place();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      label.getAnimations().forEach((a) => a.cancel());
      label.animate(
        [
          { opacity: 0.45, scale: '.94' },
          { opacity: 1, scale: '1' },
        ],
        { duration: 175, easing: 'ease-out' },
      );
    }
  }
  say();
  return {
    place,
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
    if (e.pointerType !== 'mouse' || (!canvas && !button) || t.closest('[data-editing]')) return clear();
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
  root.addEventListener('pointerup', track);
  root.addEventListener('pointerdown', clear, true);
  root.addEventListener('pointerleave', clear);
  root.addEventListener('focusin', clear);
  window.addEventListener('blur', clear);
  window.addEventListener('scroll', clear, { passive: true });
  return {
    place: designer.place,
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
