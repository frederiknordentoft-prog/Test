import { ReactNode, RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MARK_LINE } from './graphics';

export const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A number that tweens to its new value and briefly shows the direction it moved. */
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

const DIGITS = '0123456789'.split('');

/** Odometer: every digit is a column that rolls to its value. Columns are keyed from the right, so they keep their place when the number gains a digit. */
export function Roll({ value, fmt, className = '' }: { value: number; fmt: (n: number) => string; className?: string }) {
  const s = fmt(value);
  const chars = [...s];
  return (
    <span className={`roll ${className}`}>
      <span className="sr-only">{s}</span>
      <span aria-hidden="true">
        {chars.map((c, k) => {
          const pos = chars.length - k;
          return /\d/.test(c) ? (
            <span key={`d${pos}`} className="rc"><span className="rd" style={{ transform: `translateY(${-Number(c) * 10}%)` }}>{DIGITS.map((d) => <span key={d}>{d}</span>)}</span></span>
          ) : <span key={`s${pos}${c}`}>{c}</span>;
        })}
      </span>
    </span>
  );
}

/** Measures the active button in a row so a knob can slide to it. Offsets are layout pixels, so the phone frame's scale does not skew them. */
export function useKnob(ref: RefObject<HTMLElement | null>, idx: number) {
  const [k, setK] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const f = () => { const b = el.querySelectorAll<HTMLElement>(':scope > button')[idx]; if (b) setK({ x: b.offsetLeft, w: b.offsetWidth }); };
    f();
    const ro = new ResizeObserver(f);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, idx]);
  return k;
}

export const Knob = ({ k, className = '' }: { k: { x: number; w: number } | null; className?: string }) =>
  k && <i className={`knob ${className}`} aria-hidden="true" style={{ transform: `translateX(${k.x}px)`, width: k.w }} />;

/** iOS segmented control with a sliding thumb. `tone` colours the thumb per option. */
export function Seg<T extends string>({ value, options, onChange, label, tone }: { value: T; options: T[]; onChange: (v: T) => void; label: string; tone?: (o: T) => string }) {
  const ref = useRef<HTMLDivElement>(null);
  const k = useKnob(ref, options.indexOf(value));
  return (
    <div className="seg" role="radiogroup" aria-label={label} ref={ref}>
      <Knob k={k} className={tone?.(value)} />
      {options.map((o) => <button key={o} role="radio" aria-checked={o === value} className={o === value ? `on ${tone?.(o) ?? ''}` : ''} onClick={() => onChange(o)}>{o}</button>)}
    </div>
  );
}

/** The PULS lockup, flat: heartbeat line into the dot, then the wordmark. `beat` changes make the dot send out one ring. */
export function Logo({ size = 22, beat = 0 }: { size?: number; beat?: number }) {
  const h = size * 1.144;
  return (
    <svg className="logo" viewBox="214 372 1100 240" width={(h * 1100) / 240} height={h} role="img" aria-label="PULS">
      {beat > 0 && <circle key={beat} cx="568" cy="508" r="30" className="ping" />}
      <polyline points={MARK_LINE} fill="none" stroke="#3d5afe" strokeWidth="19" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="568" cy="508" r="30" fill="#ff6a2b" />
      <text x="681" y="578" fontSize="214" textLength="636" lengthAdjust="spacing">PULS</text>
    </svg>
  );
}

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
  in: <path d="M7 17L17 7M9 7h8v8" />,
  out: <path d="M17 7L7 17M15 17H7V9" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>,
  phone: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></>,
  card: <><rect x="2.5" y="5.5" width="19" height="13" rx="2.5" /><path d="M2.5 10h19M6 15h4" /></>,
  face: <><path d="M3 8V5.5A2.5 2.5 0 0 1 5.5 3H8M16 3h2.5A2.5 2.5 0 0 1 21 5.5V8M21 16v2.5a2.5 2.5 0 0 1-2.5 2.5H16M8 21H5.5A2.5 2.5 0 0 1 3 18.5V16" /><path d="M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 16a4 4 0 0 0 5 0" /></>,
  lock: <><rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
};

/** Filled variants for the selected tab, as iOS does. Knock-outs are drawn in the tab bar's colour. */
const F: Record<string, ReactNode> = {
  pulse: <><rect x="2" y="3.5" width="20" height="17" rx="5" fill="currentColor" stroke="none" /><path d="M5 12h2.8l2-4.2 3.6 8.4 2-4.2H19" stroke="var(--bar)" strokeWidth="2" /></>,
  live: <><circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none" /><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" strokeWidth="2.4" /></>,
  wallet: <><rect x="2.5" y="5.5" width="19" height="14" rx="3.5" fill="currentColor" stroke="none" /><path d="M15.5 13h2.5M3 9.5h18" stroke="var(--bar)" strokeWidth="2" /></>,
  person: <><circle cx="12" cy="8" r="4.5" fill="currentColor" stroke="none" /><path d="M3.5 21c1.3-4.6 4.6-7 8.5-7s7.2 2.4 8.5 7z" fill="currentColor" stroke="none" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor" />,
};

export const Icon = ({ n, size = 24, label, on }: { n: string; size?: number; label?: string; on?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden={label ? undefined : true} aria-label={label} role={label ? 'img' : undefined}>
    {on && F[n] ? F[n] : P[n]}
  </svg>
);

/** True once the element has scrolled up under the navigation bar. */
export function useScrolledPast(ref: RefObject<HTMLElement | null>, bar = 48) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting), { root: el.closest('.scroll-y'), rootMargin: `-${bar}px 0px 0px 0px` });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, bar]);
  return past;
}

/** A tab's root screen: iOS large title that hands over to a small centred title in the bar as you scroll. */
export function Screen({ title, children }: { title: string; children: ReactNode }) {
  const h = useRef<HTMLHeadingElement>(null);
  const past = useScrolledPast(h);
  return (
    <div className="scroll-y">
      <header className={`navbar ${past ? 'solid' : ''}`}><span className="navtitle" aria-hidden={!past}>{title}</span></header>
      <h1 className="large" ref={h}>{title}</h1>
      {children}
    </div>
  );
}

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
