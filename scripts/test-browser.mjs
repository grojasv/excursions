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
  { width = 390, height = 844, dark = false, motion = 'no-preference', sw = false, setup, text = 100 } = {},
  fn,
) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  const ctx = await browser.newContext({
    viewport: { width, height },
    colorScheme: dark ? 'dark' : 'light',
    reducedMotion: motion,
    locale: 'es-ES',
    hasTouch: true,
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
  await page.locator('.hero').waitFor({ state: 'attached' });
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
    await page.locator('.hero').waitFor();
    assert.ok(
      !(await playing(page)) && !(await page.locator('#intro').count()),
      'a reload in the same session does not replay it',
    );
    await page.goto(`${URL_}?intro`);
    await page.locator('#intro').waitFor();
    assert.ok(await playing(page), '?intro forces the intro');
    await page.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 3000 }); // it ends by itself, in about 2 s
    await page.locator('.mainTile').click(); // the hub works after the intro: nothing left on top of it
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
    const cache = await page.evaluate(() =>
      caches.keys().then((k) => k.filter((n) => !n.endsWith('-speech'))),
    ); // recorded voice clips live in their own cache, kept across releases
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
    await page.locator('.hero').waitFor();
    assert.equal(await page.evaluate(() => window.__same), undefined, 'reloaded once the app was free');
    assert.deepEqual(
      await page.evaluate(() => caches.keys().then((k) => k.filter((n) => !n.endsWith('-speech')))),
      [`${ID}-${VERSION}-next`],
      'the old cache is gone',
    );
    bumped = false;
    await ctx.setOffline(true);
    await page.reload();
    await page.locator('.hero').waitFor();
    await page.goto(`${URL_}#/walk`);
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
      const src = await page.locator('.viewer img').evaluate(async (img) => {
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
      await page.waitForSelector('.dots .chosen:nth-child(' + i + ')');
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
  'town, location denial, languages, claim, draft, media, PNG and backup round trip',
  { motion: 'reduce' },
  async (page, ctx) => {
    await ctx.grantPermissions([]);
    await hub(page);
    const click = (k) => page.click('[data-act="' + k + '"]');
    assert.equal(await page.locator('.catalog a').count(), 1);
    await click('gps');
    await page.waitForSelector('#error:not(:empty)');
    await page.selectOption('#town', 'Inca');
    assert.match(await page.innerText('.origin'), /Inca/);
    await click('change');
    await ctx.grantPermissions(['geolocation']);
    await ctx.setGeolocation({ latitude: 39.793156, longitude: 2.963417 });
    await click('gps');
    await page.waitForSelector('[data-act=change]');
    assert.match(await page.innerText('.origin'), /0,0 km/);
    for (const lang of ['en', 'ca', 'es']) {
      await page.click('[data-lang=' + lang + ']');
      assert.equal(await page.getAttribute('html', 'lang'), lang);
    }
    await page.click('.mainTile');
    await page.click('[href="#/step/4"]');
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
    assert.equal(await page.evaluate(async () => (await Journal.all()).length), 1);
    await page.click('.nav a:last-child');
    page.once('dialog', (d) => d.accept());
    await click('new');
    await page.waitForSelector('.earned');
    assert.equal(await page.evaluate(async () => (await Journal.all()).length), 2);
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
for (const [width, height, text = 100] of [
  [360, 640],
  [390, 844],
  [412, 915],
  [640, 360],
  [844, 390],
  [360, 640, 130],
  [390, 844, 160],
]) {
  for (const dark of [false, true])
    await test('layout', { width, height, dark, text, motion: 'reduce' }, async (page) => {
      await hub(page);
      const check = async (selector) => {
        await page.waitForSelector(selector);
        const clipped = await page.evaluate(() =>
          [...document.querySelectorAll('main, .top, .nav, main a, main button, main h1, .tile')]
            .filter((e) => e.scrollWidth > e.clientWidth + 3)
            .map((e) => e.outerHTML.slice(0, 60)),
        );
        assert.deepEqual(clipped, [], selector + ' ' + clipped.join());
      };
      await check('.catalog');
      await page.click('.mainTile');
      await check('ol');
      await page.click('[href="#/step/4"]');
      await check('.dots');
      await page.click('[data-act=claim]');
      await check('.earned');
      await page.click('[data-act=draw]');
      await check('#pad');
      await page.click('.back');
      await page.click('[data-act=postcard]');
      await check('#preview');
      await page.click('.nav a:last-child');
      await check('.entry');
    });
}
await browser.close();
await server.close();
console.log({ passed, failed });
if (failed) process.exit(1);
