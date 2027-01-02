# Changelog

All notable changes to Excursions. Format: [Keep a Changelog](https://keepachangelog.com/), versions: [SemVer](https://semver.org/). New feature = minor, fix or content tweak = patch.

## [0.9.0] - 2027-01-02
### Added
- **Sargui has a voice of his own**, the same one in Catalan, Spanish and English: a young guide, light and cheerful, invented from a description, as the puppets of Laboratorio Mellis are. An exclamation is said with more life than a fact, and a recogniser listens to every sentence (`speech/record.mjs`, `speech/voice.py`, `docs/SPEECH.md`).
- **The stories of every stop are recorded**, about 440 sentences a language; until now the phone's voice read them. A walk's recordings come down when its page is opened, to have them with no signal; when the app opens, only Sargui's own lines do.
- More to say when he is tapped (eight lines, not two) and when a stamp is won.
- The credit of the voice, in the footer's More.
- **Swipe from photo to photo**: a walk's photos are side by side and follow the finger. Tapping one still enlarges it, and then the finger moves about it. The arrows stay, for a computer or a screen reader.
### Changed
- **The stories were reviewed to be heard**, not only read: 49 of the 73 stops have new wording in the three languages, with shorter sentences, no brackets and a few jokes of Sargui's own. The same pass corrected mistakes (Spanish "caló" for a cove, stones that seemed to be on top of the pines, a name explained in only one language). Only the lizards of sa Dragonera say less than before: it is their kind that lives nowhere else, as the species also lives on Cabrera.
- "1.500" is written "1500" in Spanish and Catalan: a voice took its dot for the end of the sentence.
- Service worker cache `excursions-0.9.0`.
### Fixed
- A walk says that it works with no signal once its stories are stored too, not only its photos.
- With large text, an open photo no longer pushes its buttons off a small screen.
### Removed
- The GitHub workflow that recorded the old voices (Piper and Kokoro): these are recorded by hand.

## [0.8.0] - 2027-01-01
### Added
- Delete walks: folded away at the end of the footer's More, a list of the saved visits, each with its button. It asks first. When a place has no visit left, the island shows it in pencil again and the app forgets the route it was on.
- Service worker cache `excursions-0.8.0`.

## [0.7.1] - 2027-01-01
### Fixed
- On a stamp, a long town name (Llucmajor, Sant Llorenç) no longer hides its first and last letters behind the date.
- Service worker cache `excursions-0.7.1`.

## [0.7.0] - 2027-01-01
### Added
- **Santuari de Cura** (Randa), the tenth walk (`data/cura.json`): a loop of 5.3 km from Randa by Ramon Llull's cave, Cura, Sant Honorat and the Gràcia entrance, after Tomàs Vibot's route and Alcover's tales (the giant, the four golden columns, es Tupa-tup). Eleven credited photos, two maps drawn from OpenStreetMap data and its own stamp, won at the cave.
- **Choose your route**: a walk can have more than one (`ways` in its JSON), each with its distance, time, level and stops, and its own address (`#/walk/cura/short`). The stamp is the same. Cura has an easy one (1 km, from the top), Vall de Bóquer one to the pass (4 km) and Sa Punta de n'Amer one to the castle (2.6 km). The island's card shows the range.
- **Share one walk**: a button at the top of its page. The link is a small page for each walk, route and language (`w/<id>/<language>.html`, `w/<id>/<route>/<language>.html`), so the chat shows its photo, name, distance, time and level, and a tap opens the guide, on the route that was shared. `npm run cards` makes them, and `npm test` says when one is old.
- **Santuari de Gràcia** (Llucmajor), the eleventh walk (`data/gracia.json`): from the town by four old stone crosses and the sixteen bends of camí de ses Voltes, there and back (9.3 km), and an easy route from the car park at the top (4.3 km). Nine credited photos, two maps and its own stamp, won in front of the rock, also when the sanctuary is closed. The way down by s'Aresta is only dashed on the map: it is steep and nobody has tried it yet.
- The app remembers the route and the stop each walk was last seen on: the island's card opens that route, and "Keep walking" goes on along it, and is gone once the walk is finished.
- A route can have its own map, with its own numbers, and its own line under the title (`map`, `tagline`), and a tall photo can say which part to keep (`focus`).
### Changed
- "Arrival" on a walk's page is now "By car, to": it was read as the end of the walk.
- On the pages of a walk the footer no longer has "Share the app": there, sharing sends the walk.
- After the stamp's stop, the button that wins it says "We want our stamp!", not "We've reached the cave!".
### Fixed
- After the opening animation the island was blank for almost a second.
- The phone's Back closes an open photo or map, and stays on the page.

## [0.6.0] - 2026-12-28
### Added
- Share the app: a button in the top bar of the island, and in the footer of every other page (kit 1.9.0).
- Service worker cache `excursions-0.6.0`.

## [0.5.1] - 2026-12-28
### Removed
- "Where do you start?" on the island, its sheet of towns, the location button and the straight-line distance on the cards: nobody needed them, and "Get there" opens the real route. The app no longer asks for the location at all. The first time, the island opens on the first easy walk still to do.

## [0.5.0] - 2026-12-28
### Added
- **Es Salt des Freu** (Orient), the ninth walk (`data/freu.json`): six stops down to the waterfall, with the old mill, the springs and the rock that grows over leaves. Nine credited photos, a map drawn from OpenStreetMap data and its own stamp. The stamp is won at the first view of the falls, dry or not, and a family that finds the stream too strong is told not to cross and to take it all the same.
### Changed
- The README no longer counts the walks in words.
### Fixed
- The stamps of the island keep fully clear of the "where do you start" button with big text.

## [0.4.1] - 2026-12-28
### Fixed
- With big text or a wide font a stamp could sit under the "where do you start" button of the island: stamps keep clear of it.
- With very big text the two buttons at the bottom of a guide go one under the other instead of cutting their words.
### Changed
- `npm test` checks the big-text screens with a wide font, as other phones have.

## [0.4.0] - 2026-12-28
### Added
- **The island is the home screen** (`island.js`). Mallorca in pencil; every walk with a visit colours its corner and leaves its dated stamp, and all of it is in colour when every walk is done. A card shows the chosen place. The colour spreads once, the first time the family goes back to the island after winning a stamp.
- **Several walks**: a list in `walks.js`, one JSON each, `#/walk/<id>` and `#/step/<id>/<n>` (the old addresses still open Ses Fonts Ufanes). Visits, stamps, drawing prompts and postcards follow their walk. A walk can be listed before its guide is written (`soon`).
- **Seven new guides**, eight walks in all: Sa Roca, Sa Punta de n’Amer, Cala Mondragó, Sa Dragonera, La volta a Cúber, Es Trenc and Vall de Bóquer. Six or seven stops each, with credited photos, a true story and something to look for at every stop, and every source in the JSON.
- `closed` in a walk's JSON: a place that is shut says so on its card and on top of its guide, and is never suggested first (Sa Dragonera, until 2027).
- **Maps** of Sa Punta de n’Amer, Cúber and Vall de Bóquer, drawn from OpenStreetMap data, with numbered stops. A map opens zoomed on its middle.
- Tap Sargui at any stop and he reads the story aloud, with the phone's voice. Riddles have an answer (`answer`). A phone number in a guide can be tapped. A brown to draw with.
- A walk ends: once the stamp is won the last stop says "We've finished!" and opens the page of the visit, and no stop asks for the stamp again that day.
- `stamps.js`: a big and a small drawing for the stamp of each walk.
- `kit/turn.js`: a phone on its side sees "turn your phone". No sideways layouts any more.
- `npm test` checks every walk's JSON and photos against the format in `SPEC.md`.
### Changed
- A walk's photos are stored when its page is opened, in a cache of their own that new versions keep, and the page says it is available offline only when they are all there. The app, every guide's text and the island are stored at install. On a very slow connection the stored copy is used after 4 seconds.
- The town where the family starts is remembered on the phone, in a sheet behind a small pin. An exact position still never is.
- A second visit to a walk is offered when its stamp is claimed again another day, instead of from the scrapbook.
- The way on is always on screen in a walk's page, its stops and the drawing. One stylesheet instead of two layers.
- The README has the shape of the other RV Labs apps, the list of walks and a new picture, in English.
- Texts about the springs moved to `data/ufanes.json`.
- Ses Fonts Ufanes: 60–90 minutes for a family, opening hours, dogs, the small gate and what happens when the springs flow, from the official pages.
- Share and Save are always on screen under a postcard. "Continue the walk" is right under "Look at the island!".
- With bigger text the photo of a stop gets smaller, so what to do stays above the button.
- Two photos of Ses Fonts Ufanes: `stream.jpg` is 1200 px high, and `springs.jpg` loses the white edge of its scan.
- Service worker cache `excursions-0.4.0`.
### Fixed
- Going back closes an open sheet. A photo that is not stored yet leaves a plain space, not a broken picture, without a connection.
### Removed
- `data/mallorca.jpg`.

## [0.3.2] - 2026-12-28
### Changed
- **Kit 1.8.0** (from 1.7.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `excursions-0.3.2`.

## [0.3.1] - 2026-12-23
### Changed
- **Kit 1.7.1** (from 1.6.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `excursions-0.3.1`.

## [0.3.0] - 2026-12-12
### Changed
- Give Ses Fonts Ufanes a dated oak and springs stamp. Include every saved photo and drawing in the postcard by default with individual and global opt-outs.
- Service worker cache `excursions-0.3.0`.

## [0.2.0] - 2026-12-12
### Changed
- Add eight credited photographs, a zoomable route map, discoveries at all six stops and a dry versus rainy aquifer comparison. All are available offline.
- Service worker cache `excursions-0.2.0`.

## [0.1.0] - 2026-12-12
### Added
- Added Sargui, the Ses Fonts Ufanes pilot, optional proximity estimates, a local scrapbook with backup and shareable postcards.
- Service worker cache `excursions-0.1.0`.
