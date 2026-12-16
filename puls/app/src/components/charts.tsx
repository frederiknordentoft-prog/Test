import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Market, Point, Series, Trade } from '../state/store';
import { fmtVal } from '../data/series';
import { kr, pct } from '../format';

/**
 * Series colours, validated for the dark surface (dataviz validator: lightness band,
 * chroma, CVD and contrast all pass). Colour follows the outcome, never its rank.
 * »Andet« is context, so it is a neutral grey outside the palette.
 */
export const SERIES = ['#3d5afe', '#f2601f', '#00a888', '#d28e05'];
export const OTHER = '#8a8a94';
export const colorFor = (m: Market, i: number) => (m.def.outcomes[i] === 'Andet' ? OTHER : SERIES[i % SERIES.length]);

const HOUR = 3_600_000;

/** Nice tick step for a probability span: about three to five gridlines. */
function niceStep(span: number) {
  for (const s of [0.02, 0.05, 0.1, 0.2, 0.25]) if (span / s <= 4) return s;
  return 0.25;
}

function domain(vals: number[]) {
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const step = niceStep(Math.max(0.06, hi - lo));
  let d0 = Math.max(0, Math.floor((lo - step * 0.25) / step) * step);
  let d1 = Math.min(1, Math.ceil((hi + step * 0.25) / step) * step);
  if (d1 - d0 < step * 2) { if (d1 < 1) d1 = Math.min(1, d0 + step * 2); else d0 = Math.max(0, d1 - step * 2); }
  return { d0, d1, step };
}

