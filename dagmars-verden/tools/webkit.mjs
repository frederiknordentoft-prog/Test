// node tools/webkit.mjs "/lab.html?lab=hello" out.png [--mode dist] [--eval js] [--wait ms]
// Runs a page in WebKitGTK (closest engine to Safari available on Linux) through plain WebDriver.
// Needs: apt install webkit2gtk-driver, xvfb. It is NOT Safari on an iPad: it catches engine errors, not device behaviour.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { serve } from './browser.mjs';
const [path, out, ...rest] = process.argv.slice(2);
const o = {};
for (let i = 0; i < rest.length; i += 2) o[rest[i].slice(2)] = rest[i + 1];
const s = await serve(o.mode);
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
let code = 0;
try {
  for (let i = 0; ; i++) { try { await call('GET', '/status'); break; } catch (e) { if (i > 50) throw e; await sleep(200); } }
  const { sessionId } = await call('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } });
  const S = `/session/${sessionId}`;
  const js = (script) => call('POST', `${S}/execute/sync`, { script, args: [] });
  await call('POST', `${S}/window/rect`, { width: 1180, height: 820 });
  await call('POST', `${S}/url`, { url: s.url + path });
  for (let i = 0; !(await js('return window.__ready === true')); i++) { if (i > 300) throw new Error('not ready: ' + await js('return document.body.innerText + JSON.stringify(window.__errors||[])')); await sleep(200); }
  if (o.eval) console.log(JSON.stringify(await js(o.eval)));
  await sleep(+(o.wait ?? 300));
  if (out) { writeFileSync(out, Buffer.from(await call('GET', `${S}/screenshot`), 'base64')); console.log('saved', out); }
  await call('DELETE', S);
} catch (e) { console.error(e.message); code = 1; }
process.kill(-drv.pid);
await s.close();
process.exit(code);
