import { useEffect, useRef } from 'react';
import { chance } from './engine';
import { clock, DAY, kr, longDate, MINUTE, pct, shortDate } from './format';
import { chanceAt, leader, now, useStore } from './store';

export const RANGES = { Live: 2 * MINUTE, '1D': DAY, '1U': 7 * DAY, '1M': 30 * DAY, Alt: 60 * DAY };
export type Range = keyof typeof RANGES;

export const BLUE = '#3d5afe',
  ORANGE = '#ff6a2b';
export const OUTCOMES = [BLUE, ORANGE, '#1fb58f', '#bf8f00', '#8b8b94']; // the last is always »Andet«
const DIM = '#9a9aa3',
  GRID = '#2a2a30';
const EDGE = { top: 26, right: 50, bottom: 24 };
const NOTE = 1800; // ms a money label is in flight

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const still = matchMedia('(prefers-reduced-motion: reduce)');

interface Props {
  id: string;
  range: Range;
  at: number | null;
  onScrub: (t: number | null) => void;
}

/**
 * The chart reads the store itself and draws every frame, so React never renders for it.
 * Money goes in and out where it moved the price: a filled dot is a bet, a hollow one a cash-out, and the area is the amount.
 */
export function Chart({ id, range, at, onScrub }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ range, at });
  live.current = { range, at };

  useEffect(() => {
    const el = canvas.current!,
      g = el.getContext('2d')!;
    let frame = 0,
      lo = NaN,
      hi = NaN,
      span = RANGES[live.current.range];
    const heads: number[] = [];

    const draw = () => {
      frame = requestAnimationFrame(draw);
      const m = useStore.getState().markets[id],
        { at } = live.current,
        t1 = now();
      const W = el.clientWidth,
        H = el.clientHeight,
        dpr = devicePixelRatio;
      if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) {
        el.width = Math.round(W * dpr);
        el.height = Math.round(H * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.font = '500 12px Archivo';
      const ease = still.matches ? 1 : 0.14;

      const age = t1 - m.history[0].t,
        goal = Math.min(RANGES[live.current.range], age);
      span = Math.abs(goal - span) < goal * 0.01 ? goal : Math.exp(mix(Math.log(span), Math.log(goal), ease));
      const t0 = t1 - span,
        right = W - EDGE.right,
        floor = H - EDGE.bottom;
      const X = (t: number) => ((t - t0) / span) * right;

      // One point per pixel is all a line can show
      const shown = typeof m.p === 'number' ? [0] : m.outcomes.map((_, i) => i);
      const points: { t: number; p: number[] }[] = [];
      for (let k = m.history.length - 1, last = Infinity; k >= 0; k--) {
        const h = m.history[k],
          x = X(h.t);
        if (x < last - 1 || x < 0) {
          points.push(h);
          last = x;
        }
        if (x < 0) break;
      }
      points.reverse();
      const target = m.winner === undefined ? chance(m.book) : m.outcomes.map((_, i) => Number(i === m.winner));
      target.forEach((p, i) => (heads[i] = mix(heads[i] ?? p, p, ease)));

      const ys = points.flatMap((p) => shown.map((i) => p.p[i])).concat(shown.map((i) => target[i]));
      const min = Math.min(...ys),
        max = Math.max(...ys),
        least = live.current.range === 'Live' ? 0.02 : 0.05;
      const pad = Math.max(0.004, (least - (max - min)) / 2, (max - min) * 0.15);
      lo = mix(lo || Math.max(0, min - pad), Math.max(0, min - pad), ease);
      hi = mix(hi || Math.min(1, max + pad), Math.min(1, max + pad), ease);
      const Y = (p: number) => floor - ((p - lo) / (hi - lo)) * (floor - EDGE.top);

      const step = [0.01, 0.02, 0.05, 0.1, 0.2, 0.25].find((s) => (hi - lo) / s <= 4) ?? 0.5;
      g.setLineDash([1, 5]);
      g.lineCap = 'round';
      g.lineWidth = 1.5;
      g.strokeStyle = GRID;
      g.fillStyle = DIM;
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      for (let p = Math.ceil(lo / step) * step; p <= hi; p += step) {
        g.beginPath();
        g.moveTo(0, Y(p));
        g.lineTo(right, Y(p));
        g.stroke();
        g.fillText(`${Math.round(p * 100)} %`, W - 12, Y(p));
      }
      g.setLineDash([]);
      const stamp = span < 2 * DAY ? clock : shortDate;
      g.textBaseline = 'alphabetic';
      (
        [
          [0, 'left', 16],
          [0.5, 'center', right / 2],
        ] as const
      ).forEach(([k, align, x]) => {
        g.textAlign = align;
        g.fillText(stamp(t0 + k * span), x, H - 5);
      });
      g.textAlign = 'right';
      g.fillText('nu', right, H - 5);

      const color = (i: number) => OUTCOMES[m.outcomes[i] === 'Andet' ? 4 : i];
      const lines = (alpha: number) => {
        g.globalAlpha = alpha;
        g.lineWidth = 2.5;
        g.lineJoin = 'round';
        for (const i of [...shown].reverse()) {
          g.strokeStyle = color(i);
          g.beginPath();
          for (const h of points) g.lineTo(X(h.t), Y(h.p[i]));
          g.lineTo(right, Y(heads[i]));
          g.stroke();
        }
        g.globalAlpha = 1;
      };
      const cut = at === null ? right : X(at);
      g.save();
      g.beginPath();
      g.rect(0, 0, cut, H);
      g.clip();
      lines(1);
      g.restore();
      if (at !== null) {
        g.save();
        g.beginPath();
        g.rect(cut, 0, W, H);
        g.clip();
        lines(0.3);
        g.restore();
      }

      const dot = (x: number, y: number, r: number, color: string, hollow = false) => {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fillStyle = hollow ? '#000' : color;
        g.strokeStyle = hollow ? color : '#000';
        g.lineWidth = 2;
        g.fill();
        g.stroke();
      };
      const placed = [right]; // the largest first, and none on top of another or of the dot that is now
      for (const x of m.trades.slice(-160).sort((a, b) => Math.abs(b.kr) - Math.abs(a.kr))) {
        const at = X(x.t);
        if (at < 8 || placed.length > 24 || placed.some((p) => Math.abs(p - at) < 9)) continue;
        placed.push(at);
        const line = shown.includes(x.i) ? x.i : 0;
        dot(at, Y(chanceAt(m, line, x.t)), 2 + Math.sqrt(Math.abs(x.kr)) / 5, color(x.i), x.kr < 0);
      }

      if (at !== null) {
        g.strokeStyle = DIM;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(cut, EDGE.top - 4);
        g.lineTo(cut, floor);
        g.stroke();
        for (const i of shown) dot(cut, Y(chanceAt(m, i, at)), 5, color(i));
        const label = `${span < 2 * DAY ? '' : `${longDate(at)} `}kl. ${clock(at)}`,
          half = g.measureText(label).width / 2 + 12;
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.fillText(label, Math.min(W - half, Math.max(half, cut)), 13);
        return;
      }

      const lead = leader(m),
        hy = Y(heads[lead]);
      if (!still.matches && m.winner === undefined) {
        g.font = '700 13px Archivo';
        g.textAlign = 'right';
        g.lineWidth = 2;
        let labelled = 0;
        for (const x of m.trades.slice(-12)) {
          const k = (t1 - x.t) / NOTE,
            bet = x.kr > 0;
          if (k < 0 || k > 1) continue;
          if (Math.abs(x.kr) >= 80 && x.t - labelled > NOTE / 2) {
            labelled = x.t;
            g.globalAlpha = Math.min(1, 3 * (1 - k));
            if (bet) {
              g.strokeStyle = color(x.i);
              g.beginPath();
              g.arc(right, hy, 6 + 20 * k, 0, 7);
              g.stroke();
            }
            const side = (x.i === 0) === bet ? -1 : 1,
              away = bet ? (1 - k) ** 3 : 1 - (1 - k) ** 3; // bets fly in, cash-outs fly off
            g.fillStyle = '#fff';
            g.fillText(
              `${bet ? '+' : '−'}${kr(Math.abs(x.kr))}`,
              right - 14,
              Math.min(floor - 4, Math.max(EDGE.top, hy + side * (18 + 40 * away))),
            );
          }
        }
        g.globalAlpha = 1;
      }
      for (const i of shown) dot(right, Y(heads[i]), shown.length > 1 ? 5 : 7, shown.length > 1 ? color(i) : ORANGE); // the dot of the logo
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [id]);

  const m = useStore.getState().markets[id],
    span = Math.min(RANGES[range], now() - m.history[0].t);
  const scrub = (clientX: number) => {
    const box = canvas.current!.getBoundingClientRect(),
      k = (clientX - box.left) / (box.width - EDGE.right);
    onScrub(k >= 1 ? null : now() - span * (1 - Math.max(0, k)));
  };
  const seen = at ?? now(),
    i = leader(m);
  return (
    <canvas
      ref={canvas}
      className="chart"
      tabIndex={0}
      role="slider"
      aria-label={`Kurs for ${m.outcomes[i]}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(chanceAt(m, i, seen) * 100)}
      aria-valuetext={`${pct(chanceAt(m, i, seen))} ${longDate(seen)} kl. ${clock(seen)}`}
      onPointerDown={(e) => scrub(e.clientX)}
      onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && scrub(e.clientX)}
      onPointerUp={(e) => e.pointerType !== 'mouse' && onScrub(null)}
      onPointerLeave={() => onScrub(null)}
      onPointerCancel={() => onScrub(null)}
      onBlur={() => onScrub(null)}
      onKeyDown={(e) => {
        const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (dir) {
          const t = Math.max(now() - span, seen + (dir * span) / 24);
          onScrub(t >= now() ? null : t);
        }
      }}
    />
  );
}
