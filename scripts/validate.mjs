// Checks the data, the strings, the version and the shell: node scripts/validate.mjs
// - data/*.json: every user-facing text has ES, CA and EN; mixes and news are well formed
// - every walk of the list in walks.js: its JSON has the format of SPEC.md ("How to add a walk"), and its photos are there
// - data/lines.json: spoken lines are short (12 words at most), with no emoji or symbols, same pools in every language
// - every { es, ca, en } string in the app's scripts has all three languages
// - one version in app.js, CHANGELOG.md and the service worker's cache name; one id for storage, intro and cache
// - every file in the service worker's SHELL exists, and every file index.html loads is in SHELL
// - index.html has the tags in docs/CONVENTIONS.md, icons/og.png is 1200 × 630, and the icons are the ones kit/tools/icons.mjs makes
// - the address (kit 1.5.1): app.json url is https://<subdomain>.rvlabs.app/, og:url and CNAME agree, and no file still names the
//   app's old github.io address (CHANGELOG.md and data/news.json are history and may)
// - the language switch is the kit's (no data-lang buttons or .langs styles of the app's own) and the first open follows the phone (kit 1.5)
// - the speech bubble is the kit's (.kit-bubble with data-tail; no tail, outline or shadow of the app's own) (kit 1.5)
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkIcons } from '../kit/tools/icons.mjs';
import { langProblems } from '../kit/tools/langs.mjs';
import { bubbleProblems } from '../kit/tools/bubble.mjs';
import { cardProblems } from './cards.mjs';
import { address } from '../kit/tools/app-json.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const json = (f) => JSON.parse(read(f));
const LANGS = ['es', 'ca', 'en'];
const errors = [];
const err = (m) => errors.push(m);
const LISTED = [...read('walks.js').matchAll(/^    \{ id: '([\w-]+)'(, soon:)?/gm)].map(([, id, soon]) => ({ id, soon: !!soon })); // LIST in walks.js
const words = (s) => s.trim().split(/\s+/).length;
const tri = (o, where) => { for (const l of LANGS) if (!o || typeof o[l] !== 'string' || !o[l].trim()) err(`${where}: missing ${l}`); };

// ---------- every { es } object in data/ has ca and en ----------
const dataFiles = readdirSync(join(root, 'data')).filter((f) => f.endsWith('.json'));
function walk(v, where) {
  if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`));
  else if (v && typeof v === 'object') {
    if ('es' in v) for (const l of LANGS) if (!(l in v)) err(`${where}: has es but no ${l}`);
    for (const [k, x] of Object.entries(v)) walk(x, `${where}.${k}`);
  }
}
for (const f of dataFiles) walk(json(`data/${f}`), f);

// ---------- the walks ----------
function jpegSize(b) { // the frame header holds the height and the width
  for (let i = 2; i < b.length;) {
    if (b[i] !== 0xff) return null;
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[i + 1])) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}
function checkWalk(id) {
  const w = json(`data/${id}.json`), bad = (m) => err(`walk ${id}: ${m}`);
  const text = (o, what, max = 400) => { tri(o, `walk ${id} ${what}`); for (const l of LANGS) if (o?.[l]?.length > max) bad(`${what}.${l} is ${o[l].length} characters long, ${max} at most`); };
  const inMallorca = (p) => Array.isArray(p) && p.length === 2 && p[0] > 39.1 && p[0] < 40 && p[1] > 2.3 && p[1] < 3.5;
  if (w.id !== id) bad(`its id is ${w.id}`);
  for (const k of ['name', 'town', 'sourceName']) if (typeof w[k] !== 'string' || !w[k].trim()) bad(`no ${k}`);
  for (const k of ['arrival', 'entrance']) if (typeof w[k] === 'object') text(w[k], k, 90); else if (!w[k]?.trim()) bad(`no ${k}`); // a name, or a text
  if (w.name?.length > 24) bad(`the name goes round the stamp: 24 letters at most, it has ${w.name.length}`);
  if (!(w.km > 0)) bad('km must be a number');
  if (!/^\d+(–\d+)?$/.test(w.minutes || '')) bad(`minutes must look like "40–60", is ${w.minutes}`);
  if (!['easy', 'medium'].includes(w.level)) bad(`level must be easy or medium, is ${w.level}`);
  if (!inMallorca(w.pin)) bad('pin must be [lat, lon] in Mallorca');
  if (w.at && !inMallorca(w.at)) bad('at must be [lat, lon] in Mallorca');
  if (!/^https:/.test(w.source || '')) bad('source must be an https address');
  if (!w.sources?.length || w.sources.some((s) => !/^https?:/.test(s.url) || !s.for)) bad('sources must be a list of { url, for }');
  if (w.checked !== null && !/^\d{4}-\d\d-\d\d$/.test(w.checked)) bad('checked must be null or a date');
  text(w.tagline, 'tagline', 60); text(w.claim, 'claim', 36);
  for (const k of ['loop', 'access', 'warning', 'prompt']) text(w[k], k);
  if (w.season) text(w.season, 'season');
  if (w.closed) text(w.closed, 'closed', 60);
  for (const [k, g] of Object.entries(w.guide || {})) if (g.answer) text(g.answer, `guide.${k}.answer`, 90);
  const ids = (w.steps || []).map(([x]) => x), images = w.images || {};
  if (ids.length < 5 || ids.length > 7 || new Set(ids).size !== ids.length) bad(`5 to 7 different steps, it has ${ids.join()}`);
  if (ids.indexOf(w.stamp) < 1) bad(`the stamp must be won at a step after the first, is ${w.stamp}`);
  (w.steps || []).forEach(([x, title, how]) => { text(title, `step ${x} title`, 60); text(how, `step ${x}`); });
  if (w.ways) text(w.wayName, 'wayName', 28);
  for (const x of w.ways || []) {
    const is = `way ${x.id}`, stops = (x.steps || []).map(([s]) => s);
    if (!/^[a-z][\w-]*$/.test(x.id || '')) bad(`${is}: the id must be a short word`);
    text(x.name, `${is} name`, 28); text(x.loop, `${is} loop`);
    if (x.tagline) text(x.tagline, `${is} tagline`, 60);
    if (x.map && !images[x.map]) bad(`${is}: no image ${x.map} for its map`);
    for (const k of ['access', 'warning', 'season']) if (x[k]) text(x[k], `${is} ${k}`);
    if (!(x.km > 0 && x.km < w.km)) bad(`${is}: km must be a number, smaller than the walk's own`);
    if (!/^\d+–\d+$/.test(x.minutes || '')) bad(`${is}: minutes must look like "40–60"`);
    if (!['easy', 'medium'].includes(x.level)) bad(`${is}: level must be easy or medium`);
    if (x.pin && !inMallorca(x.pin)) bad(`${is}: pin must be [lat, lon] in Mallorca`);
    if (stops.length < 3 || stops.some((s) => !ids.includes(s))) bad(`${is}: 3 or more of the walk's own stops, it has ${stops.join()}`);
    if (stops.indexOf(w.stamp) < 1) bad(`${is}: it must pass by ${w.stamp}, where the stamp is won`);
    for (const [s, title, how] of x.steps || []) { if (title) text(title, `${is} ${s} title`, 60); if (how) text(how, `${is} ${s}`); }
  }
  for (const m of cardProblems(id)) bad(m);
  if (Object.keys(w.guide || {}).sort().join() !== [...ids].sort().join()) bad('guide needs one entry for each step');
  for (const [x, g] of Object.entries(w.guide || {})) {
    text(g.title, `guide ${x} title`, 60); text(g.story, `guide ${x} story`, 260); text(g.prompt, `guide ${x} prompt`, 140);
    for (const i of [g.photo, g.extra ?? g.photo]) if (!images[i]) bad(`guide ${x}: no image ${i}`);
  }
  if (!images[w.cover]) bad(`no image ${w.cover} for the cover`);
  if (w.water) for (const k of ['dry', 'rain']) { text(w.water[k], `water ${k}`); if (!images[k]) bad(`no image ${k}`); }
  for (const [i, o] of Object.entries(images)) {
    const file = `data/${id}/${i}.jpg`;
    text(o.title, `image ${i}`, 90);
    if (!o.credit) bad(`image ${i}: no credit`);
    if (o.focus != null && !(o.focus >= 0 && o.focus <= 100)) bad(`image ${i}: focus must be from 0 to 100`);
    if (o.licence && !/^https?:/.test(o.source || '')) bad(`image ${i}: a licence needs the source's address`);
    if (!existsSync(join(root, file))) { bad(`${file} is missing`); continue; }
    const b = readFileSync(join(root, file)), size = jpegSize(b);
    if (!size) bad(`${file} is not a JPEG`);
    else if (Math.max(...size) > (/^map/.test(i) ? 1800 : 1200)) bad(`${file} is ${size.join('×')}: 1200 px at most (a map, to zoom into, 1800)`);
    if (b.length > 270 * 1024) bad(`${file} is ${Math.round(b.length / 1024)} KB: too heavy (60 to 220 KB)`);
  }
  for (const f of existsSync(join(root, 'data', id)) ? readdirSync(join(root, 'data', id)) : []) if (!f.startsWith('.') && !images[f.replace(/\.jpg$/, '')]) bad(`data/${id}/${f} is not in images`);
}
if (LISTED.length < 8) err(`walks.js: only ${LISTED.length} walks read from LIST`);
for (const { id, soon } of LISTED) {
  if (!soon && dataFiles.includes(`${id}.json`)) checkWalk(id);
  else if (!soon) err(`walks.js: ${id} has no data/${id}.json (mark it with soon)`);
  else if (dataFiles.includes(`${id}.json`)) err(`walks.js: ${id} is marked soon, but its guide is there: remove soon, and add data/${id}.json to SHELL in sw.js`);
}

