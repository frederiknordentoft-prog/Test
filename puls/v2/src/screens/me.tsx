import { clock, kr } from '../format';
import { go } from '../nav';
import { now, pause, useStore } from '../store';
import { Num, Legal } from '../ui';

export function Me() {
  const account = useStore((s) => s.account),
    asOdds = useStore((s) => s.asOdds);
  const paused = account && account.pausedUntil > now();
  return (
    <main className="screen me">
      <h1>Mig</h1>
      {account ? (
        <>
          <p className="giant">
            <Num value={account.balance} suffix=" kr" />
          </p>
          <button className="big" onClick={() => go({ sheet: { kind: 'account' } })}>
            Indbetal
          </button>
        </>
      ) : (
        <button className="big" onClick={() => go({ sheet: { kind: 'account' } })}>
          Opret konto
        </button>
      )}
      <ul className="settings">
        <li>
          <span>
            Vis priser som
            <small>{asOdds ? 'Odds 1,49 giver 149 kr for 100 kr' : '67 øre køber 1 kr, hvis du får ret'}</small>
          </span>
          <button
            role="switch"
            aria-checked={asOdds}
            aria-label="Vis priser som odds"
            className="toggle"
            onClick={() => useStore.setState({ asOdds: !asOdds })}
          >
            <i />
            <span>Chance</span>
            <span>Odds</span>
          </button>
        </li>
        {account && (
          <li>
            <span>
              Månedsgrænse<small>{kr(account.deposited)} brugt</small>
            </span>
            <b>{kr(account.limit)}</b>
          </li>
        )}
        {account && (
          <li>
            <span>
              Pause
              <small>
                {paused
                  ? `Slutter i morgen kl. ${clock(account.pausedUntil)}`
                  : 'Ingen køb i 24 timer. Kan ikke fortrydes.'}
              </small>
            </span>
            <button className="chip" disabled={!!paused} onClick={pause}>
              {paused ? 'Holder pause' : 'Tag pause'}
            </button>
          </li>
        )}
        <li className="only-phone">
          <span>
            Husets side<small>Omsætning, margin og licens</small>
          </span>
          <button className="chip" onClick={() => go({ sheet: { kind: 'desk' } })}>
            Åbn
          </button>
        </li>
      </ul>
      <Legal />
    </main>
  );
}
