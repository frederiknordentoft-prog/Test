import type { AudioEngine } from '../audio/audio';
import type { Game, Result } from '../game';
import { LEVELS } from '../levels/levels';
import { SKILL_COUNT, SKILL_NAMES } from '../sim/constants';
import type { LevelDef } from '../sim/level';
import { SKILL_COLORS, THEMES } from '../render/theme';
import { store, type SaveData } from '../save';
import { ICON, SKILL_ICONS, STAR } from './icons';

const WORLD_NAMES = ['Grotten', 'Krystalhallerne', 'Dybet', 'Guldminen'];
const WORLD_LINES = ['Rav og mos i mørket', 'Lys i glas og fjeld', 'Glød over lavaen', 'Grav dig vej til guldet'];

const h = (html: string): HTMLElement => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
};
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rgb = (c: number[]) => `rgb(${c.map((v) => Math.round(Math.min(1, v) * 255)).join(',')})`;

export class UI {
  private hud: HTMLElement | null = null;
  private overlay: HTMLElement | null = null;
  private skillEls: HTMLElement[] = [];
  private last = '';
  private levelIndex = 0;
  private toastT = 0;

  constructor(
    readonly root: HTMLElement,
    readonly game: Game,
    readonly audio: AudioEngine,
    readonly save: SaveData,
  ) {
    game.onEnd = (r) => this.showResult(r);
    game.onDeny = (i) => this.pulse(i, 'deny');
    game.onAssign = (i) => this.pulse(i, 'pop');
    this.keys();
  }

  // ---------------- helpers ----------------

  private clear(): void {
    this.overlay?.remove();
    this.overlay = null;
  }

  private show(el: HTMLElement): HTMLElement {
    this.clear();
    this.overlay = el;
    this.root.appendChild(el);
    return el;
  }

  private on(el: HTMLElement, sel: string, fn: () => void): void {
    el.querySelector(sel)?.addEventListener('click', () => {
      this.audio.unlock();
      fn();
    });
  }

  private unlocked(i: number): boolean {
    if (i <= 0) return true;
    const s = this.save.stars;
    const after = LEVELS[i].unlockAfter;
    if (after && (s[after] ?? 0) > 0) return true;
    return (s[LEVELS[i - 1].id] ?? 0) > 0 || (i >= 2 && (s[LEVELS[i - 2].id] ?? 0) > 0);
  }

  private nextIndex(): number {
    const i = LEVELS.findIndex((l) => !(this.save.stars[l.id] > 0));
    return i < 0 ? 0 : i;
  }

  private totalStars(): number {
    return Object.values(this.save.stars).reduce((a, b) => a + b, 0);
  }

