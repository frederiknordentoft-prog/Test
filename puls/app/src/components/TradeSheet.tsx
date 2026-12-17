import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { buy, isPool, LIMIT_MARKET, LIMIT_TRADE, odds, POOL_RAKE, positionsIn, potTotal, Quote, quote, S, sell, sellQuote, stakeIn, useStore } from '../state/store';
import { CASHOUT_FEE } from '../engine/lslmsr';
import { kr, mult, num, ore, ore1, pct, pct1, signedKr } from '../format';
import { Icon, Roll, Seg } from './ui';

const buzz = () => { try { navigator.vibrate?.(12); } catch { /* not supported */ } };

/** Press and hold to confirm: a fill runs for 650 ms; letting go early cancels. Enter confirms at once. */
function Hold({ label, onDone, disabled, tone }: { label: string; onDone: () => void; disabled?: boolean; tone: 'yes' | 'no' }) {
  const [on, setOn] = useState(false);
  const timer = useRef(0);
  const stop = () => { clearTimeout(timer.current); setOn(false); };
  const start = () => {
    if (disabled) return;
    setOn(true);
    timer.current = window.setTimeout(() => { setOn(false); buzz(); onDone(); }, 650);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      className={`hold ${tone} ${on ? 'on' : ''}`} disabled={disabled}
      onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !disabled) { e.preventDefault(); buzz(); onDone(); } }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <i className="fill" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function TradeSheet({ mid, i, mode, close, open, topUp }: { mid: string; i: number; mode: 'buy' | 'sell'; close: () => void; open: (id: string) => void; topUp: () => void }) {
  useStore();
  const m = S.byId[mid];
  const binary = m.def.outcomes.length === 2;
  const [side, setSide] = useState(i);
  const [amt, setAmt] = useState(500);
  const [receipt, setReceipt] = useState<null | { q?: Quote; kr: number; sold?: number }>(null);
  const name = m.def.outcomes[side];
  const tone = binary && side === 1 ? 'no' : 'yes';
  const pool = isPool(m);

  if (receipt) {
    // the form turns over and becomes the receipt
    return (
      <motion.div className="sheet-body receipt" initial={{ rotateY: -90, opacity: 0.4 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }} style={{ transformPerspective: 1000 }}>
        <div className={`okmark ${tone}`}><Icon n="check" size={40} /></div>
        {receipt.sold !== undefined ? (
          <>
            <h2>Solgt for {kr(receipt.sold)}</h2>
            <p className="fine">Solgt til sandsynlighed minus {pct(CASHOUT_FEE)} i gebyr. Beløbet står på din saldo.</p>
          </>
        ) : pool ? (
          <>
            <h2>{kr(receipt.kr)} sat på {name}</h2>
            <p className="fine">Pulje · {m.def.short}</p>
            <div className="payout"><span>Får du ret, hvis puljen lukkede nu</span><b>{kr(receipt.q!.shares)}</b><em>{signedKr(receipt.q!.shares - receipt.kr)}</em></div>
            <p className="impact">Puljen har nu <b>{pct1(receipt.q!.after)}</b> på {name}. Det var {pct1(receipt.q!.before)} før din indsats. Udbetalingen fastsættes ved lukning.</p>
          </>
        ) : (
          <>
            <h2>{num(receipt.q!.shares)} {name} købt</h2>
            <p className="fine">à {ore1(receipt.q!.avg)} · {m.def.short}</p>
            <div className="payout"><span>Får du ret</span><b>{kr(receipt.q!.shares)}</b><em>{signedKr(receipt.q!.shares - receipt.kr)}</em></div>
            <p className="impact">Markedet står nu på <b>{pct1(receipt.q!.after)}</b> for {name}. Det var {pct1(receipt.q!.before)} før dit køb.</p>
          </>
        )}
        <div className="two">
          <button className="ghost press" onClick={() => { close(); open(mid); }}>Se markedet</button>
          <button className="primary press" onClick={close}>Færdig</button>
        </div>
      </motion.div>
    );
  }

  if (mode === 'sell') {
    const pos = positionsIn(mid).find((x) => x.i === i);
    if (!pos) return <div className="sheet-body"><p>Ingen kontrakter at sælge.</p><button className="primary" onClick={close}>Luk</button></div>;
    const v = sellQuote(pos);
    return (
      <div className="sheet-body">
        <header className="sh"><h2>Sælg {m.def.outcomes[i]}</h2><button className="iconbtn" onClick={close} aria-label="Luk"><Icon n="close" size={20} /></button></header>
        <p className="sq">{m.def.q}{m.def.label && <span className="fine"> · {m.def.label}</span>}</p>
        <div className="amount"><Roll value={v.net} fmt={kr} /></div>
        <dl className="qrows">
          <dt>Kontrakter</dt><dd>{num(pos.shares)} {m.def.outcomes[i]}</dd>
          <dt>Værdi til sandsynlighed</dt><dd>{kr(v.gross)}</dd>
          <dt>Salgsgebyr {pct(CASHOUT_FEE)}</dt><dd>−{kr(v.fee)}</dd>
          <dt>Købt for</dt><dd>{kr(pos.cost)}</dd>
          <dt>Resultat</dt><dd className={v.net >= pos.cost ? 'gain' : 'loss'}>{signedKr(v.net - pos.cost)}</dd>
        </dl>
        <p className="limits">Du sælger til sandsynlighed, {ore(v.gross / pos.shares)} pr. kontrakt, minus {pct(CASHOUT_FEE)} i gebyr. Holder du kontrakterne til afgørelsen, er der intet gebyr.</p>
        <Hold tone="no" label={`Hold for at sælge for ${kr(v.net)}`} onDone={() => { const got = sell(mid, i); setReceipt({ kr: v.net, sold: got }); }} />
      </div>
    );
  }

  const q = quote(mid, side, amt);
  const left = Math.max(0, LIMIT_MARKET - stakeIn(mid));
  return (
    <div className="sheet-body">
      <header className="sh"><h2>{pool ? (binary ? 'Sæt på puljen' : `Sæt på ${name}`) : `Køb ${binary ? '' : name}`}</h2><button className="iconbtn" onClick={close} aria-label="Luk"><Icon n="close" size={20} /></button></header>
      <p className="sq">{m.def.q}{m.def.label && <span className="fine"> · {m.def.label}</span>}</p>
      {binary && <Seg label="Side" value={m.def.outcomes[side]} options={['JA', 'NEJ']} onChange={(v) => setSide(v === 'JA' ? 0 : 1)} tone={(o) => (o === 'NEJ' ? 'no' : 'yes')} />}
      <div className="amount"><Roll value={amt} fmt={kr} /></div>
      <div className="presets">
        {[100, 250, 500, 1000].map((v) => <button key={v} className={`press ${v === amt ? 'on' : ''}`} onClick={() => setAmt(v)}>{v === 1000 ? 'Maks.' : kr(v)}</button>)}
      </div>
      <input className="range" type="range" min={50} max={LIMIT_TRADE} step={50} value={amt} onChange={(e) => setAmt(+e.target.value)} aria-label="Beløb" />
      {pool ? (
        <dl className="qrows">
          <dt>Gangetal nu</dt><dd>{mult(odds(m, side))}</dd>
          <dt>Puljen på {name}</dt><dd>{kr(m.pot![side])}</dd>
          <dt>Hele puljen</dt><dd>{kr(potTotal(m))}</dd>
        </dl>
      ) : (
        <dl className="qrows">
          <dt>Pris nu</dt><dd>{ore(q.price)}</dd>
          <dt>Kontrakter</dt><dd>{num(q.shares)}</dd>
          <dt>Gennemsnitspris</dt><dd>{ore1(q.avg)}</dd>
        </dl>
      )}
      <div className="payout"><span>{pool ? 'Får du ret, hvis puljen lukkede nu' : 'Får du ret'}</span><b><Roll value={q.shares} fmt={kr} /></b><em>{signedKr(q.shares - amt)}</em></div>
      <p className="impact">{pool ? 'Puljens fordeling' : 'Du flytter markedet'} <b>{pct1(q.before)}</b> → <b>{pct1(q.after)}</b></p>
      <p className="limits">{pool && `Huset tager ${pct(POOL_RAKE)} af puljen. Indsatsen kan ikke sælges før lukning. `}Maks. 1.000 kr pr. handel · {kr(left)} tilbage af dit loft på 5.000 kr i dette marked · Saldo {kr(S.balance)}</p>
      {q.error ? <p className="err">{q.error}{q.error === 'Ikke nok saldo' && <button className="ghost small press topup" onClick={topUp}>Indbetal</button>}</p> : null}
      <Hold tone={tone} disabled={!!q.error} label={pool ? `Hold for at sætte ${kr(amt)} på ${name}` : `Hold for at købe ${name} for ${kr(amt)}`} onDone={() => { const r = buy(mid, side, amt); if (r) setReceipt({ q: r, kr: amt }); }} />
    </div>
  );
}
