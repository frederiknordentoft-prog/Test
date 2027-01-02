// The last page as the stage tells it: who comes, what is seen of it, the sheet over Viskeren's face, and a sky under the finger. The rules are in sim/finale.ts.
import { whiteAir } from './audio/air';
import type { Surface, Voice } from './audio/api';
import type { Being, Kit } from './cast';
import { screenToWorld, type Frame } from './core/frame';
import { clamp, damp, lerp, smooth } from './core/math';
import type { Ptr } from './core/pointer';
import type { Drawing, Stroke } from './core/types';
import { Crowd } from './crowd';
import { goTo, setBefore } from './sim/finale';
import type { Body } from './sim/body';
import { ACT, profileAt, type Giant, type PageDef, type Things } from './sim/page';
import type { World } from './world';
import type { Weather } from './world/weather';

/** The middle of a picture, and how many terns it is wide. */
type Look = { x: number; y: number; view: number };
export type FinaleHost = {
  /** The face as it is being drawn, or nothing any more; and the one that has just been woken. */
  sketched(s: Stroke[] | undefined): void; faced(s: Stroke[]): void;
  /** All of the land has been seen, and the book may close. */
  over(): void;
  weather(w: Weather): void;
};
export type FinaleOptions = { restored: boolean; everybody: readonly Drawing[]; face: Stroke[] | null; sketch: Stroke[] | null; weather?: Weather; /** The book was closed up on the hand: before the face was drawn, or before anybody had seen it wake. */ before?: typeof ACT.FACE | typeof ACT.WAKE };

/** All of the land: terns across, where its middle is, seconds out to it, and until a touch closes the book: then the tune has come home. */
const LAND = { view: 95, x: 86, foot: 0.17, out: 4.2, still: 10.5 } as const;
/** Seconds before its face until the sheet unfolds. Since it began to live: until the picture draws back, until it has looked long enough at whoever holds the book, and until the colour comes, when it has met the small one. See OPENING in world/giant.ts. */
const UNFOLDS = 1.5, NEAR = 4.3, AT_YOU = 4.5, WOKEN = 5.5;
/** What one walks on there, from the shore to the crags. */
const LAND_UNDER: readonly [x: number, Surface][] = [[46, 'sand'], [104, 'grass'], [128, 'mud'], [149, 'moss'], [1e9, 'rock']];

export class Finale {
  readonly crowd: Crowd; readonly t: Things; private readonly g: Giant;
  /** The sheet over its face is open, or the picture is still on its way from there. */
  facing = false;
  /** Something has touched the glass since the last picture, however briefly. */
  tapped = false;
  /** Lines on the sheets of those who were led and left. */
  readonly sheets: Record<string, Stroke[]> = {};
  private face: Stroke[] | null; private sketch: Stroke[] | null;
  private was: number; private unfolded = false; private due = false;
  private k = 1; private readonly look: Look = { x: 0, y: 0, view: 40 };

  constructor(private kit: Kit, private page: PageDef, private world: World, private host: FinaleHost, o: FinaleOptions) {
    if (o.before) setBefore(page.things!, o.before);
    this.t = page.things!; this.g = page.giant!; this.was = this.t.act;
    this.crowd = new Crowd(kit, page, o.everybody, o.restored);
    this.face = o.face; this.sketch = o.sketch;
    if (o.restored) this.k = 0;
    if (o.before) this.crowd.heaped();
    this.due = o.before === ACT.WAKE;
    if (o.face) this.giant.setFace(o.face, kit.ink, !this.due);
  }
  private get giant() { return this.world.giant!; }
  private get heavens() { return this.world.heavens!; }
  get act() { return this.t.act; }
  get free() { return this.t.act === ACT.FREE; }
  /** Whoever is led stands still and watches. */
  get holds() { const { act } = this.t; return act === ACT.SEEN || act >= ACT.LIFT && act < ACT.FREE; }
  /** Nothing lies on the picture: neither pencil nor ribbon. */
  get silent() { const { act } = this.t; return this.waking || act !== ACT.WAIT && act !== ACT.CLIMB && act !== ACT.FACE && act !== ACT.FREE; }
  /** It has no face yet, and waits for one. */
  get blank() { return this.t.act === ACT.FACE; }
  /** Its face has just been drawn: the picture stays with it. */
  get waking() { const { awake } = this.giant; return this.due || awake >= 0 && awake < WOKEN; }

