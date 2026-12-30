// node tools/shot.mjs "/lab.html?lab=rig" out.png [--w 1180 --h 820 --dpr 1 --eval "js run after ready" --wait 500 --mode dist --timeout 60000]
import { serve, launch, newPage } from './browser.mjs';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const [path, out, ...rest] = process.argv.slice(2);
const o = {};
for (let i = 0; i < rest.length; i += 2) o[rest[i].slice(2)] = rest[i + 1];
const s = await serve(o.mode);
const b = await launch();
let code = 0;
try {
  const p = await newPage(b, { w: +(o.w ?? 1180), h: +(o.h ?? 820), dpr: +(o.dpr ?? 1) });
  await p.goto(s.url + path);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: +(o.timeout ?? 60000), polling: 100 });
  if (o.eval) { const r = await p.evaluate(o.eval); if (r !== undefined) console.log(JSON.stringify(r)); }
  if (o.wait) await p.waitForTimeout(+o.wait);
  mkdirSync(dirname(out), { recursive: true });
  await p.screenshot({ path: out, timeout: 120000 });
  console.log('saved', out);
  if (p.errors.length) code = 1;
} catch (e) { console.error(e.message); code = 1; }
await b.close(); await s.close();
process.exit(code);
