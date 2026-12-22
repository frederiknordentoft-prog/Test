// Every sound is computed here once, into small buffers. A note is then one buffer played at one speed.
// One chord, D F A C, runs through the round. Only the bass moves: D, then B flat and C as the table grows, then home to F.
const { sin, exp, log, sqrt, min, max, round, random, PI } = Math
let ac, out, mix, duck, tint, swell, bass, table = 0, last = 0, rung = 0, wave = 0, floor = 0
export let on = true
try { on = localStorage.getItem('lyd') !== '0' } catch {}

// ---------------------------------------------------------------- instruments: each returns its sample at second t
function bake(sec, instrument, sampleRate = 22050, numberOfChannels = 1) {
  const buffer = new AudioBuffer({ length: sec * sampleRate, sampleRate, numberOfChannels })
  for (let c = 0; c < numberOfChannels; c++) {
    const at = instrument(air())
    buffer.getChannelData(c).forEach((_, i, data) => data[i] = at(i / sampleRate) * min(1, (sec - i / sampleRate) * 50))
  }
  return buffer
}
const air = (a = 0, b = 0) => cutoff => {                    // noise through a soft, movable lowpass; equally loud at any cutoff
  const k = min(1, cutoff / 3500)
  return (b += k * ((a += k * (random() * 2 - 1 - a)) - b)) / sqrt(k)
}
const breath = (sec, low, high, rising) => bake(sec, noise => t => { const u = (rising ? t : sec - t) / sec; return noise(low + high * u * u) * u * u * min(1, t * 40) })
const struck = (sec, hz, felt, ...modes) => bake(sec, noise => t => min(1, t * 200) *
  modes.reduce((sum, [ratio, gain, decay]) => sum + gain * exp(-t / decay) * sin(2 * PI * hz * ratio * t), felt * exp(-t * 130) * noise(1800)))
const glass = struck(2.6, 587.33, .5, [1, .55, .5], [1.0025, .4, .75], [2, .13, .22], [3.01, .05, .1], [4.06, .05, .05])
const ceramic = struck(.3, 880, 1.5, [1, .5, .045], [2.42, .25, .022], [.5, .3, .03], [4.1, .1, .008])
const drum = struck(2, 87.31, .3, [1, .7, .4], [2, .5, .35], [3, .25, .25], [4, .1, .15])
const melting = breath(.22, 250, 900), inhale = breath(.22, 300, 2600, true), exhale = breath(2, 250, 1500)
const match = bake(3.05, (scratch, flare = air(), flame = air(), flutter = air(), grain = .8, spark = 0) => t => {
  const lit = max(0, t - .1)                                 // a scratch, the flare, a few sparks, then the flame that glides over the table
  grain = random() < .012 ? random() : grain * .98
  spark = random() < .001 * exp(-t * 1.6) ? random() * .6 - .3 : spark * .65
  return spark + 1.4 * scratch(3500) * grain * exp(-(((t - .04) / .045) ** 2))
    + 1.5 * flare(500 + 3200 * exp(-lit * 7)) * (1 - exp(-lit * 60)) * exp(-lit * 5)
    + .3 * flame(480) * max(0, 1 + 1.6 * flutter(9)) * (1 - exp(-lit * 6)) * max(0, sin(PI * (t / 3) ** .7))
})
const glide = Float32Array.from({ length: 32 }, (_, i) => .5 * sin(2 * PI * (i / 31) ** 2 * (3 - 2 * i / 31)))   // left and right, as the flame flies

// ---------------------------------------------------------------- the room
export function wake(context) {                              // on every press: start, or restart after a call or a locked screen
  if (!on) return
  if (!ac) {
    ac = context || new AudioContext                         // tests pass an OfflineAudioContext
    const node = (Type, options, to) => { const n = new Type(ac, options); n.connect(to); n.start?.(); return n }
    const echo = bake(2.2, noise => t => noise(300 + 2200 * exp(-t * 3)) * exp(-t * 3.4), ac.sampleRate, 2), quiet = bake(2, noise => t => noise(1200) * sin(PI * t / 2))
    out = node(GainNode, {}, ac.destination)
    const limiter = node(DynamicsCompressorNode, { threshold: -10, knee: 6, ratio: 10, attack: .003, release: .2 }, out)
    duck = node(GainNode, {}, limiter); mix = node(GainNode, {}, duck)
    mix.connect(node(ConvolverNode, { buffer: echo }, node(GainNode, { gain: .35 }, duck)))
    node(AudioBufferSourceNode, { buffer: quiet, playbackRate: .2, loop: true }, node(GainNode, { gain: .003 }, limiter))
    swell = node(GainNode, { gain: 0 }, mix); tint = node(BiquadFilterNode, { frequency: 300, Q: .3 }, swell)
    for (const pan of [-.6, .6]) for (const frequency of [220, 261.63, 349.23])
      node(OscillatorNode, { type: 'sawtooth', frequency, detune: pan * 7 }, node(StereoPannerNode, { pan }, tint))
    bass = node(OscillatorNode, { type: 'sawtooth' }, node(GainNode, { gain: 1.6 }, tint)).frequency
  }
  if (!context) ac.resume().catch(() => {})
}
export function setOn(v) {
  on = v; wake()
  try { localStorage.setItem('lyd', v ? 1 : 0) } catch {}
  if (ac) { pad(0, .1); out.gain.setTargetAtTime(v ? 1 : 0, ac.currentTime, .03); if (v) bell(5, .12) }
}
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : wake() })

