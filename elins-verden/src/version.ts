/** Hvilken udgave er det, og er den den nyeste? Startskærmen viser svaret, så de voksne ikke skal gætte. */
declare const __VERSION__: string, __DATO__: string;
export const VERSION = __VERSION__, DATO = __DATO__;

/** ukendt = spørger stadig, net = kunne ikke spørge, henter = en nyere er på vej, klar = den er hentet og kan tages i brug. */
export type Stand = 'ukendt' | 'net' | 'nyeste' | 'henter' | 'klar';
export const udgave = { stand: 'ukendt' as Stand, ny: '' };
let reg: ServiceWorkerRegistration | undefined, spoergsmaal = 0;

const venter = () => { if (reg?.waiting && navigator.serviceWorker.controller) udgave.stand = 'klar'; return udgave.stand === 'klar'; };
/** Spørger nettet. Filen ligger uden for offline-lageret, og tallet bagefter går uden om mellemlagre. */
export async function tjek() {
  const nr = ++spoergsmaal; if (venter()) return;
  try {
    const r = await fetch('version.json?' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(12000) }), v = (await r.json()) as { version: string; dato: string };
    if (nr !== spoergsmaal || venter()) return;
    if (v.version === VERSION && v.dato === DATO) { udgave.stand = 'nyeste'; return; }
    udgave.stand = 'henter'; udgave.ny = v.version; await reg?.update();
  } catch { if (nr === spoergsmaal && udgave.stand === 'ukendt') udgave.stand = 'net'; }
}
/** Kaldes ved opstart. */
export async function start() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) try {
    reg = await navigator.serviceWorker.register('sw.js', { scope: './' });
    const foelg = (w: ServiceWorker | null) => w?.addEventListener('statechange', venter); foelg(reg.installing);
    reg.addEventListener('updatefound', () => foelg(reg!.installing));
  } catch { /* uden offline-lager kører spillet stadig */ }
  await tjek();
}
/** Tager den hentede udgave i brug nu. Ellers sker det af sig selv, næste gang appen lukkes helt. */
export function skift() {
  if (!reg?.waiting) return false;
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  reg.waiting.postMessage('skift'); return true;
}
