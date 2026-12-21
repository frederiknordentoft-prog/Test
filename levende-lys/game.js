import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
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
  if (flat) g = g.toNonIndexed()
  g.computeVertexNormals()
  return flat ? g : g.toNonIndexed()
}
const arc = (y, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(from, to, i / n) * PI / 2; return [cos(a) * r, y + sin(a) * r] })
const dish = (r, segments, shape) => lathe([[0, 0], [r * .86, 0], [r, .09], [r * .93, .1], [r * .8, .05], [0, .05]], segments, shape)
const candle = (color, height, ...parts) => {
  const wick = new T.CylinderGeometry(.014, .02, .1, 5).translate(0, height + .03, 0).toNonIndexed()
  const paint = (g, c) => g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => c.toArray()[i % 3]), 3))
  return Object.assign(mergeGeometries([...parts.map(g => paint(g, new T.Color(color))), paint(wick, new T.Color('#17100c'))]), { height })
}
const candles = q => [                                       // q scales detail; the wide table uses half
  candle('#BBA981', .94, lathe([[.22, .05], ...Array.from({ length: 13 }, (_, i) => [.235 - .02 * i / 12, .08 + .07 * i]), [.19, .95], [.17, .955], [.05, .93], [0, .93]], 60 * q, { lobes: 5, depth: .13, twist: 2.74 }), dish(.6, 4, { turn: PI / 4, flat: true })),
  candle('#8E1B1B', .92, lathe([...arc(.24, .31, -.7, .42, 6), ...arc(.52, .25, -.42, .42, 5), ...arc(.755, .19, -.42, .75, 5), [.04, .92], [0, .91]], 36 * q), dish(.46, 48 * q)),
  candle('#1B3270', .57, lathe([[.29, .05], [.32, .09], [.32, .52], [.29, .58], [.13, .57], [0, .55]], 96 * q, { lobes: 12, depth: .06 }), dish(.46, 96 * q, { lobes: 12, depth: .04 })),
  candle('#D08C14', .77, lathe([[.37, .05], [.37, .24], [.34, .27], [.26, .27], [.26, .48], [.23, .51], [.16, .51], [.16, .74], [.13, .77], [0, .76]], 6, { flat: true }), dish(.49, 6, { flat: true }))]
const fine = candles(1), coarse = candles(.5), HEIGHT = fine.map(g => g.height)