// ---------- spoken lines ----------
const lines = json('data/lines.json');
const SYMBOL = /[%°#@&*/<>=+~|\\]|\d/; // text-to-speech reads symbols and numbers badly: spell them out
const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
for (const [key, pool] of Object.entries(lines)) {
  for (const l of LANGS) {
    if (!Array.isArray(pool[l]) || !pool[l].length) { err(`lines ${key}: no ${l} lines`); continue; }
    if (pool[l].length !== pool.es.length) err(`lines ${key}: ${l} has ${pool[l].length} lines, es has ${pool.es.length}`);
    pool[l].forEach((s, i) => {
      if (words(s) > 12) err(`lines ${key}.${l}: over 12 words: ${s}`);
      if (/\p{Extended_Pictographic}/u.test(s)) err(`lines ${key}.${l}: emoji: ${s}`);
      if (SYMBOL.test(s.replace(/\{\w+\}/g, ''))) err(`lines ${key}.${l}: symbol or digit: ${s}`);
      if (holes(s) !== holes(pool.es[i] || '')) err(`lines ${key}.${l}[${i}]: placeholders differ from es`);
    });
  }
}


// ---------- the version, the id and the changelog ----------
const app = read('app.js'), sw = read('sw.js'), html = read('index.html'), changelog = read('CHANGELOG.md');
const VERSION = app.match(/const VERSION = '([^']+)'/)?.[1];
const ID = app.match(/const ID = '([^']+)'/)?.[1];
const STORE = app.match(/const STORE = '([^']+)'/)?.[1];
const releases = [...changelog.matchAll(/^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})$/gm)].map((m) => m[1]);
const CACHE = sw.match(/const CACHE = '([^']+)'/)?.[1];
if (!/^\d+\.\d+\.\d+$/.test(VERSION || '')) err(`app.js: VERSION ${VERSION} is not x.y.z`);
if (releases[0] !== VERSION) err(`app.js VERSION ${VERSION} != newest CHANGELOG.md entry ${releases[0]} (heading: ## [x.y.z] - YYYY-MM-DD)`);
if (CACHE !== `${ID}-${VERSION}`) err(`sw.js CACHE ${CACHE} != ${ID}-${VERSION}`);
if (json('package.json').name !== ID) err(`package.json name != app.js ID ${ID}`);
if (!html.includes(`<script src="kit/intro.js" data-id="${ID}">`)) err(`index.html: the intro must be decided by <script src="kit/intro.js" data-id="${ID}"> in <head>`);
if (!read('sound.js').includes(`'${STORE}.mute'`)) err(`sound.js: the mute key must be '${STORE}.mute' (app.js STORE)`);

