import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Chart, OUTCOMES, RANGES, type Range } from '../chart';
import { chance } from '../engine';
import { ago, bigKr, closeText, DAY, int, kr, pct, signed } from '../format';
import { go, openTicket } from '../nav';
import { closing, measured, reading, roundName, roundTick, SERIES, type Serie } from '../series';
import { chanceAt, chanceOf, isOpen, leader, now, toggleLeg, useStore, type Market } from '../store';
import { Countdown, Icon, Num, Price, Sides, SPRING, useMarket, Legal } from '../ui';
import { BetCard } from './coupons';

const WHEN: Record<Range, string> = {
  Live: 'på 2 min',
  '1D': 'i dag',
  '1U': 'på en uge',
  '1M': 'på en måned',
  Alt: 'i alt',
};

/** Earlier rounds of a series against the line that decides them. */
function Rounds({ serie, close }: { serie: Serie; close: number }) {
  const rounds = useMemo(
    () =>
      Array.from({ length: 14 }, (_, k) => closing(serie, close - 1, k - 14)).map((t) => ({
        t,
        value: measured(serie, t),
      })),
    [serie, close],
  );
  const [seen, setSeen] = useState(rounds.length - 1);
  const reach = Math.max(...rounds.map((r) => Math.abs(r.value - serie.line)));
  const ja = rounds.filter((r) => r.value > serie.line).length;
  return (
    <section>
      <h2>
        JA i {ja} af de sidste {rounds.length} runder
      </h2>
      <p className="reading">
        {roundName(serie, rounds[seen].t)}: <b>{reading(serie, rounds[seen].value)}</b>
      </p>
      <ol className="rounds">
        {rounds.map(({ t, value }, k) => {
          const h = (Math.abs(value - serie.line) / reach) * 50;
          return (
            <li key={t}>
              <button
                aria-label={`${roundName(serie, t)}: ${reading(serie, value)}`}
                aria-pressed={k === seen}
                onClick={() => setSeen(k)}
                onPointerEnter={() => setSeen(k)}
              >
                <i
                  className={value > serie.line ? 'up' : 'down'}
                  style={{ height: `${Math.max(2, h)}%`, top: value > serie.line ? `${50 - h}%` : '50%' }}
                />
              </button>
            </li>
          );
        })}
      </ol>
      <p className="axis">
        <span>{roundTick(serie, rounds[0].t)}</span>
        <span>Streg: {reading(serie, serie.line)}</span>
        <span>{roundTick(serie, rounds.at(-1)!.t)}</span>
      </p>
    </section>
  );
}

function Outcomes({ m }: { m: Market }) {
  const p = chance(m.book);
  return (
    <ul className="outcomes">
      {m.outcomes.map((name, i) => (
        <li key={name}>
          <i style={{ background: OUTCOMES[name === 'Andet' ? 4 : i], width: `${p[i] * 100}%` }} />
          <span>{name}</span>
          <b>{pct(p[i])}</b>
          <motion.button
            whileTap={{ scale: 0.92 }}
            transition={SPRING}
            onClick={() => openTicket(m.id, i)}
            aria-label={`Køb ${name}`}
          >
            <Price m={m} i={i} />
          </motion.button>
        </li>
      ))}
    </ul>
  );
}

export function MarketPage({ id }: { id: string }) {
  const m = useMarket(id),
    i = leader(m),
    yesNo = typeof m.p === 'number';
  const bets = useStore(useShallow((s) => s.bets.filter((b) => b.legs.some((l) => l.id === id))));
  const inSlip = useStore((s) => s.slip.some((l) => l.id === id));
  const [range, setRange] = useState<Range>('1D');
  const [at, setAt] = useState<number | null>(null);
  const t = now(),
    p = at === null ? chanceOf(m, i) : chanceAt(m, i, at);
  const change = 100 * (p - chanceAt(m, i, Math.max(m.history[0].t, t - RANGES[range])));
  const serie = SERIES.find((s) => s.id === m.serie);

  return (
    <main className="screen market">
      <header className="top">
        <button className="round" aria-label="Tilbage" onClick={() => go({ market: null })}>
          <Icon name="back" />
        </button>
        {isOpen(m) && !m.pool && (
          <button className={inSlip ? 'on' : ''} onClick={() => toggleLeg(id, i)}>
            {inSlip ? 'I kombi' : '+ Kombi'}
          </button>
        )}
      </header>
      <h1>{m.q}</h1>
      {isOpen(m) ? (
        <p className="giant">
          <Num value={p * 100} digits={1} suffix="%" />
          <span className={change < 0 ? 'down' : 'up'}>
            {yesNo ? 'JA' : m.outcomes[i]}
            <br />
            {signed(change)} {WHEN[range]}
          </span>
        </p>
      ) : (
        <p className={`verdict ${m.winner ? 'down' : 'up'}`}>{m.outcomes[m.winner!]}</p>
      )}
      <Chart id={id} range={range} at={at} onScrub={setAt} />
      <div className="segments" role="group" aria-label="Periode">
        {(Object.keys(RANGES) as Range[]).map((r) => (
          <button key={r} aria-pressed={r === range} onClick={() => setRange(r)}>
            {r === range && <motion.i layoutId="range" transition={SPRING} />}
            <span>{r}</span>
          </button>
        ))}
      </div>
      {bets.length > 0 && (
        <section>
          <h2>Dine kuponer</h2>
          <ul className="bets">
            {bets.map((b) => (
              <BetCard key={b.id} bet={b} />
            ))}
          </ul>
        </section>
      )}
      {!yesNo && isOpen(m) && (
        <section>
          <h2>Udfald</h2>
          <Outcomes m={m} />
        </section>
      )}
      {serie && <Rounds serie={serie} close={m.close} />}
      <section>
        <h2>Seneste handler</h2>
        <ol className="tape">
          {m.trades
            .slice(-6)
            .reverse()
            .map((x) => (
              <li key={`${x.t}${x.who}${x.kr}`}>
                <span>{x.who}</span>
                <span>
                  {x.kr > 0 ? 'købte' : 'solgte'} {m.outcomes[x.i]}
                </span>
                <b>{kr(Math.abs(x.kr))}</b>
                <time>{ago(Math.max(0, t - x.t))}</time>
              </li>
            ))}
        </ol>
      </section>
      <section className="facts">
        <h2>Sådan afgøres det</h2>
        <p>{m.rule}</p>
        <dl>
          <dt>Kilde</dt>
          <dd>{m.source}</dd>
          <dt>Lukker</dt>
          <dd>{m.close - t < 2 * DAY ? <Countdown to={m.close} /> : closeText(m.closes, t)}</dd>
          <dt>Omsat</dt>
          <dd>
            {bigKr(m.volume)} fra {int(m.traders)} kunder
          </dd>
          {m.pool && (
            <>
              <dt>Pulje</dt>
              <dd>
                Indsatserne deles af vinderne, når de 4 % til huset er trukket fra. Odds ligger først fast ved lukketid.
              </dd>
            </>
          )}
        </dl>
      </section>
      <Legal />
      {isOpen(m) && yesNo && (
        <div className="buybar">
          <Sides m={m} />
        </div>
      )}
    </main>
  );
}
