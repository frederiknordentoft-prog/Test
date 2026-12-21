import { motion } from 'motion/react';
import { useState } from 'react';
import { buy, chance, payout, prices } from '../engine';
import { clock, dec, int, kr, odds, ore, pct } from '../format';
import { go, type Sheet as SheetOf } from '../nav';
import { comboPrice, MAX_BET, MAX_WIN, now, place, room, toggleLeg, useStore, winOf, type Bet } from '../store';
import { Amount, Icon, Keypad, Num, Price, Sheet, Slide, SPRING, useAmount } from '../ui';

const TONES = ['ja', 'nej'];

/** The same purchase in both languages: contracts at a price, and a stake at odds. */
function Receipt({ bet }: { bet: Bet }) {
  const s = useStore.getState(),
    [leg] = bet.legs,
    m = s.markets[leg.id],
    single = bet.legs.length === 1;
  const price = bet.legs.reduce((x, l) => x * l.price, 1);
  return (
    <div className="receipt">
      <motion.h2 initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ ...SPRING, damping: 16 }}>
        {single ? `${m.outcomes[leg.i]} er dit` : 'Kombien er din'}
      </motion.h2>
      <p>
        {single ? m.q : bet.legs.map((l) => `${s.markets[l.id].outcomes[l.i]}: ${s.markets[l.id].short}`).join('\n')}
      </p>
      <dl>
        <dt>Som kontrakt</dt>
        <dd>{m.pool ? `${kr(bet.stake)} i puljen` : `${int(bet.units)} stk. à ${ore(price)}`}</dd>
        <dt>Som væddemål</dt>
        <dd>
          {kr(bet.stake)} til odds {odds(price)}
        </dd>
        <dt>{m.pool ? 'Giver lige nu' : 'Giver'}</dt>
        <dd>{kr(winOf(s, bet))}</dd>
      </dl>
      <button className="big" onClick={() => go({})}>
        Færdig
      </button>
      <button className="plain" onClick={() => go({ tab: 'kuponer', market: null })}>
        Se kuponen
      </button>
    </div>
  );
}

export function Ticket({ sheet }: { sheet: Extract<SheetOf, { kind: 'ticket' | 'combo' }> }) {
  const s = useStore(),
    combo = sheet.kind === 'combo';
  const [side, setSide] = useState(combo ? 0 : sheet.i);
  const [bet, setBet] = useState<Bet | null>(null);
  const legs = combo ? s.slip : [{ id: sheet.id, i: side }],
    most = room(s, legs);
  const amount = useAmount(Math.min(100, most), most);
  const tone = combo ? 'combo' : (TONES[side] ?? 'other');

  if (bet)
    return (
      <Sheet label="Kvittering" tone={`${tone} done`}>
        <Receipt bet={bet} />
      </Sheet>
    );
  if (!legs.length)
    return (
      <Sheet label="Kombi" tone={tone}>
        <p className="hint">Kombien er tom. Tryk »+ Kombi« på et marked.</p>
      </Sheet>
    );

  const m = s.markets[legs[0].id],
    price = comboPrice(s, legs);
  const after = combo ? null : buy(m.book, side, amount.value);
  const win = after ? payout(after.book, side, after.units) : amount.value / price;
  const paused = s.account && s.account.pausedUntil > now() ? `Pause til kl. ${clock(s.account.pausedUntil)}` : null;
  const why =
    paused ??
    (combo && legs.length < 2 ? 'Vælg mindst to' : !amount.value ? (most ? 'Skriv et beløb' : 'Loftet er nået') : null);

  return (
    <Sheet label={combo ? 'Kombi' : m.q} tone={tone} onKey={amount.press}>
      {combo ? (
        <ul className="legs">
          {legs.map((l) => (
            <motion.li layout key={l.id} transition={SPRING}>
              <b>{s.markets[l.id].outcomes[l.i]}</b>
              <span>{s.markets[l.id].short}</span>
              <em>
                <Price m={s.markets[l.id]} i={l.i} />
              </em>
              <button aria-label={`Fjern ${s.markets[l.id].short}`} onClick={() => toggleLeg(l.id, l.i)}>
                <Icon name="close" />
              </button>
            </motion.li>
          ))}
        </ul>
      ) : (
        <>
          <h2>{m.q}</h2>
          <div className="segments" role="group" aria-label="Udfald">
            {m.outcomes.map((name, i) => (
              <button key={name} aria-pressed={i === side} onClick={() => setSide(i)}>
                {i === side && <motion.i layoutId="side" transition={SPRING} />}
                <span>{name}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <Amount value={amount.value} denied={amount.denied} />
      <p className="gives">
        {m.pool ? 'Giver lige nu' : 'Giver'}{' '}
        <b>
          <Num value={win} suffix=" kr" />
        </b>
      </p>
      <p className="terms">
        {combo
          ? `Alle ${legs.length} skal ramme. Chance ${pct(legs.reduce((x, l) => x * chance(s.markets[l.id].book)[l.i], 1))}, odds ${odds(price)}`
          : m.pool
            ? `Pulje. Odds ${odds(prices(after!.book)[side])}, indtil den lukker`
            : `Odds ${dec(win / (amount.value || 1) || 1 / price, 2)}, ${ore(price)} pr. kontrakt`}
        {amount.denied > 0 && (
          <strong role="status">
            {most < MAX_BET && s.account
              ? `Du kan højst sætte ${kr(most)} her`
              : combo && most < MAX_BET
                ? `Højst ${kr(MAX_WIN)} i gevinst`
                : `Højst ${kr(MAX_BET)} pr. køb`}
          </strong>
        )}
      </p>
      <div className="quick">
        {[100, 250, 500, 1000].map((n) => (
          <motion.button
            key={n}
            whileTap={{ scale: 0.9 }}
            transition={SPRING}
            disabled={n > most}
            onClick={() => amount.set(n)}
          >
            {int(n)}
          </motion.button>
        ))}
      </div>
      <Keypad press={amount.press} />
      {s.account ? (
        <Slide
          key={why ?? 'ready'}
          label={why ?? 'Skub for at købe'}
          disabled={!!why}
          onDone={() => {
            navigator.vibrate?.(12);
            setBet(place(legs, amount.value));
          }}
        />
      ) : (
        <button className="big" onClick={() => go({ sheet: { kind: 'account', next: sheet } })}>
          Opret konto for at købe
        </button>
      )}
    </Sheet>
  );
}
