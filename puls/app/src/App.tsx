import { useEffect, useState } from 'react';
import { animate, AnimatePresence, motion, useDragControls, useMotionValue, useTransform } from 'motion/react';
import { emit, liveTick, mark, S, startFunnel, tick, useStore } from './state/store';
import { Icon, Logo, Phone } from './components/ui';
import { TradeSheet } from './components/TradeSheet';
import { Banner, Resolution } from './components/Overlays';
import { Onboarding, OnbStep } from './components/Onboarding';
import { HousePanel } from './components/HousePanel';
import { Feed } from './screens/Feed';
import { MarketScreen } from './screens/Market';
import { Live } from './screens/Live';
import { Portfolio } from './screens/Portfolio';
import { Profile } from './screens/Profile';

type Tab = 'pulsen' | 'live' | 'portefolje' | 'profil';
const TABS: [Tab, string, string][] = [['pulsen', 'Pulsen', 'pulse'], ['live', 'Live', 'live'], ['portefolje', 'Portefølje', 'wallet'], ['profil', 'Profil', 'person']];
const DEV_W = 417, DEV_H = 876, SCREEN_W = 393;
const PUSH = { type: 'spring', damping: 38, stiffness: 380 } as const;

const fit = () => ({ framed: innerWidth >= 760, scale: Math.min(1, (innerHeight - 40) / DEV_H), w: innerWidth });

