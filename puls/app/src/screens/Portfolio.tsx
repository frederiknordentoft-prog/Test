import { poolPayout, S, useStore, valueOf } from '../state/store';
import { kr, num, signedKr } from '../format';
import { Icon, Num, Screen } from '../components/ui';
import { Thumb } from '../components/graphics';
import { Open } from '../components/cards';

export function Portfolio({ open, sell, explore, join }: { open: Open; sell: (mid: string, i: number) => void; explore: () => void; join: () => void }) {
  useStore();
  const inPos = S.positions.reduce((s, x) => s + valueOf(x), 0);
  const total = S.balance + inPos;
  const pnl = total - S.user.deposited;
  if (!S.user.signed) {
    return (
      <Screen title="Portefølje">
        <div className="emptystate">
          <span className="emptyicon"><Icon n="person" size={28} /></span>
          <b>Du har ikke en konto endnu</b>
          <p className="fine">Det tager under et minut med MitID. Du kan kigge på alle markeder uden konto.</p>
          <button className="primary press" onClick={join}>Opret konto</button>
        </div>
      </Screen>
    );
  }
  return (
    <Screen title="Portefølje">
      <section className="summary">
        <span className="fine">Samlet værdi</span>
        <Num value={total} fmt={kr} className="huge" />
        <span className={pnl >= 0 ? 'gain' : 'loss'}><Num value={pnl} fmt={signedKr} /> af {kr(S.user.deposited)} indbetalt</span>
        <div className="sumrow">
          <div><span className="fine">Saldo</span><b><Num value={S.balance} fmt={kr} /></b></div>
          <div><span className="fine">I markeder</span><b><Num value={inPos} fmt={kr} /></b></div>
        </div>
      </section>

      <h2 className="sec">Åbne positioner</h2>
      {S.positions.length === 0 && (
        <div className="emptystate">
          <span className="emptyicon"><Icon n="wallet" size={28} /></span>
          <b>Ingen kontrakter endnu</b>
          <p className="fine">Find et spørgsmål, du har en mening om. Du kan sælge igen når som helst, før det afgøres.</p>
          <button className="primary press" onClick={explore}>Find et marked</button>
        </div>
      )}
      {S.positions.length > 0 && <div className="group list">
        {S.positions.map((x) => {
          const m = S.byId[x.mid];
          const v = valueOf(x);
          const two = m.def.outcomes.length === 2;
          return (
            <div className="prow" key={`${x.mid}${x.i}`}>
              <Thumb m={m} size={40} />
              <button className="plain pmain" onClick={() => open(x.mid)}>
                <span className={`sidetag ${two ? (x.i === 0 ? 'ja' : 'nej') : 'ja'}`}>{m.def.outcomes[x.i]}</span>
                <span className="pq">{m.def.short}</span>
                <span className="fine">{m.pot ? `Pulje · indsats ${kr(x.cost)}` : `${num(x.shares)} kontrakter · købt for ${kr(x.cost)}`}</span>
              </button>
              {m.pot ? (
                <div className="pval">
                  <Num value={poolPayout(x)} fmt={kr} />
                  <span className="fine">hvis ret</span>
                </div>
              ) : (
                <div className="pval">
                  <Num value={v} fmt={kr} />
                  <span className={v >= x.cost ? 'gain' : 'loss'}><Num value={v - x.cost} fmt={signedKr} /></span>
                </div>
              )}
              {m.pot ? <span className="fine nosell">Lukker {m.def.closes.split(' kl.')[0]}</span> : <button className="ghost small press" onClick={() => sell(x.mid, x.i)}>Sælg</button>}
            </div>
          );
        })}
      </div>}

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
                    <span className="fine">{m.pot ? `${kr(c.cost)} på` : num(c.shares)} {m.def.outcomes[c.i]} · {c.kind}</span>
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
        <div className="trow"><span>Indbetalingsgrænse</span><b>{kr(S.user.limit)} pr. {S.user.period.toLowerCase()}</b></div>
        <p className="fine">Indbetalingsgrænsen satte du ved oprettelsen. Du kan sænke den når som helst. Spillepause og ROFUS ligger under Profil.</p>
      </section>
      <p className="legal">18+ · Spil med omtanke · StopSpillet 70 22 28 25</p>
    </Screen>
  );
}
