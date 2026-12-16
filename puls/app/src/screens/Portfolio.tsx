import { S, START_BALANCE, useStore, valueOf } from '../state/store';
import { kr, num, signedKr } from '../format';
import { Icon, img, Num, Thumb } from '../components/ui';
import { Open } from '../components/cards';

export function Portfolio({ open, sell }: { open: Open; sell: (mid: string, i: number) => void }) {
  useStore();
  const inPos = S.positions.reduce((s, x) => s + valueOf(x), 0);
  const total = S.balance + inPos;
  const pnl = total - START_BALANCE;
  return (
    <div className="scroll-y">
      <h1 className="large">Portefølje</h1>
      <section className="summary">
        <span className="fine">Samlet værdi</span>
        <Num value={total} fmt={kr} className="huge" />
        <span className={pnl >= 0 ? 'gain' : 'loss'}><Num value={pnl} fmt={signedKr} /> siden start</span>
        <div className="sumrow">
          <div><span className="fine">Saldo</span><b><Num value={S.balance} fmt={kr} /></b></div>
          <div><span className="fine">I kontrakter</span><b><Num value={inPos} fmt={kr} /></b></div>
        </div>
      </section>

      <h2 className="sec">Åbne positioner</h2>
      {S.positions.length === 0 && (
        <div className="emptystate">
          <img src={img('tom-portefolje')} width={120} height={102} alt="" />
          <p className="empty">Ingen kontrakter endnu. Find et spørgsmål, du har en mening om.</p>
        </div>
      )}
      <div className="group list">
        {S.positions.map((x) => {
          const m = S.byId[x.mid];
          const v = valueOf(x);
          const two = m.def.outcomes.length === 2;
          return (
            <div className="prow" key={`${x.mid}${x.i}`}>
              <Thumb m={m} size={40} />
              <button className="plain pmain" onClick={() => open(x.mid)}>
                <span className={`side ${two ? (x.i === 0 ? 'ja' : 'nej') : 'ja'}`}>{m.def.outcomes[x.i]}</span>
                <span className="pq">{m.def.short}</span>
                <span className="fine">{num(x.shares)} kontrakter · købt for {kr(x.cost)}</span>
              </button>
              <div className="pval">
                <Num value={v} fmt={kr} />
                <span className={v >= x.cost ? 'gain' : 'loss'}><Num value={v - x.cost} fmt={signedKr} /></span>
              </div>
              <button className="ghost small" onClick={() => sell(x.mid, x.i)}>Sælg</button>
            </div>
          );
        })}
      </div>

      {S.closed.length > 0 && (
        <>
          <h2 className="sec">Afsluttet</h2>
          <div className="group list">
            {S.closed.map((c, k) => {
              const m = S.byId[c.mid];
              return (
                <button className="plain prow done" key={k} onClick={() => open(c.mid)}>
                  <Thumb m={m} size={40} />
                  <span className="pmain">
                    <span className="pq">{m.def.short}</span>
                    <span className="fine">{num(c.shares)} {m.def.outcomes[c.i]} · {c.kind}</span>
                  </span>
                  <span className={c.payout >= c.cost ? 'gain' : 'loss'}>{signedKr(c.payout - c.cost)}</span>
                  <Icon n="chev" size={18} />
                </button>
              );
            })}
          </div>
        </>
      )}

      <section className="group limits-box">
        <h2>Dine grænser</h2>
        <div className="trow"><span>Pr. handel</span><b>1.000 kr</b></div>
        <div className="trow"><span>Pr. marked</span><b>5.000 kr</b></div>
        <div className="trow"><span>Indbetalingsgrænse</span><b>10.000 kr pr. måned</b></div>
        <p className="fine">Grænserne sættes ved oprettelse med MitID. Spillepause og ROFUS ligger under Profil.</p>
      </section>
      <p className="legal">18+ · Spil med omtanke · StopSpillet 70 22 28 25</p>
    </div>
  );
}
