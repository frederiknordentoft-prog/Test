// Every sound is synthesised here. D minor pentatonic: each flame adds the next note, and the pitch never falls.
let ac, out, wet, hiss, voices = 0
export let on = true
try { on = localStorage.getItem('lyd') !== '0' } catch {}
export function setOn(v) {
  on = v
  try { localStorage.setItem('lyd', v ? 1 : 0) } catch {}
  if (ac) out.gain.setTargetAtTime(v ? .8 : 0, ac.currentTime, .03)
}

export function wake(context) {                              // first press; tests may pass an OfflineAudioContext
  if (ac) return ac.resume?.()
  ac = context || new AudioContext
  const limiter = new DynamicsCompressorNode(ac, { threshold: -12, ratio: 6, attack: .004 })
  out = new GainNode(ac, { gain: on ? .8 : 0 })
  limiter.connect(out).connect(ac.destination)
  hiss = noise(2, () => 1)
  const room = new ConvolverNode(ac, { buffer: noise(1.6, x => (1 - x) ** 3, 2) })
  wet = new GainNode(ac, { gain: .22 })
  wet.connect(room).connect(limiter)
  wet.dry = limiter
  const air = filtered('lowpass', 260), swell = new OscillatorNode(ac, { frequency: .09 }), depth = new GainNode(ac, { gain: .006 })
  air.gain.gain.value = .016
  air.src.loop = true
  swell.connect(depth).connect(air.gain.gain)
  swell.start(); air.src.start()
}

function noise(sec, shape, channels = 1) {
  const n = sec * ac.sampleRate, b = new AudioBuffer({ length: n, numberOfChannels: channels, sampleRate: ac.sampleRate })
  for (let c = 0; c < channels; c++) b.getChannelData(c).forEach((_, i, d) => d[i] = (Math.random() * 2 - 1) * shape(i / n))
  return b
}
function filtered(type, frequency, Q = .7) {
  const src = new AudioBufferSourceNode(ac, { buffer: hiss }), filter = new BiquadFilterNode(ac, { type, frequency, Q }), gain = new GainNode(ac, { gain: 0 })
  src.connect(filter).connect(gain).connect(wet.dry)
  return { src, filter, gain }
}
function puff(type, from, to, sec, peak) {
  const t = ac.currentTime, { src, filter, gain } = filtered(type, from, 1.2)
  filter.frequency.exponentialRampToValueAtTime(to, t + sec)
  gain.gain.linearRampToValueAtTime(peak, t + sec * .3)
  gain.gain.exponentialRampToValueAtTime(1e-4, t + sec)
  src.start(t, Math.random()); src.stop(t + sec)
}
function tone(f, peak, attack, decay, { type = 'sine', detune = 0, cutoff } = {}) {
  if (f > 8000 || voices > 40) return
  const t = ac.currentTime, o = new OscillatorNode(ac, { type, frequency: f, detune }), g = new GainNode(ac, { gain: 0 })
  g.gain.linearRampToValueAtTime(peak, t + attack)
  g.gain.setTargetAtTime(0, t + attack, decay / 4)
  let end = o.connect(g)
  if (cutoff) end = end.connect(new BiquadFilterNode(ac, { type: 'lowpass', frequency: cutoff }))
  end.connect(wet.dry); end.connect(wet)
  o.start(t); o.stop(t + attack + decay * 1.4)
  voices++; o.onended = () => voices--
}

const D3 = 146.83, scale = [0, 3, 5, 7, 10]
export const pitch = n => {                                  // flame 1-6 climb D4 to D5, flame 294 reaches D7
  const step = n <= 6 ? n - 1 : 5 + Math.round(10 * Math.log(n / 6) / Math.log(49))
  return 2 * D3 * 2 ** (Math.floor(step / 5) + scale[step % 5] / 12)
}
const chord = (notes, attack, decay, peak) => notes.forEach((n, i) => tone(D3 * n, peak, attack, decay, { type: 'triangle', detune: i * 3 - 3, cutoff: 900 }))

const play = f => (...a) => ac && on && f(...a)
export const strike = play(() => { puff('bandpass', 900, 3600, .2, .16); setTimeout(() => puff('highpass', 3000, 5200, .1, .03), 150) })
export const rise = play(r => tone(1900 * (1 + (r % 3 - 1) * .03), .018, .003, .06))
export const melt = play(() => puff('lowpass', 500, 160, .14, .05))
export const flame = play(n => {
  const f = pitch(n)
  tone(f, .1, .012, 1.6); tone(f, .05, .012, 1.6, { detune: 4 }); tone(f * 2.76, .025, .008, .9); tone(f * 5.4, .008, .005, .4)
})
export const open = play(() => chord([1, 1.4983, 2], 1.2, 3.2, .1))
export const end = play((x) => { chord([2, 2.9966, 4], .15, 2.6, .045); if (x >= 2) tone(D3, .12, .05, 2.4) })
