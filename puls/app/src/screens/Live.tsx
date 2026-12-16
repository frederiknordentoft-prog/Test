import { SPEECH_MINUTES, SPEECH_SECONDS } from '../data/markets';
import { positionsIn, price, prob, resetLive, S, startLive, useStore } from '../state/store';
import { clock, num, ore, pct } from '../format';
import { Num, Screen } from '../components/ui';
import { MarketCard, Open, Trade } from '../components/cards';

export function Live({ open, trade }: { open: Open; trade: Trade }) {
  useStore();
  const words = S.markets.filter((m) => m.def.tale);
  const L = S.live;
  const mins = (L.elapsed / SPEECH_SECONDS) * SPEECH_MINUTES * 60;
  const running = L.status === 'running';
  return (
    <Screen title="Live">
      <section className={`livecard ${running ? 'on' : ''}`}>
        <div className="stagehead">
          <span className={`livetag ${running ? 'hot' : ''}`}><i className="live" aria-hidden="true" />{running ? 'LIVE' : L.status === 'done' ? 'Slut' : '1. januar'}</span>
          <span className="fine">Statsministerens nytårstale · {words.length} ord-markeder</span>
        </div>
        <h2>Hvad siger Mette Frederiksen?</h2>
        <div className="wave" aria-hidden="true">{Array.from({ length: 32 }, (_, k) => <i key={k} style={{ animationDelay: `${(k * 37) % 9 / 10}s` }} />)}</div>
        <div className="progress"><b style={{ width: `${(L.elapsed / SPEECH_SECONDS) * 100}%` }} /></div>
        <div className="clockrow"><span className="num">{clock(mins)}</span><span className="fine">/ {SPEECH_MINUTES}:00 · simuleret afspilning</span></div>
        {L.status === 'idle' && <button className="primary wide press" onClick={startLive}>Start talen</button>}
        {L.status === 'done' && <button className="ghost wide press" onClick={resetLive}>Afspil igen</button>}
      </section>

      <div className="words">
        {words.map((m) => {
          const w = m.def.tale!.word;
          const p = prob(m)[0];
          const said = m.result === 0;
          const not = m.result === 1;
          const mine = positionsIn(m.def.id);
          return (
            <button key={m.def.id} className={`word press ${said ? 'said' : ''} ${not ? 'not' : ''}`} onClick={() => (m.result === null ? trade(m.def.id, 0) : open(m.def.id))}>
              <span className="wtitle">»{w}«</span>
              {said ? <span className="wstate">Sagt {clock((m.def.tale!.saidAt! / SPEECH_SECONDS) * SPEECH_MINUTES * 60)}</span>
                : not ? <span className="wstate">Ikke sagt</span>
                : <>
                  <Num value={p} fmt={pct} className="wp" />
                  <i className="wbar" aria-hidden="true"><b style={{ width: `${p * 100}%` }} /></i>
                  <span className="fine">JA {ore(price(m)[0])}</span>
                </>}
              {mine.length > 0 && <span className="wmine">Du: {mine.map((x) => `${num(x.shares)} ${m.def.outcomes[x.i]}`).join(', ')}</span>}
            </button>
          );
        })}
      </div>

      {L.log.length > 0 && (
        <section className="group">
          <h2>Forløb</h2>
          {L.log.map((e, k) => (
            <div className="trow" key={k}>
              <span className="num">{clock((e.at / SPEECH_SECONDS) * SPEECH_MINUTES * 60)}</span>
              <span>»{e.word}« {e.said ? 'sagt. JA afgjort.' : 'ikke sagt. NEJ afgjort.'}</span>
            </div>
          ))}
        </section>
      )}

      <h2 className="sec">Næste live-begivenhed</h2>
      <MarketCard m={S.byId['kongens-tale']} open={open} trade={trade} />
      <p className="legal">Talen er en simuleret afspilning til demoen. Ord og tidspunkter er opdigtede.</p>
    </Screen>
  );
}
