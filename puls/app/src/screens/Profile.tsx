import { useEffect } from 'react';
import { LEADERS } from '../data/markets';
import { accuracy, mark, useStore } from '../state/store';
import { Screen } from '../components/ui';
import { Badge } from '../components/graphics';

const BADGES = [
  ['tidlig', 'Tidlig', 'Købte før et marked flyttede 15 point'],
  ['kalibreret', 'Kalibreret', 'Ramte inden for 5 point i 30 kontrakter'],
  ['medier', 'Medier', 'Top 10 % i mention-markeder'],
] as const;

export function Profile() {
  useStore();
  useEffect(() => mark('profile'), []);
  const a = accuracy();
  const board = [...LEADERS.map(([n, s, c]) => ({ n, s, c, me: false })), { n: 'Dig', s: a.score, c: 'Medier', me: true }].sort((x, y) => y.s - x.s);
  const W = 300, H = 170, P = 28;
  const X = (v: number) => P + 14 + v * (W - 2 * P - 14);
  const Y = (v: number) => H - P - v * (H - 2 * P);
  return (
    <Screen title="Profil">
      <section className="acc">
        <div className="av big">D</div>
        <div>
          <span className="fine">Træfsikkerhed</span>
          <div className="accnum"><span className="num huge">{a.score}</span><span className="of">/100</span></div>
          <p>Du rammer bedre end <b>{a.pct} %</b> på PULS.</p>
        </div>
      </section>
      <p className="fine pad">Beregnet som 1 minus Brier-score over {a.n} afgjorte kontrakter. Sandsynligheden ved dit køb sammenholdes med udfaldet. I demoen har profilen 42 afgjorte kontrakter fra start.</p>

      <section className="group">
        <h2>Kalibrering</h2>
        <p className="fine">Når du køber til 60 %, skal du have ret cirka 6 ud af 10 gange. Prikker på linjen betyder, at dine vurderinger holder.</p>
        <svg viewBox={`0 0 ${W} ${H}`} className="calib" role="img" aria-label="Kalibreringskurve">
          {[0, 0.5, 1].map((g) => <line key={g} x1={X(0)} x2={X(1)} y1={Y(g)} y2={Y(g)} className="grid" />)}
          <line x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(1)} className="diag" />
          {[0, 0.5, 1].map((g) => <text key={g} x={X(g)} y={H - 6} className="axis" textAnchor="middle">{g * 100} %</text>)}
          {[0.5, 1].map((g) => <text key={g} x={X(0) - 4} y={Y(g) + 4} className="axis" textAnchor="end">{g * 100} %</text>)}
          {a.buckets.map((b) => <circle key={b.c} cx={X(b.c)} cy={Y(b.hit)} r={4 + Math.min(8, b.n / 2)} className="cdot" />)}
        </svg>
      </section>

      <section className="group">
        <h2>Mærker</h2>
        <div className="badges">
          {BADGES.map(([k, t, d]) => (
            <span className="bdg" key={k}><Badge k={k} /><span><b>{t}</b>{d}</span></span>
          ))}
        </div>
      </section>

      <section className="group">
        <h2>Rangliste · december</h2>
        {board.map((r, k) => (
          <div className={`trow lead ${r.me ? 'me' : ''}`} key={r.n}>
            <span className="num">{k + 1}</span><span>{r.n}</span><span className="fine">{r.c}</span><b>{r.s}</b>
          </div>
        ))}
      </section>

      <section className="group squad">
        <h2>Dit hold: Kontoret</h2>
        <p className="fine">6 medlemmer · I holder tilsammen 4 positioner i »Grønland i nytårstalen«. Holdets træfsikkerhed er 81.</p>
      </section>

      <section className="group">
        <h2>Spil med omtanke</h2>
        <div className="trow"><span>Spillepause</span><b>24 t · 1 uge · 1 måned</b></div>
        <div className="trow"><span>ROFUS</span><b>Ikke registreret</b></div>
        <div className="trow"><span>StopSpillet</span><b>70 22 28 25</b></div>
        <p className="fine">18+. MitID-verificeret konto.</p>
      </section>
    </Screen>
  );
}