// ---------- player-facing news ----------
const news = json('data/news.json');
news.forEach((n, i) => {
  const w = `news ${n.id}`;
  if (!Number.isInteger(n.id) || (i && n.id >= news[i - 1].id)) err(`${w}: ids must be whole numbers, newest (highest) first`);
  if (!releases.includes(n.version)) err(`${w}: version ${n.version} is not in CHANGELOG.md`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date || '')) err(`${w}: date must be YYYY-MM-DD`);
  if (!n.emoji) err(`${w}: no emoji`);
  tri(n.text, `${w} text`);
});

// ---------- every { es: …, ca: …, en: … } in the scripts is complete ----------
const STR = String.raw`('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\x60(?:[^\x60\\]|\\.)*\x60)`;
const full = new RegExp(String.raw`\{\s*es:\s*${STR},\s*ca:\s*${STR},\s*en:\s*${STR}\s*\}`, 'g');
// The kit's own files (as its manifest lists them): their strings ship in all three languages too.
const kitJs = Object.keys(json('kit/MANIFEST.json').files).filter((x) => x.endsWith('.js')).map((x) => `kit/${x}`);
for (const f of [...readdirSync(root).filter((x) => x.endsWith('.js')), ...kitJs]) {
  const src = read(f);
  const opened = (src.match(/\{\s*es:/g) || []).length, complete = [...src.matchAll(full)];
  if (opened !== complete.length) err(`${f}: ${opened - complete.length} string(s) without all of es, ca, en (in that order)`);
  for (const m of complete) if (m.slice(1).some((s) => s.length <= 2)) err(`${f}: empty translation near ${m[0].slice(0, 40)}`);
}

// ---------- the service worker's file list ----------
const shell = JSON.parse(`[${sw.match(/const SHELL = \[([\s\S]*?)\];/)?.[1].replace(/'/g, '"') || ''}]`);
for (const f of shell) if (f !== './' && !existsSync(join(root, f))) err(`sw.js SHELL: ${f} does not exist`);
const loaded = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^https?:/.test(u));
for (const f of loaded) if (!shell.includes(f) && !f.endsWith('og.png') && !f.endsWith('-512.png')) err(`index.html loads ${f}, which is not in sw.js SHELL`);
for (const f of dataFiles) if (!LISTED.some((w) => w.soon && `${w.id}.json` === f) && !shell.includes(`data/${f}`)) err(`data/${f} is not in sw.js SHELL`);