// ---------------------------------------------------------------- scene
const renderer = new T.WebGLRenderer({ canvas: $('table'), powerPreference: 'high-performance' })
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
scene.environment = new T.PMREMGenerator(renderer).fromScene(room, .03).texture
scene.environmentIntensity = .85
let sun
for (const [color, power, ...at] of [['#A9C4F2', 2.2, -5, 9, -7], ['#DCE6FA', 1.1, 3, 10, 6]]) {
  const light = new T.DirectionalLight(color, power)
  light.position.set(...at); scene.add(light)
  if (at[0] < 0) sun = light
}
renderer.shadowMap.enabled = sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.normalBias = .03; sun.shadow.intensity = .8
scene.add(sun.target)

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
    attribute vec3 state; varying vec3 vState, vAt, vUp; varying float vHeight, vMirror;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    vState = state; vHeight = position.y; vMirror = step(modelMatrix[1][1], 0.);
    vAt = (instanceMatrix * vec4(position, 1.)).xyz; vUp = mat3(instanceMatrix) * objectNormal;`)
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    ${LIGHT} varying vec3 vState, vAt, vUp; varying float vHeight, vMirror;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    if (vAt.y < 0.) discard;
    diffuseColor.rgb *= vState.z * mix(1., exp(-vAt.y * 1.1), vMirror);`)
    .replace('#include <emissivemap_fragment>', `
    float here = lightAt(vAt.xz), east = lightAt(vAt.xz + vec2(.45, 0.)) - lightAt(vAt.xz - vec2(.45, 0.)), south = lightAt(vAt.xz + vec2(0., .45)) - lightAt(vAt.xz - vec2(0., .45));
    float facing = .32 + .9 * max(0., dot(normalize(vUp), normalize(vec3(east, .38, south))));
    float melt = pow(clamp(vHeight / .9, 0., 1.), 2.2);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .56, .22) * here * facing * (.3 + .7 * clamp(vHeight / .6, 0., 1.)) * (.6 - .3 * crowd)
      + (diffuseColor.rgb * .85 + .06) * vec3(1., .46, .13) * (vState.x * melt * (1.9 - .3 * crowd) + vState.y * (.25 + .5 * melt));`)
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
      float w = 1.75 * sqrt(y) * pow(max(1. - y * (1.03 + .05 * sin(t * 1.9)), 0.), 1.15);
      float body = smoothstep(1., .25, abs(x) / max(w, .001)) * smoothstep(0., .1, y);
      float core = smoothstep(1., .2, length(vec2(x / .42, (y - .36) / .3)));
      vec3 c = vec3(1.5, .42, .05) * body + vec3(1.5, 1.05, .42) * core * body + vec3(.05, .16, .9) * smoothstep(.22, .04, y) * body;
      gl_FragColor = vec4(c * glow * (1. - .22 * crowd), 1.);
    }` })
for (const parent of [scene, mirror]) {
  const mesh = new T.Mesh(flames, fire)
  mesh.frustumCulled = false; mesh.renderOrder = parent === scene ? 3 : 0
  parent.add(mesh)
}

const flat = (fragment, vertex = '') => new T.ShaderMaterial({ uniforms, transparent: true, side: T.DoubleSide,
  vertexShader: `varying vec3 p; varying vec2 vUv; void main() { vUv = uv; p = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  fragmentShader: `${LIGHT} varying vec3 p; varying vec2 vUv; ${fragment}` })
const windows = new T.Mesh(new T.PlaneGeometry(1, 1), flat(`void main() {
  vec2 q = vec2((vUv.x - .5) * 14., vUv.y * 3.), f = abs(fract(q) - .5);
  float pane = smoothstep(.485, .40, f.x) * smoothstep(.485, .42, f.y);
  vec3 sky = mix(vec3(.50, .27, .17), vec3(.10, .19, .42), smoothstep(0., .9, q.y)) * (1.1 - .25 * q.y);
  gl_FragColor = vec4(sky * pane * smoothstep(7., 3., abs(q.x)), 1.); }`))
mirror.add(windows)
const lacquer = new T.Mesh(new T.PlaneGeometry(400, 400), flat(`void main() {
  float light = lightAt(p.xz);
  vec3 look = normalize(cameraPosition - p);
  vec4 c = vec4(vec3(.004, .006, .012) + vec3(1., .40, .11) * light * light * .13, .78 - .5 * pow(1. - look.y, 3.));
  vec2 half_ = vec2(table.x, (table.z - table.y) * .5), q = abs(p.xz - vec2(0., -(table.y + table.z) * .5)) - half_ + .25;  // brass inlay round the table in play
  float d = abs(length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .25), px = fwidth(d);
  float inlay = smoothstep(.022 + px, .022 - px * .2, d) * min(1., .05 / px);
  c = mix(c, vec4(vec3(.72, .48, .20) * (.10 + light * .75), 1.), inlay);
  gl_FragColor = c; }`))
lacquer.rotation.x = -PI / 2; lacquer.renderOrder = 1
scene.add(lacquer)

const composer = new EffectComposer(renderer, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 }))
const bloom = new UnrealBloomPass(new T.Vector2(1, 1), .22, .45, 1)
composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass)

