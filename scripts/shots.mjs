// Phone screenshots of the app for the README: node scripts/shots.mjs [outDir]
// Takes the walks, springs and postcard at 390 × 844 (deviceScaleFactor 3), Catalan UI, light theme, from this copy,
// then frames them into docs/phones.png. The single shots stay in outDir (default: a temporary folder) to look at.
// Change the screens below for each app: pick the two or three most attractive ones, with the mascot in at least one.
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
// Catalan, muted.
await page.addInitScript((id) => {
  if (localStorage.getItem(`${id}.lang`)) return;
  for (const [k, v] of Object.entries({ lang: 'ca', mute: true })) localStorage.setItem(`${id}.${k}`, JSON.stringify(v));
}, STORE);
// A real phone has a status bar on top (env(safe-area-inset-top)); the frame's camera pill stands for it, so leave it room.
const shot = async (name) => { await page.addStyleTag({ content: '.top { padding-top: 40px !important; }' }); await page.screenshot({ path: join(out, `${name}.png`) }); };

await page.goto(server.url+'?season=none');
await page.locator('#intro').waitFor({state:'detached'});
await page.locator('.mainTile').waitFor();
await shot('1-home');
await page.click('.mainTile');
await page.click('[href="#/step/4"]');
await page.waitForSelector('.instruction');
await shot('2-springs');
await page.click('[data-act=claim]');
await page.click('[data-act=postcard]');
await page.waitForFunction(()=>document.querySelector('#preview')?.getContext('2d').getImageData(0,0,1,1).data[3]);
await page.waitForTimeout(1000);
await shot('3-postcard');

await browser.close(); await server.close();
await frame(join(ROOT, 'docs', 'phones.png'), ['1-home', '2-springs', '3-postcard'].map((n) => ({ file: join(out, `${n}.png`) })));
console.log(`docs/phones.png (single shots in ${out})`);
