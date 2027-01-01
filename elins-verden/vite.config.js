import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig } from 'vite';

// Sæt versionen op i package.json ved hver udgivelse: den står på startskærmen, og appen sammenligner den med den, der ligger på nettet
const version = JSON.parse(readFileSync('package.json', 'utf8')).version.replace(/\.0$/, ''), dato = new Intl.DateTimeFormat('da-DK', { dateStyle: 'long', timeZone: 'Europe/Copenhagen' }).format(new Date());
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

export default defineConfig({
  base: './',
  server: { hmr: false, port: 4326, strictPort: true }, preview: { port: 4327, strictPort: true },
  define: { __VERSION__: JSON.stringify(version), __DATO__: JSON.stringify(dato) },
  build: { target: 'safari16.4', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  plugins: [{
    name: 'elin-pwa', apply: 'build',
    transformIndexHtml(html) { return existsSync('splash.html') ? html.replace('<!-- SPLASH -->', readFileSync('splash.html', 'utf8').trim()) : html; },
    closeBundle() {
      rmSync('dist/version.json', { force: true });
      // Opstartsbilleder hentes af iPadOS ved installation og skal ikke fylde i offline-lageret
      const files = walk('dist').filter((f) => !/splash|sw\.js|LICENSE/.test(f)).sort(), h = createHash('sha1');
      for (const f of files) h.update(relative('dist', f)).update(readFileSync(f));
      const id = h.digest('hex').slice(0, 10); writeFileSync('dist/index.html', readFileSync('dist/index.html', 'utf8').replace('__UDGAVE__', id));
      const list = ['./', ...files.map((f) => './' + relative('dist', f)).filter((f) => f !== './index.html')];
      writeFileSync('dist/sw.js', readFileSync('src/sw.js', 'utf8').replace('__HASH__', id).replace('__FILES__', JSON.stringify(list)));
      // Ligger uden for offline-lageret, så den altid fortæller, hvad der er på nettet lige nu
      writeFileSync('dist/version.json', JSON.stringify({ version, dato, id }));
    },
  }],
});