// ---------------------------------------------------------------- camera: one shot per table, sprung together
let shots, shot = 0, stiffness = 7, near5 = 1
const view = [0, 0, 0, 0, 0, 0], speeds = [0, 0, 0, 0, 0, 0]    // distance, pitch, centre, screen shift, half width, back edge
function place([distance, pitch, centre, shift], sway = 0) {
  camera.position.set(sin(sway) * cos(pitch) * distance, sin(pitch) * distance, centre + cos(sway) * cos(pitch) * distance)
  camera.lookAt(0, .2, centre)
  camera.setViewOffset(innerWidth, innerHeight, 0, shift * innerHeight, innerWidth, innerHeight)
  camera.updateMatrixWorld()
}
function resize() {
  camera.aspect = innerWidth / innerHeight
  const top = $('kinds').getBoundingClientRect().bottom, bottom = $('line').getBoundingClientRect().top
  shots = TABLES.map(([columns, rows], n) => {
    const pitch = [58, 54, 50][n] * PI / 180, centre = -(rows - 1) / 2, w = columns / 2 + .1
    for (let distance = 8; ; distance += .1) {
      place([distance, pitch, centre, 0])
      const corners = [[-w, 0, .6], [w, 0, .6], [-w, .8, .5 - rows], [w, .8, .5 - rows]].map(p => new T.Vector3(...p).project(camera))
      const ys = corners.map(c => (1 - c.y) / 2 * innerHeight), high = min(...ys), low = max(...ys)
      if (max(...corners.map(c => Math.abs(c.x))) < (n === 2 ? 1 : .94) && low - high < bottom - top - 8 || distance > 200)
        return [distance, pitch, centre, ((high + low) / 2 - (top + bottom) / 2) / innerHeight, columns / 2 + .16, rows - .34]
    }
  })
  shots[shot].forEach((v, i) => { view[i] = v; speeds[i] = 0 })
  sharpen(min(devicePixelRatio, 2))
}
function sharpen(ratio) {
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false)
  composer.setPixelRatio(ratio); composer.setSize(innerWidth, innerHeight)
  bloom.setSize(innerWidth * ratio / 2, innerHeight * ratio / 2)
}

// ---------------------------------------------------------------- a round is a schedule; every frame is a function of its clock
// A life is one candle on one square: when it rises, warms, catches, melts and is gone (ms since the press).
let lives = [], events = [], clock = 0, speed = 1, now = 0, busy = true, ending = 0, target = null, lit = 0, breath = 0
const NEVER = Infinity, life = (i, k, born, pace) => ({ i, k, born, pace, warm: NEVER, lit: NEVER, pulse: NEVER, out: NEVER, melt: NEVER, gone: NEVER })
const at = (time, run) => events.push({ time, run })
const rowRise = (i, start) => start + 150 * row(i)

