// The finished game as it will be hosted: built into a folder of its own and served under a sub-path, next to other apps on the same origin.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
export const BASE = '/Test/dagmars-verden/';

/** `change` may be replaced to pretend that there is a new version. */
export async function serveBuilt() {
  const dir = mkdtempSync(join(tmpdir(), 'dagmar-')), root = new URL('..', import.meta.url).pathname;
  const { build } = await import('vite');
  await build({ root, logLevel: 'error', build: { outDir: dir, emptyOutDir: true } });
  const s = { change: (_name, body) => body, log: [], url: '', origin: '', close: async () => {}, stop: async () => {} };
  const server = createServer((q, r) => {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    s.log.push(path);
    if (path === '/') { r.writeHead(200, { 'content-type': TYPES['.html'] }).end('<!doctype html><title>another app</title>'); return; }
    const name = path === BASE ? 'index.html' : normalize(path.slice(BASE.length));
    try {
      if (!path.startsWith(BASE) || name.startsWith('..')) throw new Error('outside');
      const body = s.change(name, readFileSync(join(dir, name)));
      r.writeHead(200, { 'content-type': TYPES[extname(name)] ?? 'application/octet-stream', 'cache-control': 'max-age=600', vary: 'Accept-Encoding, Origin' }).end(body);
    } catch { r.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  s.origin = `http://127.0.0.1:${port}`; s.url = s.origin + BASE;
  s.stop = () => new Promise((r) => { server.close(r); server.closeAllConnections(); });
  s.again = () => new Promise((r) => { server.listen(port, '127.0.0.1', r); });
  s.close = async () => { if (server.listening) await s.stop(); rmSync(dir, { recursive: true, force: true }); };
  return s;
}
