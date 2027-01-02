import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { serve, ROOT } from './serve.mjs';

let chromium;
try {
  ({ chromium } = await import('playwright-core'));
} catch {
  console.error('playwright-core is missing: run `npm install` first');
  process.exit(1);
}

const ID = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const ID = '([^']+)'/)[1];
const STORE = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const STORE = '([^']+)'/)[1]; // the storage prefix
const VERSION = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const VERSION = '([^']+)'/)[1];
let bumped = false; // the update test flips this to serve a newer sw.js
const server = await serve({
  rewrite: (file, body) =>
    bumped && file === '/sw.js'
      ? body.toString().replace(/const CACHE = '([^']+)'/, "const CACHE = '$1-next'")
      : body,
});
const URL_ = server.url;
const browser = await chromium.launch({ channel: 'chrome' });

let passed = 0,
  failed = 0;
// text: the player's text size in per cent (130 = 130 %): the browser's default font size, as a text-size setting sets it.
// It reaches what the app sizes in rem/em (so the app writes its font sizes in rem/em, not px, on html and body).
// ONLY=<regular expression> runs only the tests whose name matches (while working on one feature).
async function test(
  name,
  { width = 390, height = 844, dark = false, motion = 'no-preference', sw = false, setup, text = 100, mobile = false } = {},
  fn,
) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  const ctx = await browser.newContext({
    viewport: { width, height },
    colorScheme: dark ? 'dark' : 'light',
    reducedMotion: motion,
    locale: 'es-ES',
    hasTouch: true,
    isMobile: mobile,
    serviceWorkers: sw ? 'allow' : 'block',
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  // Muted, so the test makes no noise; the first-paint probe records what the first frame would show.
  await page.addInitScript(
    ([id, s]) => {
      try {
        if (!sessionStorage.getItem('test.init')) {
          sessionStorage.setItem('test.init', '1');
          localStorage.setItem(`${id}.mute`, 'true');
          for (const [k, v] of Object.entries(s || {})) localStorage.setItem(`${id}.${k}`, JSON.stringify(v));
        }
      } catch {
        /* about:blank and data: pages have no storage */
      }
      // The first frame that can show the hub's top bar. A frame can run before <html> or .top exist, while the blocking
      // kit/intro.js in <head> still loads, or before a stylesheet has loaded: nothing of the app can be painted then (a pending
      // stylesheet blocks rendering), so such a frame is skipped; on a busy runner it read .top unstyled and failed the test (1.3.2).
      const probe = () => {
        const top = document.documentElement && document.querySelector('.top');
        if (!top || [...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => !l.sheet)) {
          requestAnimationFrame(probe);
          return;
        }
        window.__firstFrame = {
          intro: document.documentElement.classList.contains('kit-intro'),
          hubShown: getComputedStyle(top).visibility !== 'hidden',
        };
      };
      requestAnimationFrame(probe);
    },
    [STORE, setup],
  );
  if (text !== 100)
    await (
      await ctx.newCDPSession(page)
    ).send('Page.setFontSizes', {
      fontSizes: { standard: Math.round((16 * text) / 100), fixed: Math.round((13 * text) / 100) },
    });
  try {
    await fn(page, ctx);
    assert.deepEqual(errors, [], 'page errors');
    passed++;
  } catch (e) {
    failed++;
    console.error(
      `✗ ${name} (${width}×${height}${dark ? ' dark' : ''}${text !== 100 ? ` text ${text} %` : ''})\n  ${e.message.split('\n').slice(0, 8).join('\n  ')}`,
    );
  }
  await ctx.close();
}

// ---------- helpers ----------
const playing = (page) => page.evaluate(() => document.documentElement.classList.contains('kit-intro'));
const stored = (page, k) =>
  page.evaluate(([id, key]) => JSON.parse(localStorage.getItem(`${id}.${key}`)), [STORE, k]);
async function hub(page, url = URL_) {
  // open the app and wait until the intro (if any) is over
  await page.goto(url);
  await page.locator('.isle .place-card h1').waitFor({ state: 'attached' });
  await page.waitForFunction(
    () => !document.documentElement.classList.contains('kit-intro') && !document.getElementById('intro'),
    null,
    { timeout: 4000 },
  );
}
await test(
  'intro: plays with no flash of the hub, a tap skips it, no replay, ?intro forces it, the hub works after',
  {},
  async (page) => {
    await page.goto(URL_);
    await page.locator('#intro').waitFor();
    assert.ok(await playing(page), 'the intro plays when the app opens');
    const first =
      (await page.evaluate(() => window.__firstFrame)) ??
      (await (await page.waitForFunction(() => window.__firstFrame)).jsonValue());
    assert.ok(first.intro && !first.hubShown, `the first frame hides the hub (${JSON.stringify(first)})`);
    assert.equal(
      await page.locator('.top').evaluate((e) => getComputedStyle(e).visibility),
      'hidden',
      'the hub is hidden under the intro',
    );
    await page.mouse.click(8, 600); // a tap anywhere
    assert.ok(!(await playing(page)), 'a tap skips the intro');
    await page.locator('#intro').waitFor({ state: 'detached', timeout: 600 });
    await page.reload();
    await page.locator('.isle .place-card h1').waitFor();
    assert.ok(
      !(await playing(page)) && !(await page.locator('#intro').count()),
      'a reload in the same session does not replay it',
    );
    await page.goto(`${URL_}?intro`);
    await page.locator('#intro').waitFor();
    assert.ok(await playing(page), '?intro forces the intro');
    await page.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 3000 }); // it ends by itself, in about 2 s
    await page.locator('.place-card .btn').click(); // the hub works after the intro: nothing left on top of it
    await page.locator('ol').waitFor();
  },
);
await test(
  'updates: no reload on first install, waits while busy, reloads once, works offline',
  { sw: true },
  async (page, ctx) => {
    bumped = false;
    await hub(page);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 });
    await page.evaluate(() => {
      window.__same = 1;
    });
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => window.__same), 1, 'the first install does not reload the page');
    // Recorded voice clips and the walks' photos live in caches of their own, kept across releases.
    const cache = await page.evaluate(() => caches.keys().then((k) => k.filter((n) => !/-(speech|photos)$/.test(n))));
    await page.goto(`${URL_}#/walk/ufanes`);
    await page.waitForFunction(() => document.getElementById('offline')?.textContent.startsWith('✓'), null, { timeout: 9000 });
    const photos = () => page.evaluate(async (id) => (await (await caches.open(`${id}-photos`)).keys()).length, ID);
    assert.equal(await photos(), 11, 'opening a walk stores its photos');
    await page.goto(`${URL_}#/`);
    assert.deepEqual(cache, [`${ID}-${VERSION}`], 'the cache is named after the version');
    bumped = true; // a new release is out
    await page.evaluate(() => {
      App.busy(true);
      document.dispatchEvent(new Event('visibilitychange'));
    }); // the app comes back to the screen
    await page.waitForFunction(
      (v) => navigator.serviceWorker.controller && caches.keys().then((k) => k.includes(v)),
      `${ID}-${VERSION}-next`,
      { timeout: 8000, polling: 200 },
    );
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.__same), 1, 'no reload while the app is busy');
    const reloaded = page.waitForEvent('load', { timeout: 5000 });
    await page.evaluate(() => App.busy(false));
    await reloaded;
    await page.locator('.isle .place-card h1').waitFor();
    assert.equal(await page.evaluate(() => window.__same), undefined, 'reloaded once the app was free');
    assert.deepEqual(
      await page.evaluate(() => caches.keys().then((k) => k.filter((n) => !/-(speech|photos)$/.test(n)))),
      [`${ID}-${VERSION}-next`],
      'the old cache is gone',
    );
    assert.equal(await photos(), 11, 'a new version keeps the photos');
    bumped = false;
    await ctx.setOffline(true);
    await page.reload();
    await page.locator('.isle .place-card h1').waitFor();
    for (const img of ['.pencil', '.cover img']) await page.locator(img).evaluate((i) => i.decode());
    await page.goto(`${URL_}#/walk`); // the address from when there was one walk
    await page.locator('ol li').first().waitFor();
    assert.equal(await page.locator('ol li').count(), 6, 'offline, the app and its data load from the cache');
    await page.click('[data-image="map"]');
    await page.locator('.viewer img').evaluate((img) => img.decode());
    await page.click('.viewer .zoom');
    await page.waitForSelector('.viewer .enlarged');
    await page.keyboard.press('Escape');
    await page.click('[data-image="gate"]');
    const seen = new Set();
    for (let i = 0; i < 8; i++) {
      const src = await page.locator('.viewer .frame').evaluate(async (frame) => {
        const x = frame.getBoundingClientRect().x;
        const img = [...frame.children].find((s) => Math.abs(s.getBoundingClientRect().x - x) < 2).firstElementChild;
        await img.decode();
        return img.src;
      });
      seen.add(src);
      assert.ok(await page.innerText('.viewer .credit'));
      await page.keyboard.press('ArrowRight');
    }
    assert.equal(seen.size, 8);
    await page.click('.dismiss');
    for (let i = 1; i <= 6; i++) {
      await page.goto(URL_ + '#/step/' + i);
      await page.waitForFunction((n) => document.querySelectorAll('.dots .on').length === n, i);
      await page.waitForSelector('.discovery strong');
      await page
        .locator('.field-photo img')
        .first()
        .evaluate((img) => img.decode());
    }
    await page.goto(URL_ + '#/step/4');
    await page.locator('#aquifer img').evaluate((img) => img.decode());
    await page.click('[data-weather="rain"]');
    assert.match(
      await page.locator('#aquifer img').evaluate(async (img) => {
        await img.decode();
        return img.src;
      }),
      /rain.jpg$/,
    );
    await ctx.setOffline(false);
  },
);
await test(
  'languages, claim, draft, media, PNG and backup round trip',
  { motion: 'reduce' },
  async (page, ctx) => {
    await hub(page);
    await page.click('[data-place=ufanes]');
    const click = (k) => page.click('[data-act="' + k + '"]');
    for (const lang of ['en', 'ca', 'es']) {
      await page.click('[data-lang=' + lang + ']');
      assert.equal(await page.getAttribute('html', 'lang'), lang);
    }
    await page.locator('.place-card .btn').click();
    await page.click('[href="#/step/ufanes/4"]');
    await click('claim');
    await page.waitForSelector('.earned');
    await click('draw');
    const box = await page.locator('#pad').boundingBox();
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 90, box.y + 90);
    await page.mouse.up();
    await page.waitForFunction(async () => (await Journal.all())[0].draft.length === 1);
    await page.reload();
    await page.waitForSelector('#pad');
    await click('save');
    await page.waitForSelector('figure');
    await page.setInputFiles('#file', join(ROOT, 'icons/icon-192.png'));
    await page.waitForSelector('figure:nth-child(2)');
    await click('postcard');
    const ready = () => page.waitForSelector('[data-act=share]:enabled');
    const png = () => page.locator('#preview').evaluate((c) => c.toDataURL());
    await ready();
    assert.equal(await page.isChecked('#include'), true);
    assert.equal(await page.locator('#choices [aria-pressed=true]').count(), 2);
    const all = await png();
    await page.click('#choices summary');
    await page.locator('#choices button').first().click();
    await ready();
    const photoOnly = await png();
    assert.notEqual(photoOnly, all);
    await page.click('#include');
    await ready();
    const stampOnly = await png();
    assert.notEqual(stampOnly, photoOnly);
    await page.click('#include');
    await ready();
    assert.equal(await png(), photoOnly);
    await page.locator('#choices button').first().click();
    await ready();
    assert.equal(await png(), all);
    await page.evaluate(() => {
      Object.defineProperties(navigator, {
        canShare: { configurable: true, value: ({ files }) => files.length === 1 },
        share: {
          configurable: true,
          value: async ({ files }) => {
            window.shared = await new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.readAsDataURL(files[0]);
            });
          },
        },
      });
    });
    await click('share');
    await page.waitForFunction(() => window.shared);
    assert.equal(await page.evaluate(() => window.shared), all);
    const [dl] = await Promise.all([page.waitForEvent('download'), click('download')]);
    assert.equal(readFileSync(await dl.path()).toString('base64'), all.split(',')[1]);
    await page.click('.nav a:last-child');
    await page.evaluate(() => {
      delete navigator.canShare;
      delete navigator.share;
    });
    await click('backup');
    const [copy] = await Promise.all([page.waitForEvent('download'), page.click('.kit-bk-export')]);
    const data = JSON.parse(readFileSync(await copy.path()));
    assert.equal(data.extra[0].media.length, 2);
    await page.locator('.kit-bk-import input').setInputFiles({
      name: 'copy.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await Promise.all([page.waitForEvent('load'), page.click('.kit-bk-yes')]);
    await page.waitForSelector('.entry');
    await page.goto(URL_ + '#/walk');
    await click('claim');
    await page.waitForSelector('figure:nth-child(2)');
    assert.equal(await page.evaluate(async () => (await Journal.all()).length), 1, 'the same day opens the same page');
  },
);
await test('dated impression, drawing-only visits and larger albums', { motion: 'reduce' }, async (page) => {
  await hub(page);
  const id = '1700000000000';
  await page.evaluate(async (id) => {
    const c = document.createElement('canvas'),
      ctx = c.getContext('2d');
    ctx.fillStyle = 'red';
    ctx.fillRect(0, 0, c.width, c.height);
    await Journal.put({
      walk: 'ufanes',
      id,
      date: '2024-02-29',
      draft: [],
      media: [{ kind: 'art', src: c.toDataURL() }],
    });
  }, id);
  await page.goto(URL_ + '#/visit/' + id);
  assert.match(await page.getAttribute('.earned .stamp', 'aria-label'), /29\.02\.2024/);
  await page.click('[data-act=postcard]');
  await page.waitForSelector('[data-act=share]:enabled');
  assert.equal(await page.locator('#choices [aria-pressed=true]').count(), 1);
  await page.evaluate(async (id) => {
    const v = await Journal.get(id);
    v.media = Array(7).fill(v.media[0]);
    await Journal.put(v);
  }, id);
  await page.reload();
  await page.waitForSelector('[data-act=share]:enabled');
  assert.equal(await page.locator('#choices [aria-pressed=true]').count(), 7);
  assert.ok(await page.locator('#preview').evaluate((c) => c.height > 1400));
  await page.click('#include');
  await page.waitForSelector('[data-act=share]:enabled');
  assert.equal(await page.locator('#preview').evaluate((c) => c.height), 1080);
  await page.reload();
  await page.waitForSelector('[data-act=share]:enabled');
  assert.ok(await page.isChecked('#include'));
});
// A second walk, ready whatever is on the list today: Ses Fonts Ufanes under another name.
const secondWalk = (page) =>
  page.evaluate(() => {
    delete App.walks.LIST.find((w) => w.id === 'cuber').soon;
    App.data.cuber = { ...App.data.ufanes, id: 'cuber', name: 'Segona', town: 'Escorca', prompt: { es: '¿Qué ves?', ca: 'Què veus?', en: 'What can you see?' } };
    App.route();
  });