function schedule(result) {
  for (const l of lives) {                                   // a breath crosses the old table, front to back
    const r = row(l.i)
    Object.assign(l, { born: -1e6, warm: NEVER, pulse: NEVER, lit: l.lit <= clock ? -1e6 : NEVER, out: 30 + r * 20, melt: 110 + r * 18, gone: 380 + r * 18, sink: true })
  }
  events = []; clock = 0; speed = 1; target = null
  const board = new Map
  let time = 3250, n = 0
  for (let r = 0; r < 7; r++) at(420 + r * 150, () => sound.rise(r))
  result.waves.forEach((wave, k) => {
    const length = k ? max(130, 560 * .93 ** (k - 1)) : 0, start = time
    for (const [i, kind] of wave.drawn) {
      const born = k ? start + length * .42 : rowRise(i, 350), old = board.get(i), fresh = life(i, kind, born, k ? 215 / (length * .36) : .75)
      if (old) { old.melt = start; old.gone = born + 1 }
      board.set(i, fresh); lives.push(fresh)
    }
    if (k) at(start, sound.melt)
    if (!wave.lit.length) return
    const x = wave.lit.reduce((a, i) => a + xOf(i), 0) / wave.lit.length, z = wave.lit.reduce((a, i) => a + zOf(i), 0) / wave.lit.length
    const from = i => hypot(xOf(i) - x, zOf(i) - z), order = [...wave.lit].sort((a, b) => from(a) - from(b)), first = board.get(order[0])
    if (!k) target = first
    const catching = k ? start + length * .8 : start, step = k ? length * .2 / order.length : 45, heard = Math.ceil(order.length / 6)
    order.forEach((i, j) => {
      const l = board.get(i), number = ++n
      l.lit = catching + j * step
      if (!k) l.warm = 3000
      at(l.lit, () => { flame(number); if (j % heard === 0) sound.flame(number) })
    })
    at(catching, () => navigator.vibrate?.(8))
    time = k ? start + length : start + 45 * order.length + 220
    if (wave.chain) {                                        // the light has crossed: pulse, silence, a bigger table
      for (const i of wave.chain) board.get(i).pulse = time + 60 + row(i) * 300 / TABLES[wave.table][1]
      at(time + 550, () => grow(wave.table + 1, result.waves[k + 1].kinds))
      time += 850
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
      speeds[i] += (stiffness ** 2 * (shots[shot][i] * (i ? 1 : near5) - view[i]) - 2 * stiffness * speeds[i]) * h
      view[i] += speeds[i] * h
    }
    if (calm) view[i] = shots[shot][i]
  }
  place(view, calm ? 0 : .009 * sin(ms / 1900))
  uniforms.time.value = ms / 1000
  uniforms.table.value.set(view[4], -.62, view[5], 0)
  const zoom = view[0] / 20, reach = view[5] * .6 + 2, c = sun.shadow.camera
  sun.target.position.set(0, 0, view[2]); sun.position.set(-5, 9, -7).multiplyScalar(zoom * 1.5).add(sun.target.position)
  Object.assign(c, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 40 * zoom }).updateProjectionMatrix()
  windows.scale.set(14 * 3.1 * zoom, 3 * 3.9 * zoom, 1); windows.position.set(0, 7.4 * zoom, -view[5] - 6 * zoom)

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
    const melted = clock > l.melt ? (clock - l.melt) / (l.gone - l.melt) : 0, sunk = l.sink ? melted ** 3 : 0, slump = l.sink ? 0 : ease(melted)
    const y = (risen - 1) * 1.15 - sunk * 1.15, tall = 1 - .86 * slump, wide = 1 + .16 * slump, n = count[k]++
    pos.set(xOf(i) + a * .03, y, zOf(i) + b * .03)
    q.setFromAxisAngle(up, b * .08 + (calm ? 0 : (1 - clamp(risen)) * 1.4))
    meshes[k][0].instanceMatrix.array.set(m.compose(pos, q, scale.set(wide, tall, wide)).elements, n * 16)
    const age = clock - l.lit, dying = clamp((clock - l.out) / 250)
    const size = age < 0 ? 0 : min(1, age / 70) * (1 + .55 * exp(-(((age - 90) / 80) ** 2))) * (1 - dying ** 2) * (1 + .5 * exp(-(((clock - l.pulse) / 90) ** 2))) * (1 + .2 * breath)
    const warm = age < 0 ? ease((clock - l.warm) / 200) : exp(-age / 200) * (l.warm < NEVER)
    meshes[k][0].state.setXYZ(n, min(1.25, size), warm, (calm ? ease(s * 2) : 1) * (1 - .92 * slump))
    burn(pos.x, HEIGHT[k] * tall + y + .02, pos.z, size, i * 7.13 % 6.28, dying * .9)
  }
  meshes.forEach((pair, k) => {
    for (const mesh of pair) { mesh.count = count[k]; mesh.geometry = (shot === 2 ? coarse : fine)[k] }
    pair[0].instanceMatrix.needsUpdate = pair[0].state.needsUpdate = true
  })

  // the button's own flame: it lives on the table in front of you, and lights the board
  const button = $('play').getBoundingClientRect()
  const ray = new T.Vector3((button.x + button.width / 2) / innerWidth * 2 - 1, 1 - (button.y + button.height * .56) / innerHeight * 2, .5).unproject(camera).sub(camera.position)
  const home = ray.multiplyScalar((.12 * zoom - camera.position.y) / ray.y).add(camera.position), u = ease((clock - 700) / 2300)
  const path = new T.Vector3(1.7 * sin(u * PI * 2), 1.5, 1 - 6 * sin(u * PI * .75))
  if (!busy || clock > 3250) burn(home.x, home.y, home.z, zoom * 1.25 * (target ? ease((clock - ending) / 400) : 1), 1)
  else {
    const p = home.clone().lerp(path, ease((clock - 60) / 1000)), size = lerp(zoom * 1.25, 1.3, ease(clock / 900))
    if (clock > 3000) target ? p.lerp(new T.Vector3(xOf(target.i), HEIGHT[target.k], zOf(target.i)), ease((clock - 3000) / 250)) : p.lerp(home, ease((clock - 3000) / 250))
    burn(p.x, p.y, p.z, size, 1, .5 * cos(u * PI * 2) * (u > 0 && u < 1))
  }
  flames.instanceCount = burning
  flameAt.needsUpdate = flameLook.needsUpdate = true
  for (let i = 0; i < sums.length; i++) texels[i] = T.DataUtils.toHalfFloat(1.6 * (1 - exp(-.7 * sums[i])))
  uniforms.lightMap.value.needsUpdate = true

  const crowd = uniforms.crowd.value = lerp(uniforms.crowd.value, min(1, lit / 150), 1 - exp(-dt * 3))
  warmth = lerp(warmth, min(1, lit / 60), 1 - exp(-dt * 4))
  document.documentElement.style.setProperty('--warm', warmth.toFixed(3))
  breath = clamp(breath - dt / 1.6)
  renderer.toneMappingExposure = 1.1 - .12 * crowd
  composer.render(dt)
}
let warmth = 0, slow = 0
function watch(dt) {                                         // too slow for this screen: draw fewer pixels
  slow = dt > .021 ? slow + 1 : max(0, slow - 2)
  if (slow > 45 && renderer.getPixelRatio() > 1) { slow = -60; sharpen(max(1, renderer.getPixelRatio() - .5)) }
}

