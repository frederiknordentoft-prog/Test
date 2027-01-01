/** Hvilken udgave er det, og er den den nyeste? Startskærmen og forældrepanelet viser svaret, så de voksne ikke skal gætte. */
declare const __VERSION__: string, __DATO__: string;
export const VERSION = __VERSION__, DATO = __DATO__;
/** Aftryk af hele udgavens indhold (vite.config.js). Skelner også to udgivelser med samme nummer. */
const ID = document.querySelector<HTMLMetaElement>('meta[name=udgave]')?.content;

/** ukendt = spørger, net = fik intet svar, henter = en nyere er på vej, fejl = den kunne ikke hentes (prøver igen), klar = den er hentet og kan tages i brug. */
export type Stand = 'ukendt' | 'net' | 'nyeste' | 'henter' | 'fejl' | 'klar';
export const udgave = { stand: 'ukendt' as Stand, ny: '' };
let reg: ServiceWorkerRegistration | undefined, spoergsmaal = 0, igen = 0;

const IGEN = 20000;
/** Teksten til de voksne. */
export const standTekst = () => ({ ukendt: 'Ser efter ny version …', net: 'Kan ikke se efter ny version lige nu', nyeste: 'Nyeste version', henter: `Version ${udgave.ny} hentes …`, fejl: `Version ${udgave.ny} mangler. Prøver igen`, klar: 'Ny version er klar. Tryk her' })[udgave.stand];

const venter = () => { if (reg?.waiting && navigator.serviceWorker.controller) udgave.stand = 'klar'; return udgave.stand === 'klar'; };
/** Følger en hentning til dørs. Fejler én fil, kasserer browseren det hele, og så prøves der igen lidt efter. */
function foelg(w: ServiceWorker | null) {
  w?.addEventListener('statechange', () => { if (!venter() && w.state === 'redundant' && udgave.stand === 'henter') { udgave.stand = 'fejl'; senere(); } });
}
function senere() { clearTimeout(igen); igen = window.setTimeout(() => void tjek(), IGEN); }
/** Spørger nettet. Filen ligger uden for offline-lageret, og tallet bagefter går uden om mellemlagre. */
export async function tjek(vis = false) {
  const nr = ++spoergsmaal; clearTimeout(igen); if (venter()) return;
  if (vis) udgave.stand = 'ukendt';
  try {
    const r = await fetch('version.json?' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(12000) }), v = (await r.json()) as { version: string; id: string };
    if (nr !== spoergsmaal || venter()) return;
    if (v.id === ID) { udgave.stand = 'nyeste'; return; }
    udgave.stand = 'henter'; udgave.ny = v.version; await reg?.update();
    // Nettet kan nævne den nye, lidt før den kan hentes
    if (nr === spoergsmaal && !venter() && !reg?.installing) senere();
  } catch { if (nr === spoergsmaal && !venter()) { if (reg?.installing) udgave.stand = 'henter'; else { udgave.stand = 'net'; senere(); } } }
}
/** Kaldes ved opstart. */
export async function start() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) try {
    reg = await navigator.serviceWorker.register('sw.js', { scope: './' });
    foelg(reg.installing); reg.addEventListener('updatefound', () => foelg(reg!.installing));
  } catch { /* uden offline-lager kører spillet stadig */ }
  // En app på hjemmeskærmen kan ligge i baggrunden i dagevis: spørg igen, hver gang den kommer frem
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void tjek(); });
  await tjek();
}
/** Tager den hentede udgave i brug nu. Ellers sker det af sig selv, næste gang appen lukkes helt. */
export function skift() {
  if (!reg?.waiting) return false;
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  reg.waiting.postMessage('skift'); return true;
}
