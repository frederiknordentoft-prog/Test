import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { deposit, Period, S, signUp } from '../state/store';
import { kr } from '../format';
import { Icon, Logo, Roll, Seg } from './ui';

/*
 * Account opening, simulated end to end: MitID, the deposit limit the law asks for, then a
 * deposit. Nothing leaves the page: there are no fields for identity or card details, and
 * every external step says it is simulated.
 */

export type OnbStep = 'intro' | 'id' | 'limit' | 'pay' | 'done';
const FLOW: OnbStep[] = ['id', 'limit', 'pay'];
const LABEL: Record<string, string> = { id: 'MitID', limit: 'Grænse', pay: 'Indbetaling' };

const PERIODS: Period[] = ['Dag', 'Uge', 'Måned'];
const LIMITS: Record<Period, number[]> = { Dag: [500, 1000, 2500], Uge: [2500, 5000, 10000], Måned: [5000, 10000, 25000] };
const AMOUNTS = [200, 500, 1000, 2000];
const METHODS = [
  { k: 'mp', name: 'MobilePay', note: 'Godkend i appen', icon: 'phone' },
  { k: 'ap', name: 'Apple Pay', note: 'Godkend med Face ID', icon: 'face' },
  { k: 'card', name: 'Betalingskort', note: 'Kort gemt hos betalingsudbyderen', icon: 'card' },
];

function Intro({ next, buying }: { next: () => void; buying: boolean }) {
  return (
    <div className="onbody">
      <Logo size={26} />
      <h1>{buying ? 'Opret en konto for at købe' : 'Kom i gang på under et minut'}</h1>
      <ol className="onsteps">
        <li><span>1</span><b>Bekræft med MitID</b><em>10 sek.</em></li>
        <li><span>2</span><b>Sæt din indbetalingsgrænse</b><em>5 sek.</em></li>
        <li><span>3</span><b>Indbetal med MobilePay eller kort</b><em>15 sek.</em></li>
      </ol>
      <p className="fine">Du kan kigge på alle markeder uden konto. For at købe skal du være over 18 år og bo i Danmark.</p>
      <button className="primary wide press" onClick={next}>Fortsæt med MitID</button>
      <p className="fine center">18+ · Spil med omtanke · StopSpillet 70 22 28 25</p>
    </div>
  );
}

function Id({ next }: { next: () => void }) {
  const [ok, setOk] = useState(0);
  useEffect(() => {
    const ts = [1500, 1900, 2300].map((t, k) => setTimeout(() => setOk(k + 1), t));
    return () => ts.forEach(clearTimeout);
  }, []);
  return (
    <div className="onbody">
      <h1>Bekræft med MitID</h1>
      <p className="fine">Vi bruger MitID til at se, hvem du er, og at du er over 18 år. Vi slår dig op i ROFUS, registeret over udelukkede spillere.</p>
      <div className={`idbox ${ok ? 'ok' : ''}`} aria-live="polite">
        <span className="idring">{ok ? <Icon n="check" size={30} /> : <Icon n="phone" size={30} />}</span>
        <b>{ok ? 'Godkendt' : 'Godkend i din MitID-app'}</b>
        <span className="fine">Simuleret i demoen. Der sendes ingen anmodning.</span>
      </div>
      <ul className="checks">
        {['Identitet bekræftet', 'Over 18 år', 'Ikke registreret i ROFUS'].map((t, j) => (
          <li key={t} className={ok > j ? 'on' : ''}><span><Icon n="check" size={14} /></span>{t}</li>
        ))}
      </ul>
      <button className="primary wide press" disabled={ok < 3} onClick={next}>Fortsæt</button>
    </div>
  );
}

function Limit({ next }: { next: () => void }) {
  const [period, setPeriod] = useState<Period>('Måned');
  const [amt, setAmt] = useState(10_000);
  const pick = (p: Period) => { setPeriod(p); setAmt(LIMITS[p][1]); };
  return (
    <div className="onbody">
      <h1>Sæt din indbetalingsgrænse</h1>
      <p className="fine">Loven kræver en grænse, før du kan indbetale. Du kan altid sænke den med det samme.</p>
      <Seg label="Periode" value={period} options={PERIODS} onChange={pick} />
      <div className="amount"><Roll value={amt} fmt={kr} /></div>
      <p className="fine center">pr. {period.toLowerCase()}</p>
      <div className="presets three">
        {LIMITS[period].map((v) => <button key={v} className={`press ${v === amt ? 'on' : ''}`} onClick={() => setAmt(v)}>{kr(v)}</button>)}
      </div>
      <button className="primary wide press" onClick={() => { signUp(amt, period); next(); }}>Sæt grænse på {kr(amt)} pr. {period.toLowerCase()}</button>
    </div>
  );
}

