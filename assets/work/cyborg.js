import { cues, ease, RETURN_MS } from './painters.js';

const image = (name, file) => `<img class="cy-${name}" alt="" src="./assets/work/media/cyborg/${file}">`;
const portrait = image('portrait', 'portrait.webp');
const summary = `
  <div class="cy-summary">
    <svg width="170" height="90" viewBox="0 0 170 90" fill="none" stroke-width="21" stroke-linecap="round">
      <path d="M11 74a74 74 0 0 1 148 0" transform="translate(0 10)" stroke="#f4f4f4"/>
      <path d="M11 74a74 74 0 0 1 148 0" transform="translate(0 10)" stroke="#34c759" pathLength="100" stroke-dasharray="75 100"/>
    </svg>
    <b>105</b><strong>mg/dL</strong><span>Avg. Today</span>
    <div class="cy-day">${image('curve', 'day-chart.webp')}</div>
  </div>`;

// The full-size dashboard becomes the phone screen. Only the small, in-phone
// copy of the daily average remains when the larger card opens into a chart.
export default `<div class="world cy" aria-hidden="true">
  <div class="cy-workspace">${portrait}</div>
  <div class="cy-backdrop"></div>
  <div class="cy-dashboard">
    <div class="cy-display">
      <div class="cy-cover">
        ${portrait}
        <div class="cy-greeting">Good morning, Mark<span>Welcome to<br>Cyborg</span><b>MD</b></div>
      </div>
      <div class="cy-goals">
        <div class="cy-tabs"><b>Timeline</b><span>Deep Insights</span><span>Digital Twin</span></div>
        <div class="cy-today">Today’s goals<span>Your daily progress</span></div>
        <svg class="cy-rings" width="166" height="166" viewBox="0 0 166 166" fill="none" stroke-linecap="round">
          ${[ [77, 11.6, '#34c759', 48], [60, 12, '#ff608f', 100], [43.5, 12.3, '#fa7315', 73] ]
            .map(([radius, stroke, color, amount]) => `
            <circle cx="83" cy="83" r="${radius}" stroke="#e6e6e6" stroke-width="${stroke}"/>
            <circle cx="83" cy="83" r="${radius}" stroke="${color}" stroke-width="${stroke}" pathLength="100"
              transform="rotate(-90 83 83)" stroke-dasharray="${amount} 100"/>`).join('')}
        </svg>
      </div>
      <div class="cy-mini"><div class="cy-heading">Glucose</div>${summary}</div>
      <div class="cy-home"></div>
    </div>
    ${image('dock', 'navigation.webp')}
  </div>
  ${image('device', 'hand-and-device.webp')}
  <div class="cy-age">${image('texture', 'biological-age.webp')}</div>
  <div class="cy-bio">
    <div class="cy-heading">Biomarkers</div>
    <div class="cy-values">
      <div>75<span>Total</span></div><div>43<span>Optimal</span></div>
      <div>27<span>Normal</span></div><div>5<span>Out of range</span></div>
    </div>
    <div class="cy-distribution"><i></i><i></i><i></i></div>
  </div>
  <div class="cy-glucose">
    <div class="cy-panel">
      <div class="cy-heading">Glucose<span> after breakfast</span></div>
      ${summary}
      <div class="cy-detail">
        <span>8:00 am – 10:00 am</span>
        <div class="cy-plot">
          <div class="cy-axis"><span>200</span><span>150</span><span>110</span></div>
          <div class="cy-times"><span>8:00 am</span><span>9:00 am</span><span>10:00 am</span></div>
          ${image('trace', 'GlucoseCurve.svg')}
          <div class="cy-indicator"><div>9:13 am<b>98 mg/dL</b></div></div>
          ${image('meal', 'Breakfast.svg')}${image('drink', 'Drink.svg')}${image('walk', 'Walk.svg')}
        </div>
      </div>
    </div>
  </div>
  <div class="cy-score"><b>8</b><span>MEAL RESPONSE</span>Stable response</div>
</div>`;

const mix = (a, b, progress) => a + (b - a) * progress;
const place = (node, x, y, angle = 0, scale = 1) => {
  node.style.transform = `translate(${x}px,${y}px) rotate(${angle}deg) scale(${scale})`;
};

// Briefly pull the readings back before drawing them in order. Both ends
// of the pulse show the complete dataset, including on interrupted exits.
function pulse(time, start, duration) {
  return 1 - ease(start, start + 200, time) * (1 - ease(start + 200, start + duration, time));
}

