// Every text Sargui may say: his lines (data/lines.json) and the stories of every stop.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const LANGS = ['es', 'ca', 'en'];
// A stop as he tells it: the title, the story and the question, each ending in its mark. The same as `told` in walks.js.
const told = (g, l) => [g.title, g.story, g.prompt].map((x) => x[l].replace(/([^.!?…])$/, '$1.')).join(' ');

export default function phrases({ root, lines }) {
  const out = lines({});
  for (const f of readdirSync(join(root, 'data')).filter((x) => x.endsWith('.json'))) {
    const { guide = {} } = JSON.parse(readFileSync(join(root, 'data', f), 'utf8'));
    for (const l of LANGS) out[l].push(...Object.values(guide).map((g) => told(g, l)));
  }
  return out;
}
