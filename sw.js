// Excursions service worker: makes the app installable and usable offline.
// Network-first for everything but the walks' photos, so a new release is never hidden behind the cache; the cache is only the
// offline (or very slow) fallback. GitHub Pages sends max-age=600, so fetches use cache: 'no-cache' (revalidate with the ETag; a 304 is cheap).
// CACHE is named after the version (scripts/validate.mjs checks it). Each release changes this file, so the browser
// installs the new worker, which takes over at once and deletes every older cache; app.js then reloads the page once.
// SHELL lists every file the app needs offline (scripts/validate.mjs checks that each one exists).
// The recorded voice clips are not in it: kit/speech.js keeps them in its own cache, `<repo>-speech`, across releases
// (their file names never change meaning), so this worker leaves that cache and those requests alone.
const CACHE = 'excursions-0.9.0';
const PHOTOS = 'excursions-photos'; // the walks' photos: stored when a walk's page is opened (walks.js), kept across versions
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'fx.js', 'stamps.js', 'walks.js', 'journal.js', 'island.js', 'mascot.js', 'sound.js', 'manifest.webmanifest', 'CHANGELOG.md', 'app.json',
  'kit/core.js', 'kit/turn.js', 'kit/i18n.js', 'kit/intro.js', 'kit/update.js', 'kit/install.js', 'kit/news.js', 'kit/footer.js', 'kit/backup.js', 'kit/season.js', 'kit/secrets.js', 'kit/speech.js', 'kit/sound.js', 'kit/share.js', 'kit/kit.css',
  'icons/icon.svg', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
  'data/island/pencil-day.webp', 'data/island/pencil-night.webp', 'data/island/island-day.webp', 'data/island/island-night.webp',
  'data/lines.json', 'data/news.json', 'speech/manifest.json',
  'data/ufanes.json', 'data/sa-roca.json', 'data/punta-amer.json', 'data/mondrago.json', 'data/dragonera.json', 'data/cuber.json', 'data/es-trenc.json', 'data/boquer.json', 'data/freu.json', 'data/cura.json', 'data/gracia.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('excursions-') && k !== CACHE && k !== PHOTOS && !k.endsWith('-speech')).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  // Google Fonts are cached too, for an app that adds one (the skeleton uses system fonts).
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (request.method !== 'GET' || (url.origin !== location.origin && !fonts)) return;
  if (/\/speech\/\w+\/[^/]+$/.test(url.pathname)) return; // a voice clip: kit/speech.js caches it itself
  if (/\/data\/[\w-]+\/[\w-]+\.jpg$/.test(url.pathname)) return e.respondWith(photo(request));
  // The link of one walk (w/<id>/<language>.html or w/<id>/<route>/<language>.html, for chats): a phone that has the app goes straight to the guide, offline too.
  const sent = request.mode === 'navigate' && url.pathname.match(/\/w\/([\w-]+)(?:\/([\w-]+))?\/\w\w\.html$/);
  if (sent) return e.respondWith(Response.redirect(`./#/walk/${[sent[1], sent[2]].filter(Boolean).join('/')}`));
  const network = fetch(request, fonts ? {} : { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); }
    return res;
  });
  const stored = () => caches.match(request, { ignoreSearch: true }).then((hit) => hit || (request.mode === 'navigate' ? caches.match('index.html') : undefined));
  // On a path with one bar of signal the network neither answers nor fails: after 4 s the stored copy is used, if there is one.
  const slow = new Promise((r) => setTimeout(r, 4000)).then(stored).then((hit) => hit || network);
  e.respondWith(Promise.race([network, slow]).catch(() => stored().then((hit) => hit || Response.error())));
});

// A photo: the stored one at once, and a look for a newer one behind (a 304 is cheap).
async function photo(request) {
  const cache = await caches.open(PHOTOS), hit = await cache.match(request);
  const fresh = fetch(request, { cache: 'no-cache' }).then((res) => { if (res.ok) cache.put(request, res.clone()); return res; });
  if (!hit) return fresh.catch(() => Response.error());
  fresh.catch(() => { /* offline */ });
  return hit;
}
