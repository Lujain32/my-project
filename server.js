// A small Node server for hosting Scholaroo anywhere that runs Node 22
// (for example the mentor's server at scholaroo.redamo.work), not only on
// Netlify (D25). It serves the built site from dist/ and sends
// POST /api/letter to the same function Netlify uses.
//
// Run:  npm ci && npm run build && GEMINI_API_KEY=... PORT=3000 node server.js
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import letterHandler from './netlify/functions/letter.js';

const DIST = join(import.meta.dirname, 'dist');
const PORT = Number(process.env.PORT ?? 3000);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
};

async function handleLetter(req, res) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const request = new Request(`http://localhost${req.url}`, {
    method: req.method,
    headers: req.headers,
    body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
  });
  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() ?? req.socket.remoteAddress;
  const response = await letterHandler(request, { ip });
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

async function handleFile(req, res) {
  const path = new URL(req.url, 'http://localhost').pathname;
  // normalize stops "../" from reading files outside dist/.
  const file = join(DIST, normalize(path === '/' ? '/index.html' : path).replace(/^(\.\.[/\\])+/, ''));
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    // The app uses #/ routes, so any unknown path gets the app itself.
    res.writeHead(200, { 'Content-Type': TYPES['.html'] });
    res.end(await readFile(join(DIST, 'index.html')));
  }
}

createServer((req, res) => {
  const handle = req.url.startsWith('/api/letter') ? handleLetter : handleFile;
  handle(req, res).catch(() => {
    res.writeHead(500);
    res.end();
  });
}).listen(PORT, () => console.log(`Scholaroo is running on http://localhost:${PORT}`));
