import { motion } from 'motion/react';
import { memo, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { bigKr, closeText, DAY, kr, odds, signed } from '../format';
import { TOPICS } from '../markets';
import { go, openTicket } from '../nav';
import { chanceOf, comboPrice, dayChange, isOpen, leader, now, useStore, type Market } from '../store';
import { Chance, Countdown, Num, Price, pull, Sides, Spark, SPRING, useMarket, Legal, Logo } from '../ui';

const mood = (change: number) => (Math.abs(change) < 0.5 ? 'flat' : change > 0 ? 'up' : 'down');

const lastTrade = (m: Market) => {
  const x = m.trades.at(-1)!;
  return `${x.who} ${x.kr > 0 ? 'købte' : 'solgte'} ${m.outcomes[x.i]} for ${kr(Math.abs(x.kr))}`;
};

/** A hot market as a poster. Blue when the chance has risen today, orange when it has fallen. */
function Poster({ id }: { id: string }) {
  const m = useMarket(id),
    i = leader(m),
    change = dayChange(m, i),
    sure = typeof m.p === 'number';
  return (
    <li className={`poster ${change < 0 ? 'down' : 'up'}`}>
      <button className="face" onClick={() => go({ market: id })}>
        <h2>{m.q}</h2>
        <p className="giant">
          <Num value={chanceOf(m, i) * 100} suffix="%" />
        </p>
        <p className="move">
          {sure ? '' : `${m.outcomes[i]}, `}
          {signed(change)} i dag
        </p>
        <Spark m={m} i={i} span={DAY} steps={60} />
        <p className="ticker">{lastTrade(m)}</p>
      </button>
      {sure ? (
        <Sides m={m} />
      ) : (
        <div className="sides">
          {[i, m.outcomes.findIndex((_, k) => k !== i)].map((k) => (
            <motion.button
              key={k}
              className={k === i ? 'ja' : 'nej'}
              whileTap={{ scale: 0.95 }}
              transition={SPRING}
              onClick={() => openTicket(id, k)}
            >
              <span>{m.outcomes[k]}</span>{' '}
              <b>
                <Price m={m} i={k} />
              </b>
            </motion.button>
          ))}
        </div>
      )}
    </li>
  );
}

export const Row = memo(function Row({ id }: { id: string }) {
  const m = useMarket(id),
    i = leader(m),
    change = dayChange(m, i);
  return (
    <li className="row">
      <button className="body" onClick={() => go({ market: id })}>
        <span className="q">{m.q}</span>
        <span className="meta">
          {typeof m.p !== 'number' && <b>{m.outcomes[i]}</b>}
          {bigKr(m.volume)}, lukker {closeText(m.closes, now())}
        </span>
      </button>
      <motion.button
        className={`pill ${mood(change)}`}
        whileTap={{ scale: 0.9 }}
        transition={SPRING}
        aria-label={`Køb ${m.outcomes[i]}: ${m.short}`}
        onClick={() => openTicket(id, i)}
      >
        <Chance m={m} i={i} />
        <small>{mood(change) === 'flat' ? 'uændret' : signed(change)}</small>
      </motion.button>
    </li>
  );
});

function Next({ id }: { id: string }) {
  const m = useMarket(id);
  return (
    <li>
      <motion.button className="next" whileTap={{ scale: 0.96 }} transition={SPRING} onClick={() => go({ market: id })}>
        <Countdown to={m.close} />
        <span>{m.short}</span>
        <b>
          <Chance m={m} i={leader(m)} />
        </b>
      </motion.button>
    </li>
  );
}

/** Three hot markets from three events, ready to buy as one. */
function DailyCombo({ ids }: { ids: string[] }) {
  const legs = useMemo(() => ids.map((id) => ({ id, i: 0 })), [ids]);
  const price = useStore((s) => comboPrice(s, legs));
  return (
    <section className="daily">
      <h2>Dagens kombi</h2>
      <ul>
        {ids.map((id) => (
          <li key={id}>
            <b>JA</b> {useStore.getState().markets[id].short}
          </li>
        ))}
      </ul>
      <motion.button
        whileTap={{ scale: 0.96 }}
        transition={SPRING}
        onClick={() => {
          useStore.setState({ slip: legs });
          go({ sheet: { kind: 'combo' } });
        }}
      >
        100 kr giver <strong>{kr(100 / price)}</strong> <span>odds {odds(price)}</span>
      </motion.button>
    </section>
  );
}

export function Feed() {
  const ids = useStore(
    useShallow((s) =>
      Object.values(s.markets)
        .filter(isOpen)
        .map((m) => m.id),
    ),
  );
  const account = useStore((s) => s.account);
  const [topic, setTopic] = useState<string>('Mest handlet');

  const { hot, soon, rows, combo } = useMemo(() => {
    const open = ids.map((id) => useStore.getState().markets[id]);
    const byVolume = open.toSorted((a, b) => b.volume - a.volume);
    const byClose = open.toSorted((a, b) => a.close - b.close);
    const yes = byVolume.filter((m) => !m.pool && typeof m.p === 'number' && m.p > 0.35 && m.p < 0.75);
    return {
      hot: byClose
        .filter((m) => m.hot)
        .slice(0, 8)
        .map((m) => m.id),
      soon: byClose
        .slice(0, 6)
        .filter((m) => m.close - now() < 10 * DAY)
        .map((m) => m.id),
      rows:
        topic === 'Mest handlet'
          ? byVolume.slice(0, 16).map((m) => m.id)
          : byVolume.filter((m) => m.topic === topic).map((m) => m.id),
      combo: yes
        .filter((m, k) => yes.findIndex((x) => (x.event ?? x.id) === (m.event ?? m.id)) === k && !m.serie)
        .slice(0, 3)
        .map((m) => m.id),
    };
  }, [ids, topic]);

  return (
    <main className="screen feed">
      <header className="top">
        <Logo />
        {account ? (
          <button onClick={() => go({ tab: 'mig' })}>{kr(account.balance)}</button>
        ) : (
          <button className="cta" onClick={() => go({ sheet: { kind: 'account' } })}>
            Opret konto
          </button>
        )}
      </header>
      <ul className="deck" onPointerDown={pull}>
        {hot.map((id) => (
          <Poster key={id} id={id} />
        ))}
      </ul>
      <section>
        <h2>Afgøres først</h2>
        <ul className="rail" onPointerDown={pull}>
          {soon.map((id) => (
            <Next key={id} id={id} />
          ))}
        </ul>
      </section>
      {combo.length === 3 && <DailyCombo ids={combo} />}
      <nav className="topics" aria-label="Emner" onPointerDown={pull}>
        {['Mest handlet', ...TOPICS].map((x) => (
          <button key={x} aria-pressed={x === topic} onClick={() => setTopic(x)}>
            {x}
            {x === topic && <motion.i layoutId="topic" transition={SPRING} />}
          </button>
        ))}
      </nav>
      <ul className="rows">
        {rows.map((id) => (
          <Row key={id} id={id} />
        ))}
      </ul>
      <Legal />
    </main>
  );
}
