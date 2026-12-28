# Excursions

This is a static RV Labs family walk app. Read SPEC.md for the rules, the format of a walk and how to add one, and docs/DEVELOPMENT.md for local commands. Keep Catalan, Spanish and English copy together. Preserve stable walk and visit IDs: a saved visit of a walk the app does not know is kept. Phones are upright only: check every screen at 360×640, and with 130 % text. Keep personal media in IndexedDB and include it in backup round trips.

Use the shared kit without local edits. Keep the app version, cache, changelog, news and offline file list in sync. Run npm test before commits. Regenerate the icons, link preview and phone screenshots after changing Sargui or the brand. A walk is one file, `data/<id>.json`, plus its photos and its stamp: keep walk texts out of the code. Never store the exact position. Keep private field materials out of the repository.

Languages: CA / ES / EN, always all three; write the Catalan first, in the Balearic written standard. Every change goes in CHANGELOG.md in the same commit, and in data/news.json when a family would notice it. Commits use the GitHub noreply email of the repo-local git config, never a work address.