// ---------------------------------------------------------------- play
let balance = 1000, price = 2, example = false, taught = false
const kr = n => n.toLocaleString('da-DK') + ' kr.', stake = () => price * STAKE, poor = () => balance < stake()
const say = text => $('line').textContent = text

function flame(n) {
  lit = n
  $('amount').textContent = example ? n + ' lys' : kr(n * price)
  if (!calm) $('amount').animate([{ transform: 'scale(1.045)' }, { transform: 'none' }], { duration: 180, easing: 'ease-out' })
}
function grow(table, kinds) {
  shot = table; stiffness = table === 1 ? 4.6 : 3
  document.querySelectorAll('#kinds svg').forEach((s, k) => s.classList.toggle('out', !kinds.includes(k)))
  say(table === 1 ? 'Bordet vokser. Tre slags tilbage.' : 'Lyshavet. To slags tilbage.')
  sound.open()
}
function start(showcase = false) {
  if (busy) return
  if (!showcase && poor()) { balance = 1000; return refresh() }
  sound.wake(); sound.strike()
  example = showcase; busy = true; lit = 0; shot = 0; stiffness = 7; near5 = 1
  if (!example) balance -= stake()
  const result = round(example ? seeded(EXAMPLE) : rnd), win = result.flames * price, x = result.flames / STAKE
  ending = schedule(result)
  at(300, () => { $('amount').textContent = $('sum').textContent = ''; $('amount').className = $('win').className = '' })
  at(ending, () => {
    if (win && !example) balance += win
    $('sum').textContent = !win ? 'Ingen gevinst' : example ? 'Eksempel. Ingen indsats, ingen gevinst.' : `${result.flames} lys × ${kr(price)}`
    if (win) { sound.end(x); if (x >= 5) near5 = .97 }
    if (x >= 10) { $('amount').className = 'big'; breath = 1 }
    if (win && !taught) { taught = true; say(`Hver flamme er ${kr(price)} værd.`) }
  })
  at(ending + (x >= 10 ? 1200 : 0), () => { busy = false; refresh() })
  events.sort((a, b) => a.time - b.time)
  $('win').className = 'fade'
  document.querySelectorAll('#kinds svg').forEach(s => s.classList.remove('out'))
  say(example ? 'Eksempel. Ingen indsats, ingen gevinst.' : '')
  refresh()
}
function refresh() {
  $('balance').textContent = kr(balance); $('stake').textContent = kr(stake()); $('unit').textContent = `5 lys à ${kr(price)}`
  $('play').classList.toggle('busy', busy); $('play').setAttribute('aria-disabled', busy)
  $('play').firstElementChild.textContent = poor() && !busy ? 'Forfra' : 'Tænd'
  if (poor() && !busy) say('Saldoen rækker ikke til indsatsen. Start forfra med 1.000 kr.')
  document.querySelectorAll('[data-step]').forEach(b => b.disabled = busy || !PRICES[PRICES.indexOf(price) + +b.dataset.step])
}
function step(by) {
  const next = PRICES[PRICES.indexOf(price) + by]
  if (busy || !next) return
  price = next; say(`Hver flamme er ${kr(price)} værd.`); refresh()
}

