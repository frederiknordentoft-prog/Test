const num = (o?: Intl.NumberFormatOptions) => {
  const f = new Intl.NumberFormat('da-DK', o);
  return (n: number) => f.format(n);
};
const date = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('da-DK', o);
  return (t: number | Date) => f.format(t);
};

export const int = num({ maximumFractionDigits: 0 });
export const dec = (n: number, d: number) => num({ minimumFractionDigits: d, maximumFractionDigits: d })(n);
const plusMinus = num({ signDisplay: 'exceptZero', maximumFractionDigits: 0 });
export const signed = (n: number) => plusMinus(n).replace('-', '−');

export const kr = (n: number) => `${int(n)}\u00a0kr`;
export const bigKr = (n: number) => (Math.abs(n) < 1e6 ? kr(n) : `${dec(n / 1e6, 1)}\u00a0mio.\u00a0kr`);

/** An open question is never shown as certain. */
const points = (p: number) => Math.min(99, Math.max(1, Math.round(p * 100)));
export const pct = (p: number) => `${points(p)}\u00a0%`;
export const ore = (price: number) => `${points(price)}\u00a0øre`;
export const odds = (price: number) => {
  const o = 1 / price;
  return dec(o, o < 10 ? 2 : o < 100 ? 1 : 0);
};

export const clock = date({ hour: '2-digit', minute: '2-digit' });
export const shortDate = date({ day: 'numeric', month: 'short' });
export const longDate = date({ weekday: 'long', day: 'numeric', month: 'long' });
export const monthName = date({ month: 'long' });
const dateYear = date({ day: 'numeric', month: 'short', year: 'numeric' });
const monthYear = date({ month: 'long', year: 'numeric' });

export const MINUTE = 60_000,
  HOUR = 60 * MINUTE,
  DAY = 24 * HOUR;

/** '2027-05' is the end of that month, '2027-05-15' the end of that day. */
export const closeTime = (s: string) => {
  if (s.length > 7) return +new Date(s.length === 10 ? `${s}T23:59` : s);
  const [y, m] = s.split('-').map(Number);
  return +new Date(y, m, 1) - MINUTE;
};

export const countdown = (ms: number) => {
  const two = (n: number) => String(Math.floor(n)).padStart(2, '0');
  if (ms >= 2 * DAY) return `${Math.floor(ms / DAY)} dage`;
  return `${two(ms / HOUR)}:${two((ms % HOUR) / MINUTE)}:${two((ms % MINUTE) / 1000)}`;
};

export const closeText = (closes: string, now: number) => {
  const t = closeTime(closes);
  if (closes.length === 7) return monthYear(t);
  if (t - now < 300 * DAY) return closes.length === 10 ? shortDate(t) : `${shortDate(t)} kl. ${clock(t)}`;
  return dateYear(t);
};

export const ago = (ms: number) =>
  ms < MINUTE
    ? `${Math.max(1, Math.round(ms / 1000))} s`
    : ms < HOUR
      ? `${Math.round(ms / MINUTE)} min`
      : ms < DAY
        ? `${Math.round(ms / HOUR)} t`
        : `${Math.round(ms / DAY)} d`;
