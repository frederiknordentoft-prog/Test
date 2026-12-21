import { expected, MARGIN } from './engine';
import { bigKr, dec, kr } from './format';
import { isOpen, MAX_WIN, reset, useStore } from './store';
import { advanceToNext, advanceWeek, nextClose } from './sim';

const TAX = 0.28; // of gross gaming revenue
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const share = (x: number) => `${dec(x * 100, 1)}\u00a0%`;

/** § in BEK 684 of 11 June 2025 on online betting, and where the demo shows it. */
const LICENCE: [paragraph: string, demand: string, state: 'vist' | 'simuleret' | 'mangler'][] = [
  ['§ 7', 'MitID ved oprettelse og ny enhed', 'simuleret'],
  ['§ 19', 'Opslag i ROFUS ved oprettelse og login', 'simuleret'],
  ['§ 15', 'Kunden sætter selv sin grænse, uden forslag', 'vist'],
  ['§ 17', 'Pause i 24 timer', 'vist'],
  ['§ 5', 'Kuponer og saldo kan ses i 90 dage', 'vist'],
  ['§ 9', 'Gevinst på kontoen med det samme', 'vist'],
  ['§ 13', '18+, StopSpillet og ROFUS på alle sider', 'vist'],
  ['§ 11', 'Kundernes penge på særskilt konto', 'mangler'],
  ['§ 16', 'Overvågning af spilleadfærd', 'mangler'],
  ['§ 26', 'SAFE-datalager til Spillemyndigheden', 'mangler'],
  ['§ 28', 'Certificering hos akkrediteret testhus', 'mangler'],
];

const LEGAL: [verdict: string, what: string, why: string][] = [
  ['Tilladt', 'Begivenheder, tal og målinger til fast pris', 'Spillelovens § 5, nr. 4'],
  ['Tilladt som pulje', 'Priser på krypto, aktier og strøm', 'Fast pris på dem er et finansielt produkt'],
  ['Skal afklares', 'Vejr, klima og inflation til fast pris', 'Kan være derivater efter MiFID II, bilag I, C 10'],
  ['Udeladt', 'Død, krig, terror, ulykker, sygdom og børn', 'Vores egen regel'],
];

export function Desk() {
  const { markets, settled, combos } = useStore();
  const books = Object.values(markets),
    open = books.filter(isOpen);
  const line = (kind: 'maker' | 'pool') => ({
    staked: sum(books.filter((m) => m.book.kind === kind).map((m) => m.volume)),
    result: settled[kind] + sum(open.filter((m) => m.book.kind === kind).map((m) => expected(m.book))),
  });
  const products = [
    { name: 'Enkelt', ...line('maker') },
    { name: 'Puljer', ...line('pool') },
    { name: 'Kombi', staked: combos.staked, result: combos.expected },
  ];
  const staked = sum(products.map((p) => p.staked)),
    result = sum(products.map((p) => p.result)),
    hold = result / staked;
  const singles = products[0].result / products[0].staked,
    next = nextClose();
  const risk = Math.max(...open.map((m) => MARGIN * m.book.seed));
  const unclear = open.filter((m) => m.clarify).length;
  const parts = [
    ['til kunderne', 1 - hold],
    ['til staten', hold * TAX],
    ['til huset', hold * (1 - TAX)],
  ] as const;

  return (
    <aside className="desk">
      <h1>
        Af {bigKr(staked)} beholder huset {bigKr(result * (1 - TAX))} efter afgift.
      </h1>
      <figure className="split" aria-label="Fordeling af 100 kr omsat">
        {parts.map(([name, x]) => (
          <div key={name} style={{ flexGrow: x }}>
            <b>{dec(x * 100, 1)}</b> {name}
          </div>
        ))}
        <figcaption>For hver 100 kr, der bliver sat</figcaption>
      </figure>

      <table>
        <thead>
          <tr>
            <th>Produkt</th>
            <th>Omsat</th>
            <th>Margin</th>
            <th>Resultat</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.name}>
              <td>{p.name}</td>
              <td>{bigKr(p.staked)}</td>
              <td>{share(p.result / p.staked)}</td>
              <td>{bigKr(p.result)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Kombi tjener {dec(products[2].result / products[2].staked / singles, 1)} gange så meget pr. krone, fordi
        marginen ganges med for hvert valg. På Kalshi gik kombi fra under 3 % til 22 % af den nominelle omsætning fra
        september 2025 til april 2026.
      </p>
      <p>
        På ét marked kan huset højst tabe <b>{kr(risk)}</b>, uanset udfaldet. Det ligger i LS-LMSR: huset lægger en
        startindsats, og kunderne betaler selv for hver bevægelse i kursen. Kombi har ikke den sikring, så dér er
        gevinsten begrænset til {kr(MAX_WIN)}.
      </p>

      <div className="actions">
        <button onClick={advanceWeek}>Simulér en uge</button>
        <button onClick={advanceToNext}>Afgør næste: {next.short}</button>
        <button className="plain" onClick={reset}>
          Nulstil
        </button>
      </div>

      <h2>Hvad en licens kræver</h2>
      <ul className="licence">
        {LICENCE.map(([p, demand, state]) => (
          <li key={p} className={state}>
            <b>{p}</b> {demand} <em>{state}</em>
          </li>
        ))}
      </ul>
      <h2>Hvad der må sælges</h2>
      <ul className="licence">
        {LEGAL.map(([verdict, what, why]) => (
          <li key={what}>
            <b>{verdict}</b> {what}
            {verdict === 'Skal afklares' ? ` (${unclear} markeder)` : ''} <em>{why}</em>
          </li>
        ))}
      </ul>
      <p>
        <small>
          Alle tal er simulerede. Omsætningen før i dag er en antagelse, resten er regnet af motoren. Juraen er vores
          læsning og skal bekræftes af en advokat.
        </small>
      </p>
    </aside>
  );
}
