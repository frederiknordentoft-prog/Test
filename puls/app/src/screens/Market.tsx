import { useEffect, useRef, useState } from 'react';
import { COMMENTS, NEWS } from '../data/markets';
import { change24, isPool, odds, Point, POOL_RAKE, poolPayout, S, positionsIn, potTotal, prob, seriesOf, useStore, valueOf } from '../state/store';
import { CADENCE } from '../data/series';
import { ago, kr, mio, mult, num, pct, pts, signedKr } from '../format';
import { Icon, Num, Seg, useScrolledPast } from '../components/ui';
import { Chart, colorFor, Flow, fmtWhen, Range, RANGES, Rounds } from '../components/charts';
import { Thumb } from '../components/graphics';
import { Countdown, Open, Tag, Trade, verb } from '../components/cards';

export function MarketScreen({ id, back, open, trade, sell }: { id: string; back: () => void; open: Open; trade: Trade; sell: (mid: string, i: number) => void }) {
  useStore();
  const [range, setRange] = useState<Range>('1D');
  const [star, setStar] = useState(false);
  const [at, setAt] = useState<Point | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const past = useScrolledPast(title);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; }, []);
  const m = S.byId[id];
  const p = prob(m);
  const pool = isPool(m);
  const n = m.def.outcomes.length;
  const multi = n > 2;
  const order = m.def.outcomes.map((_, i) => i).sort((a, b) => p[b] - p[a]);
  const lines = multi ? order.slice(0, 4) : [0];
  const now = Date.now();
  const pins = (NEWS[id] ?? []).map((x) => ({ t: now - x.ago * 3_600_000, text: x.text }));
  const comments = COMMENTS[id] ?? COMMENTS.default;
  const mine = positionsIn(id);
  const done = m.result !== null;
  const c = change24(m);
  const shown = at ? at.p : p;
  const s = seriesOf(m);
  const next = s && done ? S.byId[s.cur] : null;
  return (
    <div className="scroll-y market">
      <header className={`navbar ${past ? 'solid' : ''}`}>
        <button className="navbtn" onClick={back}><Icon n="back" /> Pulsen</button>
        <span className="navtitle" aria-hidden={!past}>{m.def.short}</span>
        <span className="navr">
          <button className={`iconbtn ${star ? 'on' : ''}`} onClick={() => setStar(!star)} aria-pressed={star} aria-label="Følg marked"><Icon n="star" size={22} on={star} /></button>
          <button className="iconbtn" aria-label="Del"><Icon n="share" size={22} /></button>
        </span>
      </header>
      <div className="pad">
        <div className="mhead">
          <Thumb m={m} size={48} />
          <div>
            <div className="meta">
              {m.def.tale && <span className="livetag"><i className="live" aria-hidden="true" />Live 1. jan.</span>}
              {pool && <span className="cad">Pulje</span>}
              {s ? (
                <><span className="cad">{CADENCE[s.def.cadence]}</span><span>Runde {m.def.round}</span><span>·</span><span>{done ? `Lukket ${m.def.closes}` : <>Lukker om <Countdown to={s.close} /></>}</span></>
              ) : pool ? <span>Lukker {m.def.closes}</span> : <><span>{m.def.cat}</span><span>·</span><span>Afgøres {m.def.closes}</span></>}
            </div>
            <h1 className="mq-title" ref={title}>{m.def.q}</h1>
            {m.def.label && <p className="roundof">{m.def.label}</p>}
          </div>
        </div>
        {multi ? (
          <div className="legend" aria-live="off">
            {lines.map((i) => <span key={i}><i style={{ background: colorFor(m, i) }} />{m.def.outcomes[i]} <b>{pct(shown[i])}</b></span>)}
          </div>
        ) : (
          <div className="bigp">
            <span className="num huge">{pct(shown[0])}</span>
            <span className="lbl">{pool ? 'af puljen' : 'chance'}</span>
            {!at && <span className={`chg ${c > 0 ? 'up' : c < 0 ? 'dn' : ''}`}>{pts(c)} i dag</span>}
          </div>
        )}
        <p className="fine when2">{at ? fmtWhen(at.t) : done ? `Afgjort: ${m.def.outcomes[m.result!]}${m.measured ? ` · målt ${m.measured}` : ''}` : 'Nu · opdateres ved hver handel'}</p>
        {next && (
          <button className="nextround press" onClick={() => open(next.def.id)}>
            <span><b>Næste runde er åben</b><span className="fine">{next.def.label} · lukker om <Countdown to={s!.close} /></span></span>
            <Icon n="chev" size={20} />
          </button>
        )}
      </div>
      <Chart m={m} range={range} lines={lines} pins={pins} onScrub={setAt} />
      <div className="pad">
        <Seg label="Tidsrum" value={range} options={RANGES} onChange={setRange} />
      </div>

      <Flow m={m} />

      {pool && (
        <section className="group pooltxt">
          <h2>Sådan virker puljen</h2>
          <p>Alle indsatser lægges i én pulje. Ved lukning deler dem, der fik ret, puljen efter indsats. Huset tager {pct(POOL_RAKE)} og har ingen position, så der er ingen fast pris og ingen modpart at handle imod.</p>
          <p className="fine">Gangetallet viser, hvad 1 kr giver tilbage, hvis puljen lukkede nu. Det flytter sig med hver indsats. En indsats kan ikke sælges før lukning. Puljen lukker, før perioden, der måles på, begynder.</p>
        </section>
      )}

      {s && (
        <section className="group">
          <h2>Tidligere runder</h2>
          <Rounds s={s} />
        </section>
      )}

      {multi && (
        <section className="group">
          {order.map((i) => (
            <div className="olist" key={i}>
              <i className="dotkey" style={{ background: colorFor(m, i) }} aria-hidden="true" />
              <span className="oname">{m.def.outcomes[i]}</span>
              <Num value={p[i]} fmt={pct} className="op" />
              <button className="buyo press" disabled={done} onClick={() => trade(id, i)}>{pool ? 'Sæt' : 'Køb'} <Tag m={m} i={i} /></button>
            </div>
          ))}
        </section>
      )}

      {mine.length > 0 && (
        <section className="group pos">
          <h2>Din position</h2>
          {mine.map((x) => {
            const v = valueOf(x);
            if (pool) return (
              <div className="posrow" key={x.i}>
                <div>
                  <b>{kr(x.cost)} på {m.def.outcomes[x.i]}</b>
                  <span className="fine">Får du ret: ca. <Num value={poolPayout(x)} fmt={kr} /> med puljen nu</span>
                </div>
                <span className="fine">{mult(odds(m, x.i))}</span>
              </div>
            );
            return (
              <div className="posrow" key={x.i}>
                <div>
                  <b>{num(x.shares)} {m.def.outcomes[x.i]}</b>
                  <span className="fine">Købt for {kr(x.cost)} · værdi <Num value={v} fmt={kr} /></span>
                </div>
                <span className={v >= x.cost ? 'gain' : 'loss'}><Num value={v - x.cost} fmt={signedKr} /></span>
                <button className="ghost press" onClick={() => sell(id, x.i)}>Sælg</button>
              </div>
            );
          })}
        </section>
      )}

      <section className="stats">
        <div><b>{mio(pool ? potTotal(m) : m.volume)}</b><span>{pool ? 'i puljen' : 'handlet'}</span></div>
        <div><b>{num(m.traders)}</b><span>handlende</span></div>
        {s ? (
          <div><b>kl. {new Date(m.def.closeAt!).getHours()}</b><span>lukker {new Date(m.def.closeAt!).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' })}</span></div>
        ) : <div><b>{m.def.closes.split(' kl.')[0]}</b><span>{pool ? 'lukker' : 'afgøres'}</span></div>}
      </section>

      <section className="group">
        <h2>Seneste handler</h2>
        {m.trades.length === 0 && <p className="fine">Ingen handler endnu.</p>}
        {[...m.trades].reverse().slice(0, 6).map((t) => (
          <div className={`trow trade ${mounted.current ? 'enter' : ''}`} key={t.id}>
            <span className={`tico ${t.sell ? 'out' : 'in'}`} style={{ ['--c' as string]: colorFor(m, t.i) }}><Icon n={t.sell ? 'out' : 'in'} size={14} /></span>
            <span><span className={t.who === 'Dig' ? 'me' : ''}>{t.who}</span> {t.sell ? 'solgte' : pool ? 'satte på' : 'købte'} <b>{m.def.outcomes[t.i]}</b></span>
            <span className="tkr">{t.sell ? '−' : '+'}{kr(t.kr)}</span>
            <span className="fine">{ago(t.t)}</span>
          </div>
        ))}
      </section>

      <section className="group rule">
        <h2>Sådan afgøres</h2>
        <p>{m.def.rule}</p>
        <p className="fine">Kilde: {m.def.source}</p>
        {(m.def.auto || s) && <p className="fine">Afgøres automatisk fra kilden, når tallet er offentliggjort, og kan påklages i 48 timer.</p>}
      </section>

      <section className="group">
        <h2>Kommentarer <span className="fine">sorteret efter træfsikkerhed</span></h2>
        {comments.map((cm, k) => (
          <div className="cmt" key={k}>
            <div className="cwho"><span className="av">{cm.who[0]}</span><b>{cm.who}</b><span className="badge">Træfsikkerhed {cm.score}</span><span className="fine">{cm.ago}</span></div>
            <p>{cm.text}</p>
            <span className="holds">Holder {cm.holds}</span>
          </div>
        ))}
      </section>
      <div style={{ height: multi ? 40 : 120 }} />
      {!multi && !done && (
        <div className="dock">
          <button className="yes press" onClick={() => trade(id, 0)}>{verb(m)} JA <small><Tag m={m} i={0} /></small></button>
          <button className="no press" onClick={() => trade(id, 1)}>{verb(m)} NEJ <small><Tag m={m} i={1} /></small></button>
        </div>
      )}
    </div>
  );
}
