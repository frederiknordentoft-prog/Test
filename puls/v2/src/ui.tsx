import NumberFlow from '@number-flow/react';
import { animate, motion, useDragControls, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { chance, prices } from './engine';
import { countdown, odds, ore, pct } from './format';
import { go, openTicket } from './nav';
import { chanceAt, now, useStore, type Market } from './store';

export const SPRING = { type: 'spring', stiffness: 420, damping: 36 } as const;

const PATHS = {
  markeder: 'M2 13h5l3-8 4 14 3-6h5',
  live: 'M12 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14',
  kuponer: 'M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4zM14 6v2m0 3v2m0 3v2',
  mig: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14m5-2 5 5',
  back: 'm14 5-7 7 7 7',
  close: 'M6 6l12 12M18 6 6 18',
  erase: 'M9 6h11v12H9l-6-6zM12.5 9.5l4 5m0-5-4 5',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
};
export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden>
    <path d={PATHS[name]} />
  </svg>
);

export const useMarket = (id: string) => useStore((s) => s.markets[id]);

/** A price the way the customer has chosen to read it. */
export function Price({ m, i }: { m: Market; i: number }) {
  const asOdds = useStore((s) => s.asOdds),
    price = prices(m.book)[i];
  return <>{asOdds ? odds(price) : ore(price)}</>;
}
/** A chance, or the odds it is sold at. */
export function Chance({ m, i }: { m: Market; i: number }) {
  const asOdds = useStore((s) => s.asOdds);
  return <>{asOdds ? odds(prices(m.book)[i]) : pct(chance(m.book)[i])}</>;
}

export const Num = ({ value, digits = 0, suffix }: { value: number; digits?: number; suffix?: string }) => (
  <NumberFlow
    value={value}
    suffix={suffix}
    locales="da-DK"
    format={{ minimumFractionDigits: digits, maximumFractionDigits: digits }}
  />
);

