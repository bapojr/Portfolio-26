const clip = (n) => Math.min(1, Math.max(0, n)),
  smooth = (x) => ((x = clip(x)), x * x * (3 - 2 * x));
const mix = (a, b, f) => a + (b - a) * f;
export const ease = (a, b, v) => smooth((v - a) / (b - a));

export const RETURN_MS = 1150;

// Each layer owns its return window in the same millisecond scale. Use
// the existing forward curves unchanged, then regroup layers on return.
export function cues(time, returning) {
  return (start, end, leave, settle, forward = ease) =>
    returning == null ? forward(start, end, time) : 1 - ease(leave, settle, returning);
}

// Hover cues use milliseconds. Use ease for two-sided moves, glide for settling.
const glide = (start, end, time) => 1 - (1 - clip((time - start) / (end - start))) ** 3;
function wipe(element, progress) {
  element.style.clipPath = progress === 1 ? 'none' : `inset(0 ${100 * (1 - progress)}% 0 0)`;
}
function reveal(element, progress, distance = 14) {
  element.style.opacity = progress;
  element.style.transform = `translateY(${distance * (1 - progress)}px)`;
}

// Keep flat editor text and illustration edges out of the artboard's 3D
// projection while the original paper moves above them.
function placeBehind(element, paper) {
  const layer = document.createElement('div');
  layer.className = 'inspect';
  paper.before(layer);
  layer.append(element);
}

// Artboard coordinates stay in the original 1440 × 900 space.
export function mountArtwork(world, makePainter) {
  const node = (id) => world.querySelector(`[data-f="${id}"], [data-i="${id}"]`);
  const flight = (element) => {
    element.classList.add('plane');
    world.append(element);
    return element;
  };
  return makePainter(world, node, flight);
}

