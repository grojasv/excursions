// The page a shared walk opens in a chat: node scripts/cards.mjs   (npm run cards, after changing a walk's name, facts, tagline or cover)
// Chats do not run the app, so each walk has three small pages, w/<id>/<ca|es|en>.html, with its photo and facts for the preview,
// three more for each of its routes (w/<id>/<route>/…), and w/<id>/card.jpg (1200 × 630). Opened by a person, a page goes straight
// to the guide, on that route.
// The words come from the app itself (App.walks.card). Each page carries a mark of what it was made from: validate.mjs compares it.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { serve, ROOT } from './serve.mjs';

const LANGS = ['ca', 'es', 'en'];
const json = (f) => JSON.parse(readFileSync(join(ROOT, f), 'utf8'));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LAYOUT = 2; // one more when the picture or the page below changes

function mark(id) {
  const w = json(`data/${id}.json`);
  const facts = ({ km, minutes, level }) => [km, minutes, level];
  const from = [LAYOUT, w.name, w.town, w.tagline, facts(w), (w.ways || []).map((x) => [x.id, x.name, ...facts(x), x.tagline]), w.images[w.cover].credit, w.images[w.cover].licence];
  return createHash('sha256').update(JSON.stringify(from)).update(readFileSync(join(ROOT, `data/${id}/${w.cover}.jpg`))).digest('hex').slice(0, 10);
}
const pages = (id) => [id, ...(json(`data/${id}.json`).ways || []).map((x) => `${id}/${x.id}`)];
export function cardProblems(id) {
  const files = pages(id).flatMap((at) => LANGS.map((l) => join(ROOT, `w/${at}/${l}.html`)));
  const stale = files.some((f) => !existsSync(f) || !readFileSync(f, 'utf8').includes(`card.jpg?v=${mark(id)}"`));
  return stale || !existsSync(join(ROOT, `w/${id}/card.jpg`)) ? ['its page for chats (w/) is missing or old: npm run cards'] : [];
}

// `at`: the walk, or the walk and one of its routes (cura, cura/short).
const page = (id, at, lang, { title, text }, url) => `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(text)}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Excursions · Sargui">
  <meta property="og:url" content="${url}w/${at}/${lang}.html">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(text)}">
  <meta property="og:image" content="${url}w/${id}/card.jpg?v=${mark(id)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <script>location.replace('${'../'.repeat(at.split('/').length + 1)}#/walk/${at}')</script>
</head>
<body><a href="${'../'.repeat(at.split('/').length + 1)}#/walk/${at}">${esc(title)}</a></body>
</html>
`;

const picture = (w, photo, mascot) => {
  const c = w.images[w.cover];
  return `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0}
#c{width:1200px;height:630px;position:relative;overflow:hidden;color:#fff7df;font-family:-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif;background:#185540 url(${photo}) center/cover}
#c:before{content:"";position:absolute;inset:0;background:linear-gradient(#0d2f2400 34%,#0d2f24e8 82%)}
.t{position:absolute;left:56px;right:330px;bottom:50px}
h1{margin:0 0 10px;font-size:${w.name.length > 17 ? 78 : 92}px;line-height:1;letter-spacing:-.03em;font-weight:900}
p{margin:0;font-size:40px;font-weight:700}
.m{position:absolute;right:42px;bottom:26px;width:250px;filter:drop-shadow(4px 0 0 #fff) drop-shadow(-4px 0 0 #fff) drop-shadow(0 4px 0 #fff) drop-shadow(0 -4px 0 #fff)}
.m svg{width:250px;height:auto;display:block}
small{position:absolute;left:0;top:0;padding:7px 14px;background:#0d2f24b8;font-size:18px;border-radius:0 0 12px 0}
</style><div id="c"><small>${esc([c.credit, c.licence].filter(Boolean).join(' · '))}</small><div class="t"><h1>${esc(w.name)}</h1><p>${esc(w.town)} · Excursions</p></div><div class="m">${mascot}</div></div>`;
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright-core');
  const mascot = createRequire(import.meta.url)(join(ROOT, 'mascot.js')).svg('cheer');
  const { url } = json('app.json'), server = await serve(), browser = await chromium.launch({ channel: 'chrome' });
  const app = await browser.newPage();
  await app.goto(server.url);
  await app.waitForFunction(() => window.App?.walks && App.walks.LIST.every((w) => w.soon || App.walks.guide(w.id)));
  const ids = await app.evaluate(() => App.walks.LIST.filter((w) => !w.soon).map((w) => w.id));
  const shot = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const id of ids) {
    const w = json(`data/${id}.json`);
    for (const at of pages(id)) for (const lang of LANGS) {
      mkdirSync(join(ROOT, 'w', at), { recursive: true });
      const words = await app.evaluate(([id, lang]) => { document.querySelector(`[data-lang=${lang}]`).click(); return App.walks.card(App.walks.on(App.walks.guide(...id.split('/')), id.split('/')[1])); }, [at, lang]);
      writeFileSync(join(ROOT, `w/${at}/${lang}.html`), page(id, at, lang, words, url));
    }
    await shot.setContent(picture(w, `data:image/jpeg;base64,${readFileSync(join(ROOT, `data/${id}/${w.cover}.jpg`)).toString('base64')}`, mascot));
    await shot.screenshot({ path: join(ROOT, `w/${id}/card.jpg`), type: 'jpeg', quality: 78 });
    console.log(`w/${id}/`);
  }
  await browser.close();
  await server.close();
}
