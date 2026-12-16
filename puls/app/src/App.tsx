import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { emit, liveTick, mark, S, tick, useStore } from './state/store';
import { bgVar, Icon, img, Logo, Phone } from './components/ui';
import { TradeSheet } from './components/TradeSheet';
import { Banner, Resolution } from './components/Overlays';
import { HousePanel } from './components/HousePanel';
import { Feed } from './screens/Feed';
import { MarketScreen } from './screens/Market';
import { Live } from './screens/Live';
import { Portfolio } from './screens/Portfolio';
import { Profile } from './screens/Profile';

type Tab = 'pulsen' | 'live' | 'portefolje' | 'profil';
const TABS: [Tab, string, string][] = [['pulsen', 'Pulsen', 'pulse'], ['live', 'Live', 'live'], ['portefolje', 'Portefølje', 'wallet'], ['profil', 'Profil', 'person']];
const DEV_W = 417, DEV_H = 876;

const fit = () => ({ framed: innerWidth >= 760, scale: Math.min(1, (innerHeight - 40) / DEV_H) });

export default function App() {
  useStore();
  const [view, setView] = useState(fit);
  const [tab, setTab] = useState<Tab>('pulsen');
  const [market, setMarket] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | { mid: string; i: number; mode: 'buy' | 'sell' }>(null);
  const [boot, setBoot] = useState(true);
  useEffect(() => { const id = setTimeout(() => setBoot(false), 950); return () => clearTimeout(id); }, []);

  useEffect(() => {
    const r = () => setView(fit());
    addEventListener('resize', r);
    const a = setInterval(tick, 1300);
    const b = setInterval(liveTick, 250);
    return () => { removeEventListener('resize', r); clearInterval(a); clearInterval(b); };
  }, []);

  useEffect(() => {
    if (!S.banner) return;
    const id = setTimeout(() => { S.banner = null; emit(); }, 4500);
    return () => clearTimeout(id);
  }, [S.banner?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (sheet) setSheet(null); else if (market) setMarket(null); } };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [sheet, market]);

  const open = (id: string) => { setMarket(id); mark('open'); };
  const trade = (mid: string, i: number) => setSheet({ mid, i, mode: 'buy' });
  const sell = (mid: string, i: number) => setSheet({ mid, i, mode: 'sell' });
  const notice = S.notices[0];
  const toPanel = () => document.getElementById('panel')?.scrollIntoView({ behavior: 'smooth' });

  const app = (
    <div className="app">
      <main className="view">
        {tab === 'pulsen' && <Feed open={open} trade={trade} onLogo={view.framed ? () => {} : toPanel} />}
        {tab === 'live' && <Live open={open} trade={trade} />}
        {tab === 'portefolje' && <Portfolio open={open} sell={sell} />}
        {tab === 'profil' && <Profile />}
      </main>

      <AnimatePresence>
        {market && (
          <motion.div key={market} className="push" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 34, stiffness: 340 }}>
            <MarketScreen id={market} back={() => setMarket(null)} trade={trade} sell={sell} />
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="tabbar" aria-label="Faner">
        {TABS.map(([k, label, icon]) => (
          <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => { setTab(k); setMarket(null); }}>
            <span className="ti"><Icon n={icon} size={25} />{k === 'live' && S.live.status === 'running' && <i className="tdot" />}{k === 'portefolje' && S.positions.length > 0 && <i className="tcount">{S.positions.length}</i>}</span>
            {label}
          </button>
        ))}
      </nav>

      <AnimatePresence>
        {sheet && (
          <>
            <motion.div key="bd" className="backdrop" onClick={() => setSheet(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div key="sh" className="sheet" role="dialog" aria-modal="true" aria-label={sheet.mode === 'buy' ? 'Køb kontrakter' : 'Sælg kontrakter'} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 32, stiffness: 330 }}>
              <i className="grabber" aria-hidden="true" />
              <TradeSheet key={`${sheet.mid}${sheet.i}${sheet.mode}`} {...sheet} close={() => setSheet(null)} open={open} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {S.banner && !notice && (
          <motion.div key={S.banner.id} className="bannerwrap" initial={{ y: -120 }} animate={{ y: 0 }} exit={{ y: -120 }}>
            <Banner text={S.banner.text} onClick={() => { const id = S.banner!.mid; S.banner = null; emit(); open(id); }} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {boot && (
          <motion.div key="launch" className="launch" style={bgVar('splash')} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            <img src={img('app-icon')} width={92} height={92} alt="" />
            <Logo size={34} />
            <span className="fine">Hvad tror Danmark?</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notice && (
          <motion.div key={`${notice.mid}${notice.i}`} className="resolvewrap" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <Resolution n={notice} close={() => { S.notices.shift(); mark('resolved'); emit(); }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <div className={view.framed ? 'stage' : 'stage bare'}>
      {view.framed ? (
        <div className="phonewrap" style={{ width: DEV_W * view.scale, height: DEV_H * view.scale }}>
          <div style={{ transform: `scale(${view.scale})`, transformOrigin: 'top left' }}>
            <Phone framed>{app}</Phone>
          </div>
        </div>
      ) : (
        <Phone framed={false}>{app}</Phone>
      )}
      <div id="panel" className="side">
        <div className="sidehead"><Logo size={28} /><span className="fine">UI-demo til ledelsen · december 2026</span></div>
        <HousePanel />
      </div>
    </div>
  );
}