const OLD = { id: '1700000000000', date: '2023-11-14', walk: 'ufanes', media: [], draft: [] }; // a visit as 0.3 saved it

await test('a walk ends, its postcard can be shared on a small phone, and Back closes the sheet', { motion: 'reduce', width: 360, height: 640 }, async (page) => {
  await hub(page);
  const step = (n) => page.goto(`${URL_}#/step/boquer/${n}`);
  await step(6);
  await page.click('.bar [data-act=claim]');
  await page.waitForSelector('.earned .stamp');
  await step(7);
  assert.equal(await page.locator('[data-act=claim]').count(), 0); // the stamp is won: nothing asks for it again
  await page.click('.bar .btn[href^="#/visit/"]');
  await page.waitForSelector('.earned .stamp');
  await page.evaluate(async () => {
    const [v] = await Journal.all();
    const c = Object.assign(document.createElement('canvas'), { width: 60, height: 80 });
    await Journal.put({ ...v, date: '2026-01-02', media: [{ kind: 'photo', src: c.toDataURL('image/jpeg') }] });
  });
  await page.click('[data-act=postcard]');
  await page.waitForSelector('[data-act=share]:enabled');
  const [share, nav] = await page.evaluate(() => ['[data-act=share]', '#nav'].map((q) => document.querySelector(q).getBoundingClientRect()).map((r) => [r.top, r.bottom]));
  assert.ok(share[1] <= nav[0], 'Share is above the tabs, with a photo in the postcard');
  await step(6);
  await page.click('.bar [data-act=claim]'); // another day: a new page?
  await page.waitForSelector('dialog.kit-sheet[open]');
  await page.goBack();
  await page.waitForFunction(() => !document.querySelector('dialog.kit-sheet[open]'));
});
await test('an old visit, an old backup and a visit of an unknown walk all stay', { motion: 'reduce' }, async (page) => {
  await hub(page);
  const restore = async (extra) => {
    await page.goto(`${URL_}#/book`);
    await page.click('[data-act=backup]');
    await page.locator('.kit-bk-import input').setInputFiles({
      name: 'copy.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ rvlabs: 'backup', app: ID, version: '0.3.1', prefix: STORE, data: { lang: 'ca' }, extra })),
    });
    await Promise.all([page.waitForEvent('load'), page.click('.kit-bk-yes')]);
  };
  await restore([OLD]);
  await page.locator('.entry').click();
  assert.match(await page.getAttribute('.earned .stamp', 'aria-label'), /Ses Fonts Ufanes 14\.11\.2023/);
  await page.click('[data-act=see]');
  await page.locator('.spot.done[data-place=ufanes]').waitFor();
  await page.locator('.wash').waitFor(); // its corner is in colour
  await restore([OLD, { ...OLD, id: '1800000000000', walk: 'a-walk-from-later' }]);
  await page.locator('.entry').first().click(); // the newest: the one this version does not know
  await page.waitForSelector('.earned');
  assert.equal(await page.evaluate(async () => (await Journal.all()).length), 2);
});