  // ---- its face ----

  get lines(): readonly Stroke[] { return this.sketch ?? this.face ?? []; }
  get oval(): Stroke[] { const { oval } = this.giant; return oval.length ? [{ tool: 'pen', ink: 'graphite', pigment: null, pts: oval.map((q, i) => ({ x: q.x, y: q.y, p: 0.6, t: 8 * i })) }] : []; }
  get sheet() { return this.giant.sheet; }
  sketched(s: Stroke[]) { this.sketch = s.length ? s : null; this.host.sketched(this.sketch ?? undefined); }
  /** What was drawn lies on its face already, under the paper that melts away over it. */
  give(s: Stroke[]) {
    this.face = s; this.sketch = null; this.due = true;
    this.giant.setFace(s, this.kit.ink, false);
    this.host.faced(s); this.host.sketched(undefined);
    if (this.blank) { goTo(this.t, ACT.WAKE); this.t.calm = true; }
  }

  // ---- hands ----

  /** What a touch there is meant for, before it shows the way; null when it is for nobody. off: how near whoever is led is, under 1 it is touched. */
  touch(f: Frame, p: Ptr, off: number): 'face' | 'sun' | 'cloud' | Being | null {
    if (this.blank) return off < 1 ? null : 'face';
    if (!this.free) return null;
    const { x, y } = screenToWorld(f, p.x, p.y);
    return off < 1 ? this.crowd.at(x, y, off) : this.giant.hit(x, y) === 'face' ? 'face' : this.crowd.at(x, y) ?? this.heavens.hit(f, p.x, p.y);
  }
  lead(f: Frame, p: Ptr) { this.heavens.lead(f, p.x, p.y); this.kit.audio.sun(clamp((p.x * f.dpr) / f.resX, 0, 1)); }
  release() { this.heavens.let(); this.keepSky(); }
  stir() { this.heavens.stir(); this.kit.audio.play('cloudTouch'); this.keepSky(); }
  /** What is on its way there, not what is seen now: the book may be closed in a moment. */
  private keepSky() { this.host.weather({ ...this.heavens.want }); }
  leave(who: Being, body: Body) { this.crowd.give(who, body); }
  choose(who: Being): Body | null {
    const body = this.crowd.take(who);
    if (body) this.kit.audio.play('chosen', { pan: this.pan(body.x), at: 1 - clamp(body.shape.height / 10, 0, 1) });
    return body;
  }

  // ---- time ----

  step(hero: Body | null) { this.t.guests = this.crowd.size; this.crowd.step(hero); }

  /** closed: no sheet lies over it. Returns what happens now that the stage must do. */
  update(f: Frame, alpha: number, hero: Body | null, closed: boolean, pressed: boolean): 'unfold' | 'colour' | null {
    const { t, giant, was } = this, { act } = t;
    let now: 'unfold' | 'colour' | null = null;
    this.was = act;
    if (act !== was) {
      if (act === ACT.COME) this.crowd.come();
      // With the book shut nobody sees them go.
      if (act === ACT.FREE && was === ACT.COLOUR) { this.host.over(); this.crowd.goHome(); }
    }
    if (act === ACT.FACE && !this.unfolded && t.actT > UNFOLDS && !this.due) { this.unfolded = true; now = 'unfold'; }
    if (this.due && closed) { this.due = false; giant.wake(); }
    if (t.act === ACT.WAKE && giant.awake > WOKEN) { goTo(t, ACT.COLOUR); this.was = ACT.COLOUR; this.crowd.spread(); now = 'colour'; }
    if (act === ACT.COLOUR && t.actT > LAND.still && (pressed || this.tapped)) goTo(t, ACT.FREE);
    this.tapped = false;
    // It looks at whoever holds the book, and then at the small one.
    if (act < ACT.WAKE || act === ACT.WAKE && giant.awake > AT_YOU || act > ACT.WAKE && !this.waking) { if (hero && act > ACT.WAIT) giant.lookAt(hero.x, hero.y - hero.shape.height / 2); } else giant.lookAt();
    giant.posing = this.facing && (!closed || this.due);
    this.f = f; { const { rain, snow, wind } = this.heavens.now; Object.assign(this.crowd, { rain, snow, wind, night: this.night }); }
    this.crowd.update(f, alpha);
    return now;
  }
  get night() { return this.heavens.night; }

