// Layers use [asset, x, y, width, height, optional class] on a 960 × 600 artboard.
// Omit action for a preview, or supply a local href, external href or experience.
export const projects = [
  {
    id: 'health',
    name: 'Y Health',
    description: 'Digital healthcare',
    layers: [
      ['disc', 232, 52, 496, 496],
      ['pen', 287, 19, 398, 581],
      ['mark', 40, 38, 55, 55],
      ['projection', 175, 103, 219, 390, 'phone'],
      ['plan', 556, 107, 235, 380, 'phone'],
      ['rx', 353, 47, 254, 506, 'phone'],
    ],
  },
  {
    id: 'illustrate',
    name: 'Illustrate Canvas',
    description: 'Scientific illustration editor',
    layers: [
      ['under', 222, 12, 510, 588],
      ['poster', 229, 18, 501, 582],
      ['swatch', 80, 238, 166, 275],
      ['ruler', 555, 360, 354, 191],
      ['pointer', 581, 242, 115, 115],
    ],
    action: { label: 'Try prototype', href: 'https://bapojr.github.io/AI-Visualize/', external: true },
  },
  {
    id: 'agent',
    name: 'Agents',
    description: 'AI research assistant',
    layers: [
      ['study1', 94, 48, 496, 552],
      ['study2', 380, 34, 502, 555],
      ['study3', 274, 52, 419, 496],
      ['cite1', 95, 328, 179, 157],
      ['cite2', 623, 98, 201, 178],
    ],
    action: { label: 'Try prototype', href: 'https://bapojr.github.io/Agents/', external: true },
  },
  {
    id: 'folio',
    name: 'Portfolio 26’',
    description: 'Personal website',
    layers: [
      ['type', 176, 95, 570, 409],
      ['birdie', 433, 26, 84, 80],
      ['island', 467, 478, 109, 101],
      ['pad', 745, 130, 154, 129],
      ['pizza', 51, 333, 124, 139],
      ['ball', 34, 88, 124, 113],
      ['cursor', 566, 262, 220, 220],
      ['tag', 691, 455, 195, 91],
    ],
    action: { label: 'Play with stamps', experience: 'stamps' },
  },
];
