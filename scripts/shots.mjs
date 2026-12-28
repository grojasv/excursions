// Phone screenshots of the app for the README: node scripts/shots.mjs [outDir]
// Takes the island, a step and a postcard at 390 × 844 (deviceScaleFactor 3), English UI, light theme, from this copy,
// then frames them into docs/phones.png. The single shots stay in outDir (default: a temporary folder) to look at.
// Change the screens below when they change: pick the two or three most attractive ones, with the mascot in at least one.
import { chromium } from 'playwright-core';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve, ROOT } from './serve.mjs';
import { frame } from './frame.mjs';

const ID = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const ID = '([^']+)'/)[1];
const STORE = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const STORE = '([^']+)'/)[1]; // the storage prefix
const out = process.argv[2] || mkdtempSync(join(tmpdir(), `${ID}-shots-`));
const server = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'en-GB', colorScheme: 'light', hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'no-preference' });
const page = await ctx.newPage();
// English (the README is), muted.
await page.addInitScript((id) => {
  if (localStorage.getItem(`${id}.lang`)) return;
  for (const [k, v] of Object.entries({ lang: 'en', mute: true })) localStorage.setItem(`${id}.${k}`, JSON.stringify(v));
}, STORE);
// A real phone has a status bar on top (env(safe-area-inset-top)); the frame's camera pill stands for it, so leave it room.
const shot = async (name) => { await page.addStyleTag({ content: '.top { padding-top: 40px !important; }' }); await page.evaluate(() => dispatchEvent(new Event('resize'))); await page.waitForTimeout(500); await page.screenshot({ path: join(out, `${name}.png`) }); };

// The island with every other walk done, a step with its task, and a postcard.
const open = async (query) => {
  await page.goto(`${server.url}?season=none${query}`);
  await page.locator('#intro').waitFor({ state: 'detached' });
  await page.locator('.isle .place-card h1').waitFor();
};
await open('');
const done = await page.evaluate(() => App.walks.LIST.map((w) => w.id).filter((id) => App.walks.guide(id)).filter((_, i) => i % 2 === 0).join());
await open(`&done=${done}`);
await page.locator('.wash').waitFor();
await page.waitForTimeout(400);
await shot('1-home');
await open('');
await page.evaluate(() => (location.hash = '#/step/punta-amer/3'));
await page.waitForSelector('.instruction');
await page.waitForTimeout(400);
await shot('2-step');
await page.click('[data-act=claim]');
await page.click('[data-act=postcard]');
await page.waitForFunction(() => document.querySelector('#preview')?.getContext('2d').getImageData(0, 0, 1, 1).data[3]);
await page.waitForTimeout(1000);
await shot('3-postcard');

await browser.close(); await server.close();
await frame(join(ROOT, 'docs', 'phones.png'), ['1-home', '2-step', '3-postcard'].map((n) => ({ file: join(out, `${n}.png`) })));
console.log(`docs/phones.png (single shots in ${out})`);