await test('a visit can be deleted from the footer (More); the others stay and the island goes back to pencil', { width: 360, height: 640, motion: 'reduce' }, async (page) => {
  await hub(page);
  const more = () => page.click('#foot .kit-more-btn');
  const row = (name) => page.locator('.forget li', { hasText: name });
  const ids = () => page.evaluate(async () => (await Journal.all()).map((v) => v.id));
  await page.goto(`${URL_}#/book`);
  await more();
  await page.waitForSelector('.kit-more-backup .kit-bk-import');
  assert.equal(await page.locator('.forget').count(), 0); // nothing to delete yet
  await page.click('.kit-sheet-x');
  await page.evaluate(async (old) => {
    await Journal.put(old);
    await Journal.put({ ...old, id: '1700000000001', walk: 'cura' });
    await Journal.put({ ...old, id: '1700000000002', walk: 'cura', date: '2023-11-15' });
    App.store.set('trail', { cura: { way: 'short', stop: 2 }, ufanes: { stop: 1 } });
    App.store.set('colour', 'cura');
  }, OLD);
  await page.goto(`${URL_}#/visit/1700000000001`);
  await page.waitForSelector('.earned');
  await more();
  await page.click('.forget summary');
  assert.equal(await page.locator('.forget li').count(), 3);
  page.once('dialog', (d) => d.dismiss());
  await row('15 de').locator('button').click();
  assert.equal((await ids()).length, 3); // asked, and the answer was no
  page.on('dialog', (d) => d.accept());
  await row('15 de').locator('button').click();
  await page.waitForFunction(() => document.querySelectorAll('.forget li').length === 2); // the sheet stays open for the next one
  assert.equal(await page.evaluate(() => App.store.get('trail').cura.way), 'short'); // it still has a page
  await row('Cura').locator('button').click();
  await page.waitForFunction(() => location.hash === '#/book' && !document.querySelector('.kit-sheet') && document.querySelectorAll('.entry').length === 1);
  assert.deepEqual(await ids(), [OLD.id]);
  assert.deepEqual(await page.evaluate(() => [App.store.get('trail'), App.store.get('colour')]), [{ ufanes: { stop: 1 } }, null]);
  await page.goto(`${URL_}#/`);
  await page.locator('.spot.done[data-place=ufanes]').waitFor();
  assert.equal(await page.locator('.spot.done').count(), 1);
});

