// Horizontal anchors are fractions of the usable canvas. Angles are in radians.
export const tools = [
  { id: 'figjam', size: 94, x: 0.13, angle: -0.18, delay: 495 },
  { id: 'figma', size: 116, x: 0.17, angle: 0.19, delay: 0 },
  { id: 'asterisk', size: 68, x: 0.305, angle: 0.32, delay: 160, decoration: true },
  { id: 'chatgpt', size: 102, x: 0.454, angle: -0.24, delay: 80 },
  { id: 'pointer', size: 72, x: 0.578, angle: -0.3, delay: 490, decoration: true },
  { id: 'codex', size: 106, x: 0.765, angle: -0.27, delay: 105 },
  { id: 'github', size: 96, x: 0.838, angle: 0.22, delay: 395 },
];

export function layout(field, blocks) {
  const width = field.clientWidth;
  const height = field.clientHeight;
  const compact = width < 585;
  const scale = compact ? Math.min(0.8, width / 610) : Math.min(1, width / 970);
  const shown = blocks.filter(({ tool, node }) => {
    node.hidden = compact && tool.decoration;
    return !node.hidden;
  });
  for (const [index, block] of shown.entries()) {
    block.size = Math.round(block.tool.size * scale);
    block.anchor = ((index + 0.5) * width) / shown.length;
    block.node.style.width = block.size + 'px';
  }
  return { width, height, shown, compact };
}

export function place(block, x, y, angle) {
  const half = block.size / 2;
  block.node.style.transform = `translate3d(${x - half}px, ${y - half}px, 0) rotate(${angle}rad)`;
}