  private pulse(i: number, cls: string): void {
    const el = this.skillEls[i];
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  toast(text: string, secs = 2.6): void {
    const t = this.hud?.querySelector('.toast') as HTMLElement | null;
    if (!t) return;
    t.textContent = text;
    t.classList.add('on');
    this.toastT = secs;
  }

  // ---------------- screens ----------------

  showTitle(): void {
    this.hud?.remove();
    this.hud = null;
    const next = this.nextIndex();
    const started = this.totalStars() > 0;
    const el = this.show(
      h(`<div class="title">
        <div class="hero">
          <h1>Glimt</h1>
          <div class="sub">Små lysvæsner går af sig selv gennem mørke grotter. Giv dem de rigtige evner, så de finder hjem.</div>
          <div class="actions">
            <button class="btn primary" id="play">${ICON.play}<span>${started ? `Fortsæt · ${LEVELS[next].id}` : 'Spil'}</span></button>
            <button class="btn ghost" id="lv">Baner</button>
          </div>
        </div>
        <div class="foot">
          <button class="btn ghost small" id="snd">${ICON.sound}<span>${this.save.music || this.save.sfx ? 'Lyd til' : 'Lyd fra'}</span></button>
          <span>Bedst i vandret format · ${this.totalStars()} af ${LEVELS.length * 3} stjerner</span>
        </div>
      </div>`),
    );
    this.on(el, '#play', () => this.startLevel(next));
    this.on(el, '#lv', () => this.showLevels());
    this.on(el, '#snd', () => {
      const on = !(this.save.music || this.save.sfx);
      this.save.music = on;
      this.save.sfx = on;
      this.applySound();
      store(this.save);
      this.showTitle();
    });
  }

  showLevels(): void {
    this.hud?.remove();
    this.hud = null;
    const next = this.nextIndex();
    const worlds = WORLD_NAMES.map((name, wi) => {
      const th = THEMES[wi];
      const levels = LEVELS.map((l, i) => ({ l, i })).filter(({ l }) => l.world === wi);
      if (!levels.length) return '';
      const items = levels
        .map(({ l, i }) => {
          const st = this.save.stars[l.id] ?? 0;
          const open = this.unlocked(i);
          const stars = [0, 1, 2].map((k) => STAR.replace('<svg', `<svg class="${k < st ? 'on' : ''}"`)).join('');
          // A locked level that opens from elsewhere says where (e.g. a whole world waiting on 1-2).
          const when = !open && l.unlockAfter ? `<span class="when">Åbner efter ${esc(l.unlockAfter)}</span>` : '';
          // The first level of a world that has just opened and not been played yet wears a "Ny" badge.
          const fresh = wi > 0 && open && st === 0 && i === levels[0].i;
          return `<button class="lvl ${open ? '' : 'locked'} ${when ? 'waits' : ''} ${i === next && open ? 'next' : ''}" data-i="${i}" ${open ? '' : 'aria-disabled="true"'}>
              ${fresh ? '<span class="new">Ny</span>' : ''}
              <span class="no">${open ? esc(l.id) : ICON.lock}</span>
              <span class="nm">${esc(l.name)}</span>
              ${when || `<span class="st">${stars}</span>`}
            </button>`;
        })
        .join('');
      const [c1, c2] = th.card ?? [th.bgBot.map((v) => v * 1.4), th.bgTop];
      const shut = levels.every(({ i }) => !this.unlocked(i));
      return `<section class="world${shut ? ' shut' : ''}" style="--w1:${rgb(c1)};--w2:${rgb(c2)}">
          <h3>${name} <small>${WORLD_LINES[wi]}</small></h3>${items}</section>`;
    }).join('');
    const el = this.show(
      h(`<div class="levels">
        <header>
          <button class="round glass" id="back" aria-label="Tilbage">${ICON.back}</button>
          <h2>Baner</h2>
          <span class="total">${STAR}${this.totalStars()} / ${LEVELS.length * 3}</span>
        </header>
        <div class="worlds">${worlds}</div>
      </div>`),
    );
    this.on(el, '#back', () => {
      this.audio.sfx('ui');
      this.showTitle();
    });
    el.querySelectorAll<HTMLElement>('.lvl').forEach((b) =>
      b.addEventListener('click', () => {
        this.audio.unlock();
        const i = Number(b.dataset.i);
        if (!this.unlocked(i)) {
          this.audio.sfx('deny');
          return;
        }
        this.audio.sfx('ui');
        this.startLevel(i);
      }),
    );
  }

  startLevel(i: number): void {
    this.levelIndex = i;
    const def = LEVELS[i];
    this.game.load(def, 'intro');
    this.audio.startMusic(def.world);
    this.buildHud(def);
    this.showIntro(def);
  }

  private skillChips(def: LevelDef): string {
    return def.skills
      .map((n, i) => (n > 0 ? `<span class="chip" style="--sc:${SKILL_COLORS[i]}">${SKILL_ICONS[i]}<span>${SKILL_NAMES[i]} ${n}</span></span>` : ''))
      .join('');
  }

  showIntro(def: LevelDef): void {
    const first = def.id === LEVELS[0].id;
    const el = this.show(
      h(`<div class="scrim"><div class="card glass">
        <div class="kicker">${WORLD_NAMES[def.world]} · Bane ${esc(def.id)}</div>
        <h2>${esc(def.name)}</h2>
        <div class="goal">Red mindst <b>${def.need}</b> af ${def.total} glimt</div>
        <div class="chips">${this.skillChips(def)}</div>
        <p>${esc(def.hint)}</p>
        ${first ? '<p>Vælg en evne i bunden, og tryk på et glimt. Hold fingeren nede for at se, hvem der bliver valgt, og slip for at give evnen. To fingre zoomer og flytter. Hold uret nede for at spole tilbage.</p>' : ''}
        <div class="actions">
          <button class="btn primary" id="go">${ICON.play}<span>Start</span></button>
          <button class="btn ghost" id="lv">Baner</button>
        </div>
      </div></div>`),
    );
    this.on(el, '#go', () => {
      this.clear();
      this.game.start();
    });
    this.on(el, '#lv', () => this.showLevels());
  }

  private buildHud(def: LevelDef): void {
    this.hud?.remove();
    const skills = def.skills
      .map((_, i) => `<button class="skill" data-i="${i}" style="--sc:${SKILL_COLORS[i]}" aria-label="${SKILL_NAMES[i]}">
          ${SKILL_ICONS[i]}<span class="lbl">${SKILL_NAMES[i]}</span><span class="cnt">0</span></button>`)
      .join('');
    const el = h(`<div class="hud">
      <div class="hud-top">
        <div class="info glass">
          <div class="row"><span class="name">${esc(def.id)} ${esc(def.name)}</span></div>
          <div class="row"><span class="num" id="saved"></span><span class="num" id="out"></span></div>
          <div class="meter"><div class="out"></div><div class="fill"></div><div class="goal" style="left:${(def.need / def.total) * 100}%"></div></div>
        </div>
        <div class="tools">
          <button class="endnow glass" id="end">${ICON.flag}<span>&nbsp;Afslut</span></button>
          <button class="round glass" id="rs" aria-label="Genstart">${ICON.restart}</button>
          <button class="round glass" id="mn" aria-label="Menu">${ICON.menu}</button>
        </div>
      </div>
      <div class="paused-tag glass">Pause · du kan stadig give evner</div>
      <div class="hud-bottom">
        <button class="rewind glass" id="rw" aria-label="Hold for at spole tilbage">${ICON.rewind}<span class="rt"></span></button>
        <div class="skills glass">${skills}</div>
        <div class="time glass">
          <button class="round" id="pz" aria-label="Pause">${ICON.pause}</button>
          <button class="round" id="ff" aria-label="Hurtigere">${ICON.fast}</button>
        </div>
      </div>
      <div class="toast glass"></div>
    </div>`);
    this.root.insertBefore(el, this.root.firstChild);
    this.hud = el;
    this.last = '';
    this.skillEls = [...el.querySelectorAll<HTMLElement>('.skill')];
    this.skillEls.forEach((b) =>
      b.addEventListener('click', () => {
        this.audio.unlock();
        this.game.select(Number(b.dataset.i));
      }),
    );
    this.on(el, '#pz', () => this.game.togglePause());
    this.on(el, '#ff', () => this.game.toggleSpeed());
    this.on(el, '#rs', () => {
      this.audio.sfx('ui');
      this.game.restart();
      this.clear();
    });
    this.on(el, '#mn', () => this.showMenu());
    this.on(el, '#end', () => this.game.endNow());
    const rw = el.querySelector('#rw') as HTMLElement;
    rw.addEventListener('pointerdown', (e) => {
      this.audio.unlock();
      rw.setPointerCapture(e.pointerId);
      this.game.rewindStart();
    });
    const stop = () => this.game.rewindEnd();
    rw.addEventListener('pointerup', stop);
    rw.addEventListener('pointercancel', stop);
    rw.addEventListener('lostpointercapture', stop);
    rw.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  showMenu(): void {
    const g = this.game;
    const wasPaused = g.paused;
    if (!g.paused && g.phase === 'play') g.togglePause();
    const el = this.show(
      h(`<div class="scrim"><div class="card glass">
        <div class="kicker">Pause</div>
        <h2>${esc(g.def.name)}</h2>
        <div class="menu-list">
          <button class="toggle ${this.save.music ? 'on' : ''}" id="mu"><span>Musik</span><span class="sw"></span></button>
          <button class="toggle ${this.save.sfx ? 'on' : ''}" id="fx"><span>Lydeffekter</span><span class="sw"></span></button>
          <button class="toggle ${this.save.aimPath ? 'on' : ''}" id="ap"><span>Sigtelinje</span><span class="sw"></span></button>
        </div>
        <p>Tryk på et glimt for at give det den valgte evne. Hold uret nede for at spole tilbage. Tastatur: 1 til 8 vælger evne, mellemrum er pause, F er fart, R spoler.</p>
        <div class="actions">
          <button class="btn primary" id="go">${ICON.play}<span>Fortsæt</span></button>
          <button class="btn ghost" id="rs">${ICON.restart}<span>Forfra</span></button>
          <button class="btn ghost" id="lv">Baner</button>
        </div>
      </div></div>`),
    );
    const flip = (id: string, key: 'music' | 'sfx' | 'aimPath') =>
      this.on(el, id, () => {
        this.save[key] = !this.save[key];
        el.querySelector(id)!.classList.toggle('on', this.save[key]);
        this.applySound();
        store(this.save);
        this.audio.sfx('ui');
      });
    flip('#mu', 'music');
    flip('#fx', 'sfx');
    flip('#ap', 'aimPath');
    this.on(el, '#go', () => {
      this.clear();
      if (!wasPaused && g.paused) g.togglePause();
    });
    this.on(el, '#rs', () => {
      this.clear();
      g.restart();
    });
    this.on(el, '#lv', () => {
      this.audio.sfx('ui');
      this.showLevels();
      g.load(LEVELS.find((l) => l.id === '2-3') ?? LEVELS[0], 'demo');
    });
  }

  showResult(r: Result): void {
    const def = this.game.def;
    const prev = this.save.stars[def.id] ?? 0;
    const wasOpen = LEVELS.map((_, i) => this.unlocked(i));
    if (r.stars > prev) {
      this.save.stars[def.id] = r.stars;
      store(this.save);
    }
    // First level of another world that this result just opened (e.g. Guldminen after 1-2).
    const opened = LEVELS.findIndex(
      (l, i) => !wasOpen[i] && this.unlocked(i) && l.world !== def.world && (i === 0 || LEVELS[i - 1].world !== l.world),
    );
    const hasNext = this.levelIndex + 1 < LEVELS.length;
    const title = !r.won ? 'Ikke helt' : r.stars === 3 ? 'Alle hjemme' : r.stars === 2 ? 'Flot klaret' : 'Klaret';
    const line = !r.won
      ? `Der skulle ${r.need} hjem. Spol tilbage og prøv en anden vej, eller start forfra.`
      : r.stars < 3
        ? `${r.stars === 1 ? `Red ${def.good} for to stjerner` : `Red ${def.best} for tre stjerner`}.`
        : r.saved === r.total
          ? 'Hver eneste gnist fandt hjem.'
          : 'Bedre bliver det ikke på denne bane.';
    const stars = [0, 1, 2].map((k) => `<span class="star ${k < r.stars ? 'on' : ''}" style="animation-delay:${0.25 + k * 0.28}s">${STAR}</span>`).join('');
    const el = this.show(
      h(`<div class="scrim"><div class="card glass${opened >= 0 ? ' opens' : ''}">
        <div class="kicker">Bane ${esc(def.id)} · ${esc(def.name)}</div>
        <h2>${title}</h2>
        <div class="stars">${stars}</div>
        <div class="result-num">${r.saved} af ${r.total} i mål<small>${esc(line)}</small></div>
        ${opened >= 0 ? `<button class="opened" id="nw">${ICON.unlock}<span>Ny verden er åben: <b>${WORLD_NAMES[LEVELS[opened].world]}</b></span>${ICON.play}</button>` : ''}
        <div class="actions">
          ${r.won && hasNext ? `<button class="btn primary" id="nx">${ICON.play}<span>Næste bane</span></button>` : ''}
          <button class="btn ${r.won ? 'ghost' : 'primary'}" id="rw">${ICON.rewind}<span>Spol 8 s tilbage</span></button>
          <button class="btn ghost" id="rs">${ICON.restart}<span>Forfra</span></button>
          <button class="btn ghost" id="lv">Baner</button>
        </div>
      </div></div>`),
    );
    for (let k = 0; k < r.stars; k++) setTimeout(() => this.audio.sfx('star', { pitch: k }), 250 + k * 280);
    this.on(el, '#nx', () => this.startLevel(this.levelIndex + 1));
    this.on(el, '#nw', () => this.startLevel(opened));
    this.on(el, '#rw', () => {
      this.clear();
      this.game.rewindBy(8);
      this.toast('Spolet tilbage og sat på pause. Tryk ▶ for at fortsætte.');
    });
    this.on(el, '#rs', () => {
      this.clear();
      this.game.restart();
    });
    this.on(el, '#lv', () => {
      this.showLevels();
      this.game.load(LEVELS.find((l) => l.id === '2-3') ?? LEVELS[0], 'demo');
    });
  }

  applySound(): void {
    this.audio.setMusicVolume(this.save.music ? 0.7 : 0);
    this.audio.setSfxVolume(this.save.sfx ? 0.9 : 0);
    this.game.showPath = this.save.aimPath;
  }

  // ---------------- per frame ----------------

  update(dt: number): void {
    const g = this.game;
    if (!this.hud || !g.sim) return;
    if (this.toastT > 0) {
      this.toastT -= dt;
      if (this.toastT <= 0) this.hud.querySelector('.toast')?.classList.remove('on');
    }
    const s = g.sim;
    const out = s.active - (s.def.total - s.spawned);
    const key = [s.saved, out, s.spawned, s.skills.join(','), g.selected, g.paused, g.speed, g.rewinding, g.phase, Math.floor(g.rewindSeconds * 10)].join('|');
    if (key === this.last) return;
    this.last = key;
    const d = s.def;
    const q = (sel: string) => this.hud!.querySelector(sel) as HTMLElement;
    q('#saved').innerHTML = `I mål <b>${s.saved}</b> / ${d.need}`;
    q('#out').textContent = `Ude ${out} · Venter ${d.total - s.spawned}`;
    q('.meter .fill').style.width = `${(s.saved / d.total) * 100}%`;
    q('.meter .out').style.width = `${((s.saved + out) / d.total) * 100}%`;
    for (let i = 0; i < SKILL_COUNT; i++) {
      const el = this.skillEls[i];
      const n = s.skills[i];
      (el.querySelector('.cnt') as HTMLElement).textContent = String(n);
      el.classList.toggle('sel', i === g.selected && n > 0);
      el.classList.toggle('empty', n <= 0);
      el.style.display = d.skills[i] > 0 ? '' : 'none';
    }
    q('#pz').innerHTML = g.paused ? ICON.play : ICON.pause;
    q('#pz').classList.toggle('on', g.paused);
    q('#pz').setAttribute('aria-label', g.paused ? 'Fortsæt' : 'Pause');
    q('#ff').classList.toggle('on', g.speed > 1);
    q('.paused-tag').classList.toggle('on', g.paused && g.phase === 'play');
    q('#rw').classList.toggle('on', g.rewinding);
    q('#rw .rt').textContent = `${g.rewindSeconds.toFixed(1)} s`;
    q('#end').classList.toggle('on', s.spawned >= d.total && g.phase === 'play');
  }

  // ---------------- keyboard ----------------

  private keys(): void {
    window.addEventListener('keydown', (e) => {
      const g = this.game;
      this.audio.unlock();
      if (e.repeat && e.key.toLowerCase() !== 'arrowleft' && e.key.toLowerCase() !== 'arrowright') return;
      const k = e.key.toLowerCase();
      if (g.phase !== 'play' && g.phase !== 'over') {
        if (k === 'enter' && this.overlay?.querySelector('#go')) (this.overlay.querySelector('#go') as HTMLElement).click();
        return;
      }
      if (/^[1-8]$/.test(k)) {
        const i = Number(k) - 1;
        if (g.def.skills[i] > 0) g.select(i);
      } else if (k === ' ') {
        e.preventDefault();
        g.togglePause();
      } else if (k === 'f') g.toggleSpeed();
      else if (k === 'r') g.rewindStart();
      else if (k === 'escape') {
        if (this.overlay) this.clear();
        else this.showMenu();
      } else if (k === 'arrowleft') g.pan(-40, 0);
      else if (k === 'arrowright') g.pan(40, 0);
      else if (k === 'arrowup') g.pan(0, -40);
      else if (k === 'arrowdown') g.pan(0, 40);
      else if (k === '+' || k === '=') g.zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1.2);
      else if (k === '-') g.zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1 / 1.2);
    });
    window.addEventListener('keyup', (e) => {
      if (e.key.toLowerCase() === 'r') this.game.rewindEnd();
    });
  }
}
