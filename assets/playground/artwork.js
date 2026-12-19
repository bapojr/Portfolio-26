export const arrow = '<svg aria-hidden="true"><use href="#pg-arrow"/></svg>',
  brand = '<svg><use href="#pg-brand"/></svg>';
const corners = '<i></i>'.repeat(4);
export const imageURL = (key) => new URL('./media/' + key + '.png', import.meta.url).href;
export const stamps = ['ball', 'pizza', 'pad', 'island', 'birdie'];
export const stampImage = (key) => `<img draggable="false" src="${imageURL(key)}" alt="">`;
const screens = {
  health: '<div class="orbit"></div><div class="orbit arc"></div><div class="floor"></div>',
  illustrate: `<div class="editor"><div class="appbar">${brand}Illustrate Canvas <b>Export</b></div>
 <div class="tools"><svg viewBox="0 0 32 32"><path d="M4 3L28 15L17 18L13 29Z"/></svg><span>T</span><svg viewBox="0 0 32 32"><circle cx="11" cy="11" r="8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="14" width="14" height="14" fill="#fff" stroke="currentColor" stroke-width="2"/></svg>${brand}</div>
 <div class="properties"><strong>Illustration</strong><div class="props">Size<span>W 245 &nbsp; H 310</span></div><div class="props">Colours<br><i style="background:#df373a"></i><i style="background:#f2b143"></i><i style="background:#3789c2"></i></div><div class="props">Opacity<span>100%</span></div></div></div>`,
  agent: `<div class="answer"><div class="summary"><div class="query">How does sleep affect memory?</div><h4>${brand}Research summary</h4><p><mark>Sleep helps the brain consolidate new memories.</mark> <b>[1]</b></p><p>Different stages of sleep play a role in learning. <b>[2]</b></p><div class="composer">Ask a follow-up</div></div><div class="sources">Sources</div></div>`,
  folio: `<div class="homepage"><div class="appbar">${brand} Portfolio 26’ <small>Work &nbsp; Playground &nbsp; About</small></div><div class="name outline" style="width:auto;height:auto">Sushrut Baporikar${corners}</div><div class="dock">${stamps.map(stampImage).join('')}</div></div>`,
};

