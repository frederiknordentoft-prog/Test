import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { round, secure, seeded, TABLES, STAKE, row, column } from './rules.js'
import * as sound from './sound.js'

const $ = id => document.getElementById(id), { PI, sin, cos, exp, min, max, hypot } = Math
const clamp = x => min(1, max(0, x)), ease = x => (x = clamp(x)) * x * (3 - 2 * x), lerp = T.MathUtils.lerp
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const PRICES = [1, 2, 4, 10, 20], EXAMPLE = 21506, query = new URLSearchParams(location.search)
const rnd = query.has('seed') ? seeded(+query.get('seed')) : secure   // ?seed=39 repeats a known round, for testing
const xOf = i => column(i) - 1.5, zOf = i => -row(i)

// ---------------------------------------------------------------- candles: lathe profiles, one recipe
function lathe(profile, segments, { lobes = 0, depth = 0, twist = 0, turn = PI, flat } = {}) {
  let g = new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), segments)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = hypot(x, z) * (1 + depth * cos(a * lobes)), b = a + turn + twist * y
    p.setXYZ(i, r * cos(b), y, r * sin(b))
  }
  if (flat) { g = g.toNonIndexed(); g.setIndex([...Array(g.attributes.position.count).keys()]) }
  g.computeVertexNormals()
  return g
}
const arc = (y, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(from, to, i / n) * PI / 2; return [cos(a) * r, y + sin(a) * r] })
const dish = (r, segments, shape) => lathe([[0, 0], [r * .86, 0], [r, .09], [r * .93, .1], [r * .8, .05], [0, .05]], segments, shape)
const candle = (color, height, body, plate) => {
  const wick = new T.CylinderGeometry(.014, .02, .1, 5).translate(0, height + .03, 0)
  const dip = (g, color, isWax) => {                          // uv carries relative height and wax (1) or glazed dish (0)
    const { position: p, uv } = g.attributes, c = new T.Color(color).toArray()
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / height, isWax)
    return g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3).map((_, i) => c[i % 3]), 3))
  }
  return Object.assign(mergeGeometries([dip(body, color, 1), dip(plate, color, 0), dip(wick, '#17100c', 1)]), { height })
}
const candles = q => [                                       // q scales detail; the wide table uses half
  candle('#BBA981', .94, lathe([[.22, .05], ...Array.from({ length: 13 }, (_, i) => [.235 - .02 * i / 12, .08 + .07 * i]), [.19, .95], [.17, .955], [.05, .93], [0, .93]], 60 * q, { lobes: 5, depth: .13, twist: 2.74 }), dish(.6, 4, { turn: PI / 4, flat: true })),
  candle('#8E1B1B', .92, lathe([...arc(.24, .31, -.7, .42, 6), ...arc(.52, .25, -.42, .42, 5), ...arc(.755, .19, -.42, .75, 5), [.04, .92], [0, .91]], 36 * q), dish(.46, 48 * q)),
  candle('#1B3270', .57, lathe([[.29, .05], [.32, .09], [.32, .52], [.29, .58], [.13, .57], [0, .55]], 96 * q, { lobes: 12, depth: .06 }), dish(.46, 96 * q, { lobes: 12, depth: .04 })),
  candle('#D08C14', .77, lathe([[.37, .05], [.37, .24], [.34, .27], [.26, .27], [.26, .48], [.23, .51], [.16, .51], [.16, .74], [.13, .77], [0, .76]], 6, { flat: true }), dish(.49, 6, { flat: true }))]
const fine = candles(1), coarse = candles(.5), HEIGHT = fine.map(g => g.height)

// ---------------------------------------------------------------- scene
const canvas = $('table'), context = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' })
const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, outputBufferType: T.HalfFloatType })
renderer.toneMapping = T.ACESFilmicToneMapping
const scene = new T.Scene(), mirror = new T.Group, camera = new T.PerspectiveCamera(30, 1, .1, 400)
mirror.scale.y = -1                                          // the black lacquer shows everything once more, upside down
scene.add(mirror)