export function makeDetector(world, node, flight) {
  const base = flight(node(1048)),
    sheet = flight(document.createElement('div'));
  sheet.classList.add('sheet');
  const paperA = node(908).firstElementChild.firstElementChild,
    paperB = node(1275);
  sheet.append(paperB, paperA);
  const drawer = flight(node(1350)),
    score = flight(node(970)),
    chart = flight(node(978)),
    fly = flight(node(1460));
  const inspection = node(898);
  inspection.classList.add('inspect');
  inspection.style.position = 'absolute';
  inspection.style.inset = '0';
  world.append(inspection);
  const editor = node(1530),
    focus = node(1755),
    tip = node(1770),
    cursor = node(1772),
    matchRow = node(1774);
  placeBehind(editor, sheet);
  const overview = [base, sheet, drawer, score, chart, fly];
  const heading = node(1540),
    text = node(1539),
    report = node(1571),
    veil = node(1754);
  const highlights = [1762, 1764, 1766].map(node);
  const numbers = [1811, 1828, 1829].map(node);
  const meter = node(1818),
    caption = node(1812),
    resultTitle = node(1810),
    tipText = node(1771);
  node(868).remove();
  node(883).remove();

  function pose(el, x, y, z, r, s = 1, spin = -11) {
    el.style.transform =
      'translate3d(' +
      x +
      'px,' +
      y +
      'px,' +
      z +
      'px) rotateX(' +
      27 * r +
      'deg) rotateY(' +
      -17 * r +
      'deg) rotateZ(' +
      spin * r +
      'deg) scale(' +
      s +
      ')';
  }
  function paint(depth, time, returning) {
    const cue = cues(time, returning);
    const align = cue(0, 740, 480, RETURN_MS, glide),
      d = depth * (1 - align),
      retire = cue(105, 485, 645, 1080),
      fade = 1 - retire,
      lift = ease(0, 0.8, d);
    const paperScale = mix(1, 690 / 838, d),
      w = 838 * paperScale,
      h = mix(1086, 624, d);
    sheet.style.width = w + 'px';
    sheet.style.height = h + 'px';
    // Match the document heading to its smaller editor counterpart. The
    // printed body retracts independently, so the two texts never blend.
    const dock = cue(55, 640, 570, 1050);
    paperA.style.transform = `translate(${-6 * dock}px, ${54 * d + 46 * dock}px) scale(${paperScale * (1 - 0.2 * dock)})`;
    paperA.style.clipPath = dock ? `inset(0 0 ${89 * dock}% 0)` : 'none';
    paperB.style.transform = 'translateY(' + (54 * d - (54 * w) / 690) + 'px) scale(' + w / 690 + ')';
    paperB.style.opacity = ease(0.63, 0.94, d);
    // Retire the composited 3D planes once covered so the flat editor
    // can rasterize its text at the final scale.
    const covered = cue(570, 790, 415, 650);
    for (const layer of overview) layer.style.visibility = covered === 1 ? 'hidden' : 'visible';
    sheet.style.opacity = 1 - covered;
    sheet.style.clipPath = dock ? `inset(0 0 ${26 * dock}% 0 round 22px)` : 'none';
    pose(
      sheet,
      mix(108, 111, d) - 26 * Math.sin(Math.PI * d) - 31 * align,
      mix(107.83, 108, d) - 17 * align,
      45 * d,
      d,
      1 - 0.12 * align,
    );
    sheet.style.transform += ' rotateZ(' + -3.7 * (1 - d) * (1 - align) + 'deg)';
    base.style.opacity = lift * fade;
    pose(base, 145, 120, -180 + 100 * d, d, 0.92 + 0.08 * d);
    drawer.style.opacity = ease(0.0, 0.37, d) * fade;
    pose(drawer, mix(872, 809, d), mix(53, 79, d), 92 * d, d, 0.88 + 0.12 * d);
    score.style.opacity = 1 - cue(60, 450, 730, RETURN_MS);
    score.style.transformOrigin = '0 0';
    score.style.transform =
      'translate3d(' +
      (mix(824, 1019.5, d) + 74 * align) +
      'px,' +
      (mix(67, 452, d) - 18 * align) +
      'px,' +
      92 * d +
      'px) rotateX(' +
      27 * d +
      'deg) rotateY(' +
      -17 * d +
      'deg) rotateZ(' +
      -11 * d +
      'deg) translate(' +
      -195.6 * d +
      'px,' +
      -313.65 * d +
      'px) scale(' +
      (1 - 0.25 * d) +
      ')';
    score.style.clipPath = d <= 0.67 ? 'none' : 'inset(0 0 ' + 100 * ease(0.67, 0.94, d) + '% 0 round 16px)';
    const k = ease(0.53, 0.97, d),
      cx = mix(1083.86, 977.5, d) + Math.sin(Math.PI * d) * 50 + 63 * retire,
      cy = mix(590.75, 555.5, d) + 24 * retire;
    pose(chart, cx - 259.86, cy - 243.35, 163 * d, d, mix(1, 453 / 519.72, d));
    chart.style.opacity = fade;
    pose(fly, cx - 226.5, cy - 212.5, 163 * d, d, mix(519.72 / 453, 1, d));
    fly.style.opacity = k * fade;
    const workspace = cue(320, 780, 510, 890);
    inspection.style.visibility = workspace ? 'visible' : 'hidden';
    editor.style.opacity = workspace;
    editor.style.transform = `scale(${0.97 + workspace * 0.03})`;
    heading.style.opacity = cue(565, 755, 490, 625);
    text.style.opacity = cue(610, 915, 360, 555);
    const side = cue(630, 1100, 350, 630);
    report.style.transform = `translateX(${24 * (1 - side)}px)`;
    report.style.opacity = side;
    veil.style.opacity = cue(910, 1340, 145, 515);

    // An opaque lift covers the old type before the highlight sweeps across it.
    const liftText = cue(940, 1550, 135, 555, glide);
    focus.style.transform = `translate(${54 * (1 - liftText)}px, ${36 * (1 - liftText)}px) scale(${0.85 + 0.15 * liftText})`;
    const mask = cue(920, 1240, 275, 480);
    focus.style.visibility = mask ? 'visible' : 'hidden';
    focus.style.clipPath = mask === 1 ? 'none' : `inset(${50 - 140 * mask}% -160px)`;
    highlights.forEach((line, i) => {
      const amount = cue(1040 + i * 145, 1320 + i * 145, 95, 385);
      line.style.background = `linear-gradient(#ceedda, #ceedda) no-repeat left / ${100 * amount}% 100%`;
    });
    const move = cue(780, 1450, 0, 670);
    cursor.style.opacity = cue(780, 1070, 0, 165);
    cursor.style.transform = `translate(${270 * (1 - move)}px, ${135 * (1 - move)}px)`;
    reveal(tip, cue(1460, 1850, 0, 200, glide));
    tipText.style.opacity = cue(1520, 1810, 0, 155);
    const result = cue(1640, 2100, 0, 355);
    matchRow.style.transform = `translate(${46 * (1 - result)}px, ${-50 * (1 - result)}px) scale(${0.92 + 0.08 * result})`;
    matchRow.style.opacity = cue(1640, 1920, 55, 315, glide);
    resultTitle.style.opacity = cue(1760, 2040, 25, 250);
    numbers.forEach((n) => reveal(n, cue(1810, 2140, 25, 250), 6));
    wipe(meter, cue(1850, 2300, 0, 265));
    reveal(caption, cue(1980, 2380, 0, 200), 8);
  }

  return paint;
}