$('play').onclick = () => start()
$('table').onclick = () => { if (busy && clock > 3300) speed = 7 }                    // after the result: run the rest quickly
document.querySelectorAll('[data-step]').forEach(b => b.onclick = () => step(+b.dataset.step))
addEventListener('keydown', e => {
  if ($('sheet').open) return
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') step(e.key === 'ArrowUp' ? 1 : -1)
  if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button:not(#play)')) { e.preventDefault(); if (!e.repeat) start() }
})

$('info').onclick = () => $('sheet').showModal()
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close() }
$('example').onclick = () => { $('sheet').close(); start(true) }
$('sound').checked = sound.on
$('sound').onchange = e => sound.setOn(e.target.checked)
$('count').onclick = () => {                                 // the same round() as the game, 8 ms per frame
  const total = 1e5
  let n = 0, wins = 0, paid = 0
  $('count').disabled = true; $('tally').hidden = false
  const run = () => {
    for (const stop = performance.now() + 10; n < total && performance.now() < stop; n++) { const f = round(secure).flames; paid += f; wins += f > 0 }
    $('tally').textContent = `${n.toLocaleString('da-DK')} runder: ${wins.toLocaleString('da-DK')} gav gevinst · ${(paid / n / STAKE * 100).toLocaleString('da-DK', { maximumFractionDigits: 1 })} % betalt tilbage`
    n < total ? setTimeout(run) : $('count').disabled = false
  }
  run()
}
$('limits').innerHTML = PRICES.map(p => `<tr><td>${kr(p * STAKE)}</td><td>${kr(p * 294)}</td></tr>`).join('')
$('kinds').innerHTML = [['#CDBD9C', '<path d="M2 2h16v16H2z"/>'], ['#B32A2A', '<circle cx="10" cy="10" r="8.5"/>'],
  ['#3F63C4', `<path d="${Array.from({ length: 72 }, (_, i) => { const a = i * PI / 36, r = 8.3 + .9 * cos(a * 9); return (i ? 'L' : 'M') + (10 + r * cos(a)).toFixed(1) + ' ' + (10 + r * sin(a)).toFixed(1) }).join('')}z"/>`],
  ['#D08C14', '<path d="M10 1l8 4.5v9L10 19l-8-4.5v-9z"/>']].map(([c, s]) => `<svg viewBox="0 0 20 20" fill="${c}">${s}</svg>`).join('')
const opened = Date.now()
setInterval(() => {
  const s = (Date.now() - opened) / 1000 | 0, time = [s / 3600 | 0, s / 60 % 60 | 0, s % 60].map((v, i) => i ? String(v).padStart(2, 0) : v).join(':')
  document.querySelector('#clock time').textContent = time
  $('sheet-status').textContent = `${time} · ${kr(balance)}`
}, 1000)

// The table is laid, and dark, before the first press.
for (let i = 0, dealt = seeded(1); i < 28; i++) { const cell = 22 + i % 4 + 16 * (i / 4 | 0); lives.push(life(cell, dealt(4), 300 + 150 * row(cell), .75)) }
at(1900, () => { busy = false; refresh() })
refresh(); resize()
addEventListener('resize', resize)
document.fonts?.ready.then(resize)
renderer.setAnimationLoop(ms => { tick(ms); $('table').classList.add('ready') })
