import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

/** Emits sw.js that precaches every built file, so the game runs offline after one visit. */
function offline(): Plugin {
  return {
    name: 'offline', apply: 'build', enforce: 'post',
    generateBundle(_o, bundle) {
      const pub = readdirSync('public');
      const files = ['./', ...Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html'), ...pub];
      const h = createHash('sha1');
      for (const f of Object.values(bundle)) h.update(f.fileName).update(f.type === 'chunk' ? f.code : f.source);
      for (const f of pub) h.update(readFileSync(`public/${f}`));
      const src = readFileSync('src/sw.js', 'utf8').replace('__VERSION__', h.digest('hex').slice(0, 10)).replace('[/*FILES*/]', JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  worker: { format: 'es' },
  plugins: [offline()],
  server: { host: '127.0.0.1' },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60000 },
} as Parameters<typeof defineConfig>[0]);
