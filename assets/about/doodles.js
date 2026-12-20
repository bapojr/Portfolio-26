// Only visitor marks are painted here. Replay normalized strokes after a resize.
export function createDoodles(canvas, tip, pos, delight) {
  const main = canvas.closest('#about');
  const $ = (s) => main.querySelector(s),
    $$ = (s) => main.querySelectorAll(s);
  const ctx = canvas.getContext('2d');
  let width, height, pendingFrame;
  const widths = [2, 4, 8, 13],
    strokes = [];
  let color = '#305aff',
    tool = 'pen',
    weight = 1,
    future = [],
    current = null;
  for (let c of ['#171817', '#305aff', '#e9377c', '#f7a126']) {
    let b = document.createElement('button');
    b.dataset.color = c;
    b.title = ['Black', 'Blue', 'Pink', 'Orange'][$('.palette').children.length];
    b.setAttribute('aria-label', b.title);
    b.style.setProperty('--c', c);
    b.innerHTML = '<b></b>';
    $('.palette').append(b);
  }
  function update() {
    $$('[data-color]').forEach((el) => {
      el.classList.toggle('chosen', el.dataset.color === color);
      el.setAttribute('aria-pressed', el.dataset.color === color);
    });
    for (const k of ['pen', 'erase']) $('[data-act="' + k + '"]').setAttribute('aria-pressed', k === tool);
    $('[data-act=undo]').disabled = !strokes.length;
    $('[data-act=redo]').disabled = !future.length;
    $('[data-act=clear]').disabled = visibleStart() === strokes.length;
    const dot = $('[data-act=size] b');
    dot.style.width = dot.style.height = 3 + widths[weight] + 'px';
    $('[data-act=size]').title = 'Stroke width · ' + widths[weight] + ' px';
    $('[data-act=size]').setAttribute(
      'aria-label',
      'Change stroke width, currently ' + widths[weight] + ' px',
    );
    tip.classList.toggle('erase', tool === 'erase');
  }
  function visibleStart() {
    for (let i = strokes.length - 1; i >= 0; i--) if (strokes[i].clear) return i + 1;
    return 0;
  }
  function draw(s) {
    let pts = s.points;
    ctx.strokeStyle = s.c;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.lineWidth = s.w;
    ctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
    const w = width,
      h = height;
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i],
        [a, b] = pts[i + 1];
      ctx.quadraticCurveTo(x * w, y * h, (x + a) * w * 0.5, (y + b) * h * 0.5);
    }
    ctx.lineTo(pts.at(-1)[0] * w + 0.01, pts.at(-1)[1] * h);
    ctx.stroke();
  }
  function render() {
    cancelAnimationFrame(pendingFrame);
    pendingFrame = null;
    ctx.clearRect(0, 0, width, height);
    for (let i = visibleStart(); i < strokes.length; i++) draw(strokes[i]);
    if (current) draw(current);
  }
  function resize() {
    if (canvas.hidden) return;
    const rect = main.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    const ratio = Math.min(devicePixelRatio || 1, 3);
    const w = Math.round(width * ratio),
      h = Math.round(height * ratio);
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
    render();
  }
  function act(k, swatch) {
    if (swatch) {
      color = swatch;
      tool = 'pen';
    }
    if (k === 'pen' || k === 'erase') tool = k;
    if (k === 'size') {
      weight = (weight + 1) % widths.length;
      tool = 'pen';
    }
    if (k === 'undo' && strokes.length) future.push(strokes.pop());
    if (k === 'redo' && future.length) strokes.push(future.pop());
    if (k === 'clear' && visibleStart() < strokes.length) {
      strokes.push({ clear: true });
      future = [];
    }
    update();
    render();
  }
  function locate(e, r = canvas.getBoundingClientRect()) {
    const x = e.clientX - r.left,
      y = e.clientY - r.top;
    tip.hidden = e.pointerType === 'touch';
    pos(x, y);
    return [x / r.width, y / r.height];
  }
  canvas.onpointerdown = (e) => {
    if (current || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    current = {
      points: [locate(e)],
      c: color,
      w: tool === 'erase' ? 32 : widths[weight],
      erase: tool === 'erase',
      id: e.pointerId,
    };
    render();
  };
  canvas.onpointermove = (e) => {
    if (!current) {
      locate(e);
      return;
    }
    if (current.id !== e.pointerId) return;
    const pts = e.getCoalescedEvents?.(),
      rect = canvas.getBoundingClientRect();
    for (let p of pts?.length ? pts : [e]) current.points.push(locate(p, rect));
    if (!pendingFrame) pendingFrame = requestAnimationFrame(render);
  };
  function commit(e) {
    if (!current || (e && e.pointerId !== current.id)) return;
    strokes.push(current);
    current = null;
    future = [];
    update();
    render();
    delight();
  }
  canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = commit;
  canvas.onpointerleave = () => {
    tip.hidden = true;
  };

  function start() {
    canvas.hidden = false;
    tool = 'pen';
    update();
    resize();
  }
  function stop() {
    if (current && canvas.hasPointerCapture(current.id)) canvas.releasePointerCapture(current.id);
    commit();
    tip.classList.remove('erase');
    canvas.hidden = visibleStart() === strokes.length;
  }
  return { start, stop, resize, act };
}
