# Changelog

All notable changes to Excursions. Format: [Keep a Changelog](https://keepachangelog.com/), versions: [SemVer](https://semver.org/). New feature = minor, fix or content tweak = patch.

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
