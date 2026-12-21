# Canvas workspace

The homepage uses one canvas selection controller. It tracks the active toolbar tool, selected layer, hovered layer, and source of each interaction. The opening temporarily selects the title after typing it. A manual selection cancels automatic dismissal. A visitor selection advances the selection revision, including a repeat click on the same layer, so the Design panel can distinguish a deliberate selection from geometry updates. Hover updates the outline and corresponding Layers row without changing selection.

## Register a layer

- Add a canvas element with a unique `data-canvas-layer` value and a human-readable `data-layer-label`. Use `data-layer-parent="home"` for a top-level object or the identifier of an existing parent for a nested object.
- Set `data-layer-type="text"` and mark its actual typographic element with `data-layer-text` when the object has inspectable text. The registry retains the actual element and derives style properties when inspected.
- Use the `canvas-layer` class. The controller supplies the outline, eight handles, dimensions, and keyboard selection control. Product Designer is an independent text layer.
- Match `--frame-top`, `--frame-right`, `--frame-bottom`, and `--frame-left` to the actual visual frame when an object's ink and DOM box differ. The controller measures the resulting overlay once for ruler ranges, dimensions, and Design geometry. Positions are relative to the existing canvas origin.
- Register destinations in `assets/site-config.js`. Its Home entry identifies the existing workspace, and its navigation pages supply the compact menu and expanded Pages list. Future assets can be entered as labelled items in an optional `assets` list.

## Hero interactions

- `assets/hero.js` measures a hidden copy of the original typography after font and size changes. Each visible layer has an independent temporary translation relative to that layout.
- `assets/hero-interactions.js` manages pointer capture, keyboard nudging and plain text editing. Double-click or double-tap a text layer, or press Enter on its selection control. On touch, tap to select first, then drag. The designation moves with the name and remains independently editable. Escape cancels an edit.
- `assets/hero-motion.js` coordinates the once-per-document opening and a single ordered queue for changed layers. Fresh loads and reloads start the entrance. Direct section links and restored scroll positions retain their destination. Reduced motion skips the choreography. `assets/collaborators.js` positions visitor and designer labels within the viewport. Specialized tools retain their own cursors.
- The 10 reaction pools in `assets/hero-comments.js` rotate independently. Only rotation indices are saved in session storage. Visitor edits and artwork stay in memory.
- To replace `assets/hero-portrait.svg`, add a transparent portrait such as `assets/hero-portrait.webp` and update the portrait image source and alt text in `index.html`. The instant print supplies the white edge and caption. Crop the image to roughly 1.3:1. Changing the filename enables all ten opening comments. The existing frame applies rotation and shadow.
- Stamps and finished strokes register with the selection controller and share the hero toolbar's local undo history. Clear artwork is undoable. Reset canvas restores the original layers, clears marks and history, and selects the pointer tool. About uses independent drawing state.

## Browser checks

Run `node tests/hero.cjs http://127.0.0.1:8397/Portfolio-26/` against the served repository. The test environment needs Playwright with Chromium and the sharp package. Use `BROWSER=webkit` for Playwright WebKit. Neither library ships with the portfolio.