export function makeIllustration(world, node, flight) {
  const back = flight(node(1126)),
    poster = flight(node(1059).firstElementChild.firstElementChild),
    toolbar = flight(node(1145)),
    references = flight(node(1076)),
    brief = flight(node(1085));
  const inspectLayer = node(1211),
    editor = node(1221),
    selection = node(1288),
    exterior = node(1289),
    instruction = node(1294),
    pointer = node(1313),
    apply = node(1309);
  const original = node(1062),
    labels = node(1063),
    rings = world.querySelector('[data-plate="1044"]'),
    headerPlate = world.querySelector('[data-plate="1121"]'),
    legend = world.querySelector('[data-plate="1136"]');
  const tools = [1223, 1228, 1232, 1238, 1244].map(node);
  const prompt = node(1305),
    actions = node(1308);
  // The original heart stays above the selection, in one coordinate space.
  world.insertBefore(editor, poster);
  placeBehind(selection, poster);
  selection.style.willChange = 'transform, opacity';
  node(1049).remove();
  inspectLayer.classList.add('inspectArt');
  world.append(inspectLayer);
  const show = (el, f) => {
    el.style.opacity = f;
    el.style.visibility = f < 0.0001 ? 'hidden' : 'visible';
  };
  const blend = (el, x, y, z, depth, rotation, s = 1) => {
    el.style.transform =
      'translate3d(' +
      x +
      'px,' +
      y +
      'px,' +
      z +
      'px) rotateX(' +
      24 * depth +
      'deg) rotateY(' +
      -15 * depth +
      'deg) rotateZ(' +
      rotation +
      'deg) scale(' +
      s +
      ')';
  };
  return (depth, time, returning) => {
    const cue = cues(time, returning);
    const d = depth,
      m = cue(0, 820, 460, RETURN_MS, glide),
      r = d * (1 - m),
      a = cue(0, 510, 610, 1070),
      dismissBrief = cue(110, 610, 715, RETURN_MS);
    const cs = mix(1, 709 / 824, d),
      scale = mix(cs, 0.887, m);
    const cx = mix(mix(488.408, 456.5, d) - 20 * Math.sin(Math.PI * d), 405.5, m),
      cy = mix(mix(469.344, 457.307, d), 510.02 - 43.334 * 0.887, m);
    blend(back, 298, 141, -132 + 52 * d, r, -10 * r, 0.83 + d * 0.17);
    show(back, ease(0.01, 0.74, d) * (1 - a));
    blend(poster, cx - 412, cy - 394.343, 52.331 * r, r, mix(-4.3, -10, d) * (1 - m), scale);
    const white = cue(180, 760, 440, 920);
    poster.style.background = 'rgba(255,255,255,' + (1 - white) + ')';
    poster.style.boxShadow =
      '0 4px 12px -3px rgba(73,43,63,' +
      0.078 * (1 - white) +
      '), 0 24px 49px -5px rgba(119,51,40,' +
      0.16 * (1 - white) +
      ')';

    for (const el of [rings, labels, headerPlate, legend]) show(el, 1 - white);
    blend(toolbar, mix(460, 538, d), mix(237, 139, d), 112.782 * r, r, -10 * r, 0.82 + 0.18 * d);
    show(toolbar, ease(0.075, 0.64, d) * (1 - cue(0, 320, 750, 1130)));
    const refsDepth = ease(0.04, 0.98, d),
      briefDepth = ease(0.1, 1, d);
    blend(
      references,
      mix(898, 852.5, refsDepth) + 90 * a,
      mix(157, 264.77, refsDepth) - 53 * a,
      136.222 * refsDepth,
      refsDepth,
      -10 * refsDepth,
      mix(1, 430 / 485, refsDepth),
    );
    show(references, 1 - a);
    blend(
      brief,
      mix(898, 823.5, briefDepth) + 80 * dismissBrief,
      mix(453, 537.5, briefDepth) + 28 * dismissBrief,
      179.984 * briefDepth,
      briefDepth,
      -10 * briefDepth,
      mix(1, 478 / 485, briefDepth),
    );
    show(brief, 1 - dismissBrief);
    const pane = cue(330, 990, 340, 815);
    show(editor, pane);
    editor.style.transform = `translateY(${30 * (1 - pane)}px) scale(${0.96 + 0.04 * pane})`;
    tools.forEach((tool, i) =>
      reveal(tool, cue(680 + 95 * i, 1040 + 95 * i, 235 + i * 28, 490 + i * 28, glide), 10),
    );
    const select = cue(1030, 1470, 420, 605);
    show(selection, select);
    selection.style.transform = `scale(${1.04 - 0.04 * select})`;

    const edit = cue(1340, 1910, 5, 355, glide);
    const pointerOpacity = cue(980, 1360, 0, 175);
    inspectLayer.style.visibility = edit || pointerOpacity ? 'visible' : 'hidden';
    show(instruction, edit);
    instruction.style.transform = `translate(${38 * (1 - edit)}px, ${12 * (1 - edit)}px)`;
    reveal(prompt, cue(1470, 1880, 0, 265));
    reveal(actions, cue(1610, 2000, 0, 250));
    const move = cue(1410, 2090, 0, 800),
      pulse = returning == null ? Math.sin(Math.PI * ease(2010, 2240, time)) : 0;
    show(pointer, pointerOpacity);
    // A shared wipe replaces the cutaway without crossfading two hearts.
    const swap = cue(2160, 2580, 100, 450);
    original.style.clipPath = swap === 0 ? 'none' : `inset(0 0 0 ${100 * swap}%)`;
    wipe(exterior, swap);
    pointer.style.transform =
      'translate3d(' +
      -381 * (1 - move) +
      'px,' +
      (-133 * (1 - move) + 58 * Math.sin(move * Math.PI)) +
      'px,0) scale(' +
      (1 - 0.16 * pulse) +
      ')';
    apply.style.transform = 'scale(' + (1 - 0.045 * pulse) + ')';
    apply.style.filter = 'brightness(' + (1 - 0.22 * pulse) + ')';
  };
}

