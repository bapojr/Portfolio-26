import { drawStamp, stampCursor, sticker } from '../stamps.js';

// Only visitor marks are painted here. Replay normalized strokes after a resize.
export function createDoodles(canvas, tip, pos, delight, tools) {
  const main = canvas.closest('#about');
  const ctx = canvas.getContext('2d');
  let width, height, pendingFrame;
  const strokes = [];
  let color = '#305aff',
    tool = 'select',
    stamp,
    weight = 4,
    future = [],
    current = null;
  function update() {
    tools.update(tool, color, weight, stamp, strokes.length, future.length, visibleStart() < strokes.length);
    tip.classList.toggle('erase', tool === 'erase');
    canvas.style.cursor = tool === 'stamps' ? stampCursor(stamp) : '';
    canvas.hidden = tool === 'select' && visibleStart() === strokes.length;
  }
  update();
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
    const x = pts[0][0] * w,
      y = pts[0][1] * h;
    const dx = pts.at(-1)[0] * w - x,
      dy = pts.at(-1)[1] * h - y;
    if (s.stamp) return drawStamp(ctx, sticker(s.stamp), x + dx, y + dy);
    if (s.tool === 'rectangle') return ctx.strokeRect(x, y, dx, dy);
    ctx.beginPath();
    if (s.tool === 'circle') {
      ctx.arc(x, y, Math.hypot(dx, dy), 0, 2 * Math.PI);
      ctx.stroke();
      return;
    }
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
  function act(k, value) {
    if (current) commit();
    if (k === 'color' || k === 'width') {
      if (k === 'color') color = value;
      else weight = Number(value);
      if (['select', 'erase', 'stamps'].includes(tool)) tool = 'pen';
    }
    if (['select', 'pen', 'erase'].includes(k)) tool = k;
    if (k === 'shape') tool = value;
    if (k === 'stamp') {
      stamp = value;
      tool = 'stamps';
    }
    if (k === 'undo' && strokes.length) future.push(strokes.pop());
    if (k === 'redo' && future.length) strokes.push(future.pop());
    if (k === 'clear' && visibleStart() < strokes.length) {
      strokes.push({ clear: true });
      future = [];
    }
    update();
    resize();
    render();
  }
  function locate(e, r = canvas.getBoundingClientRect()) {
    const x = e.clientX - r.left,
      y = e.clientY - r.top;
    tip.hidden = e.pointerType === 'touch' || tool === 'stamps';
    pos(x, y);
    return [x / r.width, y / r.height];
  }
  canvas.onpointerdown = (e) => {
    if (current || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    current = {
      points: [locate(e)],
      c: color,
      tool,
      stamp: tool === 'stamps' ? stamp : null,
      w: tool === 'erase' ? 32 : weight,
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
    if (current.tool === 'pen' || current.erase) {
      for (const p of pts?.length ? pts : [e]) current.points.push(locate(p, rect));
    } else current.points[1] = locate(e, rect);
    if (!pendingFrame) pendingFrame = requestAnimationFrame(render);
  };
  function commit(e) {
    if (!current || (e && e.pointerId !== current.id)) return;
    if (e?.type === 'pointerup') current.points.push(locate(e));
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

  function stop() {
    if (current && canvas.hasPointerCapture(current.id)) canvas.releasePointerCapture(current.id);
    act('select');
  }
  return { stop, resize, act };
}
