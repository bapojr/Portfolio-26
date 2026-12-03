export function createCanvas(workspace) {
  const element = workspace.querySelector('.canvas');
  const origin = element.querySelector('.canvas-origin');
  const frame = element.querySelector('.canvas-frame');
  const device = element.querySelector('[data-frame-device]');
  const size = element.querySelector('[data-frame-size]');

  function updateMetadata() {
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    device.textContent = width <= 600 ? 'Mobile' : 'Desktop';
    size.textContent = `${width} × ${height}`;
  }

  function getFrameBounds() {
    const frameRect = frame.getBoundingClientRect();
    const zero = origin.getBoundingClientRect();
    return {
      x: frameRect.left - zero.left,
      y: frameRect.top - zero.top,
      width: frameRect.width,
      height: frameRect.height,
    };
  }

  return { element, origin, frame, updateMetadata, getFrameBounds };
}
