import { useState } from 'react';
import { Cat, HERO } from '../data/markets';
import { change24, S, prob, useStore } from '../state/store';
import { kr, pct, pts } from '../format';
import { HeroCard, MarketCard, MiniCard, Open, Trade } from '../components/cards';
import { Logo, Num } from '../components/ui';

const CATS: ('Alle' | Cat)[] = ['Alle', 'Medier', 'Politik', 'Verden', 'Kultur', 'Tech og AI', 'Samfund'];

export function Feed({ open, trade, onLogo }: { open: Open; trade: Trade; onLogo: () => void }) {
  useStore();
  const [cat, setCat] = useState<'Alle' | Cat>('Alle');
  const hero = S.byId[HERO];
  const movers = S.markets
    .filter((m) => m.result === null)
    .map((m) => { const p = prob(m); const i = m.def.outcomes.length > 2 ? p.reduce((b, x, k) => (m.def.outcomes[k] !== 'Andet' && x > p[b] ? k : b), 0) : 0; return { m, i, c: change24(m, i) }; })
    .sort((a, b) => Math.abs(b.c) - Math.abs(a.c));
  const list = S.markets.filter((m) => !m.def.tale && (cat === 'Alle' || m.def.cat === cat));
  const tick = movers.slice(0, 8);
  return (
    <div className="scroll-y">
      <header className="feedtop">
        <button className="plain" onClick={onLogo} aria-label="PULS"><Logo /></button>
        <span className="balpill"><Num value={S.balance} fmt={kr} /></span>
      </header>
      <div className="ticker" aria-label="Største bevægelser">
        <div className="tk">
          {[...tick, ...tick].map(({ m, i, c }, k) => (
            <button key={k} onClick={() => open(m.def.id)} tabIndex={k < tick.length ? 0 : -1}>
              <b>{m.def.short}</b> {pct(prob(m)[i])} <span className={c > 0 ? 'up' : 'dn'}>{pts(c)}</span>
            </button>
          ))}
        </div>
      </div>
      <nav className="chips" aria-label="Kategorier">
        {CATS.map((c) => <button key={c} className={c === cat ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}
      </nav>
      {(cat === 'Alle' || cat === 'Medier') && hero.result === null && <HeroCard m={hero} open={open} trade={trade} />}
      {cat === 'Alle' && (
        <>
          <h2 className="sec">Største bevægelser i dag</h2>
          <div className="carousel">{movers.slice(0, 6).map(({ m }) => <MiniCard key={m.def.id} m={m} open={open} />)}</div>
          <h2 className="sec">Alle markeder</h2>
        </>
      )}
      {list.map((m) => <MarketCard key={m.def.id} m={m} open={open} trade={trade} />)}
      <p className="legal">18+ · Spil med omtanke · ROFUS · StopSpillet 70 22 28 25<br />Demo: alle priser og handler er simulerede.</p>
    </div>
  );
}
