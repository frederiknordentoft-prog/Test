import { useState } from 'react';
import { kr } from '../format';
import { go, type Sheet as SheetOf } from '../nav';
import { deposit, openAccount, useStore } from '../store';
import { Amount, Keypad, Sheet, useAmount } from '../ui';

/** Sign-up in the order the licence asks for: identity (§ 7), the customer's own limit (§ 15), then money. */
export function AccountSheet({ next }: { next?: SheetOf }) {
  const account = useStore((s) => s.account);
  const [known, setKnown] = useState(!!account);
  const left = account ? account.limit - account.deposited : 1_000_000;
  const { value, press, denied, set } = useAmount(0, left);

  if (!known)
    return (
      <Sheet label="Opret konto" tone="combo">
        <div className="step">
          <h2>Hvem er du?</h2>
          <p>MitID viser, at du er dig og fyldt 18. Samtidig slår vi op i ROFUS.</p>
          <button className="big" onClick={() => setKnown(true)}>
            Fortsæt med MitID
          </button>
          <small>Simuleret. Der hentes og gemmes ingen oplysninger.</small>
        </div>
      </Sheet>
    );
  return (
    <Sheet label={account ? 'Indbetal' : 'Din grænse'} tone="combo" onKey={press}>
      <div className="step">
        <h2>{account ? 'Indbetal' : 'Hvor meget må du højst indbetale om måneden?'}</h2>
        <p>
          {account
            ? `Du kan indbetale ${kr(left)} mere i denne måned.`
            : 'Du sætter selv beløbet. Det kan altid sænkes med det samme, men først hæves efter 24 timer.'}
        </p>
      </div>
      <Amount value={value} denied={denied} />
      <Keypad press={press} />
      <button
        className="big"
        disabled={!value}
        onClick={() => {
          if (account) {
            deposit(value);
            go({ sheet: next ?? null });
          } else {
            openAccount(value);
            set(0);
          }
        }}
      >
        {account ? 'Indbetal (simuleret)' : 'Sæt grænsen'}
      </button>
    </Sheet>
  );
}
