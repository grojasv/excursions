// Records what Sargui says with his own voice, sentence by sentence: npm run speech -- <es|ca|en>. By hand, on a computer with the
// models (docs/SPEECH.md, "Sargui's voice"); the app and the tests never need it: a sentence with no clip is read by the phone.
//   --dry            what it would record, and what the voice would be given to say
//   --doubts         the clips the recogniser was not sure of, to listen to
//   --redo <key,…>   other takes of these
//   --only <text>    only the sentences that contain it
// It can be stopped at any time and run again: each clip is written down as soon as it is good. One language at a time: each takes
// about 6 GB of memory, and six real cores (THREADS) about half a minute a sentence.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createInterface } from 'node:readline';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { encode, respell, voiceTag } from '../kit/tools/speech.mjs';
import phrases from './phrases.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..');
const HOME = process.env.RVLABS_SPEECH_CACHE || join(homedir(), '.cache/rvlabs-speech/sargui');
const Speech = createRequire(import.meta.url)(join(ROOT, 'kit/speech.js'));
const GOOD = 0.15, SEEDS = [7, 42, 11, 23];
process.env.PATH = `${join(HOME, 'bin')}:${process.env.PATH}`; // its ffmpeg, where the computer has none
const argv = process.argv.slice(2), lang = argv[0], opt = (n) => argv[argv.indexOf(`--${n}`) + 1], flag = (n) => argv.includes(`--${n}`);
const json = (f, d) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d);
const save = (f, x) => { const n = `${f}.${process.pid}`; writeFileSync(n, `${JSON.stringify(x, null, 1)}\n`); renameSync(n, f); }; // whole or not at all
const { respell: words, ...voice } = json(join(HERE, 'config.json')).voices[lang] || {};
if (!voice.provider) { console.error('which language? npm run speech -- <es|ca|en>'); process.exit(2); }

// What the voice is given: numbers and hard names as the config spells them, and only the marks it knows.
export const spoken = (text) => {
  const say = respell(text, words).replace(/[«»“”"]/g, '').replace(/[’‘]/g, "'").replace(/\s*\(/g, ', ').replace(/\)/g, '').replace(/\s+-\s+|;/g, ', ').replace(/\s+/g, ' ').trim();
  if (/[\d²]/.test(say)) throw new Error(`a number with no words: add it to voices.${lang}.respell in speech/config.json: ${text}`);
  return say[0].toUpperCase() + say.slice(1);
};
const pool = json(join(ROOT, 'data/lines.json'));
const lines = () => Object.fromEntries(['es', 'ca', 'en'].map((l) => [l, Object.values(pool).flatMap((x) => x[l])]));
const all = new Map(phrases({ root: ROOT, lines })[lang].flatMap(Speech.sentences).map((text) => [Speech.key(text), { text, say: spoken(text) }]));

// takes.json: for each sentence, what was said, which take, and its score and what was heard when that was not good enough
const TAKES = join(HERE, 'takes.json'), MANIFEST = join(HERE, 'manifest.json');
const mine = json(TAKES, {})[lang] || {}, clips = json(MANIFEST, { clips: {} }).clips[lang] || {};
const reference = createHash('sha256').update(readFileSync(join(HERE, 'sargui.flac'))).digest('hex');
const tag = (say, seed) => createHash('sha256').update([voiceTag(voice), reference, say, seed].join('|')).digest('hex').slice(0, 6);
const file = (key, { say, seed }) => `${lang}/${key}-${tag(say, seed)}.m4a`;
const write = () => {
  const order = (x) => Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)));
  save(TAKES, { ...json(TAKES, {}), [lang]: order(mine) }); // two languages may be recording at once
  save(MANIFEST, { clips: { ...json(MANIFEST, { clips: {} }).clips, [lang]: order(clips) } });
};
if (flag('doubts')) {
  for (const [k, t] of Object.entries(mine)) if (t.heard) console.log(`${k}  ${t.score}  ${t.say}  →  ${t.heard}  speech/${clips[k]}`);
  process.exit(0);
}

const redo = flag('redo') ? opt('redo').split(',') : null;
const fresh = (k, x) => mine[k]?.say === x.say && clips[k] === file(k, mine[k]) && existsSync(join(HERE, clips[k]));
const todo = [...all].filter(([k, x]) => (redo ? redo.includes(k) : !fresh(k, x) && (!flag('only') || x.text.includes(opt('only')))));
if (flag('dry')) {
  for (const [k, x] of todo) console.log(`${k}  ${x.say}`);
  console.log(`${todo.length} of ${all.size} sentences to record`);
  process.exit(0);
}

const tmp = mkdtempSync(join(tmpdir(), 'speech-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
if (todo.length) {
  const p = spawn('nice', ['-n', '15', join(HOME, 'chatter/bin/python'), '-I', join(HERE, 'voice.py'), HOME, lang, JSON.stringify(voice.settings), process.env.THREADS || '6'], { stdio: ['pipe', 'pipe', 'pipe'] });
  let log = '';
  p.stderr.on('data', (d) => { log = (log + d).slice(-3000); });
  const answers = createInterface({ input: p.stdout })[Symbol.asyncIterator]();
  const next = async () => { const { value, done } = await answers.next(); if (done) throw new Error(`the voice stopped:\n${log}`); return JSON.parse(value); };
  await next(); // ready
  mkdirSync(join(HERE, lang), { recursive: true });
  for (const [i, [key, { say }]] of todo.entries()) {
    let best = null;
    for (const seed of redo ? SEEDS.map((s) => s + (mine[key]?.seed || 0) * 100) : SEEDS) {
      const out = join(tmp, `${seed}.wav`);
      p.stdin.write(`${JSON.stringify({ text: say, seed, out })}\n`);
      const take = { seed, out, ...(await next()) };
      if (!take.error && (!best || take.score < best.score)) best = take;
      if (best?.score <= GOOD) break;
    }
    if (!best) { console.log(`${i + 1}/${todo.length}  ✗ left to the phone  ${say}`); continue; }
    const old = clips[key], sure = best.score <= GOOD;
    mine[key] = { say, seed: best.seed, ...(!sure && { score: best.score, heard: best.heard }) };
    clips[key] = file(key, mine[key]);
    writeFileSync(join(HERE, clips[key]), encode(best.out, tmp));
    if (old && old !== clips[key]) rmSync(join(HERE, old), { force: true });
    write();
    console.log(`${i + 1}/${todo.length}  ${sure ? 'ok' : `? ${best.score} (heard: ${best.heard})`}  ${say}`);
  }
  p.stdin.end();
}
// What he says no more goes, and so do the clips of an older voice.
for (const k of Object.keys(mine)) if (!all.has(k)) delete mine[k];
for (const k of Object.keys(clips)) if (!mine[k]) delete clips[k];
const named = new Set(Object.values(clips));
if (existsSync(join(HERE, lang))) for (const f of readdirSync(join(HERE, lang))) if (!named.has(`${lang}/${f}`)) rmSync(join(HERE, lang, f));
write();
console.log(`${lang}: ${named.size} of ${all.size} sentences recorded, ${Object.values(mine).filter((t) => t.heard).length} to listen to (--doubts)`);
