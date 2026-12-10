# Writing pad

A notes app that runs entirely in the browser: write notes, put photos in them (text wraps
around the photos like in Word), format text, pin and tag notes, undo/redo, back up and restore.
Notes and photos are stored in your browser (localStorage + IndexedDB) — nothing is uploaded.

## Project layout

```
index.html          page structure only (no styles or scripts inside)
css/
  base.css          colours, page layout, notes sidebar, top bar, title
  editor.css        the writing surface: text flow, headings, lists, checklists
  photos.css        photos, selection frame, dragging, full-screen viewer
  controls.css      buttons, "more" menu, bin footer, toast, formatting bar
  tags.css          tags, tag filter, pinned notes
  assistant.css     the "Ask Claude" panel
  photo-edit.css    captions, photo toolbar, crop editor
  responsive.css    phone layout
js/                 loaded in this order (they share one global scope)
  state.js          shared state, constants, references to page elements
  utils.js          small helpers
  storage.js        saving notes, photo storage (IndexedDB), shrinking photos
  model.js          note format; page <-> saved data
  photos.js         creating / sizing / wrapping / adding / removing photos
  render.js         drawing a note and the notes list
  notes.js          open, create, bin, save (debounced)
  history.js        undo / redo (text, photos and tags)
  tags.js           tags on notes, tag filter, pinning
  gestures.js       tap, press, pinch, resize handles on photos
  photo-move.js     dragging a photo to a new place
  photo-edit.js     captions, rotate, saving an edited picture
  crop.js           the crop editor
  export.js         export a note, back up everything, restore
  ui.js             toast, "more" menu, undo/redo buttons, shortcuts
  formatting.js     bold / italic / underline, headings, lists, checklists
  assistant.js      "Ask Claude": fix, improve, shorten, summarize, suggest a title, ask anything
  events.js         editor and page event wiring
  main.js           start-up
build.py            bundles everything into dist/writing-pad.html
dist/writing-pad.html   the single-file build (this is what is published)
```

## Run it

Open `index.html` in a browser. No server or install needed.

## Build the single file

```
python3 build.py
```

This writes `dist/writing-pad.html`: the same app with the CSS and JS pasted in. A page
published as a Claude artifact has to be one file, so the published version is built from
these sources — edit the separate files, then run the build.

## Notes for editing

- The JS files are plain scripts that share one global scope, so **load order matters**
  (it is the order of the `<script>` tags in `index.html`). Files only define functions;
  anything that has to run at start-up is in `events.js` / `main.js`, which load last.
- "Ask Claude" only appears inside Claude (it uses the page's `sample` permission); in a plain browser the button stays hidden.
- Saving files (export / backup): in a normal browser it is a plain download. Inside
  Claude the page uses Claude's "downloads" permission instead.
