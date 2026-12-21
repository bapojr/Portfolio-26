export const comments = {
  offscreen: [
    'Where were you taking that?',
    'A little too far, perhaps?',
    'Back in the frame.',
    'Let me bring that back.',
  ],
  moveName: [
    'I had that aligned.',
    'There goes the grid.',
    'Interesting composition.',
    'That took me 17 iterations.',
    'My alignment guides disagree.',
    'Bold design decision.',
    "Let's pretend that didn't happen.",
    'Was it really that bad?',
    'The whitespace was intentional.',
    'Okay, my turn.',
  ],
  editName: [
    'My parents might have notes.',
    "That's a rebrand.",
    'New identity unlocked.',
    'My LinkedIn says otherwise.',
    'Let me check my Aadhaar.',
    "I'll run that by HR.",
    'Quite a memorable name.',
    "The domain's already purchased.",
    'Identity crisis incoming.',
    "I'll stick with Sushrut.",
  ],
  moveDesignation: [
    'Moving up in the world?',
    "That's one way to get promoted.",
    'My role is shifting.',
    'A little too much flexibility.',
    "Let's keep the hierarchy intact.",
    'My title likes it here.',
    "That's quite a career move.",
    'New desk, same job.',
    "Relocation wasn't on the brief.",
    'Back to my designated spot.',
  ],
  editDesignation: [
    'Did I just get promoted?',
    'Updating my résumé already?',
    "That's a new career path.",
    'Let me check the job description.',
    'Do I get a raise?',
    'My manager might be surprised.',
    'Adding that to LinkedIn.',
    'Interesting career advice.',
    "I'll need a little training.",
    'Product Designer still sounds good.',
  ],
  moveIntroduction: [
    'Mind the spacing.',
    'That paragraph had a home.',
    'A little off-grid today.',
    'The baseline misses me.',
    "Now we're testing the layout.",
    "That's some generous padding.",
    'The grid is getting nervous.',
    'Something feels slightly off.',
    'Let me straighten that out.',
    'Back where we started.',
  ],
  editIntroduction: [
    'My copywriter just quit.',
    "That's one way to put it.",
    'Taking creative liberties, I see.',
    'Should we A/B test that?',
    "I'll add it to the next draft.",
    'A fresh take on my life.',
    'The original took me a while.',
    "That's certainly more direct.",
    'Let me proofread that.',
    'Version history to the rescue.',
  ],
  movePortrait: [
    'A little personal space, please.',
    "That's my good side.",
    "Careful, that's the original.",
    'I was comfortable there.',
    'Am I in the way?',
    'Free relocation?',
    "I didn't agree to this.",
    'At least keep me in frame.',
    'I preferred the previous layout.',
    'Let me find my spot again.',
  ],
  drawing: [
    'An artist in the making.',
    'Should we frame this?',
    'Quite the masterpiece.',
    'I see the vision.',
    'The canvas is yours.',
    'A little chaos never hurt.',
    'Adding this to the gallery.',
    'The creative brief has evolved.',
    "That's going on the fridge.",
    "Keep going, I'm curious.",
  ],
  stamps: [
    'Building quite a collection.',
    "There's always room for one more.",
    'Strong sticker game.',
    'A little decorative freedom.',
    "That's a very personal moodboard.",
    'My canvas has accessories now.',
    'Someone found the stamps.',
    'Quite the arrangement.',
    'Maximalism it is.',
    'The art direction is changing.',
  ],
  opening: [
    "Please don't flatten me.",
    'The only layer with opinions.',
    'Background removed. Personality intact.',
    "Yes, that's me.",
    'Currently in design mode.',
    'Still a work in progress.',
    'A designer in his natural habitat.',
    'This layer runs on curiosity.',
    'Carefully placed. Occasionally moved.',
    'Human included.',
  ],
};

// Indexes, never visitor input, are the only saved part of this interaction.
export function nextComment(category, placeholder = true) {
  const pool = comments[category];
  const skip = placeholder && category === 'opening' ? [3, 6, 9] : [];
  const key = 'portfolio:comments:' + category + ':' + skip.length;
  let state = rotations.get(key);
  if (!state) {
    try {
      state = JSON.parse(sessionStorage.getItem(key));
    } catch {}
    if (!Array.isArray(state?.bag)) state = { bag: [] };
    rotations.set(key, state);
  }
  if (!state.bag.length) {
    const bag = pool.map((_, i) => i).filter((i) => !skip.includes(i));
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (bag.at(-1) === state.last) [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]];
    state.bag = bag;
  }
  state.last = state.bag.pop();
  try {
    sessionStorage.setItem(key, JSON.stringify(state));
  } catch {}
  return pool[state.last];
}
const rotations = new Map();