// ---------------------------------------------------------------- playing
function hit(buffer, gain, rate = 1, delay = 0, pan = 0) {
  const ear = new StereoPannerNode(ac, { pan }), source = new AudioBufferSourceNode(ac, { buffer, playbackRate: rate })
  source.connect(new GainNode(ac, { gain })).connect(ear).connect(mix)
  source.start(ac.currentTime + delay)
  return ear.pan
}
const note = i => 2 ** ((i >> 2) - 1 + [0, 3, 7, 10][i & 3] / 12)   // rungs of the chord, D4 F4 A4 C5 and up; 1 is D5
const bell = (i, gain, delay) => hit(glass, gain * (.85 + .3 * random()) * note(i) ** -.35, note(i), delay, .5 * sin(i * 2.4))
function pad(level, sec, root, t = ac.currentTime) {         // the low swell under a win: louder is also brighter
  swell.gain.setTargetAtTime(level * .1, t, sec); tint.frequency.setTargetAtTime(280 + 800 * level, t, sec)
  if (root) bass.setTargetAtTime(root, t, .015)
}
const play = f => (...a) => { if (on && ac && ac.state !== 'interrupted') f(ac.currentTime, ...a) }

export const strike = play((now, side) => { table = 0; floor = 4; rung = -1; pad(0, .1, 146.83); hit(match, .22, .95 + .1 * random()).setValueCurveAtTime(glide.map(v => v * side), now + .35, 2.65) })
export const rise = play((now, r) => { for (let j = 0; j < 3; j++) hit(ceramic, (.17 - r * .01) * (.6 + .4 * random()), note(2 + (r >> 1) + round(random())) * .667, j * .03 + random() * .02, random() - .5) })
export const melt = play(now => {                            // every wave starts a little higher, and never below the sixth flame
  hit(melting, .12 * min(1, .2 + (now - wave) * 1.5), .9 + .2 * random(), 0, random() - .5); wave = now
  floor = min(7, floor + [1, .6, .25][table]); rung = max(4, round(floor) - 1)
  if (table > 1) bass.setTargetAtTime([130.81, 116.54, 98, 130.81][floor - 4 | 0], now, .015)
})
export const flame = play((now, n) => {                      // sixteen notes a second at most, however fast the waves
  const t = max(now, last + .06), fresh = now - last > .1
  if (t > now + .1) return
  last = t; rung = rung > max(6, floor + 2) ? max(5, rung - 2 - round(random())) : rung + 1
  bell(rung, .11 + .05 * fresh, t - now); pad(min(1, n / 250) ** .6, .3)
})
export const still = play(() => pad(0, .3))
export const hush = play(now => {                            // breath in, silence
  pad(0, .06); hit(inhale, .3); duck.gain.setTargetAtTime(0, now + .2, .012); duck.gain.setTargetAtTime(1, now + 1, .05)
})
export const open = play(now => {                            // breath out
  table = table % 2 + 1; floor = table + 2; const root = [146.83, 116.54, 130.81][table]
  duck.gain.cancelScheduledValues(now); duck.gain.setTargetAtTime(1, now, .004)
  hit(drum, .1 + .1 * table, root / 174.61); hit(exhale, .1 + .1 * table); pad(.2 + .2 * table, .35, root)
  for (let j = 0; j < 4; j++) bell(j + table, .1, .1 + j * .09)
})
export const end = play((now, x) => {                        // home, as large as the win
  const s = min(1, log(x) / log(58.8))
  pad(.2 + .7 * s, .06 + .2 * s, s < .2 ? 174.61 : 87.31); pad(0, .4 + .8 * s, 0, now + .5 + 2 * s)
  ;[1, 2, 3, 5, 6, 7, 9].slice(0, 4 + 4 * s).forEach((i, j) => bell(i, .1 + .12 * s, j * (.025 + .06 * s)))
  if (x >= 2) hit(drum, .05 + .25 * s)
  if (x >= 10) hit(exhale, .15)
})
