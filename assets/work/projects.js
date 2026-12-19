import { makeDetector, makeIllustration, makeReview, makeHealth } from './painters.js';

// Stack bounds are [center X, center Y, width, height, rotation] in the resting artwork.
// The three slots pair the main document, supporting evidence and results across projects.
// Publish by setting the repository-relative href and switching published to true.
export const projects = [
  {
    id: 'ai-detector',
    stack: {
      workspace: { name: 'Editor', layers: ['[data-f="1048"]'], bounds: [562.5, 303.5, 1125, 607, 0], opacity: .24 },
      parts: [
        { name: 'Document', layers: ['.sheet'], bounds: [527, 650.83, 838, 1086, -3.7], cropHeight: 690 },
        { name: 'Estimate', layers: ['[data-f="970"]'], bounds: [1083.86, 197.38, 519.726, 260.756, 0] },
        { name: 'Breakdown', layers: ['[data-f="978"]'], bounds: [1083.86, 590.75, 519.726, 486.685, 0] },
      ],
    },
    title: 'AI Detector',
    category: 'AI Products · Growth Design',
    description: 'Redesigned how researchers detect and review AI-written content, bringing detection into the editor and improving the journey from discovery to conversion.',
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
        { name: 'Poster', layers: ['.plane:has(> [data-plate="1044"])'], bounds: [488.408, 469.344, 824, 788.686, -4.3] },
        { name: 'References', layers: ['[data-i="1076"]'], bounds: [1140.5, 284.198, 485, 254.396, 0] },
        { name: 'Prompt', layers: ['[data-i="1085"]'], bounds: [1140.5, 556.69, 485, 207.379, 0], shift: -62 },
      ],
    },
    title: 'AI Illustrate',
    category: 'Generative AI · Creative Tools',
    description: 'Designed a scientific visual creation experience that helps researchers turn ideas into illustrations, refine individual elements and create presentation-ready visuals.',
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
    description: 'Designed a preventive healthcare platform for India that helps people understand their lab results, track everyday habits and follow a personalised care plan.',
    tags: ['Healthcare', 'Mobile App', 'Data Visualisation'],
    preview: 'Explore glucose after breakfast and the meal response score',
    artwork: () => import('./cyborg.js'),
    duration: 3080,
    stack: {
      workspace: { name: 'Cyborg home', layers: ['.cy-workspace'], bounds: [720, 450, 1440, 900, 0], opacity: .26 },
      parts: [
        { name: 'Timeline', layers: ['.cy-dashboard'], bounds: [398, 450, 635, 706.197, -4], expandedWidth: 608 },
        { name: 'Age & biomarkers', layers: ['.cy-age', '.cy-bio'], bounds: [1063, 312.74, 607, 438.48, 0], shift: 34 },
        { name: 'Glucose', layers: ['.cy-glucose'], bounds: [1063, 683, 607, 244.79, 0], shift: 5 },
      ],
    },
    href: null,
    published: false,
  },
  {
    id: 'evidence-review',
    stack: {
      workspace: { name: 'Review', layers: ['.enlarged'], bounds: [602, 361, 1204, 722, 0], opacity: .45 },
      parts: [
        { name: 'Evidence Review', layers: ['.paper', '.passage'], bounds: [479.5, 447, 795, 727 * 795 / 832, -4.5] },
        { name: 'Verified source', layers: ['.positive', '.reference'], bounds: [1121, 302, 516, 338, 0], shift: 36 },
        { name: 'Unverified claim', layers: ['.negative'], bounds: [1121, 626, 516, 252, 0], shift: -32 },
      ],
    },
    title: 'Evidence Review',
    category: 'Research Tools · Complex Workflows',
    description: 'Simplified how researchers verify claims against their sources, making it easier to identify supported statements, missing evidence and gaps in their research.',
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
      workspace: { name: 'Document', layers: ['.hc-draft', '.hc-edit'], bounds: [634, 356, 1268, 712, 0], opacity: .38 },
      parts: [
        { name: 'Health Checks', layers: ['.hc-pick', '.hc-run'], bounds: [439.5, 448, 707, 715.5, -4.5] },
        { name: 'Plagiarism', layers: ['.hc-result'], bounds: [1095, 211, 562, 202, 0] },
        { name: 'Grammar & AI', layers: ['.hc-result + .hc-result', '.hc-result + .hc-result + .hc-result'], bounds: [1095, 566.5, 562, 439, 0], shift: -45 },
      ],
    },
    title: 'Health Checks',
    navTitle: 'Document Health Checks',
    category: 'Product Strategy · Growth Design',
    description: 'Turned a quick experiment into a unified document review experience, helping researchers discover relevant checks and creating Paperpal’s highest-converting feature.',
    tags: ['Product Strategy', 'Growth Design', 'Product Discovery'],
    preview: 'Open the Document Health Check drawer beside the draft to see all check statuses',
    artwork: () => import('./health-checks.js'),
    painter: makeHealth,
    duration: 2530,
    href: null,
    published: false,
  },
];
