const clamp = (x, l, h) => Math.min(Math.max(l, x), h);
export function createStickers(main, delight) {
  const board = main.querySelector('#about-board'),
    art = main.querySelector('#about-art');
  const objects = main.querySelector('#about-objects');
  // Each sticker has a desktop and compact anchor on the portrait board.
  // After a drag, store its position as a fraction of the whole section.
  const items = [
    ['ball', 'Football', 'Match day', 0.224, 0.295, 0.125, 0.265, 0.249, -12],
    ['pizza', 'Pizza', 'One more slice', 0.275, 0.764, 0.164, 0.704, 0.264, -14],
    ['birdie', 'Badminton', 'Fancy a game?', 0.74, 0.19, 0.841, 0.21, 0.232, 13],
    ['pad', 'Gaming', 'One more round', 0.804, 0.736, 0.865, 0.51, 0.322, 13],
  ].map(([name, title, note, x, y, sx, sy, size, rot]) => {
    let el = document.createElement('button');
    el.innerHTML =
      '<img alt="" draggable="false" src="./assets/playground/media/' +
      name +
      '.png"><span>' +
      note +
      '</span>';
    el.className = 'sticker';
    el.dataset.cursor = 'about.' + name;
    el.setAttribute('aria-label', title + '. Drag or use arrow keys to move. Double-click to reset.');
    objects.append(el);
    el.style.setProperty('--ang', rot + 'deg');
    let item = { el, x, y, sx, sy, size, spot: null };
    let drag = null;
    const set = (a, b) => {
      let margin = el.offsetWidth / 2 + 3;
      item.spot = [
        clamp(a, margin, main.clientWidth - margin) / main.clientWidth,
        clamp(b, margin, main.clientHeight - margin) / main.clientHeight,
      ];
      position(item);
    };
    el.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      e.preventDefault();
      drag = { x: e.clientX, y: e.clientY, a: el.offsetLeft, b: el.offsetTop, last: e.clientX };
      el.setPointerCapture(e.pointerId);
      el.classList.add('grab');
      el.style.zIndex = 5;
    };
    el.onpointermove = (e) => {
      if (!drag || !e.isPrimary) return;
      set(drag.a + e.clientX - drag.x, drag.b + e.clientY - drag.y);
      el.style.setProperty('--tilt', clamp((e.clientX - drag.last) * 2, -16, 16) + 'deg');
      drag.last = e.clientX;
    };
    el.onlostpointercapture = el.onpointercancel = () => {
      if (drag) {
        drag = null;
        el.classList.remove('grab');
        el.style.zIndex = '';
        delight();
      }
    };
    el.ondblclick = () => {
      item.spot = null;
      position(item);
    };
    el.onkeydown = (e) => {
      const k = e.key;
      if (k.startsWith('Arrow')) {
        e.preventDefault();
        set(
          el.offsetLeft + (k === 'ArrowLeft' ? -10 : k === 'ArrowRight' ? 10 : 0),
          el.offsetTop + (k === 'ArrowUp' ? -10 : k === 'ArrowDown' ? 10 : 0),
        );
      }
      if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        el.ondblclick();
        delight();
      }
    };
    return item;
  });
  function position({ el, x, y, sx, sy, size, spot }) {
    const small = innerWidth <= 760,
      w = main.clientWidth,
      h = main.clientHeight;
    const width = art.offsetHeight * size * (small ? 1.16 : 1.07),
      edge = width / 2 + 4;
    el.style.setProperty('--width', width + 'px');
    el.style.left =
      clamp(spot ? spot[0] * w : board.offsetLeft + board.offsetWidth * (small ? sx : x), edge, w - edge) +
      'px';
    el.style.top =
      clamp(spot ? spot[1] * h : board.offsetTop + board.offsetHeight * (small ? sy : y), edge, h - edge) +
      'px';
  }
  return () => items.forEach(position);
}