export function painter(world) {
  const pick = (name) => world.querySelector('.cy-' + name);
  const board = pick('dashboard'), display = pick('display'), goals = pick('goals');
  const greeting = pick('greeting'), device = pick('device'), backdrop = pick('backdrop');
  const age = pick('age'), bio = pick('bio'), glucose = pick('glucose'), panel = pick('panel');
  const title = panel.querySelector('.cy-heading'), daily = panel.querySelector('.cy-summary');
  const gauge = daily.querySelector('path:last-child'), day = daily.querySelector('img');
  const detail = pick('detail'), trace = pick('trace'), indicator = pick('indicator'), score = pick('score');
  const markers = ['meal', 'drink', 'walk'].map(pick);
  const rings = [...pick('rings').querySelectorAll('[pathLength]')];
  const bars = [...pick('distribution').children];

  return (depth, time, returning) => {
    const cue = cues(time, returning);
    const activate = cue(0, 640, 620, RETURN_MS);
    const phone = cue(670, 1660, 305, RETURN_MS);
    const focus = cue(505, 1060, 580, 1110);
    const expand = cue(970, 1720, 355, 1010);
    const lift = activate * (1 - phone);
    const split = depth * (1 - activate);
    const scale = mix(1 + .024 * lift - .043 * split, 385.05 / 635, phone);
    const angle = -4 * (1 - phone) + 1.5 * lift - 10 * split;
    const boardHeight = mix(706.197, 833.52 * 635 / 385.05, phone);
    place(board, mix(398, 400.805, phone) - 12 * lift, mix(450, 491.81, phone), angle, scale);
    board.style.setProperty('--mobile-depth', split);
    display.style.transform = `translate(-50%, ${-boardHeight / 2}px)`;
    display.style.clipPath = `inset(0 0 ${1375 - boardHeight}px round ${44.26 + 40.4 * phone}px)`;
    greeting.style.transform = `translateY(${56.08 * phone}px)`;
    goals.style.setProperty('--inside', (231 * phone) + 'px');
    backdrop.style.opacity = cue(620, 1690, 335, 1130);
    device.style.opacity = cue(1230, 1700, 290, 620);
    place(device, 0, 20 * (1 - phone), 0, 1 + .04 * (1 - phone));

    rings.forEach((ring, i) => {
      const amount = [48, 100, 73][i] * (.18 + .82 * pulse(time, 45 + i * 70, 680));
      ring.setAttribute('stroke-dasharray', amount + ' 100');
    });
    bars.forEach((bar, i) => {
      bar.style.transform = `scaleX(${.08 + .92 * pulse(time, 170 + i * 76, 660)})`;
    });
    gauge.setAttribute('stroke-dasharray', (75 * pulse(time, 295, 735)) + ' 100');
    day.style.clipPath = `inset(0 ${100 * (1 - pulse(time, 405, 760))}% 0 0)`;

    const retireAge = cue(730, 1190, 690, 1070);
    const retireBio = cue(845, 1290, 615, 1000);
    age.style.opacity = 1 - retireAge;
    bio.style.opacity = 1 - retireBio;
    place(age, 759.5 + 42 * retireAge - 24 * split, 93.47 - 46 * retireAge + 79 * split - 9 * lift, -14 * split, 1 - .16 * split);
    place(bio, 759.5 + 58 * retireBio + 19 * split, 308.05 - 40 * retireBio + 58 * split - 6 * lift, -14 * split, 1 - .135 * split);

    // One continuous card surface and heading for both glucose views.
    const emphasis = focus * (1 - expand);
    place(glucose, mix(759.5, 667, expand) - 18 * emphasis + 3.4 * split,
      mix(560.605, 53, expand) - 20 * emphasis + 31.4 * split, -14 * split, 1 + .045 * emphasis - .074 * split);
    panel.style.clipPath = `inset(0 ${81 * (1 - expand)}px ${362.21 * (1 - expand)}px 0 round ${31.84 + 8.16 * expand}px)`;
    place(title, 3.17 * expand, 8.11 * expand, 0, 1 + .273 * expand);
    const suffix = cue(1200, 1660, 380, 660);
    title.firstElementChild.style.clipPath = `inset(0 ${100 * (1 - suffix)}% 0 0)`;
    daily.style.opacity = 1 - cue(1080, 1380, 650, 910);
    detail.style.opacity = cue(1360, 1740, 390, 650);
    const draw = cue(1480, 2540, 225, 556);
    trace.style.clipPath = `inset(0 ${100 * (1 - draw)}% 0 0)`;
    markers.forEach((marker, i) => {
      const appear = ease([.08, .32, .59][i], [.21, .49, .76][i], draw);
      marker.style.opacity = appear;
      marker.style.transform = `scale(${.8 + .2 * appear})`;
    });
    const cursor = cue(1790, 2570, 105, 410);
    indicator.style.opacity = cue(1790, 2070, 130, 350);
    indicator.style.transform = `translateX(${-310 * (1 - cursor)}px)`;
    indicator.firstElementChild.style.opacity = cue(2370, 2740, 60, 240);
    const response = cue(2550, 3080, 0, 340);
    score.style.opacity = response;
    score.style.transform = `translateY(${26 * (1 - response)}px)`;
  };
}
