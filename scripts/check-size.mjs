// Fails the build when the JavaScript grows past what the site promises: the first page has to stay light.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

/** `later` is for each of the parts that are only downloaded with the game already moving, or when they are opened. */
const LIMITS = { first: 80, game: 60, later: 8 };
const dist = 'dist';
const manifest = JSON.parse(await readFile(join(dist, '.vite/manifest.json'), 'utf8'));

/** A chunk and everything it needs before running. */
function withImports(key, seen = new Set()) {
  if (seen.has(key)) return seen;
  seen.add(key);
  for (const other of manifest[key].imports ?? []) withImports(other, seen);
  return seen;
}

async function weigh(keys) {
  const files = await Promise.all([...keys].map((key) => readFile(join(dist, manifest[key].file))));
  return files.reduce((total, file) => total + gzipSync(file, { level: 9 }).length, 0) / 1024;
}

const first = withImports('index.html');
/** Everything it takes to start playing. */
const game = [...withImports('src/ui/play/Play.tsx')].filter((key) => !first.has(key));
// What measures visits is not ours, and comes after the page has loaded.
const later = Object.keys(manifest).filter(
  (key) => manifest[key].file.endsWith('.js') && !first.has(key) && !game.includes(key) && !key.includes('analytics'),
);
const sizes = [
  ['first', 'first', await weigh(first)],
  ['game', 'game', await weigh(game)],
  ...(await Promise.all(later.map(async (key) => ['later', `later, ${manifest[key].name ?? key}`, await weigh([key])]))),
];

for (const [limit, name, size] of sizes) console.log(`${name}: ${size.toFixed(1)} KB of ${LIMITS[limit]} KB, gzipped`);
const over = sizes.filter(([limit, , size]) => size > LIMITS[limit]).map(([, name]) => name);
if (over.length) {
  console.error(`Too heavy: ${over.join(', ')}.`);
  process.exit(1);
}