  // ---- what is heard ----

  private f: Frame | null = null; private voices: readonly Voice[] = [];
  /** As it was when it was last heard. */
  private readonly heard = { act: 0, actT: 0, lifts: 0, awake: 99 };
  private pan(x: number) { return this.f ? clamp(((x - this.f.camX) * this.f.ppt) / this.f.resX, -0.8, 0.8) : 0; }
  get score() { const { t } = this; return { act: t.act, crowd: clamp(t.there / 40, 0, 1), sky: this.heavens.now }; }
  /** under 0..1: how deep in the tarn. */
  air(x: number, warmth: number, under = 0) { return { ...whiteAir(x, this.heavens.now, this.night, warmth), under, deepwater: 0.7 * under }; }
  /** Nobody steps the page now: no feet, and nobody calls. Those who have come have come. */
  hush() { this.kit.audio.crowd({ coming: 0, there: this.t.act === ACT.COME ? this.t.there : 0 }); this.kit.audio.ambience(this.air(0, 0)); }
  hear(f: Frame, x: number): void {
    const { heard: h, t, giant: { awake }, crowd } = this, { audio } = this.kit, pan = this.pan(this.g.x), same = h.act === t.act;
    const turned = (at: number) => t.act === ACT.SEEN && t.actT >= at && (!same || h.actT < at), woken = (at: number) => awake >= at && h.awake < at;
    if (turned(1.6)) audio.play('giantTurn', { pan });
    if (turned(3.3)) audio.play('giantBreath', { pan, gain: 0.8 });
    if (t.lifts !== h.lifts && t.lifts) audio.play(t.lifts > 0 ? 'palmUp' : 'palmDown', { pan: this.pan(t.palm.x) });
    if (t.act === ACT.FREE && h.lifts > 0 && t.lifts === 0) audio.play('giantHum', { pan });
    if (awake < 90) {
      if (woken(0)) audio.play('gleam');
      if (woken(0.5)) audio.play('giantBreath');
      if (woken(1.8)) audio.play('giantBlink');
      if (woken(4.05)) audio.play('giantBlink', { pan, gain: 0.6 });
      if (t.act === ACT.FREE && woken(AT_YOU + 0.3)) audio.play('giantHum');
    }
    if (this.voices.length < crowd.size && f.time % 0.5 < f.dt) this.voices = crowd.voices;
    audio.crowd({ coming: t.act === ACT.COME ? t.guests - t.there : 0, there: t.act === ACT.COME ? t.there : 0, voices: this.voices, pan: clamp((Math.min(x, this.g.stair.x0) - f.camX) / 30, -1, 1) });
    h.act = t.act; h.actT = t.actT; h.lifts = t.lifts; h.awake = awake;
  }
  /** coloured: the ground under it is no longer white paper. */
  surface(b: Body, coloured: boolean): Surface {
    const { ledges } = this.page;
    if (b.ledge === ledges.length - 1 || !this.free && b.y < -0.3 && b.x > this.g.stair.x0) return 'paper';
    return !coloured ? 'blank' : b.climbing ? 'resin' : b.ledge >= 0 ? (b.ledge === this.page.tree?.branch ? 'wood' : 'rock') : b.wet > 0.4 ? 'mud' : LAND_UNDER.find(([x]) => b.x < x)![1];
  }

  // ---- what is seen ----

  /** Where whoever is led looks, while something else counts than the finger. */
  sees(b: Body): { x: number; y: number } | null {
    const { act, actT } = this.t, { face } = this.g;
    if (act === ACT.COME) return actT % 5 < 3.4 ? { x: b.x - 14, y: b.y - 3 } : face;
    return act === ACT.SEEN || act >= ACT.LIFT && act <= ACT.WAKE || this.waking ? face : null;
  }