export default function App() {
  useStore();
  const [view, setView] = useState(fit);
  const [tab, setTab] = useState<Tab>('pulsen');
  const [market, setMarket] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | { mid: string; i: number; mode: 'buy' | 'sell' }>(null);
  const [boot, setBoot] = useState(true);
  // account opening; `then` is the purchase that sent the visitor there
  const [onb, setOnb] = useState<null | { from: OnbStep; then?: { mid: string; i: number } }>(null);
  const W = view.framed ? SCREEN_W : view.w;

  // The pushed market screen's position drives the screen below it: it slides a third as far and dims, as in UIKit.
  const px = useMotionValue(W);
  const below = useTransform(px, [0, W], [-W * 0.3, 0]);
  const dim = useTransform(px, [0, W], [1, 0]);
  // hidden while fully covered, so its content cannot bleed through the push screen's antialiased edge
  const shown = useTransform(px, [0, 2], [0, 1]);
  const swipe = useDragControls();
  const pull = useDragControls();

  useEffect(() => { const id = setTimeout(() => setBoot(false), 700); return () => clearTimeout(id); }, []);
  useEffect(() => { S.focus = market; }, [market]);

  useEffect(() => {
    const r = () => setView(fit());
    addEventListener('resize', r);
    const a = setInterval(tick, 1000);
    const b = setInterval(liveTick, 250);
    return () => { removeEventListener('resize', r); clearInterval(a); clearInterval(b); };
  }, []);

  useEffect(() => {
    if (!S.banner) return;
    const id = setTimeout(() => { S.banner = null; emit(); }, 4500);
    return () => clearTimeout(id);
  }, [S.banner?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (onb) setOnb(null); else if (sheet) setSheet(null); else if (market) setMarket(null); } };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [sheet, market, onb]);

  const open = (id: string) => { setMarket(id); mark('open'); };
  // Browsing needs no account; the first tap on Køb opens the account flow and returns to the purchase.
  const trade = (mid: string, i: number) => {
    if (S.user.signed) return setSheet({ mid, i, mode: 'buy' });
    startFunnel();
    setOnb({ from: 'intro', then: { mid, i } });
  };
  const join = () => setOnb({ from: 'intro' });
  const topUp = () => { if (sheet) { setOnb({ from: 'pay', then: { mid: sheet.mid, i: sheet.i } }); setSheet(null); } };
  const finish = () => { const t = onb?.then; setOnb(null); if (t) setSheet({ ...t, mode: 'buy' }); };
  const sell = (mid: string, i: number) => setSheet({ mid, i, mode: 'sell' });
  const go = (k: Tab) => { setTab(k); setMarket(null); };
  const notice = S.notices[0];
  const toPanel = () => document.getElementById('panel')?.scrollIntoView({ behavior: 'smooth' });

  const app = (
    <div className="app">
      <motion.main className="view" style={{ x: below, opacity: shown }}>
        {tab === 'pulsen' && <Feed open={open} trade={trade} join={join} onLogo={view.framed ? () => {} : toPanel} />}
        {tab === 'live' && <Live open={open} trade={trade} />}
        {tab === 'portefolje' && <Portfolio open={open} sell={sell} explore={() => go('pulsen')} join={join} />}
        {tab === 'profil' && <Profile />}
      </motion.main>
      <motion.div className="dim" style={{ opacity: dim }} aria-hidden="true" />

      <AnimatePresence>
        {market && (
          <motion.div
            key="push" className="push" style={{ x: px }}
            initial={{ x: W }} animate={{ x: 0 }} exit={{ x: W }} transition={PUSH}
            drag="x" dragListener={false} dragControls={swipe} dragConstraints={{ left: 0, right: W }} dragElastic={0} dragMomentum={false}
            onDragEnd={(_, i) => { if (i.offset.x > W * 0.33 || i.velocity.x > 500) setMarket(null); else animate(px, 0, PUSH); }}
          >
            <div className="edge" onPointerDown={(e) => swipe.start(e)} aria-hidden="true" />
            <MarketScreen key={market} id={market} back={() => setMarket(null)} open={open} trade={trade} sell={sell} />
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="tabbar" aria-label="Faner">
        {TABS.map(([k, label, icon]) => (
          <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
            <span className="ti"><Icon n={icon} size={25} on={tab === k} />{k === 'live' && S.live.status === 'running' && <i className="tdot" />}{k === 'portefolje' && S.positions.length > 0 && <i className="tcount">{S.positions.length}</i>}</span>
            {label}
          </button>
        ))}
      </nav>

      <AnimatePresence>
        {sheet && (
          <>
            <motion.div key="bd" className="backdrop" onClick={() => setSheet(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div
              key="sh" className="sheet" role="dialog" aria-modal="true" aria-label={sheet.mode === 'sell' ? 'Sælg kontrakter' : S.byId[sheet.mid].pot ? 'Sæt på pulje' : 'Køb kontrakter'}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 34, stiffness: 360 }}
              drag="y" dragListener={false} dragControls={pull} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.06, bottom: 1 }}
              onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) setSheet(null); }}
            >
              <div className="grabzone" onPointerDown={(e) => pull.start(e)} aria-hidden="true"><i className="grabber" /></div>
              <TradeSheet key={`${sheet.mid}${sheet.i}${sheet.mode}`} {...sheet} close={() => setSheet(null)} open={open} topUp={topUp} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {onb && (
          <motion.div key="onb" className="onbwrap" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 34, stiffness: 340 }}>
            <Onboarding from={onb.from} buying={!!onb.then} finish={finish} close={() => setOnb(null)} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {S.banner && !notice && (
          <motion.div
            key={S.banner.id} className="bannerwrap" initial={{ y: -120 }} animate={{ y: 0 }} exit={{ y: -120 }} transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 1, bottom: 0.1 }}
            onDragEnd={(_, i) => { if (i.offset.y < -30) { S.banner = null; emit(); } }}
          >
            <Banner text={S.banner.text} onClick={() => { const id = S.banner!.mid; S.banner = null; emit(); open(id); }} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {boot && (
          <motion.div key="launch" className="launch" exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <Logo size={40} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notice && (
          <motion.div key={`${notice.mid}${notice.i}`} className="resolvewrap" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <Resolution n={notice} close={() => { S.notices.shift(); if (S.byId[notice.mid].def.tale) mark('resolved'); emit(); }} />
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
        <div className="sidehead"><Logo size={26} /><span className="fine">UI-demo til ledelsen · december 2026</span></div>
        <HousePanel />
      </div>
    </div>
  );
}
