import { makeDetector, makeIllustration, makeReview, makeHealth } from './painters.js';

// Full-artboard sheets, back to front. Keep original asset offsets on each.
// The background, layout grid and dimension guides are shared.
// Publish by setting the repository-relative href and switching published to true.
export const projects = [
  {
    id: 'ai-detector',
    stack: {
      parts: [
        { name: 'Manuscript', layers: ['.cover-1358'] },
        { name: 'AI report', layers: ['.cover-1410', '.cover-1419'] },
        { name: 'Lens', layers: ['.cover-1381'] },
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
      parts: [
        { name: 'Poster', layers: ['.cover-1422'] },
        { name: 'Controls', layers: ['.cover-1440', '.cover-1449'] },
        { name: 'Cutaway', layers: ['.cover-1432', '.cover-1433', '.cover-1438'] },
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
      parts: [
        { name: 'Dashboard', layers: ['.cy-dashboard'] },
        { name: 'Lab cards', layers: ['.cy-bio', '.cy-glucose'] },
        { name: 'Bio age', layers: ['.cy-age'] },
      ],
    },
    href: null,
    published: false,
  },
  {
    id: 'evidence-review',
    stack: {
      connector: {
        layers: ['.cover-1505', '.cover-1506', '.cover-1507'],
        start: { plane: 0, x: 505 },
        end: { plane: 2, x: 810 },
      },
      parts: [
        { name: 'Claim', layers: ['.cover-1475'] },
        { name: 'Verdict', layers: ['.cover-1508'] },
        { name: 'Source', layers: ['.cover-1493'] },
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
      parts: [
        { name: 'Folder', layers: ['.cover-1530'] },
        // The exported drawer has a natural seam at y = 380.
        { name: 'Checks', layers: ['.cover-1552'], slice: 'inset(380px 0 0)' },
        { name: 'Report', layers: ['.cover-1552'], slice: 'inset(0 0 520px)' },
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