const room = new T.Scene()                                   // a dark room with six window panes, only ever seen as reflection
room.background = new T.Color('#10141d')
for (const [color, power, x, y, z, w, h] of [...[-1, 0, 1].flatMap(i => [0, 1].map(j => ['#8FB2E6', 7, i * 2.6, 3.2 + j * 2.8, -8, 2.2, 2.4])),
  ['#C9D6EE', 2.2, 0, 9, 3, 9, 5], ['#FFB070', .6, -8, 2, 4, 3, 5]]) {
  const pane = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }))
  pane.position.set(x, y, z); pane.lookAt(0, 0, 0); room.add(pane)
}
const reflect = () => scene.environment = new T.PMREMGenerator(renderer).fromScene(room, .03).texture
reflect(); canvas.addEventListener('webglcontextrestored', reflect)
scene.environmentIntensity = .85
const sun = new T.DirectionalLight('#A9C4F2'), fill = new T.DirectionalLight('#DCE6FA', 1.1)
fill.position.set(3, 10, 6); scene.add(sun, sun.target, fill)
renderer.shadowMap.enabled = sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.normalBias = .03; sun.shadow.intensity = .8

// All flames together write one small light map, a texel per square. Six or 294 flames cost the same.
const MAP = 48, sums = new Float32Array(MAP * MAP), texels = new Uint16Array(MAP * MAP)
const uniforms = { lightMap: { value: new T.DataTexture(texels, MAP, MAP, T.RedFormat, T.HalfFloatType) }, crowd: { value: 0 }, time: { value: 0 }, table: { value: new T.Vector4 } }
uniforms.lightMap.value.magFilter = uniforms.lightMap.value.minFilter = T.LinearFilter
const LIGHT = `uniform sampler2D lightMap; uniform float crowd, time; uniform vec4 table;
  float lightAt(vec2 p) { return texture2D(lightMap, (p + vec2(24., 34.)) / 48.).r; }`
function shine(x, z, power) {
  const u = x + 23.5, v = z + 33.5
  for (let b = max(0, Math.ceil(v - 3)); b <= min(MAP - 1, v + 3); b++) for (let a = max(0, Math.ceil(u - 3)); a <= min(MAP - 1, u + 3); a++)
    sums[b * MAP + a] += power * exp(-((a - u) ** 2 + (b - v) ** 2) / 1.8)
}

