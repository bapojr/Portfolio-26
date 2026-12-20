import { createTools } from './tools.js';
import { createDoodles } from './doodles.js';
import { portrait } from './portrait.js';
import { createStickers } from './stickers.js';

export function createAbout(main, selectHero) {
  const $ = (s) => main.querySelector(s),
    $$ = (s) => Array.from(main.querySelectorAll(s));
  $('#about-portrait').innerHTML = portrait;
  const art = $('#about-art'),
    face = $('#about-face'),
    tip = $('#about-tip'),
    look = $('#about-look'),
    tools = $('#about-tools'),
    invite = $('#about-invite'),
    profile = $('dialog');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  let playing = true,
    mode = null,
    anim,
    blinkTimer,
    happyTimer,
    unblinkTimer;
  let visible = false,
    started = false,
    elapsed = 0,
    lastFrame = null;
  const profileButtons = [$('#about-portrait'), $('.more')];
  const pos = (x, y) => (tip.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)');
  function grin(on) {
    main.classList.toggle('grin', on && !playing);
  }
  function delight() {
    clearTimeout(happyTimer);
    grin(true);
    happyTimer = setTimeout(() => grin(false), 880);
  }
  function blink() {
    clearTimeout(blinkTimer);
    clearTimeout(unblinkTimer);
    look.style.removeProperty('--blink');
    if (!visible || playing || document.hidden || reduce.matches || profile.open) return;
    blinkTimer = setTimeout(
      () => {
        if (!playing && !document.hidden && !profile.open) {
          look.style.setProperty('--blink', '.04');
          unblinkTimer = setTimeout(blink, 145);
        }
      },
      3500 + Math.random() * 3400,
    );
  }
  main.addEventListener('pointermove', (e) => {
    if (playing || reduce.matches || e.pointerType === 'touch') return;
    let r = art.getBoundingClientRect();
    const dx = e.clientX - r.x - r.width / 2,
      dy = e.clientY - r.y - 0.42 * r.height;
    look.style.setProperty('--x', Math.tanh(dx / 230) * 5 + 'px');
    look.style.setProperty('--y', Math.tanh(dy / 190) * 4 + 'px');
  });
  main.addEventListener('pointerleave', () => {
    look.style.setProperty('--x', '0px');
    look.style.setProperty('--y', '0px');
  });
  $('#about-portrait').onpointerenter = (e) => {
    if (e.pointerType != 'touch' && !mode) grin(true);
  };
  $('#about-portrait').onpointerleave = () => grin(false);
  for (const button of profileButtons) {
    button.onclick = () => {
      profile.showModal();
      grin(false);
      blink();
    };
  }
  $('#about-close').onclick = $('#about-return').onclick = () => profile.close();
  profile.addEventListener('close', blink);
  profile.addEventListener('keydown', (e) => e.stopPropagation());
  profile.onclick = (e) => {
    if (e.target !== profile) return;
    const r = profile.getBoundingClientRect();
    if (e.clientX < r.x || e.clientX > r.right || e.clientY < r.y || e.clientY > r.bottom) profile.close();
  };
  const layoutStickers = createStickers(main, delight);
  function interactive(active) {
    profileButtons.forEach((b) => (b.inert = !active));
    $('#about-objects').inert = !active;
  }

  // Stroke length determines drawing time. Short pen lifts connect consecutive paths.
  interactive(false);
  const paths = $$('#about-lines path').map((p) => ({ p, n: p.getTotalLength() }));
  let total = 0;
  paths.forEach((o, i) => {
    o.start = total;
    o.pause = i ? 54 : 0;
    o.duration = 53 + o.n * 1.03;
    o.first = o.p.getPointAtLength(0);
    o.last = o.p.getPointAtLength(o.n);
    total += o.pause + o.duration;
  });
  paths.forEach(({ p, n }) => {
    p.style.strokeDasharray = n + ' ' + (n + 12);
    p.style.strokeDashoffset = n + 2;
    p.style.opacity = 0;
  });
  function finish() {
    cancelAnimationFrame(anim);
    playing = false;
    tip.hidden = true;
    invite.inert = false;
    paths.forEach(({ p }) => {
      p.style.strokeDasharray = 'none';
      p.style.opacity = '1';
    });
    main.classList.add('ready', 'called');
    interactive(true);
    blink();
  }
  function frame(now) {
    if (lastFrame !== null) elapsed += now - lastFrame;
    lastFrame = now;
    const t = ((elapsed - 175) * total) / 3180;
    if (t < 0) {
      anim = requestAnimationFrame(frame);
      return;
    }
    if (t > total) {
      finish();
      return;
    }
    if (t > total * 0.19 && invite.inert) {
      main.classList.add('called');
      invite.inert = false;
    }
    let point;
    for (let i = 0; i < paths.length; i++) {
      let o = paths[i],
        v = t - o.start;
      if (v < 0) break;
      if (v < o.pause) {
        const a = paths[i - 1].last,
          b = o.first,
          f = v / o.pause;
        point = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f - 7 * Math.sin(Math.PI * f) };
        break;
      }
      let f = Math.min(1, (v - o.pause) / o.duration);
      f = f * 0.62 + 0.38 * (3 * f * f - 2 * f * f * f);
      o.p.style.opacity = 1;
      o.p.style.strokeDashoffset = o.n * (1 - f);
      if (f < 1) {
        point = o.p.getPointAtLength(o.n * f);
        break;
      }
    }
    if (point) {
      let matrix = face.getScreenCTM(),
        r = main.getBoundingClientRect();
      pos(point.x * matrix.a + matrix.e - r.left, point.y * matrix.d + matrix.f - r.top);
      tip.hidden = false;
    }
    anim = requestAnimationFrame(frame);
  }
  // Keep the drawing clock paused while the section is out of view.
  function syncPlayback() {
    cancelAnimationFrame(anim);
    lastFrame = null;
    if (playing && reduce.matches) return finish();
    if (playing && started && visible && !document.hidden) anim = requestAnimationFrame(frame);
    blink();
  }

  // A tall section on a short screen needs only a third of the viewport.
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      const inView = entry.isIntersecting && entry.intersectionRatio > 0;
      const threshold =
        0.35 * Math.min(entry.boundingClientRect.height, entry.rootBounds?.height ?? innerHeight);
      const shouldStart = !started && entry.intersectionRect.height >= threshold;
      if (visible === inView && !shouldStart) return;
      visible = inView;
      if (shouldStart) started = true;
      if (!visible) exit(false);
      syncPlayback();
    },
    { threshold: [0, 0.001, 0.1, 0.2, 0.25, 0.3, 0.35, 0.4] },
  );
  observer.observe(main);
  document.addEventListener('visibilitychange', syncPlayback);
  reduce.addEventListener('change', syncPlayback);

  const controls = createTools(tools, choose);
  const ink = createDoodles(main.querySelector('canvas'), tip, pos, delight, controls);
  function exit(restoreFocus = true) {
    controls.close();
    if (!mode) return;
    ink.stop();
    mode.abort();
    mode = null;
    tip.hidden = true;
    main.classList.remove('drawing');
    invite.inert = false;
    interactive(true);
    grin(false);
    if (restoreFocus) $('[data-act=select]').focus({ preventScroll: true });
  }
  function outside(e) {
    if (!main.contains(e.target)) exit(false);
  }
  function activate() {
    if (mode) return;
    if (playing) finish();
    selectHero();
    mode = new AbortController();
    const options = { capture: true, signal: mode.signal };
    document.addEventListener('keydown', shortcut, options);
    document.addEventListener('pointerdown', outside, options);
    document.addEventListener('focusin', outside, options);
    invite.inert = true;
    interactive(false);
    main.classList.add('drawing');
  }
  function choose(key, value) {
    if (key === 'select') return exit();
    if (!['undo', 'redo', 'clear'].includes(key)) activate();
    ink.act(key, value);
  }
  invite.onclick = () => {
    choose('pen');
    delight();
    $('[data-act=pen]').focus({ preventScroll: true });
    if (tools.getBoundingClientRect().bottom > innerHeight) tools.scrollIntoView({ block: 'nearest' });
  };
  tools.addEventListener('keydown', (e) => {
    if (!mode && e.key === 'Escape') {
      controls.close();
      $('[data-act=select]').focus({ preventScroll: true });
    }
  });
  function shortcut(e) {
    const undo = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z';
    if (!undo && e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    if (undo) ink.act(e.shiftKey ? 'redo' : 'undo');
    else exit();
  }
  function layout() {
    layoutStickers();
    ink.resize();
  }
  new ResizeObserver(layout).observe(main);
  window.addEventListener('resize', layout);
}
