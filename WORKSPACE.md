# Canvas workspace

The homepage uses one canvas selection controller. It tracks the active toolbar tool, selected layer, hovered layer, and source of each interaction. The starter title selection is authored. A visitor selection advances the selection revision, including a repeat click on the same layer, so the Design panel can distinguish a deliberate selection from geometry updates. Hover updates the outline and corresponding Layers row without changing selection.

## Register a layer

- Add a canvas element with a unique `data-canvas-layer` value and a human-readable `data-layer-label`. Use `data-layer-parent="home"` for a top-level object or the identifier of an existing parent for a nested object.
- Set `data-layer-type="text"` and mark its actual typographic element with `data-layer-text` when the object has inspectable text. The registry retains the actual element and derives style properties when inspected.
- Use the `canvas-layer` class. The controller supplies the outline, eight handles, dimensions, and keyboard selection control. Explicit layer labels such as Product Designer use `canvas-layer__label`.
- Match `--frame-top`, `--frame-right`, `--frame-bottom`, and `--frame-left` to the actual visual frame when an object's ink and DOM box differ. The controller measures the resulting overlay once for ruler ranges, dimensions, and Design geometry. Positions are relative to the existing canvas origin.
- Register destinations in `assets/site-config.js`. Its Home entry identifies the existing workspace, and its navigation pages supply the compact menu and expanded Pages list. Future assets can be entered as labelled items in an optional `assets` list.

## Cursor

Select uses an original 24px SVG with a near-black fill, thin white outline, and native hotspot at the tip (2, 2). CSS applies it only to the Select canvas on fine-pointer devices. Other tools keep their own cursors, and inspector text and floating controls retain native interaction. The Mouse Cursor stamp is independent artwork.

A future contextual message can use optional metadata on a registered layer and subscribe to the existing hover state. Keep the message independent of the native SVG cursor. The pink contextual bubble from the reference is reserved for that future iteration.