const wax = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, clearcoat: .25, clearcoatRoughness: .35 })
wax.onBeforeCompile = s => {
  Object.assign(s.uniforms, uniforms)
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    attribute vec3 state; varying vec3 vState, vAt, vUp; varying float vHeight, vMirror, vWax;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    vState = state; vHeight = uv.x; vWax = uv.y; vMirror = step(modelMatrix[1][1], 0.);
    vAt = (instanceMatrix * vec4(position, 1.)).xyz; vUp = mat3(instanceMatrix) * objectNormal;`)
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    ${LIGHT} varying vec3 vState, vAt, vUp; varying float vHeight, vMirror, vWax;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    if (vAt.y < 0.) discard;
    diffuseColor.rgb *= vState.z * mix(1., exp(-vAt.y * 1.1), vMirror) * mix(.72, 1., vWax);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.24, .55, vWax);')
    .replace('#include <emissivemap_fragment>', `
    float here = lightAt(vAt.xz), east = lightAt(vAt.xz + vec2(.45, 0.)) - lightAt(vAt.xz - vec2(.45, 0.)), south = lightAt(vAt.xz + vec2(0., .45)) - lightAt(vAt.xz - vec2(0., .45));
    float facing = .32 + .9 * max(0., dot(normalize(vUp), normalize(vec3(east, .38, south))));
    float melt = pow(clamp(vHeight, 0., 1.), 2.2) * vWax;
    vec3 deep = diffuseColor.rgb * diffuseColor.rgb, dye = diffuseColor.rgb / (max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) + .15);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .56, .22) * here * facing * (.2 + .8 * vHeight) * (.6 - .42 * crowd)
      + (dye * vec3(1., .5, .16) + vec3(.01, .10, .6) * max(0., dye.b - dye.r)) * (vState.x * melt * (1.1 - .3 * crowd) + vState.y * (.12 + .5 * melt)) * vWax
      + vWax * deep * pow(.5 + .5 * dot(normalize(vUp), vec3(-.4, .72, -.56)), 1.5) * vec3(.30, .34, .42);`)
}
const MAX = 420, meshes = fine.map(g => {
  const mesh = new T.InstancedMesh(g, wax, MAX), twin = new T.InstancedMesh(g, wax, MAX)
  twin.instanceMatrix = mesh.instanceMatrix
  mesh.state = twin.state = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3)
  mesh.frustumCulled = twin.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh); mirror.add(twin)
  return [mesh, twin]
})
for (const set of [fine, coarse]) set.forEach((g, k) => g.setAttribute('state', meshes[k][0].state))

const flames = new T.InstancedBufferGeometry
{ const quad = new T.PlaneGeometry(2, 2); flames.index = quad.index; flames.setAttribute('position', quad.attributes.position) }
const flameAt = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), flameLook = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3)
flames.setAttribute('at', flameAt); flames.setAttribute('look', flameLook)
const fire = new T.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  vertexShader: `attribute vec4 at; attribute vec3 look; varying vec2 uvx; varying float phase, lean, glow; uniform float time;
    void main() {
      uvx = position.xy; phase = at.w; lean = look.y; glow = look.z;
      vec4 p = modelViewMatrix * vec4(at.xyz, 1.);
      p.xy += vec2(position.x * .2, position.y * .3 + .24) * look.x;
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `${LIGHT} varying vec2 uvx; varying float phase, lean, glow;
    void main() {
      float y = uvx.y * .5 + .5, t = time * 4. + phase;
      float x = uvx.x + (.10 * sin(t - y * 3.) + .06 * sin(t * 2.7 - y * 5.) + lean) * y * y;
      float w = 1.95 * pow(y, .62) * pow(max(1. - y * (1.03 + .05 * sin(t * 1.9)), 0.), 1.15);
      float body = smoothstep(1., .25, abs(x) / max(w, .001)) * smoothstep(0., .16, y) * step(.02, w);
      float core = smoothstep(1., .2, length(vec2(x / .42, (y - .36) / .3)));
      vec3 c = vec3(1.5, .42, .05) * body * smoothstep(.06, .26, y) + vec3(1.5, 1.05, .42) * core * body + vec3(0., .07, .30) * smoothstep(.24, .06, y) * body;
      gl_FragColor = vec4(c * glow * (1. - .22 * crowd), 1.);
    }` })
for (const parent of [scene, mirror]) {
  const mesh = new T.Mesh(flames, fire)
  mesh.frustumCulled = false; mesh.renderOrder = parent === scene ? 3 : 0
  parent.add(mesh)
}

