import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const catalogPath = join(here, '..', 'i-love-school-135-pelikatalogi.md');
const lines = readFileSync(catalogPath, 'utf8').split(/\r?\n/);

const slugify = (name) =>
  name
    .toLowerCase()
    .replace(/ä/g, 'a')
    .replace(/ö/g, 'o')
    .replace(/å/g, 'a')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

let grade = 0;
let subject = '';
const games = [];

for (const line of lines) {
  let match = line.match(/^##\s*(\d)\.\s*luokka/);
  if (match) {
    grade = Number(match[1]);
    subject = '';
    continue;
  }

  match = line.match(/^###\s*(.+?)\s*—/);
  if (match) {
    subject = match[1].trim();
    continue;
  }

  match = line.match(/^\*\*(\d+)\.\s*(.+?)\*\*\s*\*\((.+?)\)\*/);
  if (!match) continue;

  const id = Number(match[1]);
  const name = match[2].trim();
  const mechanic = match[3].trim();
  const file = `${String(id).padStart(3, '0')}-${slugify(name)}.svg`;
  const assetPath = join(here, 'games', file);

  games.push({
    id,
    grade,
    subject,
    name,
    mechanic,
    asset: `games/${file}`,
    status: existsSync(assetPath) ? 'done' : 'planned',
  });
}

const manifest = {
  generatedFrom: 'i-love-school-135-pelikatalogi.md',
  style: 'flat SVG, 512x512, thick #1E293B outlines, pastel subject backgrounds',
  total: games.length,
  done: games.filter((game) => game.status === 'done').length,
  games,
};

writeFileSync(join(here, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`Wrote manifest.json: ${manifest.done}/${manifest.total} assets done.`);
