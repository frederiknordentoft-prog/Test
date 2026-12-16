import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import type { Market } from '../state/store';
import { pct } from '../format';

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A number that rolls to its new value and flashes the direction it moved. */
export function Num({ value, fmt, className = '' }: { value: number; fmt: (n: number) => string; className?: string }) {
  const [shown, setShown] = useState(value);
  const [dir, setDir] = useState<'' | 'up' | 'dn'>('');
  const cur = useRef(value);
  useEffect(() => {
    if (fmt(value) === fmt(cur.current)) { cur.current = value; return; }
    setDir(value > cur.current ? 'up' : 'dn');
    const flash = setTimeout(() => setDir(''), 700);
    if (reduced()) { cur.current = value; setShown(value); return () => clearTimeout(flash); }
    const a = cur.current, t0 = performance.now();
    let raf = 0;
    const f = (t: number) => {
      const k = Math.min(1, (t - t0) / 320);
      const v = a + (value - a) * (1 - (1 - k) ** 3);
      cur.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => { cancelAnimationFrame(raf); clearTimeout(flash); };
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span className={`num ${dir} ${className}`}>{fmt(shown)}</span>;
}

export const LINE = ['#3d5afe', '#ff6a2b', '#2bd4c4', '#f2f2ee', '#a3a3ad'];

export function Spark({ m, i = 0, color = LINE[0], h = 36 }: { m: Market; i?: number; color?: string; h?: number }) {
  const pts = m.hist.slice(-60);
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t || t0 + 1;
  const vals = pts.map((x) => x.p[i]);
  const lo = Math.min(...vals), hi = Math.max(...vals), span = Math.max(0.04, hi - lo);
  const d = pts.map((x, k) => `${k ? 'L' : 'M'}${(((x.t - t0) / (t1 - t0 || 1)) * 100).toFixed(2)} ${(28 - ((x.p[i] - lo) / span) * 24).toFixed(2)}`).join(' ');
  return (
    <svg className="spark" viewBox="0 0 100 30" preserveAspectRatio="none" style={{ height: h }} aria-hidden="true">
      <path d={`${d} L100 30 L0 30Z`} fill={color} opacity=".12" />
      <path d={d} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

export type Range = '1D' | '1U' | '1M' | 'Alt';
const SPAN: Record<Range, number> = { '1D': 24, '1U': 168, '1M': 720, Alt: 1e9 };
const fmtT = (t: number, r: Range) => new Date(t).toLocaleString('da-DK', r === '1D' ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function Chart({ m, range, lines, pins = [] }: { m: Market; range: Range; lines: number[]; pins?: { t: number; text: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(340);
  const [scrub, setScrub] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const h = 190, pad = 10, right = 34;
  const now = m.hist[m.hist.length - 1].t;
  const pts = m.hist.filter((x) => x.t >= now - SPAN[range] * 3_600_000);
  const t0 = pts[0].t, t1 = Math.max(now, t0 + 1);
  const X = (t: number) => ((t - t0) / (t1 - t0)) * (w - right);
  const Y = (v: number) => pad + (1 - v) * (h - 2 * pad);
  const path = (i: number) => pts.map((x, k) => `${k ? 'L' : 'M'}${X(x.t).toFixed(1)} ${Y(x.p[i]).toFixed(1)}`).join(' ');
  const at = scrub === null ? null : pts.reduce((b, x) => (Math.abs(X(x.t) - scrub) < Math.abs(X(b.t) - scrub) ? x : b), pts[0]);
  const pin = at && pins.find((p) => Math.abs(X(p.t) - X(at.t)) < 14);
  const move = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); setScrub(Math.max(0, Math.min(w - right, e.clientX - r.left))); };
  return (
    <div className="chart" ref={ref} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setScrub(null)} onPointerUp={(e) => e.pointerType !== 'mouse' && setScrub(null)}>
      <svg width={w} height={h} role="img" aria-label={`Graf over sandsynlighed, ${range}`}>
        <defs>
          <linearGradient id={`g-${m.def.id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={LINE[lines[0]] ?? LINE[0]} stopOpacity=".28" /><stop offset="1" stopColor={LINE[0]} stopOpacity="0" /></linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((g) => (
          <g key={g}><line x1="0" x2={w - right} y1={Y(g)} y2={Y(g)} className="grid" /><text x={w - right + 6} y={Y(g) + 4} className="axis">{Math.round(g * 100)}%</text></g>
        ))}
        {lines.length === 1 && <path d={`${path(lines[0])} L${X(t1)} ${h} L0 ${h}Z`} fill={`url(#g-${m.def.id})`} />}
        {lines.map((i, k) => <path key={i} d={path(i)} fill="none" stroke={LINE[k]} strokeWidth="2.2" strokeLinejoin="round" />)}
        {pins.filter((p) => p.t >= t0).map((p) => <circle key={p.t} cx={X(p.t)} cy={Y(pts.reduce((b, x) => (Math.abs(x.t - p.t) < Math.abs(b.t - p.t) ? x : b)).p[lines[0]])} r="4.5" className="pin" />)}
        {m.result === null && lines.map((i, k) => <circle key={i} cx={X(now)} cy={Y(pts[pts.length - 1].p[i])} r="4" fill={LINE[k]} className="enddot" />)}
        {at && <line x1={X(at.t)} x2={X(at.t)} y1="0" y2={h} className="scrub" />}
      </svg>
      {at && (
        <div className="tip" style={{ left: Math.min(Math.max(X(at.t) - 70, 0), w - 150) }}>
          <b>{lines.map((i, k) => <span key={i} style={{ color: LINE[k] }}>{pct(at.p[i])} </span>)}</b>
          <span>{fmtT(at.t, range)}</span>
          {pin && <em>{pin.text}</em>}
        </div>
      )}
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: T[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => <button key={o} role="radio" aria-checked={o === value} className={o === value ? 'on' : ''} onClick={() => onChange(o)}>{o}</button>)}
    </div>
  );
}

/**
 * The PULS lockup, redrawn from the master logo (puls/brand/puls-logo.png) in that
 * image's own pixel coordinates: heartbeat line into the orange dot, two rings, wordmark.
 * `size` is the old font size, so the caps stay as tall as before.
 */
export function Logo({ size = 22 }: { size?: number }) {
  const u = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const h = size * 1.144;
  return (
    <svg className="logo" viewBox="214 372 1100 240" width={(h * 1100) / 240} height={h} role="img" aria-label="PULS">
      <defs>
        <linearGradient id={`${u}l`} gradientUnits="userSpaceOnUse" x1="233" y1="0" x2="568" y2="0">
          <stop offset="0" stopColor="#2563ff" /><stop offset=".72" stopColor="#2d6cff" /><stop offset=".86" stopColor="#c866a0" /><stop offset=".95" stopColor="#ff7a1a" />
        </linearGradient>
        <radialGradient id={`${u}a`}><stop offset="0" stopColor="#ff6a1a" stopOpacity=".38" /><stop offset=".6" stopColor="#e8420a" stopOpacity=".16" /><stop offset="1" stopColor="#ff5a14" stopOpacity=".34" /></radialGradient>
        <radialGradient id={`${u}b`}><stop offset=".5" stopColor="#e8420a" stopOpacity=".04" /><stop offset="1" stopColor="#ff5a14" stopOpacity=".2" /></radialGradient>
        <radialGradient id={`${u}d`} cx=".42" cy=".4"><stop offset="0" stopColor="#ffc06a" /><stop offset=".55" stopColor="#ff8a1e" /><stop offset="1" stopColor="#ff6a12" /></radialGradient>
        <filter id={`${u}g`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <filter id={`${u}s`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5" /></filter>
      </defs>
      <circle cx="552" cy="508" r="182" fill={`url(#${u}b)`} />
      <circle cx="552" cy="508" r="182" className="edge" filter={`url(#${u}s)`} />
      <circle cx="552" cy="508" r="104" fill={`url(#${u}a)`} />
      <circle cx="552" cy="508" r="104" className="edge" filter={`url(#${u}s)`} />
      <circle cx="568" cy="508" r="28" className="ping" />
      <polyline className="beat" pathLength={1} points="233,515.5 331,515.5 382,392 437,592 477,513 545,511" stroke={`url(#${u}l)`} filter={`url(#${u}g)`} />
      <circle cx="568" cy="508" r="28" fill={`url(#${u}d)`} filter={`url(#${u}g)`} />
      <text x="681" y="578" fontSize="214" textLength="636" lengthAdjust="spacing">PULS</text>
    </svg>
  );
}

/** Images live in public/img, named as in the image brief. */
export const img = (name: string) => `${import.meta.env.BASE_URL}img/${name}.webp`;
export const imgFor = (m: Market) => img(m.def.tale ? 'tale-ord' : m.def.id);
/** For CSS backgrounds. Absolute, since a relative url() in a custom property resolves against the stylesheet, not the page. */
export const bgVar = (name: string) => ({ ['--bgimg' as string]: `url("${new URL(img(name), document.baseURI).href}")` });
export const Thumb = ({ m, size = 44, className = '' }: { m: Market; size?: number; className?: string }) => (
  <img className={`thumb ${className}`} src={imgFor(m)} width={size} height={size} alt="" loading="lazy" decoding="async" />
);

const P: Record<string, ReactNode> = {
  pulse: <path d="M2 12h4l3-7 4 14 3-7h6" />,
  live: <><circle cx="12" cy="12" r="2.5" /><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" /></>,
  wallet: <><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M16 12.5h2M3 9h18" /></>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
  share: <><path d="M12 15V3M7 8l5-5 5 5" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  chev: <path d="M9 5l7 7-7 7" />,
};
export const Icon = ({ n, size = 24, label }: { n: keyof typeof P | string; size?: number; label?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden={label ? undefined : true} aria-label={label} role={label ? 'img' : undefined}>{P[n]}</svg>
);

/** iPhone-style hardware frame. Without `framed`, the app fills the screen. */
export function Phone({ framed, children }: { framed: boolean; children: ReactNode }) {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setTime(new Date()), 15_000); return () => clearInterval(id); }, []);
  if (!framed) return <div className="screen bare">{children}</div>;
  return (
    <div className="device">
      <div className="screen">
        <div className="status" aria-hidden="true">
          <span>{time.toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })}</span>
          <i className="island" />
          <span className="sicons">
            <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
            <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.5l2.3-2.6a3.2 3.2 0 0 0-4.6 0zM3.6 6.8a6.2 6.2 0 0 1 8.8 0l1.5-1.6a8.4 8.4 0 0 0-11.8 0zM.6 3.6a10.4 10.4 0 0 1 14.8 0L16 3a11.5 11.5 0 0 0-16 0z" /></svg>
            <svg width="27" height="12" viewBox="0 0 27 12"><rect x=".5" y=".5" width="23" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".5" /><rect x="2" y="2" width="18" height="8" rx="2" /><rect x="25" y="4" width="1.6" height="4" rx=".8" opacity=".5" /></svg>
          </span>
        </div>
        {children}
        <i className="homebar" aria-hidden="true" />
      </div>
    </div>
  );
}