await test('the stories of the stops play Sargui’s recordings, and a walk’s come down when its page is opened', { motion: 'reduce' }, async (page) => {
  await hub(page);
  for (const lang of ['ca', 'es', 'en']) {
    await page.goto(`${URL_}#/`);
    await page.click(`[data-lang=${lang}]`);
    await page.goto(`${URL_}#/walk/boquer`);
    const stories = await page.evaluate((l) => Object.values(App.data.boquer.guide).map((g) => [g.title, g.story, g.prompt].map((x) => x[l].replace(/([^.!?…])$/, '$1.')).join(' ')), lang);
    assert.ok(await page.evaluate(([list, l]) => list.every((x) => Kit.speech.has(x, l)), [stories, lang]), `${lang}: every story of the walk is recorded`);
    await page.waitForFunction(async ([list, l]) => {
      const { clips } = await Kit.speech.load(), have = new Set((await (await caches.open(`${App.ID}-speech`)).keys()).map((r) => r.url.split('/speech/')[1]));
      return list.flatMap(Kit.speech.sentences).every((s) => have.has(clips[l][Kit.speech.key(s)]));
    }, [stories, lang]);
  }
});

await test('two walks do not mix; another day asks before a new page', { motion: 'reduce' }, async (page) => {
  await page.route('**/data/cuber/*', (route) => route.fulfill({ path: join(ROOT, 'data/ufanes/dry.jpg') }));
  await hub(page);
  await secondWalk(page);
  await page.evaluate((v) => Journal.put(v), OLD);
  await page.goto(`${URL_}#/step/cuber/4`);
  await page.click('.bar [data-act=claim]');
  await page.waitForSelector('.earned');
  assert.equal(await page.innerText('.page h1'), 'Segona');
  await page.click('[data-act=draw]');
  assert.equal(await page.innerText('h1.ask'), '¿Qué ves?');
  await page.goto(`${URL_}#/walk/ufanes`);
  await page.click('[data-act=claim]');
  await page.click('.kit-sheet .btn.ghost'); // the old page
  assert.match(await page.getAttribute('.earned .stamp', 'aria-label'), /14\.11\.2023/);
  await page.goto(`${URL_}#/walk/ufanes`);
  await page.click('[data-act=claim]');
  await page.click('.kit-sheet .btn:not(.ghost)');
  await page.waitForFunction(() => document.querySelector('.earned .stamp') && !document.querySelector('.kit-sheet'));
  await page.click('.nav a:last-child');
  await page.waitForSelector('.entry');
  assert.deepEqual(await page.locator('.entry h2').allInnerTexts(), ['Ses Fonts Ufanes', 'Segona', 'Ses Fonts Ufanes'], 'newest first');
  await page.click('.nav a:first-child');
  await page.locator('.isle').waitFor();
  assert.equal(await page.locator('.spot.done').count(), 2);
});