export function Countdown({ to }: { to: number }) {
  const [t, setT] = useState(now);
  useEffect(() => {
    const timer = setInterval(() => setT(now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <time>{countdown(Math.max(0, to - t))}</time>;
}

/** The chance of one outcome over the last `span`, drawn to fill its box. The dot is now. */
export function Spark({ m, i, span, steps = 28 }: { m: Market; i: number; span: number; steps?: number }) {
  const t = m.history.at(-1)!.t;
  const ys = Array.from({ length: steps + 1 }, (_, k) => chanceAt(m, i, t - span * (1 - k / steps)));
  const lo = Math.min(...ys),
    hi = Math.max(...ys),
    gap = Math.max(hi - lo, 0.04),
    mid = (hi + lo) / 2;
  const y = (p: number) => 50 - ((p - mid) / gap) * 84;
  return (
    <span className="spark" aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline points={ys.map((p, k) => `${(k / steps) * 100},${y(p).toFixed(1)}`).join(' ')} />
      </svg>
      <i style={{ top: `${y(ys[steps])}%` }} />
    </span>
  );
}

/** Lets a mouse pull a row sideways, as a finger would, and settle on the nearest item. */
export function pull(e: ReactPointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const row = e.currentTarget;
  const from = row.scrollLeft + e.clientX;
  let moved = false;
  const move = ({ clientX }: PointerEvent) => {
    moved ||= Math.abs(from - clientX - row.scrollLeft) > 5;
    if (!moved) return;
    row.style.scrollSnapType = 'none';
    row.scrollLeft = from - clientX;
  };
  const stop = () => {
    removeEventListener('pointermove', move);
    if (!moved) return;
    addEventListener('click', (c) => c.stopPropagation(), { capture: true, once: true }); // a pull is not a tap
    row.addEventListener('scrollend', () => (row.style.scrollSnapType = ''), { once: true });
    const pad = parseFloat(getComputedStyle(row).paddingLeft);
    const stops = [...row.children].map((c) => (c as HTMLElement).offsetLeft - pad);
    const near = stops.reduce((a, b) => (Math.abs(b - row.scrollLeft) < Math.abs(a - row.scrollLeft) ? b : a));
    row.scrollTo({ left: near, behavior: 'smooth' });
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', stop, { once: true });
}

/** Two price buttons, for the first two outcomes of a yes/no market. */
export const Sides = ({ m }: { m: Market }) => (
  <div className="sides">
    {m.outcomes.slice(0, 2).map((name, i) => (
      <motion.button
        key={name}
        className={i ? 'nej' : 'ja'}
        whileTap={{ scale: 0.95 }}
        transition={SPRING}
        onClick={() => openTicket(m.id, i)}
      >
        {name}{' '}
        <b>
          <Price m={m} i={i} />
        </b>
      </motion.button>
    ))}
  </div>
);

/** A sheet that follows the finger down and closes past a third, or on Escape. */
export function Sheet({
  label,
  tone = '',
  onClose = () => go({}),
  onKey,
  children,
}: {
  label: string;
  tone?: string;
  onClose?: () => void;
  onKey?: (key: string) => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null),
    drag = useDragControls();
  const [from] = useState(() => document.activeElement as HTMLElement | null);
  useEffect(() => {
    if (!box.current!.contains(document.activeElement)) box.current!.focus();
    return () => from?.focus();
  }, [from]);
  return (
    <>
      <motion.div
        className="scrim"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.div
        ref={box}
        className={`sheet ${tone}`}
        role="dialog"
        aria-modal
        aria-label={label}
        tabIndex={-1}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={SPRING}
        drag="y"
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 1 }}
        onDragEnd={(_, d) => (d.offset.y > 180 || d.velocity.y > 600) && onClose()}
        onKeyDown={(e) => (e.key === 'Escape' ? onClose() : onKey?.(e.key))}
      >
        <header onPointerDown={(e) => drag.start(e)}>
          <button className="round" aria-label="Luk" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </motion.div>
    </>
  );
}

/** Digits for an amount. Works from the pad and from a real keyboard. */
export function useAmount(start: number, max: number) {
  const [text, setText] = useState(String(start || ''));
  const [denied, setDenied] = useState(0); // counts refused keys, so each one can shake the amount
  const press = (key: string) => {
    if (key === 'Backspace') return setText((x) => x.slice(0, -1));
    if (!/^\d$/.test(key)) return;
    const next = Number(text + key);
    if (next > max) {
      setText(String(max));
      setDenied((n) => n + 1);
    } else setText(String(next || ''));
  };
  return {
    value: Math.min(max, Number(text)),
    press,
    denied,
    set: (n: number) => setText(String(Math.min(max, n) || '')),
  };
}

export const Keypad = ({ press }: { press: (key: string) => void }) => (
  <div className="keypad">
    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'Backspace'].map((k) =>
      k ? (
        <motion.button
          key={k}
          whileTap={{ scale: 0.82 }}
          transition={SPRING}
          aria-label={k === 'Backspace' ? 'Slet' : k}
          onClick={() => press(k)}
        >
          {k === 'Backspace' ? <Icon name="erase" /> : k}
        </motion.button>
      ) : (
        <span key="gap" />
      ),
    )}
  </div>
);

export const Amount = ({ value, denied }: { value: number; denied: number }) => (
  <motion.output
    key={denied}
    className="amount"
    animate={denied ? { x: [0, -10, 9, -6, 4, 0] } : {}}
    transition={{ duration: 0.35 }}
  >
    <Num value={value} suffix=" kr" />
  </motion.output>
);

/** Slide to confirm: a tap can't buy anything by accident. From the keyboard, Enter does. */
export function Slide({ label, disabled, onDone }: { label: string; disabled?: boolean; onDone: () => void }) {
  const track = useRef<HTMLButtonElement>(null),
    x = useMotionValue(0);
  const fade = useTransform(x, [0, 140], [1, 0]);
  const length = () => track.current!.clientWidth - 64;
  return (
    <button
      ref={track}
      className="slide"
      disabled={disabled}
      onClick={(e) => (e.detail ? animate(x, [x.get(), 44, 0], { duration: 0.5 }) : onDone())}
    >
      <motion.span style={{ opacity: fade }}>{label}</motion.span>
      <motion.i
        style={{ x }}
        drag={disabled ? false : 'x'}
        dragConstraints={track}
        dragElastic={0.04}
        dragMomentum={false}
        onClick={(e) => e.stopPropagation()}
        onDragEnd={() =>
          x.get() > length() * 0.7 ? animate(x, length(), { ...SPRING, onComplete: onDone }) : animate(x, 0, SPRING)
        }
      >
        <Icon name="arrow" />
      </motion.i>
    </button>
  );
}

export const Logo = () => (
  <svg className="logo" viewBox="214 372 1112 226" role="img" aria-label="PULS">
    <polyline points="233,515.5 331,515.5 382,392 437,592 477,513 540,511" />
    <circle cx="568" cy="508" r="30" />
    <text x="681" y="578" textLength="636">
      PULS
    </text>
  </svg>
);

/** § 13: reachable from every page. */
export const Legal = () => (
  <footer className="legal">
    <p>18+. Spil med omtanke. StopSpillet: 70 22 28 25. Udeluk dig via ROFUS.</p>
    <p>Demo. Ikke et spiludbud. Alle priser, handler og resultater er simulerede.</p>
  </footer>
);