  /** Takes the usual picture, and makes it the one this moment asks for. cut: at once. Returns how fast it may move, or 0 for as always. */
  frame(out: Look, hero: Body | null, tall: number, cut: boolean, dt: number): number {
    const { t, g, look } = this, { act, actT } = t, f = g.face, high = f.y - f.h / 2 - 1.5, far = f.x + f.w;
    const x = hero ? hero.x : this.page.spawn.x, y = hero ? hero.y : 0;
    const up = act === ACT.FREE && y < t.palm.y + 1 && Math.abs(x - t.palm.x) < g.hand.w ? smooth(0.1, 0.8, t.lift) : 0;
    // By its feet one sees all of it.
    const by = 1 - smooth(14, 30, Math.abs(x - g.x + 4)), to = act === ACT.FREE ? Math.max(up, by) : 1;
    this.k = cut ? to : damp(this.k, to, 1.1, dt);
    if (act === ACT.FREE) {
      this.land(look, tall);
      const view = lerp(48, LAND.view, up);
      look.x = lerp((x + g.x - 4) / 2, LAND.x, up); look.y = lerp(this.above(g.x - 9, view, 0.15, tall), look.y, up); look.view = view;
    }
    else if (act === ACT.WAIT) {
      // Much white and somebody small in it. From the top of the dune one sees who sits by the path, and the nearer, the larger.
      const u = smooth(23, 36, x), x0 = x - 9, x1 = far + 4, view = lerp(54, Math.max(54, x1 - x0), u);
      look.view = view; look.x = lerp(x + 13, (x0 + x1) / 2, u); look.y = this.above(look.x, view, lerp(0.2, 0.15, u), tall);
    }
    // It is seen: the picture comes to rest where it was going, and then something else moves.
    else if (act === ACT.SEEN) { /* As it was. */ }
    // While one only hears them, room is made behind whoever is led: each is to be seen there. The more they are, the further back.
    else if (act === ACT.COME) { const u = smooth(0.1, 2, actT), many = smooth(6, 25, t.guests), x0 = x - 9, x1 = far + 4; box(look, lerp(x0, Math.min(x - 17, lerp(99, g.stair.x0 - 32, many)), u), lerp(x1, lerp(far - 1, x1, many), u), high - 2, 5, tall); }
    else if (act === ACT.CLIMB) box(look, Math.min(x - 8, g.stair.x0 - 2), far + 2, high, Math.max(y + 4, 1.2), tall);
    else if (act < ACT.COLOUR) box(look, Math.min(x, t.palm.x) - 6, far, high, y + 2.5, tall);
    else {
      box(look, Math.min(x, t.palm.x) - 6, far, high, y + 2.5, tall);
      const u = smooth(0.2, this.f?.reducedMotion ? 1.6 * LAND.out : LAND.out, actT), { x: x0, y: y0, view } = look;
      this.land(look, tall);
      look.view = view * (look.view / view) ** u;
      // The face stays where it is in the picture while all the rest comes in around it.
      const s = (look.view - view) / (LAND.view - view); look.x = lerp(x0, LAND.x, s); look.y = lerp(y0, look.y, s);
    }
    const { k } = this;
    out.x = lerp(out.x, look.x, k); out.y = lerp(out.y, look.y, k); out.view = lerp(out.view, look.view, k);
    // From rest it sets off gently.
    return act === ACT.COLOUR ? 6 : act === ACT.SEEN ? 2.5 : k > 0.5 ? act === ACT.CLIMB || act === ACT.LIFT ? lerp(0.2, 1.5, smooth(0, 0.9, actT)) : 1.5 : 0;
  }
  private land(out: Look, tall: number) { out.view = LAND.view; out.x = LAND.x; out.y = this.above(LAND.x, LAND.view, LAND.foot, tall); }
  private above(x: number, view: number, foot: number, tall: number) { return profileAt(this.page.ground, clamp(x, 0, this.page.width)) - (0.5 - foot) * view * tall; }
  /** The picture over its face, as long as it is new, does not draw back. */
  get near() { return this.due || this.giant.awake >= 0 && this.giant.awake < NEAR; }

  drawBack(f: Frame) { this.crowd.drawBack(f, this.night); }
  drawFront(f: Frame) { this.crowd.drawFront(f, this.night); }
  dispose() { this.crowd.dispose(); }
}

/** The smallest picture that holds all of this. */
function box(out: Look, x0: number, x1: number, y0: number, y1: number, tall: number) {
  out.view = Math.max(x1 - x0, (y1 - y0) / tall); out.x = (x0 + x1) / 2; out.y = (y0 + y1) / 2;
  // What is over belongs to the sky, not under the ground.
  out.y -= 0.35 * Math.max(0, out.view * tall - (y1 - y0));
}
