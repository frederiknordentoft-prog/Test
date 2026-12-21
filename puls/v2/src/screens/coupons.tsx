import { motion } from 'motion/react';
import { useShallow } from 'zustand/react/shallow';
import { kr, odds, pct, shortDate } from '../format';
import { go } from '../nav';
import { cashOut, chanceOf, useStore, valueOf, winOf, type Bet } from '../store';
import { Num, SPRING, Legal } from '../ui';

/** One bet: what it is on, what it can pay, and what it is worth this second. */
export function BetCard({ bet }: { bet: Bet }) {
  const markets = useStore(useShallow((s) => bet.legs.map((l) => s.markets[l.id])));
  const value = useStore((s) => valueOf(s, bet)),
    win = useStore((s) => winOf(s, bet));
  const { legs, stake, end } = bet,
    tone = legs.length > 1 ? 'combo' : legs[0].i ? 'nej' : 'ja';
  const price = legs.reduce((x, l) => x * l.price, 1);
  return (
    <motion.li layout transition={SPRING} className={`bet ${tone} ${end ? 'ended' : ''}`}>
      {legs.length > 1 && <h3>Kombi med {legs.length} valg</h3>}
      <ul>
        {legs.map((l, k) => {
          const m = markets[k];
          return (
            <li key={l.id}>
              <button onClick={() => go({ market: l.id })}>
                <b>{m.outcomes[l.i]}</b> <span>{m.short}</span>
                <em>{m.winner === undefined ? pct(chanceOf(m, l.i)) : m.winner === l.i ? 'Ramt' : 'Tabt'}</em>
              </button>
            </li>
          );
        })}
      </ul>
      <p>
        {kr(stake)} til odds {odds(price)} <span>{end ? `${end.how} ${shortDate(end.t)}` : `Giver ${kr(win)}`}</span>
      </p>
      {end ? (
        <strong className={end.kr > stake ? 'won' : ''}>{kr(end.kr)}</strong>
      ) : value === null ? (
        <small>Puljer kan ikke sælges før tid</small>
      ) : (
        <motion.button className="cash" whileTap={{ scale: 0.95 }} transition={SPRING} onClick={() => cashOut(bet.id)}>
          Sælg nu for <Num value={value} suffix=" kr" />
        </motion.button>
      )}
    </motion.li>
  );
}

export function Coupons() {
  const bets = useStore((s) => s.bets),
    balance = useStore((s) => s.account?.balance ?? 0);
  const open = bets.filter((b) => !b.end),
    ended = bets.filter((b) => b.end);
  const worth = useStore((s) => s.bets.filter((b) => !b.end).reduce((x, b) => x + (valueOf(s, b) ?? b.stake), 0));
  const staked = open.reduce((x, b) => x + b.stake, 0);
  return (
    <main className="screen coupons">
      <h1>Kuponer</h1>
      {bets.length === 0 ? (
        <div className="empty">
          <p>Her ligger dine kuponer. Hver af dem har en pris, der bevæger sig, til den bliver afgjort.</p>
          <button className="big" onClick={() => go({ tab: 'markeder' })}>
            Find et marked
          </button>
        </div>
      ) : (
        <>
          <p className="giant">
            <Num value={worth} suffix=" kr" />
          </p>
          <p className="move">
            <span className={worth < staked ? 'down' : 'up'}>
              {worth < staked ? '−' : '+'}
              {kr(Math.abs(worth - staked))}
            </span>{' '}
            på {open.length} {open.length === 1 ? 'åben' : 'åbne'}. Saldo {kr(balance)}
          </p>
          <ul className="bets">
            {open.map((b) => (
              <BetCard key={b.id} bet={b} />
            ))}
          </ul>
          {ended.length > 0 && (
            <section>
              <h2>Afgjort</h2>
              <ul className="bets">
                {ended.map((b) => (
                  <BetCard key={b.id} bet={b} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
      <Legal />
    </main>
  );
}