export function mountArtwork(world, { id, layers }) {
  world.innerHTML = screens[id];
  const pieces = {};
  for (const [key, x, y, width, height, extra] of layers) {
    const image = new Image();
    image.src = imageURL(key);
    image.alt = '';
    image.draggable = false;
    if (extra) image.className = extra;
    Object.assign(image.style, { left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px' });
    world.append(image);
    pieces[key] = image;
  }
  if (id === 'illustrate') {
    world.insertAdjacentHTML('beforeend', '<div class="outline">' + corners + '</div>');
    world.append(pieces.pointer);
  }
  const nodes = {
    floor: world.querySelector('.floor'),
    orbits: world.querySelectorAll('.orbit'),
    outline: world.querySelector('.outline'),
  };
  for (const selector of ['.editor', '.answer', '.homepage']) nodes[selector] = world.querySelector(selector);
  return { pieces, nodes };
}
const clamp = (x) => Math.max(0, Math.min(1, x)),
  S = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  },
  mix = (x, y, p) => x + (y - x) * p;
export function draw(d, t) {
  const { pieces: k, id } = d,
    p = S(d.p),
    s = S((d.p - 0.2) / 0.8),
    fade = 1 - S((d.p - 0.08) / 0.7),
    wave = (a, r = 1) => Math.sin(t * r + a);
  const move = (n, x = 0, y = 0, r = 0, z = 1, o = 1) => {
    n.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + r + 'deg) scale(' + z + ')';
    n.style.opacity = o;
  };
  const layer = (key, x, y, r, z, o = 1, amp = 7, phase = 0) => {
    let f = wave(phase + d.phase, 1.1),
      g = wave(phase + 2, 0.83);
    move(
      k[key],
      p * x + g * amp * 0.29 * (1 - p),
      p * y + f * amp * (1 - 0.75 * p),
      p * r + g * amp * 0.15 * (1 - p),
      mix(1, z, p),
      mix(1, o, p),
    );
  };
  const windowIn = (selector) => move(d.nodes[selector], 0, 64 * (1 - s), -4 * (1 - s), 0.72 + 0.28 * s, s);
  if (id === 'health') {
    layer('disc', 0, 0, 0, 1.34, 0.65, 0);
    layer('pen', -252, 13, -17, 0.7, 0, 11, 1);
    d.nodes.floor.style.opacity = fade * (0.8 - 0.18 * wave(1, 1.1));
    d.nodes.orbits.forEach((el, j) =>
      move(el, 0, 0, -18 + wave(j, 0.56) * 3 + j * 4 * p, 1 + p * 0.1, (j ? 0.6 : 1) * (1 - p * 0.6)),
    );
    const reveal = S((d.p - 0.12) / 0.86);
    move(k.projection, (1 - s) * 198 - 23 * s, 55 * (1 - s) + wave(2) * 8, -10 * s, 0.77 + 0.23 * s, s);
    move(k.plan, (1 - s) * -204 + 19 * s, 47 * (1 - s) + wave(4) * 8, 9 * s, 0.77 + 0.23 * s, s);
    move(
      k.rx,
      50 * (1 - reveal),
      76 * (1 - reveal) + wave(0) * 7,
      8 * (1 - reveal),
      0.55 + 0.45 * reveal,
      reveal,
    );
  }
  if (id === 'illustrate') {
    windowIn('.editor');
    layer('under', -115, 47, -15, 0.65, 0, 4, 3);
    layer('poster', -76, 29, -6, 0.68, 1, 5, 1);
    layer('swatch', 16, -85, 9, 0.7, 0, 9, 0);
    layer('ruler', 99, 70, -11, 0.78, 0, 8, 2);
    let cycle = (1 - Math.cos(t * 1.36)) / 2,
      reach = S((cycle - 0.13) / 0.63);
    move(d.nodes.outline, 0, -2 + wave(2, 1.1), 0, 1 + 0.02 * reach, s * (0.32 + 0.68 * reach));
    move(
      k.pointer,
      -94 * p - 69 * p * reach + wave(0) * 9,
      87 * p + 74 * p * reach + wave(1, 0.96) * 9,
      -3 * p,
      1 - 0.46 * p - 0.04 * reach,
    );
  }
  if (id === 'agent') {
    windowIn('.answer');
    layer('study1', 300, 3, 16, 0.68, 0, 6, 1);
    layer('study2', 104, 0, -17, 0.71, 0, 7, 4);
    layer('study3', 227, 22, 3, 0.76, 1, 6, 3);
    layer('cite1', 332, -161, 10, 0.35, 0, 11, 3);
    layer('cite2', -193, 155, -12, 0.37, 0, 9, 1);
    d.nodes['.answer'].style.setProperty('--lit', S((0.5 - 0.5 * Math.cos(t * 1.58)) / 0.74) * 100 + '%');
  }
  if (id === 'folio') {
    windowIn('.homepage');
    layer('type', -6, 0, 6, 0.6, 0, 2, 1);
    layer('ball', 56, 45, -12, 0.78, 1, 7, 1);
    layer('pad', -34, 14, 7, 0.78, 1, 7, 3);
    layer('birdie', 18, 105, -18, 0.67, 1, 5, 2);
    layer('island', 121, -121, 14, 0.89, 1, 5, 0);
    layer('pizza', 76, 15, -8, 0.87, 1, 7, 4);
    const drift = wave(3, 0.79),
      x = wave(2, 0.99);
    move(k.cursor, 21 * p + drift * 12, -6 * p + x * 10, 0, 1 - 0.6 * p);
    move(k.tag, 13 * p + drift * 12, -83 * p + x * 10, -6 * p, 1 - 0.28 * p);
  }
}
