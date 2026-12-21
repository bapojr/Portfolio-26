import { makeDetector, makeIllustration, makeReview, makeHealth } from './painters.js';

// Stack bounds are [center X, center Y, width, height, rotation] in the resting artwork.
// Depth is measured along the lift in artboard units, turn in degrees.
// A relief inherits its parent's reveal and lifts its own local rectangle.
// The three slots pair the main document, supporting evidence and results across projects.
// Publish by setting the repository-relative href and switching published to true.
export const projects = [
  {
    id: 'ai-detector',
    stack: {
      workspace: { name: 'Editor', layers: ['[data-f="1048"]'], bounds: [562.5, 303.5, 1125, 607, 0], opacity: 0.24 },
      parts: [
        {
          name: 'Marked manuscript',
          depth: 87,
          turn: -2,
          layers: ['.cover-1358'],
          relief: { name: 'Lens', layers: ['.cover-1381'], rect: [307, 362, 438, 436], depth: 94, turn: 4 },
          bounds: [474, 486, 845, 826, 0],
          expandedWidth: 694,
        },
        { name: 'Document estimate', depth: 168, turn: 3, layers: ['.cover-1410'], bounds: [1080, 345, 562, 420, 0], shift: 60 },
        { name: 'Highlight verdict', depth: 220, turn: -3, layers: ['.cover-1419'], bounds: [1080, 635, 562, 110, 0], shift: 3 },
      ],
    },
    title: 'AI Detector',
    category: 'AI Products · Growth Design',
    description:
      'Redesigned how researchers detect and review AI-written content, bringing detection into the editor and improving the journey from discovery to conversion.',
    tags: ['AI Detection', 'Growth Design', 'Experimentation'],
    preview: 'Inspect a highlighted passage and its matching AI writing result',
    artwork: () => import('./ai-detector.js'),
    painter: makeDetector,
    duration: 2380,
    href: null,
    published: false,
  },
  {
    id: 'ai-illustrate',
    stack: {
      workspace: { name: 'Canvas', layers: ['[data-i="1126"]'], bounds: [496.5, 310, 993, 620, 0] },
      parts: [
        {
          name: 'Scientific plate',
          depth: 86,
          turn: 1,
          layers: ['.cover-1422'],
          relief: { name: 'Cutaway', layers: ['.cover-1432', '.cover-1433', '.cover-1438'], rect: [232, 269, 470, 493], depth: 85, turn: -4 },
          bounds: [448, 453, 714, 782, 0],
          expandedWidth: 624,
        },
        { name: 'Selected references', depth: 145, turn: -3, layers: ['.cover-1440'], bounds: [1080, 276, 492, 258, 0] },
        { name: 'Prompt and style', depth: 208, turn: 4, layers: ['.cover-1449'], bounds: [1056, 605, 616, 264, 0], shift: -39 },
      ],
    },
    title: 'AI Illustrate',
    category: 'Generative AI · Creative Tools',
    description:
      'Designed a scientific visual creation experience that helps researchers turn ideas into illustrations, refine individual elements and create presentation-ready visuals.',
    tags: ['Generative AI', 'Creative Tools', 'Zero to One'],
    chapters: ['Fast to Value', 'The Growth Layer', 'Canvas'],
    preview: 'Edit a region of a scientific poster to show the exterior of the heart',
    artwork: () => import('./ai-illustrate.js'),
    painter: makeIllustration,
    duration: 2580,
    href: null,
    published: false,
  },
  {
    id: 'cyborg',
    title: 'Cyborg',
    category: 'Healthcare · Preventive Health',
    description:
      'Designed a preventive healthcare platform for India that helps people understand their lab results, track everyday habits and follow a personalised care plan.',
    tags: ['Healthcare', 'Mobile App', 'Data Visualisation'],
    preview: 'Explore glucose after breakfast and the meal response score',
    artwork: () => import('./cyborg.js'),
    duration: 3080,
    stack: {
      workspace: { name: 'Cyborg home', layers: ['.cy-workspace'], bounds: [720, 450, 1440, 900, 0], opacity: 0.26 },
      parts: [
        { name: 'Timeline', depth: 103, turn: -3, layers: ['.cy-dashboard'], bounds: [398, 450, 635, 706.197, -4], expandedWidth: 608 },
        {
          name: 'Age & biomarkers',
          depth: 148,
          turn: 2,
          layers: ['.cy-age'],
          relief: { layers: ['.cy-bio'], rect: [759.5, 308.05, 607, 223.89], depth: 32, turn: 3 },
          bounds: [1063, 312.74, 607, 438.48, 0],
          shift: 34,
        },
        { name: 'Glucose', depth: 207, turn: -2, layers: ['.cy-glucose'], bounds: [1063, 683, 607, 244.79, 0], shift: 5 },
      ],
    },
    href: null,
    published: false,
  },
  {
    id: 'evidence-review',
    stack: {
      connector: { layers: ['.cover-1505', '.cover-1506', '.cover-1507'], start: [505, 616], end: [810, 425] },
      workspace: { name: 'Review', layers: ['.enlarged'], bounds: [602, 361, 1204, 722, 0], opacity: 0.45 },
      parts: [
        { name: 'Highlighted claim', depth: 82, turn: -3, layers: ['.cover-1475'], bounds: [442, 470, 748, 738, 0], expandedWidth: 696 },
        { name: 'Source excerpt', depth: 151, turn: 3, layers: ['.cover-1493'], bounds: [1064, 366, 558, 594, 0], shift: 136 },
        { name: 'Verification', depth: 216, turn: -2, layers: ['.cover-1508'], bounds: [1039, 680, 646, 266, 0], shift: 116 },
      ],
    },
    title: 'Evidence Review',
    category: 'Research Tools · Complex Workflows',
    description:
      'Simplified how researchers verify claims against their sources, making it easier to identify supported statements, missing evidence and gaps in their research.',
    tags: ['Evidence Review', 'Workflow Design', 'Information Design'],
    preview: 'Trace a verified claim to its source excerpt alongside an unsupported claim',
    artwork: () => import('./evidence-review.js'),
    painter: makeReview,
    duration: 2540,
    href: null,
    published: false,
  },
  {
    id: 'health-checks',
    stack: {
      workspace: { name: 'Document', layers: ['.hc-draft', '.hc-edit'], bounds: [634, 356, 1268, 712, 0], opacity: 0.38 },
      parts: [
        { name: 'Tabbed folder', depth: 86, turn: -3, layers: ['.cover-1530'], bounds: [500, 450, 842, 719, 0] },
        {
          name: 'Document Health Check',
          depth: 190,
          turn: 0,
          layers: ['.cover-1552'],
          bounds: [958, 301, 792, 158, 0],
          expandedWidth: 552,
          shift: 105,
          slice: 'top',
        },
        {
          name: 'Check results',
          depth: 190,
          turn: 0,
          layers: ['.cover-1552'],
          bounds: [958, 532, 792, 304, 0],
          expandedWidth: 552,
          shift: -211,
          slice: 'bottom',
        },
      ],
    },
    title: 'Health Checks',
    navTitle: 'Document Health Checks',
    category: 'Product Strategy · Growth Design',
    description:
      'Turned a quick experiment into a unified document review experience, helping researchers discover relevant checks and creating Paperpal’s highest-converting feature.',
    tags: ['Product Strategy', 'Growth Design', 'Product Discovery'],
    preview: 'Open the Document Health Check drawer beside the draft to see all check statuses',
    artwork: () => import('./health-checks.js'),
    painter: makeHealth,
    duration: 2530,
    href: null,
    published: false,
  },
];
