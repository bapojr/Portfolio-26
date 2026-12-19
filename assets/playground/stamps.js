import { imageURL, stampImage, stamps } from './artwork.js';

export function createStamps(dialog, paused, refresh) {
  const labels = ['Football', 'Pizza', 'Gaming controller', 'Island', 'Badminton shuttlecock'];
  const content = dialog.querySelector('.content');
  content.innerHTML = `
    <div class="sandbox" tabindex="0" role="button" aria-label="Place stamp">
      <div><h3>Sushrut Baporikar</h3><p>Pick a stamp and place it anywhere on the canvas.</p></div>
    </div>
    <div class="kit" role="group" aria-label="Stamps">
      ${stamps.map((key, i) => `<button aria-label="${labels[i]}">${stampImage(key)}</button>`).join('')}
      <button class="clear">Clear</button>
    </div>`;

  const field = content.querySelector('.sandbox');
  const options = content.querySelectorAll('.kit button:not(.clear)');
  let choice, opener;
  function select(index) {
    choice = stamps[index];
    options.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  }
  function clear() {
    field.querySelectorAll('img').forEach((image) => image.remove());
  }
  options.forEach((button, i) => button.addEventListener('click', () => select(i)));
  content.querySelector('.clear').addEventListener('click', clear);
  field.addEventListener('click', (event) => {
    const rect = field.getBoundingClientRect();
    const image = new Image();
    image.src = imageURL(choice);
    image.alt = '';
    const randomPosition = () => 15 + 70 * Math.random();
    image.style.left =
      (event.detail ? (100 * (event.clientX - rect.left)) / rect.width : randomPosition()) + '%';
    image.style.top =
      (event.detail ? (100 * (event.clientY - rect.top)) / rect.height : randomPosition()) + '%';
    image.style.setProperty('--angle', Math.random() * 42 - 21 + 'deg');
    field.append(image);
    if (!paused()) {
      image.animate([{ scale: '.66', opacity: 0.5 }, { scale: '1.12', opacity: 1 }, { scale: '1' }], {
        duration: 250,
      });
    }
  });
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      field.click();
    }
  });
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    clear();
    opener.focus({ preventScroll: true });
    refresh();
  });
  return (trigger) => {
    opener = trigger;
    select(0);
    dialog.showModal();
    content.scrollTop = 0;
    refresh();
  };
}
