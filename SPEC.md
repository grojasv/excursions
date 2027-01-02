# Excursions · the rules

A family opens the app, sees Mallorca in pencil, taps a place and in five seconds knows whether to go there today. After the walk, that corner of the island gets its colours. No account, and it never asks where you are. Sargui takes his name from sargantana and his design from [Podarcis lilfordi](https://es.wikipedia.org/wiki/Podarcis_lilfordi).

## Rules

- **The island is the home screen.** A place is *to do* (pencil, its small drawing), *done* (in colour, its dated stamp) or *not ready yet* (three dots, "Aviat"). A visit is what makes a place done: nothing else can, and nothing takes the colour away but deleting the visits (footer, More, “Delete walks”).
- **The stamp is won at a stop of the walk**, not at the car park, and never depends on luck: dry springs count too. The six or so stops are optional.
- **One visit, one dated page.** Claiming on the same day opens the page of that day. On another day the app asks first: a new page, or the old one.
- **Places, times and distances are approximate**, and the app says so. Signs on the path win over the guide.
- **Offline**: the app, the island and every guide's text are stored at install. A walk's photos are stored when its page is opened, and only then does it say so. Google Maps and the sources need internet.
- **Phones are upright only**; the smallest is 360×640. The way on is always in sight.
- **A walk can have several routes**, chosen on its page: each says its distance, time and level before you start. The stamp is the same on all of them. The app remembers the route and the stop each walk was last seen on, for the island’s card and “Keep walking”; an address always wins.
- **Sharing a walk takes one tap.** The group sees its photo and its facts in the chat, and the link opens the guide with nothing to install.
- Photos and drawings stay on the phone. A backup is the only way to move them.

## How to add a walk

1. Write `data/<id>.json` (below) and put its photos in `data/<id>/`. The id is for ever: saved visits use it.
2. `stamps.js`: a big drawing for the stamp and a small one for the island. Without them a plain one is used.
3. `walks.js`: add `{ id: '<id>' }` to `LIST`. For a place that is not written yet: `{ id, soon: { name, town, at: [lat, lon] } }`, with no JSON. When it is, delete `soon`.
4. `sw.js`: add `data/<id>.json` to `SHELL` (not the photos).
5. `npm run cards` makes its page for chats in `w/<id>/` (again after changing its name, facts, tagline or cover).
6. `npm run speech -- ca` (then `es` and `en`) records what Sargui tells at its stops (docs/SPEECH.md). Until then the phone’s voice reads it.
7. `node scripts/validate.mjs` says what is missing. Look at `?done=<id>` at 360×640: if the stamp sits badly on the picture, give the JSON an `at`.

Every text is `{ es, ca, en }`. No invented facts: each one comes from a page listed in `sources`.

| Field | |
|---|---|
| `id`, `name`, `town` | plain strings. The name goes round the stamp: 24 letters at most |
| `km`, `minutes`, `level` | a number; family time such as `"40–60"`; `"easy"` or `"medium"` |
| `pin`, `at` | `[lat, lon]` where the car or the boat is left (Google Maps opens there); optional point for the stamp on the island |
| `arrival`, `entrance` | what to look for on arriving; where the walk starts |
| `tagline` | what makes it special, 60 characters at most |
| `loop`, `access`, `warning`, `season` | shape and time; parking, bus, opening; what to be careful with; optional: when it is best |
| `closed` | optional, while the place is shut: why and until when, 60 characters at most. It shows on the island's card and on top of the guide, and the place is never suggested first |
| `source`, `sourceName`, `sources` | the official page and its name (shown); every page a fact came from, `{ url, for }` (not shown) |
| `checked` | `null` until the family has walked it, then the date |
| `steps` | 5 to 7 `[id, title, instruction]` |
| `stamp`, `claim`, `prompt` | the step where the stamp is won; the button there; the question to draw |
| `cover`, `images` | id of the main photo; `{ id: { title, credit, licence?, source? } }` for `data/<id>/<id of the photo>.jpg`. `map` is the optional trail map |
| `guide` | for each step `{ photo, extra?, title, story, prompt }`: one surprising true thing in about 220 characters, and something to look for, listen to or count. `answer` (optional, `{ es, ca, en }`, 90 characters at most) when the question is a riddle |
| `wayName`, `ways` | optional, for a walk with more than one route. The walk itself is the longest, and `wayName` its name on the page. Each of `ways` is `{ id, name, km, minutes, level, loop, steps }`, and `pin`, `arrival`, `entrance`, `access`, `warning` or `season`, `tagline` or `map` (the id of its own map in `images`) when they are different. Its `steps` are 3 or more of the walk’s own, in the order they are walked, `[id]` or `[id, title, instruction]` with new words, and it passes by the stamp’s. The `id` is for ever: shared links use it |
| `water` | optional, `{ dry, rain }`: two cross-sections to compare at the stamp's stop |

Photos: 6 to 11, JPEG, 1200 px on the long side at most (a map 1800), 60 to 220 KB. Free licences only, or with permission, always with author, licence and source. Nobody recognisable in them.

## Still to check on foot

No walk has been checked by the family yet (`checked: null`). For Ses Fonts Ufanes: parking, the fork, the detour and the way back against the signs, and the arrival link on a phone. The woodland photo does not show the real fork. The [official itinerary](https://www.caib.es/sites/espaisnaturalsprotegits/es/7_01_itinerario_de_ses_fonts_ufanes) gives 2.9 km and 45 minutes, the [page of the natural monument](https://www.caib.es/sites/espaisnaturalsprotegits/ca/monument_natural_de_ses_font_ufanes/) about an hour; the 60–90 minutes for a family are our own estimate.

## Media credits: Ses Fonts Ufanes

The credits of every other walk are in its JSON (`images`), and the app shows them under each photo.

The family guide adapts the Catalan leaflet *El Monument Natural de Ses Fonts Ufanes*, Govern de les Illes Balears. Publication permission was confirmed by the project owner. The brochure itself is not distributed with the app.

- Neus Albertí photographed the cover stream, oak grove, interpretation centre and flowing springs (cover and pages 3, 5 and 7).
- Esperança Perelló photographed the estate approach and Torrent de Teló (pages 2 and 8).
- Sebastià Torrens photographed the wren (page 4). Biel Payeras photographed the carob fields (page 9).
- The dry and wet cross-sections on page 6 are by Govern de les Illes Balears and IGME. The map on page 10 is credited to Secretaria General de la Conselleria d’Agricultura, Pesca i Medi Natural, Cartografia.

The app presents compressed extracts with captions and credits. The original diagram and map labels remain in Catalan. The surrounding guide and explanations are available in Catalan, Spanish and English.
