// The line at the corner of the table: which version this is, and whether a newer one has been fetched.
declare const __VERSION__: { number: string; date: string };

const NAME = `Version ${__VERSION__.number} · ${__VERSION__.date}`;
type News = '' | 'newest' | 'fetching' | 'ready';
const WORD: Record<News, string> = { '': '', newest: ' · den nyeste', fetching: ' · henter en nyere', ready: ' · en nyere er klar. Rør her.' };

export class VersionLine {
  private el = document.createElement('div'); private news: News = ''; private on = true;
  constructor(private renew: () => void) {
    this.el.id = 'version';
    this.el.addEventListener('click', () => { if (this.news === 'ready' && this.on) this.renew(); });
    document.body.append(this.el);
    this.tell('');
  }
  /** Only while the book lies closed on the table. */
  show(on: boolean) { if (on !== this.on) { this.on = on; this.el.classList.toggle('away', !on); } }
  private tell(news: News) { this.news = news; this.el.textContent = NAME + WORD[news]; this.el.classList.toggle('ready', news === 'ready'); }

  /** Asks the place it came from, now and each time the app is taken up again. Without a network it says nothing. */
  follow(reg: ServiceWorkerRegistration) {
    const ask = async () => {
      if (reg.waiting) { this.tell('ready'); return; }
      try { await reg.update(); } catch { return; }
      if (!reg.installing && !reg.waiting) this.tell('newest');
    };
    const watch = () => {
      const sw = reg.installing;
      if (!sw) return;
      // The very first visit fetches this same version.
      const first = !reg.active;
      if (!first) this.tell('fetching');
      sw.addEventListener('statechange', () => {
        if (sw.state === 'installed' && !first) this.tell('ready');
        else if (sw.state === 'activated' && first) this.tell('newest');
        else if (sw.state === 'redundant' && this.news === 'fetching') this.tell('');
      });
    };
    reg.addEventListener('updatefound', watch);
    watch();
    if (reg.active) void ask();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void ask(); });
  }
}