await test('the colour moment: seen once, saved before it starts, and it ends in colour with Sargui cheering', {}, async (page) => {
  await hub(page);
  await page.goto(`${URL_}#/step/ufanes/4`);
  await page.click('[data-act=claim]');
  await page.click('[data-act=see]');
  await page.waitForSelector('.isle.playing');
  assert.equal(await page.locator('.spot.done .rim').count(), 0, 'first the island as it was');
  // Saved as soon as the pictures are ready, some 20 ms after .playing: a reload from here on shows it finished.
  await page.waitForFunction((k) => localStorage.getItem(k) === 'null', `${STORE}.colour`, { timeout: 1000 });
  assert.equal(await page.locator('.isle.playing').count(), 1, 'and the colour is still spreading');
  await page.waitForSelector('.isle:not(.playing)', { timeout: 9000 });
  assert.equal(await page.locator('.spot.done .rim').count(), 1);
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.wash')].every((c) => getComputedStyle(c).opacity === '1')));
  assert.ok(await page.locator('#heroMascot .pose-cheer').count());
  await page.reload();
  await page.waitForSelector('.wash');
  assert.equal(await page.locator('.isle.playing').count(), 0, 'only once');
  // The debug address shows places as done and saves nothing.
  await page.goto(`${URL_}?done=${await page.evaluate(() => App.walks.LIST.map((w) => w.id).join())}`);
  await page.waitForSelector('.isle.all');
  assert.equal(await page.evaluate(async () => (await Journal.all()).length), 1);
});

