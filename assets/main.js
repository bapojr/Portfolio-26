import { createCanvas } from './canvas.js';
import { createNavigation } from './navigation.js';
import { createRulers } from './rulers.js';
import { navigation } from './site-config.js';
import { createToolbar } from './toolbar.js';

const workspace = document.querySelector('.workspace');
const canvas = createCanvas(workspace);
const rulers = createRulers(
  canvas.element,
  canvas.origin,
  workspace.querySelector('[data-ruler="x"]'),
  workspace.querySelector('[data-ruler="y"]'),
);

createNavigation(workspace.querySelector('[data-navigation]'), navigation);
createToolbar(workspace.querySelector('[data-toolbar]'), canvas.element);

function updateLayout() {
  canvas.updateMetadata();
  rulers.refresh();
}

const layout = new ResizeObserver(updateLayout);
layout.observe(canvas.element);
window.addEventListener('resize', canvas.updateMetadata);
