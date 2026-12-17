import { alphaFor, CASHOUT_FEE, MARGIN } from '../engine/lslmsr';
import { house, init, POOL_RAKE, S, simulateWeek, skipToNext, Step, useStore } from '../state/store';
import { AMBER } from '../data/markets';
import { CADENCE, PER_YEAR } from '../data/series';
import { clock, kr, mio, num, pct, pct1, signedKr } from '../format';
import { Icon, Num } from './ui';
import { Countdown } from './cards';

const GUIDE: [Step, string][] = [
  ['open', 'Åbn »Grønland i nytårstalen« på forsiden'],
  ['signup', 'Tryk Køb JA og opret en konto: MitID, grænse, indbetaling'],
  ['buy', 'Køb JA for 500 kr (hold knappen nede)'],
  ['live', 'Gå til Live og start talen'],
  ['resolved', 'Se afgørelsen, når ordet bliver sagt'],
  ['profile', 'Se din træfsikkerhed under Profil'],
  ['round', 'Køb i en fast serie, og spol til afgørelsen herunder'],
  ['week', 'Simulér en uges handel herunder'],
];

export function HousePanel() {
  useStore();
  const h = house();
  const top = [...h.rows].filter((r) => r.m.result === null).sort((a, b) => b.m.volume - a.m.volume).slice(0, 6);
  const next = S.series.length ? S.series.reduce((a, b) => (b.close < a.close ? b : a)) : null;
  const settled = S.markets.filter((m) => m.def.serie && m.result !== null).length;
  const yearly = S.series.map((s) => ({ s, n: PER_YEAR[s.def.cadence], v: s.def.volume * PER_YEAR[s.def.cadence] }));
  const perYear = yearly.reduce((t, r) => t + r.v, 0);
  const live = S.markets.filter((m) => m.result === null && !m.def.tale);
  const pools = live.filter((m) => m.pot).length;
  const amber = live.filter((m) => !m.pot && AMBER.has(m.def.serie ?? m.def.id)).length;
  const auto = live.filter((m) => m.def.auto).length;
  const byCad = (c: string) => S.series.filter((s) => s.def.cadence === c).length;
  const words = ['', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte'];
  return (
    <aside className="panel" aria-label="Bag kulissen">
      <h2>Bag kulissen</h2>
      <p className="fine">Husets bog, live. Det her ser kunden ikke.</p>

      <div className="kpis">
        <div><span>Omsætning</span><Num value={h.handle} fmt={mio} /></div>
        <div><span>Bruttospilleindtægt</span><Num value={h.ggr} fmt={kr} /></div>
        <div><span>Margin af omsætning</span><Num value={h.margin} fmt={pct1} /></div>
        <div><span>Spilleafgift 28 %</span><Num value={-h.tax} fmt={signedKr} /></div>
        <div className="strong"><span>Netto efter afgift</span><Num value={h.net} fmt={kr} /></div>
        <div><span>Værste udfald, åbne markeder</span><Num value={h.worst} fmt={signedKr} /></div>
      </div>
      <p className="fine">Indtægten er forventet for åbne markeder og realiseret for afgjorte ({kr(h.realized)}). »Værste udfald« er husets resultat, hvis alle markeder afgøres mod huset. Er tallet positivt, tjener huset uanset udfald.</p>

      <div className="pbtns">
        <button className="primary" disabled={S.week > 0} onClick={() => simulateWeek()}>
          {S.week > 0 ? `Simulerer … ${Math.round(S.week * 100)} %` : 'Simulér en uges handel'}
        </button>
        <button className="ghost" onClick={init}>Nulstil demo</button>
      </div>

      <h3>Demo-guide</h3>
      <ol className="guide">
        {GUIDE.map(([k, t]) => <li key={k} className={S.steps.has(k) ? 'ok' : ''}><span>{S.steps.has(k) ? <Icon n="check" size={14} /> : null}</span>{t}</li>)}
      </ol>
      {S.funnel.buy > 0 && <p className="fine funnel">Fra første tryk på Køb til gennemført køb: <b>{clock((S.funnel.buy - S.funnel.start) / 1000)}</b> min., med oprettelse og indbetaling.</p>}

      <h3>Fast rytme</h3>
      <p className="fine">{words[S.series.length].replace(/^./, (c) => c.toUpperCase())} serier, der aldrig står stille: {words[byCad('Dag')]} dagligt, {words[byCad('Uge')]} ugentligt og {words[byCad('Måned')]} månedligt. Runderne lukker, før kilden kan vise svaret, ellers kunne folk handle mod huset med DMI- eller Nord Pool-tallene i hånden.</p>
      <div className="pbtns">
        <button className="ghost" disabled={S.week > 0 || !next} onClick={skipToNext}>Spol til næste afgørelse</button>
      </div>
      {next && <p className="fine">Næste: {next.def.short} om <Countdown to={next.close} />. Afgjorte runder i demoen: {settled}.</p>}
      <div className="ptable" role="table" aria-label="Omsætning i de faste serier">
        <div role="row" className="th"><span role="columnheader">Serie</span><span role="columnheader">Runder/år</span><span role="columnheader">Pr. runde</span><span role="columnheader">Pr. år</span></div>
        {yearly.map(({ s, n, v }) => (
          <div role="row" key={s.def.id}>
            <span role="cell">{s.def.short} <span className="fine">{CADENCE[s.def.cadence].toLowerCase()}</span></span>
            <span role="cell">{num(n)}</span>
            <span role="cell">{kr(s.def.volume)}</span>
            <span role="cell">{mio(v)}</span>
          </div>
        ))}
        <div role="row" className="tsum"><span role="cell">I alt</span><span role="cell" /><span role="cell" /><span role="cell">{mio(perYear)}</span></div>
      </div>
      <p className="fine">Omsætning pr. runde er en antagelse, sat i <code>src/data/series.ts</code>. Ved bogens margin på {pct1(h.margin)} giver det {mio(perYear * h.margin)} i bruttospilleindtægt om året, før afgift.</p>

      <h3>Lovlig ramme</h3>
      <p className="fine">{num(live.length)} åbne spørgsmål, plus ordene i nytårstalen. {num(auto)} afgøres automatisk fra en offentlig kilde: AI foreslår, et menneske godkender, kunden kan klage i 48 timer.</p>
      <ul className="legal-list">
        <li><b className="lg ok">Tilladt</b><span>Begivenheder, tal og målinger med fast pris: »resultatet af en fremtidig begivenhed« (spilleloven § 5, nr. 4). {num(live.length - pools - amber)} spørgsmål.</span></li>
        <li><b className="lg ok">Tilladt</b><span>Kurser på krypto, aktier og el som puljevæddemål. Skattestyrelsen: en pulje er ikke et derivat og må afgøres på én kurs eller på flere kursers relative udvikling. {num(pools)} puljer.</span></li>
        <li><b className="lg amb">Afklar</b><span>Vejr, klima og inflation med fast pris. MiFID II nævner derivater på klimavariable og officielle økonomiske tal. Danske Spil udbyder hvid jul, men vi bør have et responsum. {num(amber)} spørgsmål.</span></li>
        <li><b className="lg no">Udeladt</b><span>Kurser med fast pris (binære optioner, forbudt for detailkunder siden 2019). Død, krig, terror, ulykker, sygdom og børn. Udfald, som én person kan styre.</span></li>
      </ul>

      <h3>Største markeder</h3>
      <div className="ptable" role="table">
        <div role="row" className="th"><span role="columnheader">Marked</span><span role="columnheader">Omsat</span><span role="columnheader">Prissum</span><span role="columnheader">Værste</span></div>
        {top.map((r) => (
          <div role="row" key={r.m.def.id}>
            <span role="cell">{r.m.def.short}</span>
            <span role="cell">{mio(r.m.volume)}</span>
            <span role="cell">{r.m.pot ? 'pulje' : pct1(r.sum)}</span>
            <span role="cell" className={r.worst >= 0 ? 'gain' : 'loss'}>{signedKr(r.worst)}</span>
          </div>
        ))}
      </div>

      <h3>Motor</h3>
      <dl className="params">
        <dt>Model</dt><dd>LS-LMSR, huset er modpart</dd>
        <dt>Margin ved 50/50</dt><dd>{pct1(MARGIN)} (α = {alphaFor(2).toFixed(4).replace('.', ',')} ved to udfald)</dd>
        <dt>Startdybde q₀</dt><dd>50.000–200.000 pr. udfald</dd>
        <dt>Maks. tab pr. nyt marked</dt><dd>{pct(MARGIN)} af q₀, fx {kr(MARGIN * 100_000)} ved 100.000</dd>
        <dt>Loft</dt><dd>1.000 kr pr. handel, 5.000 kr pr. kunde pr. marked</dd>
        <dt>Cash-out</dt><dd>Til sandsynlighed minus {pct(CASHOUT_FEE)} gebyr. Intet gebyr, hvis kontrakten holdes til afgørelsen.</dd>
        <dt>Puljer</dt><dd>Indsatserne deles af dem, der får ret. Huset tager {pct(POOL_RAKE)} af puljen og kan ikke tabe. Intet salg før lukning.</dd>
      </dl>
      <p className="fine">Markederne nævner rigtige personer og begivenheder. Priser, handler, handlende og kommentarer er simulerede.</p>
    </aside>
  );
}