function Pay({ next }: { next: () => void }) {
  const room = Math.max(0, S.user.limit - S.user.deposited);
  const [amt, setAmt] = useState(Math.min(1000, room));
  const [method, setMethod] = useState('mp');
  const [state, setState] = useState<'idle' | 'wait' | 'ok'>('idle');
  const t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  const go = () => {
    setState('wait');
    t.current = window.setTimeout(() => {
      setState('ok');
      deposit(amt);
      t.current = window.setTimeout(next, 700);
    }, 1300);
  };
  const m = METHODS.find((x) => x.k === method)!;
  return (
    <div className="onbody">
      <h1>Indbetal</h1>
      <p className="fine">Du har {kr(room)} tilbage af din grænse.</p>
      <div className="amount"><Roll value={amt} fmt={kr} /></div>
      <div className="presets">
        {AMOUNTS.map((v) => <button key={v} disabled={v > room || state !== 'idle'} className={`press ${v === amt ? 'on' : ''}`} onClick={() => setAmt(v)}>{kr(v)}</button>)}
      </div>
      <div className="methods" role="radiogroup" aria-label="Betalingsmåde">
        {METHODS.map((x) => (
          <button key={x.k} role="radio" aria-checked={x.k === method} disabled={state !== 'idle'} className={`method ${x.k === method ? 'on' : ''}`} onClick={() => setMethod(x.k)}>
            <span className="mico"><Icon n={x.icon} size={20} /></span>
            <span className="mtxt"><b>{x.name}</b><span className="fine">{x.note}</span></span>
            <i className="radio" aria-hidden="true" />
          </button>
        ))}
      </div>
      <button className="primary wide press" disabled={state !== 'idle' || amt <= 0} onClick={go}>
        {state === 'idle' ? `Indbetal ${kr(amt)}` : state === 'wait' ? `Venter på ${m.name} …` : `${kr(amt)} er indbetalt`}
      </button>
      <p className="fine center"><Icon n="lock" size={12} /> Simuleret betaling. Der trækkes ingen penge.</p>
    </div>
  );
}

function Done({ finish, buying }: { finish: () => void; buying: boolean }) {
  return (
    <div className="onbody center">
      <span className="okmark"><Icon n="check" size={40} /></span>
      <h1>Du er klar</h1>
      <p className="fine">Saldo {kr(S.balance)} · grænse {kr(S.user.limit)} pr. {S.user.period.toLowerCase()}</p>
      <button className="primary wide press" onClick={finish}>{buying ? 'Fortsæt til dit køb' : 'Se markederne'}</button>
    </div>
  );
}

// pages slide forwards and backwards; the exiting page reads the current direction through `custom`
const SLIDE = {
  in: (d: number) => ({ x: 40 * d, opacity: 0 }),
  on: { x: 0, opacity: 1 },
  out: (d: number) => ({ x: -40 * d, opacity: 0 }),
};

export function Onboarding({ from = 'intro', buying, finish, close }: { from?: OnbStep; buying: boolean; finish: () => void; close: () => void }) {
  const [k, setK] = useState<OnbStep>(from);
  const [dir, setDir] = useState(1);
  const go = (n: OnbStep) => { setDir(1); setK(n); };
  const back = () => {
    const at = FLOW.indexOf(k);
    if (k === 'intro' || k === 'done' || k === from) return close(); // a top-up starts at the deposit: back closes it
    setDir(-1);
    setK(at <= 0 ? 'intro' : FLOW[at - 1]);
  };
  const at = FLOW.indexOf(k);
  return (
    <div className="onb" role="dialog" aria-modal="true" aria-label="Opret konto">
      <header className="onbar">
        <button className="iconbtn" onClick={back} aria-label={k === 'intro' || k === 'done' ? 'Luk' : 'Tilbage'}><Icon n={k === 'intro' || k === 'done' ? 'close' : 'back'} size={22} /></button>
        {at >= 0 && (
          <div className="onprog" aria-label={`Trin ${at + 1} af ${FLOW.length}: ${LABEL[k]}`}>
            {FLOW.map((s, j) => <span key={s} className={j <= at ? 'on' : ''}><i /><em>{LABEL[s]}</em></span>)}
          </div>
        )}
      </header>
      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div
          key={k} className="onpage" custom={dir} variants={SLIDE} initial="in" animate="on" exit="out"
          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
        >
          {k === 'intro' && <Intro next={() => go('id')} buying={buying} />}
          {k === 'id' && <Id next={() => go('limit')} />}
          {k === 'limit' && <Limit next={() => go('pay')} />}
          {k === 'pay' && <Pay next={() => go('done')} />}
          {k === 'done' && <Done finish={finish} buying={buying} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
