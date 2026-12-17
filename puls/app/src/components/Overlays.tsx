import { Market, Notice, S } from '../state/store';
import { kr, num, signedKr } from '../format';
import { Icon, Logo, Num } from './ui';
import { AppIcon } from './graphics';
import { colorFor } from './charts';

/** The share card's chart: the outcome's last three days, the buy marked, then the settlement. */
function ShareChart({ m, n }: { m: Market; n: Notice }) {
  const W = 184, H = 92;
  const end = m.hist[m.hist.length - 1].t;
  const pts = m.hist.filter((x) => x.t >= end - 72 * 3_600_000);
  const t0 = pts[0].t;
  const X = (t: number) => ((t - t0) / (end - t0 || 1)) * (W - 8) + 2;
  const Y = (v: number) => 6 + (1 - v) * (H - 12);
  const d = pts.map((x, k) => `${k ? 'L' : 'M'}${X(x.t).toFixed(1)} ${Y(x.p[n.i]).toFixed(1)}`).join(' ');
  const c = colorFor(m, n.i);
  return (
    <svg className="sharechart" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {[0, 0.5, 1].map((g) => <line key={g} x1="0" x2={W} y1={Y(g)} y2={Y(g)} className="grid" />)}
      <path d={`${d} L${X(end)} ${H} L${X(t0)} ${H}Z`} fill={c} opacity=".1" />
      <path d={d} fill="none" stroke={c} strokeWidth="2" strokeLinejoin="round" />
      <circle cx={X(n.t)} cy={Y(n.p0)} r="4" fill={c} className="ring" />
      <text x={X(n.t) - 9} y={Y(n.p0) + (n.p0 > 0.5 ? 16 : -8)} className="slabel" textAnchor="end">{m.pot ? 'Sat' : 'Købt'} ved {Math.round(n.p0 * 100)} %</text>
    </svg>
  );
}

export function Resolution({ n, close }: { n: Notice; close: () => void }) {
  const m = S.byId[n.mid];
  const avg = n.cost / n.shares;
  return (
    <div className={`resolve ${n.won ? 'won' : 'lost'}`} role="dialog" aria-modal="true" aria-label={n.won ? 'Du havde ret' : 'Afgjort'}>
      <span className={`okmark ${n.won ? '' : 'lost'}`} aria-hidden="true"><Icon n={n.won ? 'check' : 'close'} size={34} /></span>
      <span className="fine">{m.def.short} · afgjort {m.def.outcomes[m.result!]}{m.measured ? ` (${m.measured})` : ''}</span>
      <h2>{n.won ? 'Du havde ret.' : `Afgjort ${m.def.outcomes[m.result!]}.`}</h2>
      {n.won ? <Num value={n.payout - n.cost} fmt={signedKr} className="huge gain" /> : <span className="huge loss">{signedKr(-n.cost)}</span>}
      <p className="fine">{m.pot
        ? (n.won ? `Puljen udbetalte ${kr(n.payout)} til din saldo for ${kr(n.cost)} på ${m.def.outcomes[n.i]}.` : `Du satte ${kr(n.cost)} på ${m.def.outcomes[n.i]}. Det gik den anden vej.`)
        : (n.won ? `${num(n.shares)} kontrakter udbetalt med ${kr(n.payout)} til din saldo.` : `Du købte ${m.def.outcomes[n.i]} til ${Math.round(avg * 100)} øre. Markedet gik den anden vej.`)}</p>
      {n.won && (
        <div className="sharecard" aria-label="Delekort">
          <Logo size={14} />
          <p>{m.def.q}</p>
          <ShareChart m={m} n={n} />
          <b>{m.pot ? `Jeg satte ${kr(n.cost)} på ${m.def.outcomes[n.i]} og fik ${kr(n.payout)}.` : `Jeg købte ${m.def.outcomes[n.i]} til ${Math.round(avg * 100)} øre.`}</b>
          <span className="fine">Det blev {m.def.outcomes[m.result!]}.</span>
        </div>
      )}
      <div className="two">
        {n.won && <button className="ghost press" onClick={close}><Icon n="share" size={18} /> Del</button>}
        <button className="primary press" onClick={close}>Fortsæt</button>
      </div>
    </div>
  );
}

export function Banner({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button className="banner" onClick={onClick}>
      <AppIcon size={38} />
      <span><b>PULS</b><span className="fine"> · nu</span><br />{text}</span>
    </button>
  );
}
