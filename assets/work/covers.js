import { cues } from './painters.js';

// Layer exports include shadows and rotation, in 1440 × 900 coordinates.
// Each entry is [asset, x, y, width, height], in paint order.
const covers = {
  'ai-detector': {
    background: 'linear-gradient(129.49679deg, #f0f7ff, #c9dfff, #91baff)',
    layers: [
      [1358, 0, 22, 955, 879],
      [1381, 288, 353, 500, 502],
      [1410, 755, 112, 654, 513],
      [1419, 755, 557, 654, 203],
    ],
  },
  'ai-illustrate': {
    background: 'linear-gradient(129.49679deg, #fff4e3, #ffd9be, #ffa68e)',
    layers: [
      [1422, 48, 40, 801, 860],
      [1432, 223, 256, 466, 561],
      [1433, 447, 485, 217, 215],
      [1438, 628.5, 666.5, 89, 89],
      [1440, 790, 124, 584, 351],
      [1449, 704, 450, 707, 355],
    ],
  },
  'evidence-review': {
    background: 'linear-gradient(129.49679deg, #effcf4, #c3f2de, #7ddbbf)',
    layers: [
      [1475, 24, 79, 827, 822],
      [1493, 740, 47, 649, 702],
      [1505, 497, 410, 318, 220],
      [1506, 471, 582, 68, 68],
      [1507, 776, 391, 68, 68],
      [1508, 671, 524, 738, 358],
    ],
  },
  'health-checks': {
    background: 'linear-gradient(129.49679deg, #f5f1ff, #dbcfff, #b298fd)',
    layers: [
      [1530, 40, 63, 929, 809],
      [1552, 509, 196, 902, 572],
    ],
  },
};

// Move the focal detail first. The editor and cover then share a single
// moving edge, so there is never a dissolve between two sets of text.
const focus = {
  'ai-detector'([, lens, estimate], cue) {
    const t = cue(0, 665, 685, 1150);
    lens.style.transform = `translate(${62 * t}px,${-86 * t}px) scale(${1 + 0.09 * t})`;
    estimate.style.transform = `translateY(${-14 * t}px)`;
  },
  'ai-illustrate'([, , region, pointer], cue) {
    const t = cue(0, 590, 660, 1150);
    region.style.transform = `scale(${1 + 0.16 * t})`;
    pointer.style.transform = `translate(${-65 * t}px,${-58 * t}px)`;
  },
  'evidence-review'([, , path, start, end, verified], cue) {
    const t = cue(0, 620, 610, 1150);
    start.style.transform = `scale(${1 + 0.36 * Math.sin(Math.PI * t)})`;
    end.style.transform = `scale(${1 + 0.3 * t})`;
    path.style.filter = `drop-shadow(0 0 6px rgb(0 150 85 / ${t * 0.45}))`;
    path.style.maskImage = `linear-gradient(to right, black ${100 * t}%, rgb(0 0 0 / ${1 - 0.74 * Math.sin(Math.PI * t)}) ${100 * t + 8}%)`;
    const show = cue(350, 820, 550, 950);
    verified.style.transform = `translateY(${-26 * show}px) scale(${1 + 0.045 * show})`;
  },
  'health-checks'([folder, drawer], cue) {
    const t = cue(0, 640, 640, 1150);
    folder.style.transform = `translateY(${-20 * t}px) rotate(${4 * t}deg)`;
    const open = cue(125, 800, 540, 970);
    drawer.style.transform = `translateX(${-45 * open}px) scale(${1 + 0.064 * open})`;
  },
};

export function mountCover(button, world, id, demo) {
  const spec = covers[id];
  if (!spec) return demo;
  button.style.backgroundImage = spec.background;
  const cover = document.createElement('div');
  cover.className = 'direction-cover';
  const layers = spec.layers.map(([asset, x, y, width, height]) => {
    const image = new Image(width, height);
    image.alt = '';
    image.src = new URL(`./covers/475-${asset}.png`, import.meta.url);
    image.className = 'cover-' + asset;
    image.style.left = x + 'px';
    image.style.top = y + 'px';
    cover.append(image);
    return image;
  });
  button.append(cover);
  let lastDepth = 0;
  return (depth, time, returning) => {
    const cue = cues(time, returning);
    const edge = cue(id === 'evidence-review' ? 695 : 510, 1110, 330, 860);
    // Narrow layouts retain native scrolling. Lift only independent surfaces
    // and leave the linked evidence and selected anatomy together.
    const amount = depth * (1 - cue(0, 450, 790, 1140));
    if (amount !== lastDepth) {
      lastDepth = amount;
      cover.style.setProperty('--lift', amount);
    }
    if (edge < 1) focus[id](layers, cue);
    cover.style.clipPath = edge ? `inset(0 0 0 ${100 * edge}%)` : 'none';
    world.style.clipPath = edge === 1 ? 'none' : `inset(0 ${100 * (1 - edge)}% 0 0)`;
    if (edge || !time) demo(depth, time, returning);
  };
}