export function makeReview(world) {
  const pick = (s) => world.querySelector('.' + s),
    report = pick('paper'),
    claim = pick('passage'),
    good = pick('positive'),
    bad = pick('negative'),
    paper = pick('enlarged'),
    heading = pick('topline'),
    reading = pick('reading'),
    citation = pick('reference'),
    excerpt = pick('excerpt'),
    cursor = pick('hand'),
    yes = pick('yes'),
    no = pick('no'),
    gap = pick('missing');
  world.insertBefore(paper, report);
  const small = Array.from(world.querySelectorAll('.compact')),
    big = Array.from(world.querySelectorAll('.expandedtext')),
    marks = Array.from(world.querySelectorAll('.swipe'));
  const pos = (x, y, z = 0) => 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px)';
  const pose = (el, x, y, z, depth, angle, scale) => {
    el.style.transform =
      pos(x, y, z) +
      ' rotateX(' +
      23 * depth +
      'deg) rotateY(' +
      -19 * depth +
      'deg) rotateZ(' +
      angle +
      'deg) scale(' +
      scale +
      ') translate(-50%,-50%)';
  };
  const fade = (el, v) => {
    el.style.opacity = v;
    el.style.visibility = v <= 0.0001 ? 'hidden' : 'visible';
  };
  const dim = (el, w, h) => {
    el.style.width = w + 'px';
    el.style.height = h + 'px';
  };
  return (d, time, returning) => {
    const cue = cues(time, returning);
    const turn = cue(0, 780, 525, RETURN_MS, glide),
      r = d * (1 - turn),
      sheet = cue(160, 845, 645, 1035, glide),
      away = cue(120, 510, 575, 865),
      focus = cue(270, 960, 355, 945),
      second = cue(430, 1150, 445, 985),
      revealSource = cue(1140, 1810, 135, 485, glide);
    const D = (a, b) => mix(a, b, d);
    pose(
      report,
      mix(D(479.5, 479.5), 583, turn),
      mix(D(447, 436), 450, turn),
      0,
      r,
      D(-4.5, -11) * (1 - turn),
      mix(D(795, 755) / 832, 1, turn),
    );
    fade(report, 1 - away);
    pose(
      claim,
      mix(D(494.5, 470), 583, turn),
      mix(D(637.3, 640), 660, turn),
      182 * r,
      r,
      D(-4.5, -11) * (1 - turn),
      D(795 / 832, 704 / 752),
    );
    claim.style.boxShadow =
      'inset 0 0 0 1.6px #c8d6ea,0 ' + 22 * d + 'px ' + 46 * d + 'px -5px rgba(20,77,66,' + 0.22 * d + ')';
    fade(claim, 1 - cue(0, 330, 785, RETURN_MS));
    reveal(heading, cue(505, 775, 315, 565));
    reveal(reading, cue(720, 1040, 225, 450));
    pose(paper, 720, 450 + 24 * (1 - sheet), 0, 0, 0, 0.91 + 0.09 * sheet);
    fade(paper, sheet);
    const tilt = r * (1 - focus),
      rot = -11 * tilt;
    for (let i = 0; i < 2; i++) {
      const n = i ? bad : good;
      const step = i ? second : focus,
        K = (a, b) => mix(a, b, step);
      const wide = K(516, 569),
        height = i ? K(252, 187) : K(338, 174);
      dim(n, wide, height);
      const depth = i ? ease(0.05, 0.96, d) : d;
      const cx = K(mix(1121, i ? 1064 : 1056.5, depth), 468.5);
      const cy = K(i ? mix(626, 594.65, depth) : mix(302, 287.8, depth), i ? 648.5 : 445);
      pose(n, cx, cy, (i ? 169 : 119) * tilt, tilt, rot, K(mix(1, (i ? 490 : 491) / 516, depth), 1));
      n.style.borderRadius = K(22, 13) + 'px';
      n.style.background = i
        ? 'rgb(255,' + K(255, 250) + ',' + K(255, 251) + ')'
        : 'rgb(' + K(255, 247) + ',255,' + K(255, 250) + ')';
      n.style.boxShadow =
        '0 17px 45px -4px rgba(17,60,50,' +
        0.19 * (1 - step) +
        '),inset 0 0 0 1.6px rgba(' +
        (i ? '238,154,172,' : '105,195,139,') +
        step +
        ')';
      const label = i ? no : yes;
      label.style.transform = pos(K(30, 21), K(28, 18)) + ' scale(' + K(1, i ? 186 / 216 : 145 / 174) + ')';
      // Retire the compact line breaks before the expanded copy appears.
      fade(small[i], 1 - cue(110 + i * 140, 435 + i * 140, 665 + 65 * i, 955 + 65 * i));
      reveal(big[i], cue(560 + i * 200, 935 + i * 200, 295 + 55 * i, 545 + 55 * i), 8);
    }
    gap.style.transform = pos(mix(32, 22, second), mix(197, 131, second));
    fade(gap, 1 - cue(180, 510, 760, 1090) + cue(1670, 2110, 55, 290));
    const pull = cue(250, 1010, 495, 1020);
    const scale = D(1, 491 / 516);
    const base =
      pos(D(1121, 1056.5), D(302, 287.8), 119 * tilt) +
      ' rotateX(' +
      23 * tilt +
      'deg) rotateY(' +
      -19 * tilt +
      'deg) rotateZ(' +
      rot +
      'deg) scale(' +
      mix(scale, 1, pull) +
      ')';
    citation.style.transform =
      base +
      ' ' +
      pos(
        mix(-232, 804 - D(1121, 1056.5), pull) - 23 * revealSource,
        mix(55, 373 - D(302, 287.8), pull) - 53 * revealSource,
        0.5,
      );
    // Detach the file first, then lift it and unfold the matching passage.
    dim(citation, 464 + 83 * pull + 46 * revealSource, 90 + 259 * revealSource);
    citation.style.boxShadow = '0 20px 46px -4px rgba(14,72,51,' + 0.215 * pull + ')';
    citation.style.padding = 23 * revealSource + 'px';
    reveal(excerpt, cue(1430, 1860, 0, 235));
    const travel = cue(660, 1190, 0, 800),
      press = returning == null ? Math.sin(Math.PI * ease(1080, 1350, time)) : 0;
    fade(cursor, cue(620, 930, 0, 175));
    cursor.style.transform =
      pos(mix(809, 607, travel), mix(576, 480, travel) - 41 * Math.sin(Math.PI * travel)) +
      ' scale(' +
      (1 - 0.15 * press) +
      ')';
    marks.forEach((n, i) => {
      const from = [855, 1020, 1810, 1970, 2130][i];
      n.style.setProperty('--progress', 100 * cue(from, from + 410, i < 2 ? 90 : 0, i < 2 ? 365 : 195) + '%');
    });
  };
}

