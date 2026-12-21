import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { ago, clock, kr, MINUTE, pct } from '../format';
import { SAID, SPEECH } from '../markets';
import { go, openTicket } from '../nav';
import { chanceOf, isOpen, now, startSpeech, useStore } from '../store';
import { Countdown, SPRING, useMarket, Legal } from '../ui';

const WORDS = Object.keys(SAID);
const airTime = (seconds: number) =>
  clock(+new Date(SPEECH.starts) + (seconds / SPEECH.seconds) * SPEECH.minutes * MINUTE);

function Word({ id, running }: { id: string; running: boolean }) {
  const m = useMarket(id),
    said = m.winner === 0;
  return (
    <li>
      <motion.button
        className={`word ${said ? 'said' : m.winner === 1 ? 'silent' : ''}`}
        whileTap={{ scale: 0.95 }}
        animate={said && running ? { scale: [1, 1.08, 1] } : {}}
        transition={SPRING}
        onClick={() => (isOpen(m) ? openTicket(id, 0) : go({ market: id }))}
      >
        <span>{id.slice(5)}</span>
        <b>{said ? airTime(SAID[id]!) : m.winner === 1 ? 'Ikke sagt' : pct(chanceOf(m, 0))}</b>
        {isOpen(m) && <i style={{ width: `${chanceOf(m, 0) * 100}%` }} />}
      </motion.button>
    </li>
  );
}

/** The newest trade in each market, newest first. */
function Tape() {
  const markets = useStore((s) => s.markets);
  const latest = useMemo(
    () =>
      Object.values(markets)
        .filter(isOpen)
        .map((m) => ({ m, x: m.trades.at(-1)! }))
        .sort((a, b) => b.x.t - a.x.t)
        .slice(0, 8),
    [markets],
  );
  return (
    <ol className="tape">
      {latest.map(({ m, x }) => (
        <motion.li layout key={m.id} transition={SPRING}>
          <button onClick={() => go({ market: m.id })}>
            <b className={x.i ? 'down' : 'up'}>
              {x.kr > 0 ? '+' : '−'}
              {kr(Math.abs(x.kr))}
            </b>
            <span>
              {m.outcomes[x.i]}, {m.short}
            </span>
            <time>{ago(Math.max(0, now() - x.t))}</time>
          </button>
        </motion.li>
      ))}
    </ol>
  );
}

export function Live() {
  const speech = useStore((s) => s.speech);
  const done = useStore((s) => WORDS.every((id) => !isOpen(s.markets[id])));
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!speech) return;
    const timer = setInterval(() => setAt((now() - speech) / 1000), 100);
    return () => clearInterval(timer);
  }, [speech]);
  const x = speech ? Math.min(1, at / SPEECH.seconds) : done ? 1 : 0;
  return (
    <main className="screen live">
      <h1>Hvad siger statsministeren?</h1>
      {speech ? (
        <>
          <p className="giant">{airTime(at)}</p>
          <p>Statsministeren taler nu. Prisen falder på ord, der ikke er sagt endnu.</p>
        </>
      ) : done ? (
        <p>Talen er slut. Kuponerne er afgjort og udbetalt.</p>
      ) : (
        <p>
          Nytårstalen begynder om <Countdown to={+new Date(SPEECH.starts)} />
        </p>
      )}
      <div className="progress">
        <i style={{ width: `${x * 100}%` }} />
        {WORDS.map((id) =>
          SAID[id]! <= at && (speech || done) ? (
            <b key={id} style={{ left: `${(SAID[id]! / SPEECH.seconds) * 100}%` }} />
          ) : null,
        )}
      </div>
      <ul className="words">
        {WORDS.map((id) => (
          <Word key={id} id={id} running={!!speech} />
        ))}
      </ul>
      {!speech && (
        <button
          className="big"
          onClick={() => {
            setAt(0);
            startSpeech();
          }}
        >
          {done ? 'Kør talen igen' : 'Kør talen som simulering'}
        </button>
      )}
      <section>
        <h2>Handles lige nu</h2>
        <Tape />
      </section>
      <Legal />
    </main>
  );
}