// ---------- index.html: browser-facing conventions ----------
const tag = (re, what) => { const m = html.match(re); if (!m) err(`index.html: no ${what}`); return m?.[1]; };
if (/(?:src|href)="\//.test(html)) err('index.html: an absolute path (/…): use relative paths (the app is served from the root of its own address, but a local server or a test may not be)');
tag(/<html lang="(es|ca|en)"/, '<html lang> set to the source language (app.json lang)');
tag(/name="viewport" content="[^"]*viewport-fit=cover/, 'viewport with viewport-fit=cover (safe areas)');
const title = tag(/<title>([^<]+)<\/title>/, '<title>');
if (title && !/^.+ · .+$/.test(title)) err(`index.html: <title> must be "Name · Mascot", is "${title}"`);
tag(/<meta name="description" content="([^"]{20,})">/, 'meta description (one sentence)');
tag(/<meta name="theme-color" content="(#\w+)" media="\(prefers-color-scheme: light\)">/, 'light theme-color');
tag(/<meta name="theme-color" content="(#\w+)" media="\(prefers-color-scheme: dark\)">/, 'dark theme-color');
tag(/<link rel="icon" href="(icons\/icon\.svg)" type="image\/svg\+xml">/, 'SVG favicon icons/icon.svg');
tag(/<link rel="icon" href="(icons\/[\w-]+\.png)" type="image\/png"/, 'PNG favicon fallback');
tag(/<link rel="apple-touch-icon" href="([^"]+)">/, 'apple-touch-icon');
tag(/<link rel="manifest" href="(manifest\.webmanifest)">/, 'manifest link');
const ogUrl = tag(/<meta property="og:url" content="(https:\/\/[^"]+\/)">/, 'og:url');
// ---------- the address: https://<subdomain>.rvlabs.app/ (docs/CONVENTIONS.md § 2) ----------
const appJson = json('app.json');
if (!appJson.subdomain) err('app.json: no subdomain: every app lives at https://<subdomain>.rvlabs.app/ (node ../rvlabs-skeleton/scripts/subdomain.mjs .)');
else {
  if (appJson.url !== address(appJson.subdomain)) err(`app.json: url ${appJson.url} != ${address(appJson.subdomain)}`);
  const cname = existsSync(join(root, 'CNAME')) ? read('CNAME').trim() : null;
  if (cname !== new URL(address(appJson.subdomain)).host) err(`CNAME: ${cname == null ? 'missing' : `"${cname}"`}, must be ${new URL(address(appJson.subdomain)).host} (node kit/tools/app-json.mjs --write)`);
}
if (ogUrl && ogUrl !== appJson.url) err(`index.html: og:url ${ogUrl} != app.json url ${appJson.url}`);
// The old address, https://grojasv.github.io/<id>/, only in history. Built here, so this file does not name it itself.
const oldAddress = new RegExp(`github\\.io(?:\\\\?/)${ID}(?![\\w-])`);
(function sweep(d) {
  for (const e of readdirSync(join(root, d))) {
    const p = d ? `${d}/${e}` : e;
    if (e.startsWith('.') || ['node_modules', 'kit', 'raw', 'speech', 'icons'].includes(e) || p === 'CHANGELOG.md' || p === 'data/news.json') continue;
    if (statSync(join(root, p)).isDirectory()) sweep(p);
    else if (/\.(html|css|m?js|json|webmanifest|md|txt|ya?ml)$/.test(e) && oldAddress.test(read(p))) err(`${p}: still names the old address github.io/${ID}/: the app lives at ${appJson.url}`);
  }
})('');
tag(/<meta property="og:type" content="(website)">/, 'og:type website');
if (tag(/<meta property="og:title" content="([^"]+)">/, 'og:title') !== title) err('index.html: og:title must match <title>');
tag(/<meta property="og:description" content="([^"]+)">/, 'og:description');
const ogImage = tag(/<meta property="og:image" content="([^"]+)">/, 'og:image');
if (ogImage && !ogImage.startsWith(`${ogUrl}icons/og.png`)) err(`index.html: og:image must be ${ogUrl}icons/og.png (absolute)`);
tag(/<meta property="og:image:width" content="(1200)">/, 'og:image:width 1200');
tag(/<meta property="og:image:height" content="(630)">/, 'og:image:height 630');
tag(/<meta name="twitter:card" content="(summary_large_image)">/, 'twitter:card summary_large_image');
const png = (f) => { const b = readFileSync(join(root, f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
if (!existsSync(join(root, 'icons/og.png'))) err('icons/og.png is missing: npm run og');
else if (png('icons/og.png').join('x') !== '1200x630') err(`icons/og.png is ${png('icons/og.png').join('x')}, not 1200x630`);

// ---------- the language switch and the first open (kit 1.5, docs/CONVENTIONS.md § 4): the kit's, the app sets only tokens ----------
const ownOf = (ext) => readdirSync(root).filter((x) => x.endsWith(ext) && x !== 'sw.js').map(read).join('\n');
for (const m of langProblems({ html, js: ownOf('.js'), css: ownOf('.css') })) err(`language switch: ${m}`);

// ---------- the speech bubble (kit 1.5, docs/CONVENTIONS.md § 4): the kit's .kit-bubble, the app sets only tokens ----------
for (const m of bubbleProblems({ html, js: ownOf('.js'), css: ownOf('.css') })) err(`speech bubble: ${m}`);
if (!/class="[^"]*\bkit-bubble\b[^"]*" data-tail="(?:left|right|top|bottom|none)"/.test(read('island.js'))) err('island.js: the hub\'s bubble must be the kit\'s: <p class="… kit-bubble" data-tail="left|right|top|bottom|none">');

// ---------- manifest ----------
const manifest = json('manifest.webmanifest');
for (const k of ['name', 'short_name', 'description', 'start_url', 'scope', 'display', 'background_color', 'theme_color']) if (!manifest[k]) err(`manifest: no ${k}`);
if (manifest.start_url !== './' || manifest.scope !== './') err('manifest: start_url and scope must be "./"');
if (manifest.orientation !== 'any') err('manifest: orientation must be any: on its side a phone sees kit/turn.js');
for (const i of manifest.icons || []) if (!existsSync(join(root, i.src))) err(`manifest: ${i.src} does not exist`);
if (!(manifest.icons || []).some((i) => i.purpose === 'maskable')) err('manifest: no maskable icon');
for (const m of checkIcons(root)) err(m);

if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} problem(s)`); process.exit(1); }
console.log(`validate: ok (version ${VERSION}, ${Object.keys(lines).length} line pools, ${news.length} news, ${LISTED.filter((w) => !w.soon).length} of ${LISTED.length} walks, ${shell.length} shell files)`);
