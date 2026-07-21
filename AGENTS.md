# AI Agent Guidance for Palmilha Soft

## Project overview
- Static landing page built with plain HTML, CSS, and JavaScript.
- No build step, no package manager, no framework.
- Open `index.html` directly in a browser or deploy the folder as a static site.
- The repository includes local assets only: `assets/css/style.css`, `assets/js/app.js`, `assets/js/palmilha3d.js`, `assets/js/vendor/three.min.js`, `assets/img/`, and `assets/video/`.

## Key files
- `index.html` — page structure, sections, and interactive markup.
- `assets/css/style.css` — responsive layout, cursor states, hover effects, and animation styling.
- `assets/js/app.js` — gallery, lightbox, buybox, kit selection, tracking parameters, video review carousels, and general page interactivity.
- `assets/js/palmilha3d.js` — custom Three.js code that generates and renders the 3D insole model and manages drag/touch rotation controls.
- `assets/js/vendor/three.min.js` — local Three.js runtime.
- `LEIA-ME.md` — developer notes, Yampi checkout integration details, 3D model explanation, and content editing guidance.

## Cursor and interaction conventions
- The page relies heavily on pointer interactions:
  - Hover-to-zoom and click-to-fullscreen in the gallery.
  - Drag-to-rotate behavior in the 3D viewer at `assets/js/palmilha3d.js`.
  - Cursor styles like `cursor:grab`, `cursor:grabbing`, and pointer feedback are intentional and should be preserved when editing interactive controls.
- `assets/js/palmilha3d.js` handles both mouse and touch events, including `mousedown`, `mousemove`, `mouseup`, `touchstart`, `touchmove`, and `touchend`.
- When changing the 3D viewer or gallery markup, keep the existing event listeners and CSS cursor semantics intact unless the change intentionally replaces the interaction model.
- The gallery zoom effect uses cursor position to update `transform-origin`; preserve this behavior when modifying that code.

## Important conventions
- Do not introduce new build tooling or dependencies unless the user explicitly asks for a migration.
- Preserve the Yampi checkout integration in `assets/js/app.js`: the `YAMPI` object, `KITS` array, dynamic `checkoutURL()` builder, and tracking parameter forwarding.
- Maintain local asset paths and the static deployment model.
- Prefer small, targeted enhancements over large rewrites unless the user requests a redesign.

## Notes for agents
- If a change affects the 3D model, inspect both `assets/js/palmilha3d.js` and the corresponding markup in `index.html` for `#p3d`, `#p3dCanvas`, `data-view` buttons, and `p3d__tools` elements.
- If the task touches the gallery, review `GALLERY` and `galleryZoom()` in `assets/js/app.js` and preserve the lightbox flow.
- Use `LEIA-ME.md` as a reference for checkout tokens, kit prices, tracking behavior, and video/image replacement guidance.

## When to ask for clarification
- If the user wants new features that require package management or bundling.
- If they request content updates that might alter the Yampi checkout or campaign tracking.
- If they want to modify the 3D section, confirm whether the goal is purely visual or also functional.
