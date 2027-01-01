import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

/** Emits sw.js that precaches every built file, so the game runs offline after one visit. */
function offline(): Plugin {
  return {
    name: 'offline', apply: 'build', enforce: 'post',
    generateBundle(_o, bundle) {
      const pub = readdirSync('public');
      const files = ['./', ...Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html' && !f.startsWith('launch/')), ...pub];
      const h = createHash('sha1');
      for (const f of Object.values(bundle)) h.update(f.fileName).update(f.type === 'chunk' ? f.code : f.source);
      for (const f of pub) h.update(readFileSync(`public/${f}`));
      const src = readFileSync('src/sw.js', 'utf8').replace('__VERSION__', h.digest('hex').slice(0, 10)).replace('[/*FILES*/]', JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

/** Every iPad with a home screen app worth having: CSS px, portrait. All have two device px per CSS px. */
const IPADS = [[744, 1133], [768, 1024], [810, 1080], [820, 1180], [834, 1112], [834, 1194], [834, 1210], [1024, 1366], [1032, 1376]] as const;
/** One colour, one bit per pixel. */
function plain(w: number, h: number, rgb: readonly number[]): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 1; head[9] = 3;
  const rows = Buffer.alloc((1 + Math.ceil(w / 8)) * h);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from(rgb)), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
/** An installed app is white until its page has been read, unless iPadOS is given a picture in exactly the size of the screen. */
function launchPictures(): Plugin {
  const all = IPADS.flatMap(([w, h]) => [
    { file: `launch/${2 * w}x${2 * h}.png`, w: 2 * w, h: 2 * h, media: `(device-width:${w}px) and (device-height:${h}px) and (-webkit-device-pixel-ratio:2) and (orientation:portrait)` },
    { file: `launch/${2 * h}x${2 * w}.png`, w: 2 * h, h: 2 * w, media: `(device-width:${w}px) and (device-height:${h}px) and (-webkit-device-pixel-ratio:2) and (orientation:landscape)` },
  ]);
  return {
    name: 'launch-pictures', apply: 'build',
    generateBundle() { for (const p of all) this.emitFile({ type: 'asset', fileName: p.file, source: plain(p.w, p.h, [0x0e, 0x0c, 0x0a]) }); },
    transformIndexHtml: () => all.map((p) => ({ tag: 'link', injectTo: 'head' as const, attrs: { rel: 'apple-touch-startup-image', media: `screen and ${p.media}`, href: `./${p.file}` } })),
  };
}

/** Said at the corner of the table. The first number in package.json goes up by one for every version that is put out. */
const number = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version.split('.')[0]!;
const date = new Date().toLocaleDateString('da-DK', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Copenhagen' });
/** So that one can also see from outside what has been put out. */
const versionFile = (): Plugin => ({ name: 'version', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.txt', source: `${number}\n` }); } });

export default defineConfig({
  define: { __VERSION__: JSON.stringify({ number, date }) },
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  worker: { format: 'es' },
  plugins: [launchPictures(), versionFile(), offline()],
  server: { host: '127.0.0.1' },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60000 },
} as Parameters<typeof defineConfig>[0]);
