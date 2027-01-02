/** Hvilken udgave er det, og er den den nyeste? Startskærmen og forældrepanelet viser svaret, så de voksne ikke skal gætte. */
declare const __VERSION__: string, __DATO__: string;
export const VERSION = __VERSION__, DATO = __DATO__;
/** Aftryk af hele udgavens indhold (vite.config.js). Skelner også to udgivelser med samme nummer. */
const ID = document.querySelector<HTMLMetaElement>('meta[name=udgave]')?.content;

/** ukendt = spørger, net = fik intet svar, henter = en nyere er på vej, fejl = den kunne ikke hentes (prøver igen), klar = hentet og kan tages i brug, skifter = på vej. */
export type Stand = 'ukendt' | 'net' | 'nyeste' | 'henter' | 'fejl' | 'klar' | 'skifter';
export const udgave = { stand: 'ukendt' as Stand, ny: '' };
/** Teksten til de voksne. */
export const standTekst = () => { const ny = udgave.ny ? `Version ${udgave.ny}` : 'Ny version'; return { ukendt: 'Ser efter ny version …', net: 'Kan ikke se efter ny version lige nu', nyeste: 'Nyeste version', henter: `${ny} hentes …`, fejl: `${ny} mangler. Prøver igen`, klar: 'Ny version er klar. Tryk her', skifter: 'Skifter version …' }[udgave.stand]; };

const sw = import.meta.env.PROD && 'serviceWorker' in navigator ? navigator.serviceWorker : null;
let reg: ServiceWorkerRegistration | undefined, nr = 0, igen = 0, forsoeg = 0, spoerger: AbortController | undefined;

const venter = () => { if (!reg?.waiting || !sw?.controller || udgave.stand === 'skifter') return false; udgave.stand = 'klar'; return true; };
/** Prøver igen efter 20 sekunder, så 40, 80 … højst 5 minutter. */
function senere() { igen ||= window.setTimeout(() => void tjek(), Math.min(300, 20 * 2 ** forsoeg++) * 1000); }
/** Følger en hentning til dørs. Fejler én fil, kasserer browseren det hele. */
function foelg(w: ServiceWorker | null) {
  w?.addEventListener('statechange', () => {
    if (venter()) return;
    if (w.state === 'redundant') { if (udgave.stand === 'henter') udgave.stand = 'fejl'; senere(); }
    else if (w.state === 'activated' && udgave.stand !== 'nyeste') void tjek();
  });
}
/** Også efter en mislykket første hentning: den registrering er død og skal laves forfra. */
async function registrer() {
  if (!sw || reg?.active || reg?.waiting || reg?.installing) return;
  const r = await sw.register('sw.js', { scope: './' }); if (r === reg) return;
  reg = r; foelg(r.installing); r.addEventListener('updatefound', () => foelg(r.installing));
}
/** Har den nye allerede overtaget lageret (fx fra en anden fane), er siden her bare gammel: så er en genindlæsning nok. */
async function overtaget(id: string) {
  if (!sw || !reg) return true; // uden offline-lager kommer den nye altid ved genindlæsning
  const navn = 'agnes-verden-' + id; return !!reg.active && !reg.installing && !reg.waiting && (await caches.has(navn)) && !!(await (await caches.open(navn)).match('./', { ignoreSearch: true }));
}
/** Spørger nettet. Filen ligger uden for offline-lageret, og tallet bagefter går uden om mellemlagre. vis: vis med det samme, at der spørges. */
export async function tjek(vis = false) {
  const jeg = ++nr, a = new AbortController(), gaelder = () => jeg === nr; spoerger?.abort(); spoerger = a; clearTimeout(igen); igen = 0;
  if (udgave.stand === 'skifter' || venter()) return;
  if (vis) udgave.stand = 'ukendt';
  // Et gammelt "nyeste" må ikke blive stående, mens et langsomt net tænker sig om
  const t1 = setTimeout(() => { if (gaelder() && udgave.stand === 'nyeste') udgave.stand = 'ukendt'; }, 400), t2 = setTimeout(() => a.abort(), 12000);
  try {
    const r = await fetch('version.json?' + Date.now(), { cache: 'no-store', signal: a.signal }), v = (await r.json()) as { version?: string; id?: string };
    if (!r.ok || !v.id || !v.version) throw new Error('intet svar');
    // Spørg altid også efter selve udgaven: den kan være nået frem før version.json. Hænger det, går vi videre.
    await Promise.race([registrer().then(() => reg?.update()).catch(() => {}), new Promise((ok) => setTimeout(ok, 15000))]);
    if (!gaelder() || venter()) return;
    const paaVej = !!reg?.active && !!reg.installing;
    if (v.id === ID && !paaVej) { udgave.stand = 'nyeste'; forsoeg = 0; if (sw && !reg?.active && !reg?.installing) senere(); return; }
    udgave.ny = v.id === ID ? '' : v.version;
    const klar = !paaVej && (await overtaget(v.id)); if (!gaelder() || venter()) return;
    udgave.stand = klar ? 'klar' : 'henter';
    if (!klar && !reg?.installing) senere(); // nettet kan nævne den nye, lidt før den kan hentes
  } catch { if (gaelder() && !venter()) { if (udgave.stand !== 'klar') udgave.stand = reg?.active && reg.installing ? 'henter' : 'net'; senere(); } } finally { clearTimeout(t1); clearTimeout(t2); }
}
/** Kaldes ved opstart. */
export async function start() {
  // En app på hjemmeskærmen kan ligge i baggrunden i dagevis: spørg igen, når den kommer frem, når nettet kommer, og hvert femte minut
  const nu = () => { if (!document.hidden) void tjek(); };
  document.addEventListener('visibilitychange', nu); addEventListener('online', nu); setInterval(nu, 300000);
  sw?.addEventListener('controllerchange', () => { if (udgave.stand !== 'skifter') nu(); });
  await registrer().catch(() => {}); await tjek();
}
/** Tager den hentede udgave i brug nu. Ellers sker det af sig selv, næste gang appen lukkes helt. fremme: er den voksne her stadig, når skiftet er klar? Et barn midt i en leg bliver aldrig afbrudt. */
export function skift(fremme: () => boolean) {
  if (udgave.stand === 'skifter') return true; if (udgave.stand !== 'klar') return false;
  nr++; spoerger?.abort(); udgave.stand = 'skifter'; const w = reg?.waiting; if (!w || !sw) { location.reload(); return true; }
  const slut = () => { sw.removeEventListener('controllerchange', slut); clearTimeout(t); if (fremme()) location.reload(); else { udgave.stand = 'klar'; void tjek(); } }, t = setTimeout(slut, 15000);
  sw.addEventListener('controllerchange', slut); w.postMessage('skift'); return true;
}