const flat = fragment => new T.ShaderMaterial({ uniforms, transparent: true, side: T.DoubleSide,
  vertexShader: `varying vec3 p; varying vec2 vUv; void main() { vUv = uv; p = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  fragmentShader: `${LIGHT} varying vec3 p; varying vec2 vUv; ${fragment}` })
const windows = new T.Mesh(new T.PlaneGeometry(1, 1), flat(`void main() {
  vec2 q = vec2((vUv.x - .5) * 14., vUv.y * 5.), f = abs(fract(q) - .5);
  float pane = smoothstep(.485, .40, f.x) * smoothstep(.485, .42, f.y);
  vec3 sky = mix(vec3(.50, .27, .17), vec3(.10, .19, .42), smoothstep(0., .9, q.y)) * 1.1 * exp(-.3 * q.y) * smoothstep(4.9, 1.5, q.y);
  gl_FragColor = vec4(sky * pane * smoothstep(7., 3., abs(q.x)), 1.); }`))
mirror.add(windows)
const lacquer = new T.Mesh(new T.PlaneGeometry(400, 400), flat(`void main() {
  float light = lightAt(p.xz);
  vec3 look = normalize(cameraPosition - p);
  vec4 c = vec4(vec3(.004, .006, .012) + vec3(1., .40, .11) * light * light * (.13 - .085 * crowd), .78 - .5 * pow(1. - look.y, 3.));
  vec2 half_ = vec2(table.x, (table.z - table.y) * .5), q = abs(p.xz - vec2(0., -(table.y + table.z) * .5)) - half_ + .25;  // brass inlay round the table in play
  float d = abs(length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .25), px = fwidth(d);
  float inlay = smoothstep(.022 + px, .022 - px * .2, d) * min(1., .05 / px);
  c = mix(c, vec4(vec3(.80, .43, .12) * (.10 + light * .5 + table.w), 1.), inlay);
  gl_FragColor = c; }`))
lacquer.rotation.x = -PI / 2; lacquer.renderOrder = 1
scene.add(lacquer)

const bloom = new UnrealBloomPass(new T.Vector2(1, 1), .22, .45, 1)
renderer.setEffects([bloom])

// ---------------------------------------------------------------- camera: one shot per table and one for the finale, sprung together
let cap = 2, shots, shot = 0, stiffness = 7, turn
const view = [0, 0, 0, 0, 0, 0], speeds = [0, 0, 0, 0, 0, 0]    // distance, pitch, centre, screen shift, half width, back edge
function place([distance, pitch, centre, shift], sway = 0) {
  camera.position.set(sin(sway) * cos(pitch) * distance, sin(pitch) * distance, centre + cos(sway) * cos(pitch) * distance)
  camera.lookAt(0, .2, centre)
  camera.setViewOffset(innerWidth, innerHeight, 0, shift * innerHeight, innerWidth, innerHeight)
  camera.updateMatrixWorld()
}
function resize() {
  document.body.style.zoom = min(1, innerWidth / 300, innerHeight / 310)   // a page zoomed far in keeps every button
  camera.aspect = innerWidth / innerHeight
  const { top, bottom, width } = $('space').getBoundingClientRect()
  shots = TABLES.map(([columns, rows], n) => {
    const pitch = [58, 45, 50][n] * PI / 180, centre = -(rows - 1) / 2, w = columns / 2 + .1
    for (let distance = 8; ; distance += .1) {
      place([distance, pitch, centre, 0])
      const corners = [[-w, 0, .75], [w, 0, .75], [-w, 1.2, .5 - rows], [w, 1.2, .5 - rows]].map(p => new T.Vector3(...p).project(camera))
      const ys = corners.map(c => (1 - c.y) / 2 * innerHeight), high = min(...ys), low = max(...ys)
      if (max(...corners.map(c => Math.abs(c.x))) < width / innerWidth * (n === 2 ? 1 : .98) && low - high < bottom - top - 20 || distance > 200)
        return [distance, pitch, centre, ((high + low) / 2 - (top + bottom) / 2) / innerHeight, columns / 2 + .16, rows - .34]
    }
  })
  const wide = innerWidth >= innerHeight * 1.25, [far, , , , side, back] = shots[2]
  shots.push([far * (wide ? .94 : .62), .47, -7, wide ? .075 : .045, side, back])   // the finale: down among the flames
  turn = wide ? -1.5 : 1.5                                   // away from the amount
  shots[shot].forEach((v, i) => { view[i] = v; speeds[i] = 0 })
  sharpen()
  if ($('sheet').open) tick(now)                             // the round waits, but the table must still be there
}
function sharpen() {
  const ratio = min(devicePixelRatio, cap)
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false)
  bloom.setSize(innerWidth * ratio / 2, innerHeight * ratio / 2)
}

// ---------------------------------------------------------------- a round is a schedule; every frame is a function of its clock
// A life is one candle on one square: when it rises, warms, catches, melts and is gone (ms since the press).
let lives = [], events = [], clock = 0, speed = 1, now = 0, busy = true, ending = 0, target = null, lit = 0, side = 1
const NEVER = Infinity, life = (i, k, born, pace) => ({ i, k, born, pace, warm: NEVER, lit: NEVER, pulse: NEVER, out: NEVER, melt: NEVER, gone: NEVER })
const at = (time, run) => events.push({ time, run })
const RISE = 240                                             // ms between rows; the button's flame leads them up

function schedule(waves) {
  for (const l of lives) {                                   // a breath crosses the old table, front to back
    const r = row(l.i)
    Object.assign(l, { born: l.born > clock ? NEVER : -1e6, warm: NEVER, pulse: NEVER, lit: l.lit <= clock ? -1e6 : NEVER, out: 30 + r * 20, melt: 20 + r * 20, gone: 300 + r * 20, sink: true })
  }
  clock = 0; target = null
  const board = new Map
  let time = 3250, n = 0, beat = 0
  for (let r = 0; r < 7; r++) at(420 + r * RISE, () => sound.rise(r))
  waves.forEach((wave, k) => {
    const length = k ? max(140, 560 * .93 ** beat++) : 0, start = time
    for (const [j, [i, kind]] of wave.drawn.entries()) {     // melting ripples out from the new flames
      const late = length * .15 * j / wave.drawn.length, born = k ? start + length * .27 + late : 350 + RISE * row(i)
      const old = board.get(i), fresh = life(i, kind, born, k ? 215 / (length * .36) : .75)
      if (old) { old.melt = start + late; old.gone = born + length * .12 }
      board.set(i, fresh); lives.push(fresh)
    }
    if (k) at(start, sound.melt)
    if (!wave.lit.length) return
    if (k === 1 && !wave.table && !taught && !example) at(start, () => say('En flamme tænder naboer af samme slags.'))
    const x = wave.lit.reduce((a, i) => a + xOf(i), 0) / wave.lit.length, z = wave.lit.reduce((a, i) => a + zOf(i), 0) / wave.lit.length
    const from = i => hypot(xOf(i) - x, zOf(i) - z), order = [...wave.lit].sort((a, b) => from(a) - from(b)), first = board.get(order[0])
    if (!k) target = first
    const catching = k ? start + length * .8 : start, step = k ? min(50, 220 / order.length) : 80
    order.forEach((i, j) => {
      const l = board.get(i), number = ++n
      l.lit = catching + j * step
      if (!k) l.warm = 3000
      at(l.lit, () => { flame(number); sound.flame(number) })
    })
    at(catching, () => navigator.vibrate?.(8))
    time = max(start + length, catching + step * order.length + (k ? 0 : 220))
    if (wave.chain) {                                        // the light has crossed: pulse, silence, a bigger table
      const crossing = wave.chain.map(i => board.get(i))
      at(time + 100, () => { sound.hush(); for (const l of crossing) l.pulse = clock + 90 + row(l.i) * 280 / TABLES[wave.table][1] })
      at(time + 550, () => grow(wave.table + 1))
      time += 850; beat = 0
    }
  })
  return n ? time + 300 : 3300
}

function tick(ms) {
  const dt = min(.05, (ms - now) / 1000 || 0)
  now = ms; clock += dt * 1000 * speed
  while (events.length && events[0].time <= clock) events.shift().run()
  watch(dt)

  for (let i = 0; i < 6; i++) {
    const steps = 4, h = dt * min(speed, 3) / steps
    for (let s = 0; s < steps; s++) {
      speeds[i] += (stiffness ** 2 * (shots[shot][i] - view[i]) - 2 * stiffness * speeds[i]) * h
      view[i] += speeds[i] * h
    }
    if (calm) view[i] = shots[shot][i]
  }
  place(view, max(0, .77 - view[1]) * turn + (calm ? 0 : .009 * sin(ms / 1900)))   // the lower, the further round to the side
  uniforms.time.value = ms / 1000
  uniforms.table.value.set(view[4], -.62, view[5], calm ? 0 : clamp(speeds[5] * .1))   // the brass glows while the table grows
  const zoom = view[0] / 20, reach = view[5] * .6 + 2, c = sun.shadow.camera
  sun.target.position.set(0, 0, view[2]); sun.position.set(-5, 9, -7).multiplyScalar(zoom * 1.5).add(sun.target.position)
  Object.assign(c, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 40 * zoom }).updateProjectionMatrix()
  windows.scale.set(14 * 3.1 * zoom, 5 * 3.9 * zoom, 1); windows.position.set(0, 11.3 * zoom, -view[5] - 6 * zoom)

  // candles
  sums.fill(0)
  const count = [0, 0, 0, 0], m = new T.Matrix4, q = new T.Quaternion, up = new T.Vector3(0, 1, 0), pos = new T.Vector3, scale = new T.Vector3
  let burning = 0
  const burn = (x, y, z, size, phase, lean = 0, glow = 1) => {
    if (size < .01 || burning >= MAX) return
    flameAt.setXYZW(burning, x, y, z, phase); flameLook.setXYZ(burning++, size, lean, glow)
    shine(x, z, min(1.3, size) * glow * (1 + .07 * sin(ms / 90 + phase * 9) + .05 * sin(ms / 37 + phase * 5)))
  }
  lives = lives.filter(l => clock < l.gone)
  for (const l of lives) {
    if (clock < l.born) continue
    const { i, k } = l, a = sin(i * 12.99) * 43758.5 % 1, b = sin(i * 78.23) * 4375.5 % 1
    const s = (clock - l.born) / 1000 * l.pace, risen = calm ? 1 : 1 - exp(-8.5 * s) * (cos(9.9 * s) + .86 * sin(9.9 * s))
    const melted = clock > l.melt ? (clock - l.melt) / (l.gone - l.melt) : 0, slump = l.sink ? 0 : ease(melted)
    const y = (risen - 1) * 1.15 - (l.sink ? 1.15 * melted ** 2 : .16 * melted ** 4), tall = 1 - .86 * slump, wide = 1 + .16 * slump, n = count[k]++
    pos.set(xOf(i) + a * .03, y, zOf(i) + b * .03)
    q.setFromAxisAngle(up, b * .08 + (calm ? 0 : (1 - clamp(risen)) * 1.4))
    meshes[k][0].instanceMatrix.array.set(m.compose(pos, q, scale.set(wide, tall, wide)).elements, n * 16)
    const age = clock - l.lit, dying = clamp((clock - l.out) / 250)
    const size = age < 0 ? 0 : (l === target ? 1 : min(1, age / 70)) * (1 + .55 * exp(-(((age - 90) / 80) ** 2))) * (1 - dying ** 2) * (1 + .7 * exp(-(((clock - l.pulse) / 90) ** 2))) * (.85 + .4 * Math.abs(a)) * (1 + .4 * uniforms.crowd.value)
    const warm = age < 0 ? ease((clock - l.warm) / 200) : exp(-age / 200) * (l.warm < NEVER)
    meshes[k][0].state.setXYZ(n, min(1.25, size), warm, (calm ? ease(s * 2) : 1) * (1 - .3 * slump))
    burn(pos.x, HEIGHT[k] * tall + y + .02, pos.z, size, i * 7.13 % 6.28, dying * .9)
  }
  meshes.forEach((pair, k) => {
    for (const mesh of pair) { mesh.count = count[k]; mesh.geometry = (view[4] > 4.6 ? coarse : fine)[k] }
    pair[0].instanceMatrix.needsUpdate = pair[0].state.needsUpdate = true
  })

  // the button's own flame: it lives on the table in front of you, and lights the board
  const button = $('play').getBoundingClientRect()
  const ray = new T.Vector3((button.x + button.width / 2) / innerWidth * 2 - 1, 1 - (button.y + button.height * .56) / innerHeight * 2, .5).unproject(camera).sub(camera.position)
  const home = ray.multiplyScalar((.12 * zoom - camera.position.y) / ray.y).add(camera.position), u = ease((clock - 300) / 2700), rest = zoom * 11 * button.height / innerHeight
  const path = new T.Vector3(1.7 * side * sin(u * PI * 2), 1.5, 1 - 6 * sin(u * PI * .75))
  if (!busy || clock > 3250) burn(home.x, home.y, home.z, rest * (target ? ease((clock - ending) / 600) : 1), 1)
  else {
    const p = home.clone().lerp(path, ease(clock / 800)), strike = clock / 70, size = lerp(rest, 1.3, ease(clock / 900) - !target * ease((clock - 3000) / 250)) * (1 + 1.4 * strike * exp(-strike))
    if (clock > 3000) target ? p.lerp(new T.Vector3(xOf(target.i), HEIGHT[target.k], zOf(target.i)), ease((clock - 3000) / 250)) : p.lerp(home, ease((clock - 3000) / 250))
    burn(p.x, p.y, p.z, size, 1, .5 * side * cos(u * PI * 2) * sin(u * PI))
  }
  flames.instanceCount = burning
  flameAt.needsUpdate = flameLook.needsUpdate = true
  for (let i = 0; i < sums.length; i++) texels[i] = T.DataUtils.toHalfFloat(1.6 * (1 - exp(-.7 * sums[i])))
  uniforms.lightMap.value.needsUpdate = true

  const crowd = uniforms.crowd.value = lerp(uniforms.crowd.value, min(1, lit / 150), 1 - exp(-dt * 3))
  warmth = lerp(warmth, min(1, lit && .35 + lit / 90), 1 - exp(-dt * 4))
  document.documentElement.style.setProperty('--warm', warmth.toFixed(3))
  kick *= exp(-dt * 9)
  $('amount').style.scale = 1 + .3 * warmth + (calm ? 0 : .08 * kick)
  renderer.toneMappingExposure = 1.1 - .12 * crowd
  sun.intensity = 2.2 - 2 * warmth; scene.environmentIntensity = .85 - .55 * warmth
  bloom.strength = .22 + .06 * crowd
  sun.shadow.autoUpdate = warmth < .95                       // the sun is nearly out, so its shadows can rest
  renderer.render(scene, camera)
}
let warmth = 0, kick = 0, slow = 0, pace = 0, before = 0, trial = 0
function watch(dt) {                                         // too slow for this screen: draw fewer pixels once, and keep it only if it helped
  slow = dt > .021 ? slow + 1 : max(0, slow - 2); pace = lerp(pace, dt, .1)
  if (slow > 45 && !before) { before = pace; trial = 60; cap = 1.25; sharpen() }
  if (trial && !--trial && pace > before * .85) { cap = 2; sharpen() }
}

// ---------------------------------------------------------------- play
let balance = 1000, price = 2, example = false, taught = false
const RULE = 'Når seks ens rører hinanden, tænder de.'
const kr = n => n.toLocaleString('da-DK') + ' kr.', stake = () => price * STAKE, poor = () => balance < stake()
const say = text => $('line').textContent = text

function flame(n) {                                          // one flame: one step on the amount, one on the balance, one note
  lit = n
  kick = n === STAKE + 1 ? 2 : min(1, kick + .5)             // the sixth flame passes the stake, in every win
  $('win').classList.toggle('won', n > STAKE)
  $('amount').textContent = example ? n + ' lys' : kr(n * price)
  $('sum').textContent = n <= STAKE ? `${n} af ${STAKE} lys` : example ? 'Eksempel' : `${kr((n - STAKE) * price)} over indsatsen`
  if (!example) $('balance').textContent = kr(balance += price)
}
function grow(table) {
  shot = table; stiffness = table === 1 ? 4.6 : 3
  say(table === 1 ? 'Bordet vokser. Nye lys er kun af tre slags.' : 'Lyshavet. Nye lys er kun af to slags.')
  sound.open()
}
function start(showcase = false) {
  if (busy) return
  if (!showcase && poor()) { balance = 1000; say(RULE); return refresh() }
  side = Math.random() < .5 ? 1 : -1                         // which way the flame flies: decoration, drawn before the result
  sound.wake(); sound.strike(side)
  example = showcase; busy = true; lit = 0; shot = 0; stiffness = 7
  if (!example) balance -= stake()
  const { flames, waves } = round(example ? seeded(EXAMPLE) : rnd), x = flames / STAKE
  ending = schedule(waves)
  at(300, () => { $('amount').textContent = $('sum').textContent = $('win').className = '' })
  at(ending, () => {
    speed = 1
    if (!flames) return say(taught ? 'Ingen gevinst' : 'Ingen gevinst. Seks ens skal røre hinanden.')
    sound.end(x)
    for (const l of lives) l.pulse = clock + 60 + (TABLES[shot][1] - row(l.i)) * 60   // the light comes home, from the back edge to you
    if (x >= 10) { shot = 3; stiffness = 1.7 }
    if (example) return say('Det var et eksempel. Ingen gevinst.')
    taught = true
    say(`5 lys blev til ${flames}. Gevinst ${kr(flames * price)}`)
  })
  at(ending + (x >= 10 ? 1800 : x && 600), () => { busy = false; refresh() })
  events.sort((a, b) => a.time - b.time)
  $('win').className = 'fade'
  say(example ? 'Eksempel. Ingen indsats, ingen gevinst.' : taught ? 'Går lyset fra ende til anden, vokser bordet.' : RULE)
  refresh()
}
const skip = () => { if (clock > 3300 && clock < ending) speed = 4 }   // hurry the flames, never the win itself
const press = () => busy ? skip() : start()
function refresh() {
  const broke = poor() && !busy
  $('balance').textContent = kr(balance); $('stake').textContent = kr(stake()); $('unit').textContent = `${STAKE} lys à ${kr(price)}`
  $('play').classList.toggle('busy', busy)
  $('play').firstElementChild.textContent = broke ? 'Forfra' : 'Tænd'
  $('play').ariaLabel = broke ? 'Start forfra med 1.000 kr.' : 'Tænd'
  if (broke) say('Saldoen rækker ikke til indsatsen.')
  $('example').disabled = busy
  document.querySelectorAll('[data-step]').forEach(b => b.ariaDisabled = busy || !PRICES[PRICES.indexOf(price) + +b.dataset.step])
}
function step(by) {
  const next = PRICES[PRICES.indexOf(price) + by]
  if (busy || !next) return
  if (lit) $('win').className = 'fade'                       // the old win was won at the old stake
  price = next; say(`Hver flamme er ${kr(price)} værd.`); refresh()
  sound.wake(); sound.rise(PRICES.indexOf(price))
}

$('play').onclick = press
$('controls').onmousedown = e => e.preventDefault()           // the mouse takes no focus, so Space still plays
canvas.onclick = skip
document.querySelectorAll('[data-step]').forEach(b => b.onclick = () => step(+b.dataset.step))
addEventListener('keydown', e => {
  if ($('sheet').open) return
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') step(e.key === 'ArrowUp' ? 1 : -1)
  if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button:not(#play)')) { e.preventDefault(); if (!e.repeat) press() }
})

$('info').onclick = () => { $('sheet').showModal(); sound.still() }
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close() }
$('example').onclick = () => { $('sheet').close(); start(true) }
$('sound').ariaPressed = sound.on
$('sound').onclick = () => { sound.setOn(!sound.on); $('sound').ariaPressed = sound.on }
$('count').onclick = () => {                                 // the same round() as the game
  const total = 1e5
  let n = 0, wins = 0, paid = 0
  $('count').disabled = true; $('tally').hidden = false
  const run = () => {
    for (const stop = performance.now() + ($('sheet').open ? 10 : 1); n < total && performance.now() < stop; n++) { const f = round(secure).flames; paid += f; wins += f > 0 }
    $('tally').textContent = `${n.toLocaleString('da-DK')} runder: ${wins.toLocaleString('da-DK')} gav gevinst · ${(paid / n / STAKE * 100).toLocaleString('da-DK', { maximumFractionDigits: 1 })} % betalt tilbage`
    if (n < total) return setTimeout(run)
    $('count').disabled = false; $('tally').role = 'status'
  }
  run()
}
$('limits').innerHTML = PRICES.map(p => `<tr><td>${kr(p * STAKE)}</td><td>${kr(p * 294)}</td></tr>`).join('')
setInterval(() => {
  const s = performance.now() / 1000 | 0, time = [s / 3600 | 0, s / 60 % 60 | 0, s % 60].map((v, i) => i ? String(v).padStart(2, 0) : v).join(':')
  document.querySelector('#clock time').textContent = time
  $('sheet-status').textContent = `${time} · ${kr(balance)}`
}, 1000)

// Before the first press the table shows the rule: a real first wave in which exactly six catch.
const [rule] = round(seeded(430)).waves
for (const [i, k] of rule.drawn) lives.push(life(i, k, 300 + 120 * row(i), .75))
rule.lit.forEach((i, j) => lives.find(l => l.i === i).lit = 1700 + 80 * j)
setTimeout(() => { sound.wake(); busy = false; refresh() }, 1500)
refresh(); resize()
addEventListener('resize', resize)
document.fonts?.ready.then(resize)
renderer.setAnimationLoop(ms => { if (!$('sheet').open) tick(ms); canvas.classList.add('ready') })   // the round waits while the rules are open