await test('the app can be shared from the island (top bar) and from the footer of the other pages', { width: 360, height: 640, motion: 'reduce' }, async (page) => {
  await page.addInitScript(() => { window.sent = []; navigator.share = async (o) => { window.sent.push(o.url); }; });
  await hub(page);
  await page.click('#shareBtn');
  await page.click('.nav a:last-child');
  await page.click('.foot .kit-share-app');
  assert.equal(await page.locator('#shareBtn').isVisible(), false, 'one at a time');
  assert.deepEqual(await page.evaluate(() => window.sent), [URL_, URL_], 'the front page, never the screen');
});
await test('a walk can be shared: its own link, words and page for chats, on the route that is chosen', { width: 360, height: 640, motion: 'reduce' }, async (page) => {
  await page.addInitScript(() => { window.sent = []; navigator.share = async (o) => { window.sent.push(o); }; });
  await hub(page);
  await page.goto(`${URL_}#/walk/freu`);
  await page.click('[data-act=send]');
  assert.equal(await page.locator('.foot .kit-share-app').isVisible(), false, 'here "share" is always the walk');
  await page.goto(`${URL_}#/walk/cura`);
  await page.click('[data-act=send]');
  await page.click('.ways [data-way=short]');
  await page.click('[data-act=send]');
  await page.click('.ways [data-way=""]');
  await page.click('[data-act=send]');
  const sent = await page.evaluate(() => window.sent);
  assert.deepEqual(sent.map((s) => s.url), [`${URL_}w/freu/es.html`, `${URL_}w/cura/es.html`, `${URL_}w/cura/short/es.html`, `${URL_}w/cura/es.html`]);
  assert.match(sent[0].text, /Es Salt des Freu, Orient\. 3 km · .* · Media\./);
  assert.match(sent[1].text, /1 km · 30–45 min · Fácil\n.*5,3 km · 2,5–3,5 h · Media\n/);
  assert.match(sent[2].text, /\(De Cura a la cueva\)\. 1 km · 30–45 min · Fácil\.\n📍 Aparcamiento/);
  assert.match(sent[3].text, /\(La vuelta entera\)\. 5,3 km/, 'the route they tapped, and only that one');
  assert.doesNotMatch(sent[2].text + sent[3].text, /•/);
  await page.goto(sent[0].url);
  await page.waitForURL(`${URL_}#/walk/freu`);
  await page.goto(sent[2].url);
  await page.waitForURL(`${URL_}#/walk/cura/short`);
  await page.waitForSelector('.ways [data-way=short][aria-pressed=true]');
});
await test('the phone that has the app opens a shared walk offline', { sw: true }, async (page, ctx) => {
  await hub(page);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 });
  await page.goto(`${URL_}#/walk/cura`); // its photos are stored now
  await page.waitForFunction(() => document.getElementById('offline')?.textContent.startsWith('✓'), null, { timeout: 9000 });
  await ctx.setOffline(true);
  await page.goto(`${URL_}w/cura/short/ca.html`);
  await page.waitForSelector('.ways [data-way=short][aria-pressed=true]');
  await ctx.setOffline(false);
});
await test('choosing a route changes its stops, its start and its length; the stamp is the same', { width: 360, height: 640, motion: 'reduce' }, async (page) => {
  await hub(page);
  await page.goto(`${URL_}#/walk/cura`);
  await page.waitForSelector('.stops');
  assert.equal(await page.locator('.stops li').count(), 7);
  const there = () => page.getAttribute('.bar a[href*="google"]', 'href');
  const far = await there();
  await page.click('.ways [data-way=short]');
  assert.equal(await page.locator('.stops li').count(), 3);
  assert.notEqual(await there(), far, 'it starts somewhere else');
  await page.click('.bar a[href="#/step/cura/short/1"]');
  await page.click('.bar a[href="#/step/cura/short/2"]');
  await page.click('.bar a[href="#/step/cura/short/3"]');
  await page.click('.bar [data-act=claim]');
  await page.waitForSelector('.earned .stamp');
  await page.goto(`${URL_}#/step/cura/short/3`);
  await page.locator('.bar .btn[href^="#/visit/"]').waitFor();
  await page.click('.where .back');
  await page.waitForSelector('.ways [data-way=short][aria-pressed=true]');
  await page.goto(`${URL_}#/walk/cura/not-a-route`);
  await page.waitForSelector('.ways [data-way=""][aria-pressed=true]');
});
await test('the app remembers the route: the card opens it, and "Keep walking" goes on along it', { width: 360, height: 640, motion: 'reduce' }, async (page) => {
  await hub(page);
  const visit = async (hash) => {
    await page.goto(`${URL_}#/step/${hash}`);
    await page.click('.bar [data-act=claim]');
    await page.waitForSelector('.earned .stamp');
  };
  const onward = page.locator('.page > a.btn.ghost[href^="#/step/"]');
  await visit('cura/short/3');
  assert.equal(await onward.count(), 0, 'the short route ends at the stamp');
  await page.goto(`${URL_}#/`);
  await page.click('[data-place=cura]');
  await page.locator('.place-card a[href="#/walk/cura/short"]').waitFor();
  await visit('punta-amer/castell/3');
  assert.equal(await onward.getAttribute('href'), '#/step/punta-amer/castell/4');
  await onward.click();
  await page.click('.bar a[href^="#/visit/"]');
  await page.waitForSelector('.earned .stamp');
  assert.equal(await onward.count(), 0, 'finished: nothing to go on with');
  await visit('freu/' + (await page.evaluate(() => App.walks.guide('freu').steps.findIndex(([x]) => x === App.walks.guide('freu').stamp) + 1)));
  assert.equal(await onward.count(), 1, 'a walk with one route goes on as before');
});
await test('Back closes an open photo and stays on the page, and so does its cross', { width: 360, height: 640, motion: 'reduce' }, async (page) => {
  await hub(page);
  await page.goto(`${URL_}#/walk/cura/short`);
  for (const close of [() => page.goBack(), () => page.click('.viewer .dismiss'), () => page.keyboard.press('Escape')]) {
    await page.click('.field-photo .open-image');
    await page.locator('.viewer[open]').waitFor();
    await close();
    await page.locator('.viewer').waitFor({ state: 'detached' });
    assert.match(page.url(), /#\/walk\/cura\/short$/);
    await page.waitForFunction(() => !history.state?.photo);
  }
  await page.goBack();
  await page.waitForFunction(() => !/walk/.test(location.hash));
});
await test('a finger swipes from photo to photo, and moves about a large one without leaving it', { width: 360, height: 640, mobile: true }, async (page, ctx) => {
  await hub(page);
  await page.goto(`${URL_}#/walk/boquer`);
  await page.click('.guide-tools .open-image >> nth=-1');
  await page.locator('.viewer[open]').waitFor();
  const cdp = await ctx.newCDPSession(page);
  const swipe = async (by) => {
    const b = await page.locator('.viewer .frame').boundingBox();
    const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y: Math.round(b.y + b.height / 2) }] });
    await touch('touchStart', 180 - by / 2);
    for (let i = 1; i <= 10; i++) {
      await touch('touchMove', 180 - by / 2 + (by * i) / 10);
      await page.waitForTimeout(12);
    }
    await touch('touchEnd');
  };
  const at = (n) => page.waitForFunction((x) => document.querySelector('.viewer [aria-live]').textContent.startsWith(`${x} /`), n);
  const seen = () => page.evaluate(() => {
    const f = document.querySelector('.frame').getBoundingClientRect();
    return [...document.querySelectorAll('.slide')].findIndex((s) => Math.abs(s.getBoundingClientRect().x - f.x) < 2) + 1;
  });
  const settled = (n) => page.waitForFunction((i) => Math.abs(document.querySelectorAll('.slide')[i - 1].getBoundingClientRect().x - document.querySelector('.frame').getBoundingClientRect().x) < 2, n);
  const title = () => page.textContent('#image-title');
  await at(1);
  const first = await title();
  await swipe(-200);
  await at(2);
  await settled(2);
  assert.notEqual(await title(), first);
  await swipe(200);
  await at(1);
  await settled(1);
  await swipe(200); // nothing before the first one
  await page.waitForTimeout(200);
  assert.equal(await seen(), 1);
  await page.click('.viewer-actions button >> nth=0'); // the arrow does go round
  assert.equal(await seen(), await page.locator('.slide').count());
  await page.click('.viewer-actions button >> nth=1');
  await at(1);
  await page.click('.viewer .frame');
  await page.locator('.slide.enlarged').waitFor();
  const before = await page.evaluate(() => document.querySelector('.enlarged').scrollLeft);
  await swipe(-120);
  assert.ok((await page.evaluate(() => document.querySelector('.enlarged').scrollLeft)) > before);
  assert.equal(await seen(), 1);
  await page.click('.viewer-actions button >> nth=1');
  await at(2);
  assert.equal(await page.locator('.slide.enlarged').count(), 0);
});

