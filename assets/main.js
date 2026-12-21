import { watchHeading } from './heading-accents.js';
import { connectHero } from './hero-interactions.js';
import { createAbout } from './about/about.js';
import { createPlayground } from './playground/playground.js';
import { createWork } from './work/work.js';
import { createMarquee } from './marquee.js';
import { createCanvas } from './canvas.js';
import { createNavigation } from './navigation.js';
import { createRulers } from './rulers.js';
import { navigation } from './site-config.js';
import { createToolbar } from './toolbar.js';
import { createCanvasSelection } from './canvas-selection.js';
import { createHero } from './hero.js';
import { createWorkspacePanels } from './workspace-panels.js';

const workspace = document.querySelector('.workspace');
const canvas = createCanvas(workspace);
const rulers = createRulers(
  canvas.element,
  canvas.origin,
  workspace.querySelector('[data-ruler="x"]'),
  workspace.querySelector('[data-ruler="y"]'),
);

const board = createNavigation(workspace.querySelector('[data-navigation]'), navigation);
const selection = createCanvasSelection(canvas, rulers);
const hero = createHero(canvas.element, selection.refresh);
const toolbar = createToolbar(workspace.querySelector('[data-toolbar]'), canvas.element, selection);
createWorkspacePanels(workspace, canvas, navigation, board, selection);

function updateLayout() {
  canvas.updateMetadata();
  hero.layout();
  fitLayers();
  rulers.refresh();
  selection.refresh();
}

hero.layout();
const fitLayers = connectHero(workspace, selection, toolbar);
const layout = new ResizeObserver(updateLayout);
layout.observe(canvas.element);
window.addEventListener('resize', canvas.updateMetadata);

createMarquee(document.querySelector('.marquee'));
createWork(document.querySelector('#selected-work'));
createPlayground(document.querySelector('#playground'));
createAbout(document.querySelector('#about'), toolbar.select);
document.querySelectorAll('.work-intro h3, #pg-title, #about-title').forEach(heading => watchHeading(heading));
