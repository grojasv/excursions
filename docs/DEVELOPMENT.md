# Development

Run `npm ci`, then `npm start` at the project root. Open http://localhost:8786/ in Chrome. Use `?intro` to replay the opening and `?season=none` for the standard mascot.

- The RV Labs kit provides the language switch, intro, update lifecycle, installation help, speech, backup UI and seasonal costumes. The app has no build step.
- `app.js` owns the router and shell. `walks.js` implements the catalogue, itinerary, drawing editor, visits and PNG postcards. The pilot lives in `data/ufanes.json`. The landscape artwork in `data/mallorca.jpg` is a generated triptych, shown in thirds with CSS.
- `journal.js` saves one record per visit to IndexedDB. A record includes a local date, stable walk ID, photo and drawing data URLs, and in-progress strokes. Backup hooks export and restore this collection. The kit stores preferences in localStorage.
- `mascot.js` exports the full Sargui and his head for the UI and icon tools. Run `npm run icons`, `npm run og` and `npm run shots` to regenerate the graphics. Run `npm run speech` when changing lines. See [speech notes](SPEECH.md).
- Update `app.json` and run `node kit/tools/app-json.mjs --write` for metadata changes. Add offline assets to `sw.js`.
- Run `npm test` for content validation, kit checks, speech, unit and Chrome tests. The browser suite includes offline use, location denial, backup restoration, draft recovery, image export, large text and dark mode.
