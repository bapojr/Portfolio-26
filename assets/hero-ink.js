// Group the rendered text by line so each line keeps its actual DOM alignment.
function lineRanges(text) {
  const range = document.createRange();
  const lines = [];
  for (const word of text.data.matchAll(/\S+/g)) {
    const start = word.index;
    const end = start + word[0].length;
    range.setStart(text, start);
    range.setEnd(text, end);
    const rect = range.getBoundingClientRect();
    const line = lines.at(-1);
    if (line && Math.abs(rect.top - line.top) < .5) line.end = end;
    else lines.push({ start, end, top: rect.top });
  }
  return lines.map(({ start, end }) => {
    range.setStart(text, start);
    range.setEnd(text, end);
    return { text: text.data.slice(start, end), rect: range.getBoundingClientRect() };
  });
}

export function measureInk(element, baseline, context) {
  const style = getComputedStyle(element);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const supportsTracking = 'letterSpacing' in context;
  if (supportsTracking) context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
  const lines = lineRanges(element.firstChild);
  const lastTop = lines.at(-1).rect.top;
  const lastBaseline = baseline.getBoundingClientRect().top;
  const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };

  for (const { text, rect } of lines) {
    const ink = context.measureText(text);
    const y = lastBaseline + rect.top - lastTop;
    // Range width captures layout spacing, including engines without Canvas letter-spacing support.
    const tracking = supportsTracking ? 0 : rect.width - ink.width;
    bounds.left = Math.min(bounds.left, rect.left - ink.actualBoundingBoxLeft);
    bounds.right = Math.max(bounds.right, rect.left + ink.actualBoundingBoxRight + tracking);
    bounds.top = Math.min(bounds.top, y - ink.actualBoundingBoxAscent);
    bounds.bottom = Math.max(bounds.bottom, y + ink.actualBoundingBoxDescent);
  }
  return bounds;
}

export function frameInk(layer, ink, padding) {
  const rect = layer.getBoundingClientRect();
  layer.style.setProperty('--frame-left', ink.left - rect.left - padding + 'px');
  layer.style.setProperty('--frame-top', ink.top - rect.top - padding + 'px');
  layer.style.setProperty('--frame-right', rect.right - ink.right - padding + 'px');
  layer.style.setProperty('--frame-bottom', rect.bottom - ink.bottom - padding + 'px');
}