/** Small trend line for cards: the last 48 hours, its own scale, an end dot with a surface ring. */
export function Spark({ m, i = 0, h = 40, hours = 48 }: { m: Market; i?: number; h?: number; hours?: number }) {
  const last = m.hist[m.hist.length - 1];
  let pts = m.hist.filter((x) => x.t >= last.t - hours * HOUR);
  if (pts.length < 2) pts = m.hist.slice(-2);
  const { d0, d1 } = domain(pts.map((x) => x.p[i]));
  const W = 100, t0 = pts[0].t, t1 = last.t;
  const X = (t: number) => ((t - t0) / (t1 - t0 || 1)) * (W - 4);
  const Y = (v: number) => 3 + (1 - (v - d0) / (d1 - d0 || 1)) * (h - 6);
  const d = pts.map((x, k) => `${k ? 'L' : 'M'}${X(x.t).toFixed(2)} ${Y(x.p[i]).toFixed(2)}`).join(' ');
  const c = colorFor(m, i);
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${h}`} preserveAspectRatio="none" style={{ height: h }} aria-hidden="true">
      <path d={`${d} L${X(t1)} ${h} L0 ${h}Z`} fill={c} opacity=".1" />
      <path d={d} fill="none" stroke={c} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Polymarket-style chance gauge for binary cards. */
export function Gauge({ p }: { p: number }) {
  return (
    <div className="gauge" role="img" aria-label={`${pct(p)} chance`}>
      <svg width="64" height="36" viewBox="0 0 64 36" aria-hidden="true">
        <path d="M6 32a26 26 0 0 1 52 0" pathLength={100} className="gtrack" />
        <path d="M6 32a26 26 0 0 1 52 0" pathLength={100} className="gfill" strokeDasharray={`${(p * 100).toFixed(1)} 100`} />
      </svg>
      <b>{pct(p)}</b>
      <span>chance</span>
    </div>
  );
}

export type Range = '6T' | '1D' | '1U' | '1M' | 'Alle';
export const RANGES: Range[] = ['6T', '1D', '1U', '1M', 'Alle'];
const SPAN: Record<Range, number> = { '6T': 6, '1D': 24, '1U': 168, '1M': 720, Alle: 1e9 };

const fmtTick = (t: number, r: Range) =>
  r === '6T' || r === '1D'
    ? new Date(t).toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })
    : new Date(t).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' });
export const fmtWhen = (t: number) => new Date(t).toLocaleString('da-DK', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

interface Chip { id: number; i: number; kr: number; sell?: boolean }

/** Money markers: buys fly into the price dot, cash-outs fly out of it. */
function useChips(m: Market) {
  const [chips, setChips] = useState<Chip[]>([]);
  const lastId = m.trades.length ? m.trades[m.trades.length - 1].id : 0;
  const seen = useRef(lastId);
  useEffect(() => {
    if (lastId <= seen.current) { seen.current = lastId; return; }
    const fresh = m.trades.filter((t: Trade) => t.id > seen.current).slice(-3);
    seen.current = lastId;
    setChips((c) => [...c, ...fresh.map((t) => ({ id: t.id, i: t.i, kr: t.kr, sell: t.sell }))].slice(-4));
  }, [lastId]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = (id: number) => setChips((c) => c.filter((x) => x.id !== id));
  return { chips, done, lastId };
}

/**
 * The market chart: lines on their own fitted scale, % axis on the right, three time
 * ticks, solid hairline grid, end dots with a surface ring. A crosshair snaps to the
 * nearest point and reports it to the parent, which shows the value in the big number
 * and the legend, as on Polymarket. Arrow keys do the same as the pointer.
 */
export function Chart({ m, range, lines, pins = [], onScrub }: {
  m: Market; range: Range; lines: number[]; pins?: { t: number; text: string }[]; onScrub?: (p: Point | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(361);
  const [hi, setHi] = useState<number | null>(null);
  const { chips, done, lastId } = useChips(m);
  useEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = 214, AX = 40, TOP = 12, BOT = 24;
  const pw = w - AX, ph = H - TOP - BOT;
  const last = m.hist[m.hist.length - 1];
  let pts = m.hist.filter((x) => x.t >= last.t - SPAN[range] * HOUR);
  if (pts.length < 2) pts = m.hist.slice(-2);
  if (pts.length > 260) { const k = Math.ceil(pts.length / 260); pts = pts.filter((_, j) => j % k === 0 || j === pts.length - 1); }
  const { d0, d1, step } = domain(pts.flatMap((x) => lines.map((i) => x.p[i])));
  const t0 = pts[0].t, t1 = Math.max(last.t, t0 + 1);
  const X = (t: number) => ((t - t0) / (t1 - t0)) * pw;
  const Y = (v: number) => TOP + (1 - (v - d0) / (d1 - d0)) * ph;
  const path = (i: number) => pts.map((x, k) => `${k ? 'L' : 'M'}${X(x.t).toFixed(1)} ${Y(x.p[i]).toFixed(1)}`).join(' ');
  const ticks: number[] = [];
  for (let v = d0; v <= d1 + 1e-9; v += step) ticks.push(v);
  const xt = [1 / 6, 1 / 2, 5 / 6].map((f) => t0 + (t1 - t0) * f);
  const at = hi === null ? null : pts[Math.min(hi, pts.length - 1)];
  const near = at && pins.find((p) => Math.abs(X(p.t) - X(at.t)) < 12);

  useEffect(() => { onScrub?.(at); }, [at?.t, at?.p[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setHi(null); }, [range]);

  const pick = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(pw, clientX - r.left));
    let best = 0;
    for (let k = 1; k < pts.length; k++) if (Math.abs(X(pts[k].t) - x) < Math.abs(X(pts[best].t) - x)) best = k;
    setHi(best);
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const d = e.key === 'ArrowLeft' ? -1 : 1;
      setHi((h) => Math.max(0, Math.min(pts.length - 1, (h ?? pts.length - 1) + d * Math.max(1, Math.round(pts.length / 40)))));
    } else if (e.key === 'Escape' && hi !== null) { e.stopPropagation(); setHi(null); } // first Escape leaves the crosshair, the next closes the screen
  };
  const live = m.result === null;
  const end = (i: number) => ({ x: X(last.t), y: Y(last.p[i]) });
  const first = pts[0].p[lines[0]], now = last.p[lines[0]];
  const label = `Graf for ${m.def.outcomes[lines[0]]}: fra ${pct(first)} til ${pct(now)} i perioden. Brug piletasterne for at se tidligere værdier.`;

  return (
    <div
      className="chart" ref={ref} tabIndex={0} role="group" aria-roledescription="graf" aria-label={label}
      onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)}
      onPointerLeave={() => setHi(null)} onPointerUp={(e) => e.pointerType !== 'mouse' && setHi(null)}
      onKeyDown={key} onBlur={() => setHi(null)}
    >
      <svg width={w} height={H} aria-hidden="true">
        {ticks.map((v) => (
          <g key={v}>
            <line x1="0" x2={pw} y1={Y(v)} y2={Y(v)} className="grid" />
            <text x={w - 2} y={Y(v) + 4} className="axis" textAnchor="end">{Math.round(v * 100)} %</text>
          </g>
        ))}
        {xt.map((t) => <text key={t} x={X(t)} y={H - 6} className="axis" textAnchor="middle">{fmtTick(t, range)}</text>)}
        {lines.length === 1 && <path key={`a${range}`} className="area" d={`${path(lines[0])} L${X(t1)} ${TOP + ph} L0 ${TOP + ph}Z`} fill={colorFor(m, lines[0])} />}
        {lines.map((i) => <path key={`${i}${range}`} className="ln" pathLength={1} d={path(i)} stroke={colorFor(m, i)} />)}
        {pins.filter((p) => p.t >= t0).map((p) => {
          const q = pts.reduce((b, x) => (Math.abs(x.t - p.t) < Math.abs(b.t - p.t) ? x : b));
          return <circle key={p.t} cx={X(q.t)} cy={Y(q.p[lines[0]])} r="4" className="pin" />;
        })}
        {live && lines.map((i) => <circle key={`h${i}${lastId}`} {...{ cx: end(i).x, cy: end(i).y }} r="4" className="halo" fill={colorFor(m, i)} />)}
        {lines.map((i) => <circle key={`e${i}`} cx={end(i).x} cy={end(i).y} r="4" className="dot" fill={colorFor(m, i)} />)}
        {at && (
          <g className="cross">
            <line x1={X(at.t)} x2={X(at.t)} y1={TOP - 4} y2={TOP + ph} />
            {lines.map((i) => <circle key={i} cx={X(at.t)} cy={Y(at.p[i])} r="4" className="dot" fill={colorFor(m, i)} />)}
          </g>
        )}
      </svg>
      {at && near && <div className="when" style={{ left: Math.max(0, Math.min(X(at.t) - 80, pw - 160)) }}>{near.text}</div>}
      {live && (
        <div className="chips" aria-hidden="true">
          <AnimatePresence>
            {chips.map((c) => {
              const at2 = end(lines.includes(c.i) ? c.i : lines[0]);
              return (
                <span key={c.id} className="chipat" style={{ left: at2.x, top: at2.y }}>
                  <motion.span
                    className={`chip ${c.sell ? 'out' : 'in'}`}
                    style={{ ['--c' as string]: colorFor(m, c.i) }}
                    initial={c.sell ? { x: -10, y: 0, opacity: 1 } : { x: -70, y: -38, opacity: 0 }}
                    animate={c.sell ? { x: -78, y: 40, opacity: [1, 1, 0] } : { x: -12, y: 0, opacity: [0, 1, 1, 0], scale: [1, 1, 1, 0.5] }}
                    transition={{ duration: c.sell ? 1.5 : 1.3, ease: [0.2, 0.8, 0.2, 1] }}
                    onAnimationComplete={() => done(c.id)}
                  >
                    {c.sell ? '−' : '+'}{kr(c.kr)}
                  </motion.span>
                </span>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

/** Where the last 30 trades put their money: one thin two-part bar per side. */
export function Flow({ m }: { m: Market }) {
  const recent = m.trades.slice(-30);
  const n = m.def.outcomes.length;
  const into = Array(n).fill(0);
  let out = 0;
  for (const t of recent) { if (t.sell) out += t.kr; else into[t.i] += t.kr; }
  const sum = into.reduce((s, x) => s + x, 0);
  const total = sum || 1;
  const order = into.map((_, i) => i).filter((i) => into[i] > 0).sort((a, b) => into[b] - into[a]);
  return (
    <section className="flow" aria-label={`Pengestrøm i de seneste ${recent.length} handler`}>
      <div className="flowhead">
        <span>Pengestrøm, {recent.length} {recent.length === 1 ? 'handel' : 'handler'}</span>
        <span className="fine">{recent.length ? `${kr(sum)} ind · ${kr(out)} ud` : 'Ingen handler endnu'}</span>
      </div>
      <div className="flowbar">
        {order.map((i) => <i key={i} style={{ flexGrow: into[i], background: colorFor(m, i) }} />)}
      </div>
      <div className="flowkey">
        {order.slice(0, 3).map((i) => <span key={i}><i style={{ background: colorFor(m, i) }} />{m.def.outcomes[i]} <b>{Math.round((into[i] / total) * 100)} %</b></span>)}
      </div>
    </section>
  );
}

/** A small marker that floats off a card when someone trades in that market. */
export function CardChip({ m }: { m: Market }) {
  const t = m.trades[m.trades.length - 1];
  const first = useRef(t?.id ?? 0);
  if (!t || t.id === first.current || Date.now() - t.t > 2500) return <span className="cardchip-slot" aria-hidden="true" />;
  return (
    <span className="cardchip-slot" aria-hidden="true">
      <AnimatePresence>
        <motion.span
          key={t.id} className={`chip ${t.sell ? 'out' : 'in'}`} style={{ ['--c' as string]: colorFor(m, t.i) }}
          initial={{ y: 8, opacity: 0 }} animate={{ y: -10, opacity: [0, 1, 1, 0] }} transition={{ duration: 1.8, ease: 'easeOut' }}
        >
          {t.sell ? '−' : '+'}{kr(t.kr)}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Past rounds of a series, diverging from the line that decides them: JA rounds rise above it,
 * NEJ rounds hang below, bar length is the distance from the line. Hover or tap a bar for its value.
 */
export function Rounds({ s }: { s: Series }) {
  const [hi, setHi] = useState<number | null>(null);
  const past = s.past.slice(-14);
  const n = past.length;
  const W = 333, H = 124, TOP = 6, BOT = 20, GAP = 3;
  const half = (H - TOP - BOT) / 2, mid = TOP + half;
  const span = Math.max(...past.map((r) => Math.abs(r.value - s.def.line)), 10 ** -s.def.dp);
  const bw = (W - GAP * (n - 1)) / n;
  const yes = past.filter((r) => r.yes).length;
  const at = hi === null ? null : past[hi];
  const bar = (k: number, up: boolean, v: number) => {
    const x = k * (bw + GAP);
    const h = Math.max(3, (Math.abs(v - s.def.line) / span) * (half - 2));
    const r = Math.min(4, h, bw / 2);
    const y = up ? mid - h : mid + h, c = up ? y + r : y - r;
    return `M${x} ${mid}V${c}Q${x} ${y} ${x + r} ${y}H${x + bw - r}Q${x + bw} ${y} ${x + bw} ${c}V${mid}Z`;
  };
  const line = fmtVal(s.def, s.def.line);
  return (
    <div className="rounds">
      <div className="rlegend">
        <span><i className="ja" aria-hidden="true" />JA: over {line}</span>
        <span><i className="nej" aria-hidden="true" />NEJ: {line} eller under</span>
      </div>
      <p className="rcap" aria-live="polite">
        {at ? <><b>{at.label}</b>: {fmtVal(s.def, at.value)} · {at.yes ? 'JA' : 'NEJ'}</> : <>JA i <b>{yes}</b> af de sidste {n} runder</>}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" aria-hidden="true" onPointerLeave={() => setHi(null)}>
        {past.map((r, k) => (
          <g key={r.no} onPointerEnter={() => setHi(k)} onPointerDown={() => setHi(k)}>
            <rect x={k * (bw + GAP) - GAP / 2} y={0} width={bw + GAP} height={H - BOT} fill="transparent" />
            <path d={bar(k, r.yes, r.value)} fill={r.yes ? SERIES[0] : SERIES[1]} opacity={hi === null || hi === k ? 1 : 0.4} />
          </g>
        ))}
        <line x1={0} x2={W} y1={mid} y2={mid} className="rline" />
        <text x={0} y={H - 5} className="axis">{past[0]?.tick}</text>
        <text x={W} y={H - 5} className="axis" textAnchor="end">{past[n - 1]?.tick}</text>
      </svg>
      <table className="sr-only">
        <caption>Tidligere runder</caption>
        <thead><tr><th>Runde</th><th>Målt</th><th>Udfald</th></tr></thead>
        <tbody>{past.map((r) => <tr key={r.no}><td>{r.label}</td><td>{fmtVal(s.def, r.value)}</td><td>{r.yes ? 'JA' : 'NEJ'}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
