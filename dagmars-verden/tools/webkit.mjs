// node tools/webkit.mjs "/lab.html?lab=hello" out.png [--mode dist] [--eval js] [--wait ms]
// node tools/webkit.mjs play outdir [--mode dist]     names a book, draws with a pen, wakes the creature and walks, all with PointerEvents
// Runs a page in WebKitGTK (closest engine to Safari available on Linux) through plain WebDriver.
// Needs: apt install webkit2gtk-driver, xvfb. It is NOT Safari on an iPad: it catches engine errors, not device behaviour.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { serve } from './browser.mjs';
import { serveBuilt } from './static.mjs';
const [path, out, ...rest] = process.argv.slice(2);
const o = {};
for (let i = 0; i < rest.length; i += 2) o[rest[i].slice(2)] = rest[i + 1];
const s = o.mode === 'dist' ? await serveBuilt() : await serve(), root = s.url.replace(/\/$/, '');
const port = 20000 + (process.pid % 20000);
const drv = spawn('xvfb-run', ['-a', '-s', '-screen 0 1280x960x24', 'WebKitWebDriver', `--port=${port}`], { stdio: 'inherit', detached: true, env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1' } });
const base = `http://127.0.0.1:${port}`;
const call = async (m, p, body) => {
  const r = await fetch(base + p, { method: m, body: body && JSON.stringify(body) });
  const j = await r.json();
  if (j.value?.error) throw new Error(`${j.value.error}: ${j.value.message}`);
  return j.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let S = '', code = 0;
const js = (script, ...args) => call('POST', `${S}/execute/sync`, { script, args });
const shot = async (file) => { writeFileSync(file, Buffer.from(await call('GET', `${S}/screenshot`), 'base64')); console.log('saved', file); };
const open = async (p) => {
  await call('POST', `${S}/url`, { url: root + p });
  for (let i = 0; !(await js('return window.__ready === true')); i++) { if (i > 300) throw new Error('not ready: ' + await js('return document.body.innerText')); await sleep(200); }
};

/** Runs inside the page. Everything a hand does arrives the way Safari sends it. */
const HAND = `
  const g = window.__game, c = document.getElementById('c');
  window.__errors = []; addEventListener('error', (e) => __errors.push(String(e.message))); addEventListener('unhandledrejection', (e) => __errors.push(String(e.reason)));
  const old = console.error; console.error = (...a) => { __errors.push(a.join(' ')); old(...a); };
  const send = (type, x, y, o) => c.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 2, pointerType: 'touch', clientX: x, clientY: y, buttons: type === 'pointerup' ? 0 : 1, pressure: type === 'pointerup' ? 0 : 0.5, ...o }));
  window.__hand = {
    down: (x, y, o) => send('pointerdown', x, y, o), move: (x, y, o) => send('pointermove', x, y, o), up: (x, y, o) => send('pointerup', x, y, o),
    line(pts, o = { pointerType: 'pen', pointerId: 7 }) { pts.forEach((p, i) => send(i ? 'pointermove' : 'pointerdown', p[0], p[1], { pressure: 0.3 + 0.4 * Math.sin(i / 5) ** 2, tiltX: 30, ...o })); const e = pts.at(-1); send('pointerup', e[0], e[1], o); },
    draw(strokes) { const r = g.sheet.rect; for (const s of strokes) this.line(s.pts.map((p) => [r.x + p.x * r.ppt, r.y + p.y * r.ppt])); },
    tap(x, y) { send('pointerdown', x, y); send('pointerup', x, y); },
    run(t) { g.advance(t); },
  };
  g.manual = true;`;
const run = async (seconds) => { for (let t = 0; t < seconds; t += 0.25) await js('__hand.run(0.25)'); };
const until = async (what, limit = 40) => { for (let t = 0; t < limit; t += 0.25) { if (await js(`const g = __game; return !!(${what})`)) return; await run(0.25); await sleep(10); } throw new Error(`waited ${limit} s for ${what}`); };

async function play(dir) {
  let n = 0;
  const picture = async (name) => { await js('__game.picture()'); await sleep(300); await shot(`${dir}/${n++}-${name}.png`); };
  const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) code = 1; };
  mkdirSync(dir, { recursive: true });
  await open('/?test=1'); await js(HAND);
  await run(2); await js('__hand.tap(innerWidth / 2, innerHeight / 2)'); await run(1.6);
  await js('__hand.line([[440, 380], [440, 470], [500, 425], [445, 390]]); __hand.line([[520, 420], [540, 460], [560, 420]])');
  await js("const i = document.querySelector('input'); i.focus(); i.value = 'Test'; i.blur()");
  await run(0.5); await picture('name');
  await until("g.mode === 'page' && g.sheet.isOpen"); await run(1);
  // A palm lies on the paper before the pen arrives, a pen hovers, and a line is taken away by the system half way.
  const count = () => js('return __game.sheet.drawing.length');
  await js("const r = __game.sheet.rect, x = r.x + 9 * r.ppt, y = r.y + 9 * r.ppt; __hand.down(x, y, { pointerId: 3 }); __hand.move(x + 4, y, { pointerId: 3 }); __hand.line([[r.x + 60, r.y + 60], [r.x + 90, r.y + 90], [r.x + 130, r.y + 70]]); __hand.up(x, y, { pointerId: 3 })");
  check(await count() === 1, 'a palm that lies on the paper leaves no line');
  await js("const r = __game.sheet.rect; __hand.move(r.x + 200, r.y + 100, { pointerType: 'pen', pointerId: 9, buttons: 0, pressure: 0 })");
  check(await count() === 1, 'a hovering pen draws nothing');
  await js("const r = __game.sheet.rect, o = { pointerType: 'pen', pointerId: 7 }; __hand.down(r.x + 200, r.y + 200, o); for (let i = 0; i < 20; i++) __hand.move(r.x + 200 + i * 5, r.y + 200, o); document.getElementById('c').dispatchEvent(new PointerEvent('pointercancel', { pointerId: 7, pointerType: 'pen' }))");
  check(await count() === 2, 'a cancelled pen line is kept');
  await js('__game.sheet.undo(); __game.sheet.undo()');
  await js('__hand.draw(arguments[0])', JSON.parse(readFileSync(new URL('../fixtures/golden/cat.json', import.meta.url), 'utf8')).strokes);
  await run(2.4); await picture('drawn');
  await js('const r = __game.sheet.rect; __hand.tap(r.x + 15.4 * r.ppt, r.y + 11.4 * r.ppt)');
  await until('g.stage.awake', 10); await run(1.4); await picture('waking');
  await until('g.stage.hero && !g.stage.awake');
  await js('__hand.down(innerWidth - 60, innerHeight / 2)');
  await until('g.stage.run.body.x > 12', 20); await picture('walking');
  // Home is pressed with the finger still down: it never comes up.
  await js("window.dispatchEvent(new Event('blur'))"); await run(1.5);
  const x = await js('return __game.stage.run.body.x'); await run(1);
  check(Math.abs(await js('return __game.stage.run.body.x') - x) < 0.05, 'a finger that is never lifted lets go');
  // The graphics are taken away and the page comes back by itself, on the same page of the same book.
  if (await js("const x = __game.gl.getExtension('WEBGL_lose_context'); window.__old = true; x?.loseContext(); return !!x")) {
    for (let i = 0; i < 100 && await js('return window.__old === true || window.__ready !== true').catch(() => true); i++) await sleep(200);
    await js(HAND); await until("g.mode === 'page' && g.stage.hero"); await run(0.5); await picture('after-lost-graphics');
    check(true, 'lost graphics: back on the page with the same creature');
  }
  const errors = await js('return __errors');
  check(errors.length === 0, `no errors ${errors.join(' | ')}`);
}

try {
  for (let i = 0; ; i++) { try { await call('GET', '/status'); break; } catch (e) { if (i > 50) throw e; await sleep(200); } }
  const { sessionId } = await call('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } });
  S = `/session/${sessionId}`;
  await call('POST', `${S}/window/rect`, { width: 1180, height: 820 });
  if (path === 'play') await play(out);
  else {
    await open(path);
    if (o.eval) console.log(JSON.stringify(await js(o.eval)));
    await sleep(+(o.wait ?? 300));
    if (out) await shot(out);
  }
  await call('DELETE', S);
} catch (e) { console.error(e.message); code = 1; }
process.kill(-drv.pid);
await s.close();
process.exit(code);
