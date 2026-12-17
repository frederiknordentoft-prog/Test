import { useRef, useState } from 'react';
import { Cat, HERO } from '../data/markets';
import { change24, S, prob, useStore } from '../state/store';
import { kr } from '../format';
import { Activity, HeroCard, MarketCard, MiniCard, Open, RoundCard, Trade } from '../components/cards';
import { Knob, Logo, Num, useKnob } from '../components/ui';

const CATS: ('Alle' | Cat)[] = ['Alle', 'Medier', 'Politik', 'Verden', 'Kultur', 'Tech og AI', 'Samfund', 'Videnskab', 'Krypto og aktier'];

export function Feed({ open, trade, join, onLogo }: { open: Open; trade: Trade; join: () => void; onLogo: () => void }) {
  useStore();
  const [cat, setCat] = useState<'Alle' | Cat>('Alle');
  const bar = useRef<HTMLElement>(null);
  const knob = useKnob(bar, CATS.indexOf(cat));
  const hero = S.byId[HERO];
  const movers = S.markets
    .filter((m) => m.result === null && !m.def.serie)
    .map((m) => { const p = prob(m); const i = m.def.outcomes.length > 2 ? p.reduce((b, x, k) => (m.def.outcomes[k] !== 'Andet' && x > p[b] ? k : b), 0) : 0; return { m, c: change24(m, i) }; })
    .sort((a, b) => Math.abs(b.c) - Math.abs(a.c));
  // Under »Alle« the fixed series have their own row; a category shows their open rounds in the list.
  const list = S.markets
    .filter((m) => !m.def.tale && (m.def.serie ? cat !== 'Alle' && m.result === null : true) && (cat === 'Alle' || m.def.cat === cat))
    .sort((a, b) => +!!b.def.hot - +!!a.def.hot || b.def.volume - a.def.volume); // the news first, then the most traded
  return (
    <div className="scroll-y feed">
      <header className="feedtop">
        <button className="plain" onClick={onLogo} aria-label="PULS"><Logo beat={S.big} /></button>
        {S.user.signed ? <span className="balpill"><Num value={S.balance} fmt={kr} /></span> : <button className="joinbtn press" onClick={join}>Opret konto</button>}
      </header>
      <div className="stickbar">
        <nav className="cats" aria-label="Kategorier" ref={bar}>
          <Knob k={knob} />
          {CATS.map((c) => <button key={c} className={c === cat ? 'on' : ''} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}
        </nav>
      </div>
      <Activity open={open} />
      {(cat === 'Alle' || cat === 'Medier') && hero.result === null && <HeroCard m={hero} open={open} trade={trade} />}
      {cat === 'Alle' && (
        <>
          <h2 className="sec">Fast rytme</h2>
          <p className="fine secsub">Samme spørgsmål hver dag, uge eller måned. Ny runde, så snart den forrige lukker.</p>
          <div className="carousel">{S.series.map((s) => <RoundCard key={s.def.id} s={s} open={open} trade={trade} />)}</div>
          <h2 className="sec">Største bevægelser i dag</h2>
          <div className="carousel">{movers.slice(0, 6).map(({ m }) => <MiniCard key={m.def.id} m={m} open={open} />)}</div>
          <h2 className="sec">I nyhederne</h2>
        </>
      )}
      {list.map((m) => <MarketCard key={m.def.id} m={m} open={open} trade={trade} />)}
      <p className="legal">18+ · Spil med omtanke · ROFUS · StopSpillet 70 22 28 25<br />Demo: alle priser og handler er simulerede.</p>
    </div>
  );
}
