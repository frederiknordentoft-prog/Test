// Contact sheet of a landscape: node tools/shot.mjs 1a [side,side] [t,t,...] [--w 900 --h 600] [--out file.jpg] [--cols 3]
// t: seconds after the page was tapped; "v" is waiting (pencil), "s" the end, "s+5" five seconds after it; "g0.5" half way on her walk here. Default: v, half way, s+4.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { serve, launch, newPage } from './browser.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, pos = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !(all[i - 1] ?? '').startsWith('--'));
const alle = process.argv.includes('--alle'); const [id, sides, times = 'v,h,s+4'] = pos, w = +arg('w', 900), h = +arg('h', 600), out = arg('out', `/tmp/lygten-shots/${id}.jpg`), list = times.split(',');
const cols = +arg('cols', list.length);
const s = await serve(), b = await launch();
try {
  const page = await newPage(b, { w, h }); await page.goto(s.url + '/lab.html'); await page.waitForFunction(() => window.lab);
  const info = await page.evaluate(async ([id, w, h, alle]) => { lab.size(w, h); if (alle) for (const n of [1,2,3,4,5,6]) (await lab.hjem()).add(n); return lab.open(id); }, [id, w, h, alle]); console.log(JSON.stringify(info));
  const want = sides && sides !== 'alle' ? sides.split(',').map(Number) : info.sides, pics = [];
  for (const side of want) { const i = info.sides.indexOf(side); if (i < 0) throw new Error('ingen side ' + side);
    for (const t of list) { const d = info.dur[i], q = t === 'v' ? -1 : t === 'h' ? d / 2 : t.startsWith('s') ? d + (+t.slice(2) || 0) : +t; pics.push({ side, t, b: await page.evaluate(([i, q, g]) => lab.pic(i, q, g), [i, q, t.startsWith('g') ? +t.slice(1) : -1]) }); } }
  const k = Math.min(1, 1900 / (cols * w)), W = Math.round(w * k), H = Math.round(h * k), p2 = await newPage(b, { w: cols * W, h: Math.ceil(pics.length / cols) * H });
  await p2.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${W}px)">${pics.map((p) => `<div style="position:relative;height:${H}px"><img src="data:image/jpeg;base64,${p.b}" style="width:${W}px;height:${H}px;display:block"><span style="position:absolute;left:4px;top:4px;font:12px sans-serif;background:#fffb;padding:1px 4px">${p.side} · ${p.t}</span></div>`).join('')}`);
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, await p2.screenshot({ type: 'jpeg', quality: 88 })); console.log(out);
  if (page.errors.length) process.exitCode = 1;
} finally { await b.close(); await s.close(); }
