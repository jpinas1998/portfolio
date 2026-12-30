// Serves `dist` as Vercel does: files first, then the rewrites of `vercel.json`, and a real 404 for the rest.
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = 'dist';
const port = Number(process.env.PORT ?? 4173);
const { headers = [], rewrites = [] } = JSON.parse(await readFile('vercel.json', 'utf8'));
const TYPES = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};

const matches = (source, path) => new RegExp(`^${source}$`).test(path);
const isFile = async (path) => (await stat(path).catch(() => null))?.isFile() ?? false;

async function find(path) {
  const clean = normalize(path).replace(/^(\.\.[/\\])+/, '');
  for (const candidate of [clean, join(clean, 'index.html')]) {
    if (await isFile(join(root, candidate))) return join(root, candidate);
  }
  return null;
}

const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const rewrite = rewrites.find(({ source }) => matches(source, path));
  const file = (await find(path)) ?? (rewrite && (await find(rewrite.destination)));
  for (const { source, headers: list } of headers) {
    if (matches(source, path)) for (const { key, value } of list) response.setHeader(key, value);
  }
  const body = await readFile(file ?? join(root, '404.html'));
  const type = TYPES[file ? extname(file) : '.html'] ?? 'application/octet-stream';
  response.setHeader('Content-Type', type);
  const squeeze = /text|javascript|json|xml|svg/.test(type) && /gzip/.test(request.headers['accept-encoding'] ?? '');
  if (squeeze) response.setHeader('Content-Encoding', 'gzip');
  response.writeHead(file ? 200 : 404).end(squeeze ? gzipSync(body) : body);
});

server.listen(port, () => console.log(`http://localhost:${port}`));
