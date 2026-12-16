import { Notice, S } from '../state/store';
import { kr, num, signedKr } from '../format';
import { bgVar, Icon, img, Logo, Num } from './ui';

export function Resolution({ n, close }: { n: Notice; close: () => void }) {
  const m = S.byId[n.mid];
  const avg = n.cost / n.shares;
  return (
    <div className={`resolve ${n.won ? 'won' : 'lost'}`} role="dialog" aria-modal="true" aria-label={n.won ? 'Du havde ret' : 'Afgjort'}>
      {n.won && <div className="burst" aria-hidden="true">{Array.from({ length: 18 }, (_, k) => <i key={k} style={{ ['--a' as string]: `${k * 20}deg`, ['--d' as string]: `${(k % 3) * 60}ms` }} />)}</div>}
      <span className="fine">{m.def.short} · afgjort {m.def.outcomes[m.result!]}</span>
      <h2>{n.won ? 'Du havde ret.' : `Afgjort ${m.def.outcomes[m.result!]}.`}</h2>
      {n.won ? <Num value={n.payout - n.cost} fmt={signedKr} className="huge gain" /> : <span className="huge loss">{signedKr(-n.cost)}</span>}
      <p className="fine">{n.won ? `${num(n.shares)} kontrakter udbetalt med ${kr(n.payout)} til din saldo.` : `Du købte ${m.def.outcomes[n.i]} til ${Math.round(avg * 100)} øre. Markedet gik den anden vej.`}</p>
      {n.won && (
        <div className="sharecard" aria-label="Delekort" style={bgVar('delekort-bg')}>
          <Logo size={16} />
          <p>{m.def.q}</p>
          <b>Jeg købte {m.def.outcomes[n.i]} til {Math.round(avg * 100)} øre.</b>
          <span>Det blev {m.def.outcomes[m.result!]}.</span>
        </div>
      )}
      <div className="two">
        {n.won && <button className="ghost" onClick={close}><Icon n="share" size={18} /> Del</button>}
        <button className="primary" onClick={close}>Fortsæt</button>
      </div>
    </div>
  );
}

export function Banner({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button className="banner" onClick={onClick}>
      <img className="bicon" src={img('app-icon')} width={38} height={38} alt="" />
      <span><b>PULS</b><span className="fine"> · nu</span><br />{text}</span>
    </button>
  );
}
