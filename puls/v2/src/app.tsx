import { AnimatePresence, motion, MotionConfig, useDragControls } from 'motion/react';
import { useEffect, useState } from 'react';
import { Desk } from './desk';
import { clock, odds } from './format';
import { go, useNav, type Tab } from './nav';
import { AccountSheet } from './screens/account';
import { Coupons } from './screens/coupons';
import { Feed } from './screens/feed';
import { Live } from './screens/live';
import { MarketPage } from './screens/market';
import { Me } from './screens/me';
import { Search } from './screens/search';
import { Ticket } from './screens/ticket';
import { run } from './sim';
import { comboPrice, now, useStore } from './store';
import { Icon, Sheet, SPRING } from './ui';

const TABS: Record<Tab, [label: string, screen: () => React.JSX.Element]> = {
  markeder: ['Markeder', Feed],
  live: ['Live', Live],
  kuponer: ['Kuponer', Coupons],
  mig: ['Mig', Me],
};

function StatusBar() {
  const [t, setT] = useState(now);
  useEffect(() => {
    const timer = setInterval(() => setT(now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="status" aria-hidden>
      <span>{clock(t).replace('.', ':')}</span>
      <b />
    </div>
  );
}

function TabBar() {
  const { tab, market } = useNav();
  const slip = useStore((s) => s.slip),
    price = useStore((s) => comboPrice(s, s.slip));
  const open = useStore((s) => s.bets.filter((b) => !b.end).length);
  return (
    <div className="dock">
      <AnimatePresence>
        {slip.length > 0 && (
          <motion.button
            key="slip"
            className="slip"
            initial={{ y: 60, scale: 0.8, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={SPRING}
            whileTap={{ scale: 0.96 }}
            onClick={() => go({ sheet: { kind: 'combo' } })}
          >
            <b>{slip.length} valg</b> <span>odds {odds(price)}</span> <strong>Se kombi</strong>
          </motion.button>
        )}
      </AnimatePresence>
      {!market && (
        <nav aria-label="Hovedmenu">
          <div className="tabs">
            {(Object.keys(TABS) as Tab[]).map((x) => (
              <button key={x} aria-current={x === tab ? 'page' : undefined} onClick={() => go({ tab: x })}>
                {x === tab && <motion.i layoutId="tab" transition={{ ...SPRING, damping: 26 }} />}
                <Icon name={x} />
                <span>{TABS[x][0]}</span>
                {x === 'kuponer' && open > 0 && <b>{open}</b>}
              </button>
            ))}
          </div>
          <motion.button
            className="find"
            aria-label="Søg"
            whileTap={{ scale: 0.88 }}
            transition={SPRING}
            onClick={() => go({ sheet: { kind: 'search' } })}
          >
            <Icon name="search" />
          </motion.button>
        </nav>
      )}
    </div>
  );
}

/** A pushed page. Pull from the left edge to go back. */
function Page({ id }: { id: string }) {
  const drag = useDragControls();
  return (
    <motion.div
      className="page"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={SPRING}
      drag="x"
      dragListener={false}
      dragControls={drag}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0, right: 1 }}
      onDragEnd={(_, d) => (d.offset.x > 120 || d.velocity.x > 500) && go({ market: null })}
    >
      <MarketPage id={id} />
      <div className="edge" onPointerDown={(e) => drag.start(e)} />
    </motion.div>
  );
}

function Sheets() {
  const sheet = useNav((n) => n.sheet);
  return (
    <AnimatePresence>
      {(sheet?.kind === 'ticket' || sheet?.kind === 'combo') && <Ticket key="ticket" sheet={sheet} />}
      {sheet?.kind === 'account' && <AccountSheet key="account" next={sheet.next} />}
      {sheet?.kind === 'search' && <Search key="search" />}
      {sheet?.kind === 'desk' && (
        <Sheet key="desk" label="Husets side" tone="ja">
          <Desk />
        </Sheet>
      )}
    </AnimatePresence>
  );
}

export function App() {
  const { tab, market, sheet } = useNav();
  const Screen = TABS[tab][1];
  useEffect(run, []);
  return (
    <MotionConfig reducedMotion="user">
      <div className="stage">
        <div className="phone">
          <StatusBar />
          <div className="view" inert={!!sheet}>
            <div className="under" inert={!!market}>
              <Screen key={tab} />
            </div>
            <AnimatePresence>{market && <Page key={market} id={market} />}</AnimatePresence>
            <TabBar />
          </div>
          <Sheets />
        </div>
        <Desk />
      </div>
    </MotionConfig>
  );
}
