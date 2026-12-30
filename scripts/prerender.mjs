// Writes the pages as HTML, so they can be read without JavaScript and by search engines.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dist = 'dist';
const server = 'dist-ssr';
const { chapterIds, pages, render, SITE_URL } = await import(pathToFileURL(join(process.cwd(), server, 'entry-server.js')).href);
const template = await readFile(join(dist, 'index.html'), 'utf8');

function page(path) {
  const { lang, head, body } = render(path);
  return template
    .replace('<html lang="en">', `<html lang="${lang}">`)
    .replace('<!--head-->', () => head)
    .replace('<!--app-->', () => body);
}

async function write(file, content) {
  await mkdir(dirname(join(dist, file)), { recursive: true });
  await writeFile(join(dist, file), content);
}

for (const path of pages) await write(join(path, 'index.html'), page(path));
await write('404.html', page('/404'));

await write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`).join('\n')}
</urlset>
`,
);
await write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
await rm(server, { recursive: true });

console.log(`Prerendered ${pages.length} pages and the 404. Chapters in the game: ${chapterIds.join(', ')}.`);
