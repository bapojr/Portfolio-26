export function createCanvas(workspace) {
  const element = workspace.querySelector('.canvas');
  const origin = element.querySelector('.canvas-origin');
  const device = element.querySelector('[data-frame-device]');
  const size = element.querySelector('[data-frame-size]');

  function updateMetadata() {
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    device.textContent = width <= 600 ? 'Mobile' : 'Desktop';
    size.textContent = `${width} × ${height}`;
  }

  return { element, origin, updateMetadata };
}
