// ?diag=1: numbers from a real device, and a 60 second benchmark whose result can be copied.
import type { Game } from '../game';

export function diagnose(game: Game) {
  const box = document.createElement('div'), text = document.createElement('pre'), run = document.createElement('button');
  box.style.cssText = 'position:fixed;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));background:#000b;color:#eee;font:13px/1.4 ui-monospace,monospace;padding:10px;border-radius:4px;max-width:46vw';
  text.style.cssText = 'margin:0 0 8px;white-space:pre-wrap;user-select:text;-webkit-user-select:text';
  run.style.cssText = 'font:14px sans-serif;padding:8px 12px;touch-action:auto';
  run.textContent = 'Mål i 60 sekunder';
  box.append(text, run); document.body.append(box);
  let last = performance.now(), lag = 0, bench: { until: number; gaps: number[]; js: number[] } | null = null, shown = 0, result = '';
  const gaps: number[] = [];
  addEventListener('pointermove', (e: Event) => { const t = e.timeStamp; requestAnimationFrame(() => { lag = lag * 0.9 + (performance.now() - t) * 0.1; }); }, { capture: true, passive: true });
  const at = (a: number[], q: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] ?? 0;
  const line = (a: number[], js: number[]) => `fps ${(1000 / (a.reduce((x, y) => x + y, 0) / a.length)).toFixed(1)}  ms p50 ${at(a, 0.5).toFixed(1)}  p95 ${at(a, 0.95).toFixed(1)}  p99 ${at(a, 0.99).toFixed(1)}\njs p50 ${at(js, 0.5).toFixed(1)}  p95 ${at(js, 0.95).toFixed(1)}`;
  const js: number[] = [];
  const tick = (now: number) => {
    requestAnimationFrame(tick);
    const gap = now - last; last = now;
    gaps.push(gap); js.push(game.js); if (gaps.length > 120) { gaps.shift(); js.shift(); }
    if (bench) { bench.gaps.push(gap); bench.js.push(game.js); if (now > bench.until) { result = `60 s\n${line(bench.gaps, bench.js)}\n${env()}`; bench = null; run.textContent = 'Kopiér'; } }
    if (now - shown < 500) return;
    shown = now;
    const s = game.stage;
    text.textContent = `${line(gaps, js)}\nrig ${(s?.rigMs ?? 0).toFixed(0)} ms  pen ${lag.toFixed(0)} ms\n${env()}${bench ? `\nmåler ${Math.ceil((bench.until - now) / 1000)}` : result ? `\n\n${result}` : ''}`;
  };
  // What iPadOS says about the page: a strip at an edge of an installed app shows here as numbers that disagree.
  const ruler = document.createElement('div');
  ruler.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:100vh;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);box-sizing:content-box';
  document.body.append(ruler);
  const page = () => { const s = getComputedStyle(ruler); return `side ${innerWidth}x${innerHeight}  vh ${s.height}  skærm ${screen.width}x${screen.height}  kant ${s.padding}  ${matchMedia('(display-mode: standalone)').matches ? 'app' : 'fane'}`; };
  const env = () => `${page()}\n${game.f.resX}x${game.f.resY} @${game.f.dpr}  kvalitet ${game.f.quality}  ${game.stage?.page.id ?? game.mode}`;
  run.addEventListener('click', () => {
    if (result) { void navigator.clipboard.writeText(`${result}\n${navigator.userAgent}`).then(() => { run.textContent = 'Kopieret'; result = ''; setTimeout(() => { run.textContent = 'Mål i 60 sekunder'; }, 1500); }); return; }
    if (!bench) { bench = { until: performance.now() + 60_000, gaps: [], js: [] }; run.textContent = 'Spil videre imens'; }
  });
  requestAnimationFrame(tick);
}