export function makeHealth(world) {
  const find = (s) => world.querySelector('.hc-' + s);
  const pick = find('pick'),
    draft = find('draft'),
    long = find('long'),
    title = find('title'),
    pickHeader = find('head'),
    grid = find('grid'),
    label = find('label'),
    action = find('run'),
    editor = find('edit'),
    editContent = find('edit-content'),
    cursor = find('pointer'),
    drawer = find('drawer'),
    arrowhead = drawer.querySelector('.hc-chevron');
  const results = [...world.querySelectorAll('.hc-result')],
    rows = [...drawer.querySelectorAll('.hc-line')],
    scores = rows.map((row) => row.querySelector('b')),
    paras = [...world.querySelectorAll('.hc-par')];

  const pos = (x, y, z = 0) => 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px)';
  const show = (n, amount) => {
    n.style.opacity = amount;
    n.style.visibility = amount > 0.001 ? 'visible' : 'hidden';
  };
  function place(n, x, y, z, t, angle, s, sy = s) {
    n.style.transform =
      pos(x, y, z) +
      ' rotateX(' +
      23 * t +
      'deg) rotateY(' +
      -17 * t +
      'deg) rotateZ(' +
      angle +
      'deg) scale(' +
      s +
      ',' +
      sy +
      ') translate(-50%,-50%)';
  }
  const lift = [83, 124, 176];
  const left = [1067.5, 1074.5, 1055],
    top = [193, 418.5, 647.5],
    scale = [493 / 562, 491 / 562, 536 / 562];
  return (depth, time, returning) => {
    const cue = cues(time, returning);
    const d = depth,
      turn = cue(0, 840, 485, RETURN_MS, glide),
      D = (a, b) => mix(a, b, d),
      L = (a, b) => mix(a, b, turn);
    const fall = d * (1 - turn),
      hide = cue(0, 610, 520, 1110),
      settle = cue(460, 1100, 425, 815),
      fadeOld = 1 - cue(80, 450, 885, RETURN_MS);

    const panelDepth = d * fadeOld;
    const w = D(707, 658),
      h = D(715.5, 577);
    pick.style.height = (h * 748) / w + 'px';
    place(
      pick,
      D(439.5, 390) - 55 * hide,
      D(448, 401.5) + 24 * hide,
      28 * panelDepth,
      panelDepth,
      D(-4.5, -11) * (1 - hide),
      (w / 748) * (1 - 0.12 * hide),
    );
    // Clear the foreground type before revealing the document behind it.
    show(grid, 1 - cue(90, 400, 740, 1050));
    show(label, 1 - cue(85, 380, 705, 1000));
    show(pickHeader, 1 - cue(130, 440, 660, 905));
    show(pick, 1 - cue(395, 625, 430, 660));
    const tilt = ease(0.025, 1, d),
      pulse = Math.sin(Math.PI * ease(0.03, 0.53, d));
    place(
      action,
      mix(462.8, 438, tilt) - 55 * hide,
      mix(738.5, 704.5, tilt) + 34 * hide,
      163 * tilt * (1 - hide),
      tilt * (1 - hide),
      mix(-4.5, -11, tilt) * (1 - hide),
      mix(707 / 748, 0.88, tilt) * (1 - 0.02 * pulse - 0.09 * hide),
    );
    action.style.boxShadow =
      '0 ' + (4 + 19 * tilt) + 'px ' + (9 + 30 * tilt) + 'px rgba(25,63,154,' + (0.13 + 0.1 * tilt) + ')';
    show(action, 1 - cue(0, 310, 880, RETURN_MS));
    place(draft, L(505, 416), L(443, 450), -165 * fall, fall, -11 * fall, L(744 / 648, 1), L(638 / 712, 1));
    show(draft, Math.max(ease(0.007, 0.51, d), cue(100, 620, 680, 1060)));
    draft.style.borderRadius = '22px ' + 22 * (1 - settle) + 'px ' + 22 * (1 - settle) + 'px 22px';
    show(long, 0.67 * fadeOld);
    show(title, 0.6 + 0.4 * settle);
    paras.forEach((p, i) => reveal(p, cue(465 + i * 110, 840 + i * 110, 475, 755), 9));
    for (let i = 0; i < 3; i++) {
      const a = ease(0.015 * i, 0.87 + i * 0.065, d);
      const exit = cue(105 * i, 445 + 105 * i, 550 + 90 * i, 970 + 90 * i),
        angle = a * (1 - exit);
      const x = mix(1095, left[i], a),
        y = mix(211 + i * 237, top[i], a);
      const zoom = mix(1, scale[i], a) + (i === 2 ? 0.045 * a : 0);
      place(
        results[i],
        x + 65 * exit,
        y + exit * (660 - y) * 0.37,
        lift[i] * angle,
        angle,
        -11 * angle,
        zoom * (1 - 0.16 * exit),
      );
      show(results[i], 1 - exit);
      if (i === 2)
        results[i].style.boxShadow =
          'inset 0 0 0 ' +
          2.6 * angle +
          'px #6095ff,0 15px 39px rgba(50,23,135,' +
          (0.16 + 0.15 * angle) +
          ')';
    }
    const panel = cue(660, 1110, 390, 640),
      showHeader = cue(840, 1270, 450, 645, glide);
    const open = cue(1200, 1830, 110, 535);
    place(editor, 1044 + 53 * (1 - panel), 450, 0, 0, 0, 1);
    show(editor, panel);
    editContent.style.opacity = 0.83 - 0.31 * open;
    const size = mix(618 / 705, 1, open),
      height = 75 + 336 * open;
    const leftEdge = mix(736, 687, open),
      topEdge = 806 + 13 * open - size * height;
    drawer.style.transform = pos(leftEdge, topEdge + 12 * (1 - showHeader)) + ' scale(' + size + ')';
    drawer.style.height = height + 'px';
    show(drawer, showHeader);
    arrowhead.style.transform = 'rotate(' + 180 * (1 - cue(1200, 1610, 125, 465)) + 'deg)';
    rows.forEach((row, i) => {
      const start = 1505 + i * 170;
      reveal(row, cue(start, start + 410, 35 * i, 225 + 35 * i, glide));
      reveal(scores[i], cue(start + 115, start + 515, 20 * i, 195 + 20 * i), 6);
    });
    const move = cue(720, 1190, 0, 750),
      press = returning == null ? Math.sin(Math.PI * ease(1100, 1330, time)) : 0;
    const cx = mix(1098, leftEdge + 650 * size, move) + 48 * Math.sin(Math.PI * move);
    const cy = mix(600, topEdge + 49 * size, move) - 19 * Math.sin(Math.PI * move);
    cursor.style.transform = pos(cx, cy) + ' scale(' + (0.742 - 0.105 * press) + ')';
    show(cursor, cue(735, 1020, 0, 180));
  };
}