await test('a phone on its side sees one screen, and is where it was when it stands again', { width: 360, height: 640, mobile: true }, async (page) => {
  await hub(page);
  await page.goto(`${URL_}#/step/ufanes/2`);
  await page.waitForSelector('.instruction');
  await page.setViewportSize({ width: 640, height: 360 });
  await page.locator('.kit-turn[open] .mascot-svg').waitFor();
  await page.setViewportSize({ width: 360, height: 640 });
  await page.locator('.kit-turn').waitFor({ state: 'detached' });
  assert.equal(await page.locator('.dots .on').count(), 2);
});

// Every screen fits: nothing wider than the phone, the way on in sight, and on the island a tap of 44 px for every place.
for (const [width, height, text = 100, dark = false] of [
  [360, 640],
  [390, 844, 100, true],
  [1280, 720],
  [360, 640, 130],
  [390, 844, 160],
])
  await test('layout', { width, height, dark, text, motion: 'reduce' }, async (page) => {
    // Big text is checked with wide letters too: a phone's font can be a fifth wider than the Mac's (GitHub's is).
    if (text !== 100)
      await page.addInitScript(() =>
        addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('--font', 'Verdana, "DejaVu Sans", sans-serif')),
      );
    await hub(page);
    const check = async (selector, main) => {
      await page.waitForSelector(selector);
      const wrong = await page.evaluate((main) => {
        const out = [...document.querySelectorAll('html, .top, .nav, main a, main button:not(.spot), main h1, .place-card')]
          .filter((e) => e.scrollWidth > e.clientWidth + 3 && getComputedStyle(e).display !== 'inline')
          .map((e) => `too wide: ${e.outerHTML.slice(0, 60)}`);
        for (const e of document.querySelectorAll('main *:not(svg *)'))
          if (e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.picture')) out.push(`off the side: ${e.outerHTML.slice(0, 60)}`);
        const b = document.querySelector(main)?.getBoundingClientRect(),
          nav = document.querySelector('.nav').getBoundingClientRect().top;
        if (main && !(b && b.top >= 0 && b.bottom <= nav + 1)) out.push(`out of sight: ${main}`);
        return out;
      }, main);
      assert.deepEqual(wrong, [], selector);
    };
    const island = async () => {
      await check('.isle', '.place-card > .btn');
      const wrong = await page.evaluate(() => {
        const out = document.documentElement.scrollHeight > innerHeight + 1 ? ['the page scrolls'] : [];
        for (const b of document.querySelectorAll('.spot')) {
          const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
          if (r.width < 44) out.push(`${b.dataset.place} is ${r.width} px`);
          for (const [dx, dy] of [[0, 0], [-20, 0], [20, 0], [0, -20], [0, 20]])
            if (document.elementFromPoint(x + dx, y + dy)?.closest('.spot') !== b) out.push(`${b.dataset.place} is covered at ${dx},${dy} by ${document.elementFromPoint(x + dx, y + dy)?.outerHTML.slice(0, 50)}`);
        }
        return out;
      });
      assert.deepEqual(wrong, [], 'the island');
    };
    await island();
    await page.click('[data-place=ufanes]');
    await page.click('.place-card .btn');
    await check('ol', '.bar .btn:last-child');
    await page.goto(`${URL_}#/walk/cura/short`);
    await check('.ways', '.bar .btn:last-child');
    await page.goto(`${URL_}#/step/ufanes/4`);
    await check('.dots', '.bar [data-act=claim]');
    await page.click('[data-act=claim]');
    await check('.earned', '[data-act=see]');
    await page.click('[data-act=draw]');
    await check('#pad', '[data-act=save]');
    await page.click('.back');
    await page.click('[data-act=postcard]');
    await check('#preview');
    await page.click('.nav a:last-child');
    await check('.entry');
    await page.click('.nav a:first-child');
    await page.waitForSelector('.spot.done');
    await island();
  });
await browser.close();
await server.close();
console.log({ passed, failed });
if (failed) process.exit(1);
