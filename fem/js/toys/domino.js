// Domino: draw a line, a row of ceramic stones rises along it, one tap sends it over.
// The cascade is a kinematic chain: every falling stone has one angle, and the angle is
// capped by what it leans on (closed-form contact, see `limitOn`). No physics engine.
import * as T from '../../vendor/three.js';

// One world unit = the height of a stone.
const W = 0.54, D = 0.22, R = 0.075, GAP = 0.5;
const MAX = 400, NC = 8, STEP = 1 / 180, HALF = Math.PI / 2;
const ARM = Math.hypot(1 - R, R), EPS = Math.atan(R / (1 - R));
const FREE = 0, STAND = 1, FALL = 2, REST = 3, SINK = 4;
const RISE = 0.34, SINKT = 0.55, G = 15;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** A box whose edges are quarter cylinders and corners are spheres, with exact normals. */
function roundedBox(w, h, d, r, seg) {
  const n = seg * 2 + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, q = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2], v = [0, 0, 0], m = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i);
    const face = Math.abs(q.getX(i)) > 0.5 ? 0 : Math.abs(q.getY(i)) > 0.5 ? 1 : 2;
    let len = 0;
    for (let a = 0; a < 3; a++) {
      const k = Math.round((v[a] + 0.5) * n), side = k <= seg ? -1 : 1, t = side < 0 ? (seg - k) / seg : (k - seg - 1) / seg;
      m[a] = a === face ? Math.sign(v[a]) : side * Math.tan(t * Math.PI / 4);
      v[a] = side * (half[a] - r); len += m[a] * m[a];
    }
    len = Math.sqrt(len);
    p.setXYZ(i, v[0] + r * m[0] / len, v[1] + r * m[1] / len + h / 2, v[2] + r * m[2] / len);
    q.setXYZ(i, m[0] / len, m[1] / len, m[2] / len);
  }
  g.deleteAttribute('uv');
  return g;
}

function create(host, ctx) {
  const snd = ctx.snd;
  // ---------- state: one slot per stone, plain typed arrays ----------
  const st = new Uint8Array(MAX), gen = new Uint16Array(MAX), line = new Int32Array(MAX), col = new Uint8Array(MAX), sg = new Int8Array(MAX);
  const X = new Float32Array(MAX), Z = new Float32Array(MAX), yaw = new Float32Array(MAX), yawT = new Float32Array(MAX), fx = new Float32Array(MAX), fz = new Float32Array(MAX);
  const th = new Float32Array(MAX), om = new Float32Array(MAX), age = new Float32Array(MAX), calm = new Float32Array(MAX), wob = new Float32Array(MAX), fellAt = new Float32Array(MAX), due = new Float32Array(MAX);
  const prev = new Int16Array(MAX).fill(-1), next = new Int16Array(MAX).fill(-1), chain = new Uint16Array(MAX), born = new Int32Array(MAX);
  const cn = new Uint8Array(MAX), cj = new Int16Array(MAX * NC), cg = new Uint16Array(MAX * NC), cs = new Float32Array(MAX * NC), cd = new Float32Array(MAX * NC);
  const dirty = new Uint8Array(MAX).fill(1);
  const strokes = new Map();
  let now = 0, top = 0, count = 0, lineId = 0, serial = 0, colorAt = (Math.random() * 5) | 0, idle = 0, falling = 0, clearBefore = -1, touched = false;
  let lastFig = null, finishing = 0, finishDone = null, destroyed = false, running = false, raf = 0, last = 0, acc = 0, redraw = true, shadowsDirty = true;
  let mine = false, lastClick = -1, crowd = 0, clearing = false, sinkFrom = 0, sinkSpan = 1, ghost = null, ghosts = 0, byItself = false, brim = false, midX = 0, midZ = 0;
  let quality = 1, sharp = 1, before = 0, fixed = false, slow = 0, seen = 0;
  const timers = new Set();

  // ---------- scene ----------
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const cv = renderer.domElement;
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block;outline:none;-webkit-tap-highlight-color:transparent';
  host.appendChild(cv);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 1, 200);
  scene.background = new T.Color('#1B0E18');

  let envRT = null;
  const buildEnv = () => {
    // A dark room with one large warm softbox up left and a faint plum fill.
    const room = new T.Scene(), geo = new T.BoxGeometry(1, 1, 1), mats = [];
    const box = (hex, k, x, y, z, sx, sy, sz) => {
      const mat = new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k), side: T.DoubleSide }), me = new T.Mesh(geo, mat);
      me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.lookAt(0, 0, 0); mats.push(mat); room.add(me);
    };
    box('#4a2c40', 0.9, 0, 0, 0, 40, 40, 40);
    box('#ffe2bd', 9, -9, 11, 3, 8, 6, 0.1);
    box('#ffd0a0', 2.2, 2, 13, -9, 12, 2.5, 0.1);
    box('#e8c4d0', 1.6, 8, 7, 15, 12, 6, 0.1);
    const pm = new T.PMREMGenerator(renderer);
    if (envRT) envRT.dispose();
    envRT = pm.fromScene(room, 0.03, 0.1, 60);
    scene.environment = envRT.texture;
    pm.dispose(); geo.dispose(); for (const m of mats) m.dispose();
  };
  buildEnv();

  const hemi = new T.HemisphereLight('#b9a0ac', '#5a3a4c', 0.85);
  const lamp = new T.SpotLight('#ffeedd', 3.3, 0, 0.6, 1, 0);
  lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.radius = 5.5; lamp.shadow.bias = -0.0012; lamp.shadow.normalBias = 0.07;
  scene.add(hemi, lamp, lamp.target);

  const geo = roundedBox(W, 1, D, R, 2);
  const mat = new T.MeshStandardMaterial({ roughness: 0.37, metalness: 0, envMapIntensity: 0.85, dithering: true });
  // Roll off the highlights only: the stock curves crush the darks, and this room is dark.
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', `float pk = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
      if (pk > .7) { float np = 1. - .09 / (pk - .4); gl_FragColor.rgb = mix(gl_FragColor.rgb * np / pk, vec3(np), 1. - 1. / (.2 * (pk - np) + 1.)); }`);
  };
  const stones = new T.InstancedMesh(geo, mat, MAX);
  stones.instanceMatrix.setUsage(T.DynamicDrawUsage);
  stones.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  stones.castShadow = stones.receiveShadow = true; stones.frustumCulled = false; stones.renderOrder = -2;
  const M = stones.instanceMatrix.array, C = stones.instanceColor.array;

  const tableGeo = new T.PlaneGeometry(120, 120); tableGeo.rotateX(-HALF);
  const tableMat = new T.MeshStandardMaterial({ color: '#331d30', roughness: 0.74, envMapIntensity: 0.22, depthWrite: false, dithering: true });
  const pool = { value: 10 };
  tableMat.onBeforeCompile = (sh) => { // the pool of lamplight, falling off into the dark room
    sh.uniforms.pool = pool;
    sh.vertexShader = 'varying vec2 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position.xz;');
    sh.fragmentShader = 'varying vec2 vW; uniform float pool;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      float far = length((vW + vec2(.12, .1) * pool) / pool);
      outgoingLight *= vec3(.93, .71, .94) * mix(1.14, .36, smoothstep(0., 1.05, far));
      #include <opaque_fragment>`);
  };
  const table = new T.Mesh(tableGeo, tableMat);
  table.receiveShadow = true; table.frustumCulled = false; table.renderOrder = -1;

  // The gloss: the same instances mirrored through the table top, added as faint light.
  const mirrorMat = new T.ShaderMaterial({
    blending: T.AdditiveBlending,
    uniforms: { lampAt: { value: new T.Vector3() } },
    vertexShader: `varying vec3 vC; varying float vD; uniform vec3 lampAt;
      void main(){ mat4 m = modelMatrix * instanceMatrix; vec4 p = m * vec4(position,1.); vec3 n = normalize(mat3(m) * normal);
        vec3 l = normalize(vec3(lampAt.x,-lampAt.y,lampAt.z)); vD = p.y;
        vC = instanceColor * (.16 + .9*max(0.,dot(n,l))); gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 vC; varying float vD;
      void main(){ float f = vD > 0. ? 0. : .12*exp(vD*4.); gl_FragColor = vec4(vC*f,1.); 
        #include <colorspace_fragment>
      }`,
  });
  const mirror = new T.InstancedMesh(geo, mirrorMat, MAX);
  mirror.instanceMatrix = stones.instanceMatrix; mirror.instanceColor = stones.instanceColor;
  mirror.scale.y = -1; mirror.frustumCulled = false; mirror.renderOrder = 1;
  // Where an unseen finger draws when the toy shows itself.
  const glowGeo = new T.CircleGeometry(0.8, 24); glowGeo.rotateX(-HALF);
  const glowMat = new T.ShaderMaterial({
    depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = position.xz / .8; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 v; uniform float k; void main(){ float a = max(0., 1. - length(v)); gl_FragColor = vec4(vec3(1., .86, .68) * a * a * k, 1.); }',
  });
  const glow = new T.Mesh(glowGeo, glowMat); glow.position.y = 0.01; glow.renderOrder = 0; glow.visible = false;
  scene.add(stones, table, mirror, glow);

  const palette = ctx.colors.map((h) => new T.Color(h).lerp(new T.Color('#FFF1E2'), 0.03)); // a breath of cream in the glaze
  const tint = new T.Color();

  // ---------- camera ----------
  let vw = 1, vh = 1, left = 0, topPx = 0, ppu = 50, dist = 30, fit = 1, fitT = 1, sway = 0, swayX = 0, swayZ = 0, swX = 0, swZ = 0, dolly = 0, reach = 10;
  const ray = new T.Vector3(), eye = new T.Vector3(), PITCH = 0.96;
  function placeCamera() {
    const d = dist * fit * (1 - 0.02 * dolly);
    camera.position.set(swX, Math.sin(PITCH) * d, 0.2 + Math.cos(PITCH) * d + swZ);
    camera.lookAt(swX, 0, -0.35 + swZ); camera.updateMatrixWorld();
    redraw = true;
  }
  /** Ground point under a screen point, written to `ray`. */
  function ground(px, py) {
    ray.set((px - left) / vw * 2 - 1, 1 - (py - topPx) / vh * 2, 0.5).unproject(camera);
    eye.setFromMatrixPosition(camera.matrixWorld); ray.sub(eye);
    ray.multiplyScalar(-eye.y / ray.y).add(eye);
    return ray;
  }
  function project(x, y, z) {
    ray.set(x, y, z).project(camera); ray.x = left + (ray.x + 1) * vw / 2; ray.y = topPx + (1 - ray.y) * vh / 2; return ray;
  }
  /** How far the camera must back off so every stone stays in view. */
  function fitContent() {
    fitT = 1;
    const keep = [fit, swX, swZ, dolly]; swX = swZ = dolly = 0;
    for (; fitT < 2.6; fitT += 0.04) {
      fit = fitT; placeCamera(); let ok = true;
      for (let i = 0; i < top && ok; i++) if (st[i] && st[i] !== SINK) {
        project(X[i], 0.5, Z[i]); ok = ray.x > left + 44 && ray.x < left + vw - 44 && ray.y > topPx + 60 && ray.y < topPx + vh - 30;
      }
      if (ok) break;
    }
    [fit, swX, swZ, dolly] = keep;
  }
  const sharpness = () => { renderer.setPixelRatio(Math.min(2, self.devicePixelRatio || 1) * quality); redraw = true; };
  function resize() {
    if (destroyed) return;
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const r = cv.getBoundingClientRect(); left = r.left; topPx = r.top; vw = w; vh = h;
    sharpness(); renderer.setSize(w, h, false);
    ppu = clamp(Math.min(w, h) / 15, 30, 62);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    dist = h / ppu / 2 / Math.tan(camera.fov * Math.PI / 360);
    fitContent(); fit = fitT; placeCamera(); fitLamp();
  }
  /** The lamp hangs up left; its cone (and so the shadow map) is just as wide as the view. */
  function fitLamp() {
    ground(left, topPx); const a = Math.hypot(ray.x, ray.z); ground(left, topPx + vh); const b = Math.hypot(ray.x, ray.z);
    reach = Math.min(Math.max(a, b), Math.max(a, b) * 0.5 + 6) + 1;
    lamp.position.set(-0.85 * reach, 1.45 * reach, -0.5 * reach); lamp.target.position.set(0, 0, 0);
    const L = lamp.position.length();
    lamp.angle = Math.atan(reach * 1.02 / L); lamp.shadow.camera.near = L - reach * 1.1; lamp.shadow.camera.far = L + reach * 1.1;
    lamp.shadow.camera.updateProjectionMatrix(); lamp.target.updateMatrixWorld();
    mirrorMat.uniforms.lampAt.value.copy(lamp.position);
    pool.value = reach;
    shadowsDirty = redraw = true;
  }

  // ---------- sound ----------
  /** The line is the melody: up on the table is up the scale, and the chain walks around it. */
  function pitch(i, k) {
    const walk = Math.abs((k % 8) - 4) - 2;
    return Math.round(clamp(-Z[i] * 0.75 + walk, -7, 8));
  }
  function click(i, k, vel, ring) {
    crowd += 1;
    if (now - lastClick < 0.03) return;
    lastClick = now;
    const v = vel / Math.sqrt(Math.max(1, crowd / 3)), pan = clamp(X[i] / reach, -0.8, 0.8), f = snd.note(pitch(i, k));
    snd.wood(f, Math.min(1, v * 1.5), pan);
    if (crowd < 9) snd.glass(f, v * (ring ? 0.7 : 0.3), pan);
    if (ring && vel > 0.5 && crowd < 5) snd.thud(0.22, 190, pan);
  }

  // ---------- stones ----------
  function overlaps(x, z, a, pad = 0) {
    const c = Math.cos(a), s = Math.sin(a), hw = W / 2 + 0.015, hd = D / 2 + 0.03 + pad;
    for (let i = 0; i < top; i++) {
      if (!st[i] || st[i] === SINK) continue;
      const dx = X[i] - x, dz = Z[i] - z, d2 = dx * dx + dz * dz;
      if (d2 > 1.9) continue;
      if (st[i] !== STAND) { // a lying stone covers the ground in front of its foot, unless it is on its way out
        if (clearing || fellAt[i] < clearBefore) continue;
        const u = clamp((-dx * fx[i] - dz * fz[i]) * sg[i], 0, 1), ex = dx + fx[i] * sg[i] * u, ez = dz + fz[i] * sg[i] * u;
        if (ex * ex + ez * ez < 0.16) return true;
        continue;
      }
      if (d2 > W * W + D * D + 0.1) continue;
      const c2 = Math.cos(yawT[i]), s2 = Math.sin(yawT[i]), cr = Math.abs(c * c2 + s * s2), sr = Math.abs(s * c2 - c * s2);
      // separating axes of two yawed rectangles: right = (c,-s), forward = (s,c)
      if (Math.abs(dx * c - dz * s) > hw + hw * cr + hd * sr) continue;
      if (Math.abs(dx * s + dz * c) > hd + hw * sr + hd * cr) continue;
      if (Math.abs(dx * c2 - dz * s2) > hw + hw * cr + hd * sr) continue;
      if (Math.abs(dx * s2 + dz * c2) > hd + hw * sr + hd * cr) continue;
      return true;
    }
    return false;
  }
  function turn(i, a) { yawT[i] = a; fx[i] = Math.sin(a); fz[i] = Math.cos(a); dirty[i] = 1; }
  function addStone(x, z, a, ln, c, before, delay) {
    let i = 0; while (i < MAX && st[i]) i++;
    if (i === MAX) { // the table is full: what is on its way out goes at once
      i = 0; while (i < MAX && !(st[i] === SINK || st[i] === REST && fellAt[i] < clearBefore)) i++;
      if (i === MAX) { brim = true; return -1; }
      freeStone(i);
    }
    st[i] = STAND; gen[i]++; line[i] = ln; col[i] = c; sg[i] = 1; X[i] = x; Z[i] = z; yaw[i] = a; turn(i, a);
    th[i] = om[i] = calm[i] = wob[i] = 0; age[i] = -delay; cn[i] = 0; chain[i] = 0; due[i] = -1; born[i] = serial++;
    prev[i] = before; next[i] = -1; if (before >= 0) next[before] = i;
    tint.copy(palette[c]); // fired clay is never quite even
    const k = 0.94 + 0.12 * ((serial * 0.618) % 1); C[i * 3] = tint.r * k; C[i * 3 + 1] = tint.g * k; C[i * 3 + 2] = tint.b * k;
    stones.instanceColor.needsUpdate = true;
    top = Math.max(top, i + 1); count++;
    return i;
  }
  function freeStone(i) {
    st[i] = FREE; gen[i]++; count--; dirty[i] = 1;
    if (prev[i] >= 0) next[prev[i]] = -1;
    if (next[i] >= 0) prev[next[i]] = -1;
    prev[i] = next[i] = -1;
  }

  // ---------- the cascade ----------
  function addCand(i, j, s, dot) {
    if (cn[i] === NC) return;
    const k = i * NC + cn[i]++; cj[k] = j; cg[k] = gen[j]; cs[k] = s < 0 ? s : Math.max(s, D + 0.06); cd[k] = dot;
  }
  function trigger(i, sign, k, push) {
    if (st[i] !== STAND) return;
    st[i] = FALL; sg[i] = sign; chain[i] = Math.min(k, 999); fellAt[i] = now; calm[i] = 0; wob[i] = 0; due[i] = -1; falling++;
    age[i] = Math.max(age[i], RISE * 0.5); yaw[i] = yawT[i]; cn[i] = 0;
    const dx = fx[i] * sign, dz = fz[i] * sign, link = sign > 0 ? next[i] : prev[i];
    let near = 9;
    for (let j = 0; j < top; j++) {
      if (j === i || !st[j] || st[j] === SINK) continue;
      const ax = X[j] - X[i], az = Z[j] - Z[i], along = ax * dx + az * dz;
      if (j === link) { const s = Math.hypot(ax, az); if (s < 2.2) { addCand(i, j, along > 0.5 * s ? along : s * 0.9, fx[j] * dx + fz[j] * dz); near = Math.min(near, s); } continue; }
      if (along < -0.15 || along > 1.2) continue;
      const cr = Math.abs(fx[j] * dx + fz[j] * dz), sr = Math.sqrt(Math.max(0, 1 - cr * cr));
      const side = ax * dz - az * dx, room = Math.abs(side) - W / 2 - (W * cr + D * sr) / 2;
      if (room > -0.07) { // not in the way, but a row that crosses here is brushed aside
        const away = (fx[j] * dz - fz[j] * dx) * side;
        if (room < 0.22 && along < 0.95 && cr < 0.92 && away !== 0) addCand(i, j, -1, Math.sign(away));
        continue;
      }
      if (along < 0.08) continue;
      const face = along + D / 2 * (1 - cr) - W / 2 * sr * 0.9; // where its near side is, as if it stood square
      if (face > 1.15) continue;
      addCand(i, j, face, fx[j] * dx + fz[j] * dz); near = Math.min(near, face);
    }
    // Start speed so the next contact comes after a set time: the chain gathers pace, in rhythm.
    const beat = 0.05 + 0.048 * Math.exp(-k / 18), a = near < 1.2 ? EPS + Math.asin(clamp((near - D - R) / ARM, 0.05, 0.95)) : 0.3;
    om[i] = clamp(a / beat - G * 0.12 * beat, 0.5, 6) * push;
    for (let m = 0; m < top; m++) if (st[m] === REST) for (let c = m * NC, e = c + cn[m]; c < e; c++) if (cj[c] === i) { st[m] = FALL; falling++; calm[m] = 0; break; }
  }
  /** Largest angle stone i can have against candidate c, given how far that one has tipped. */
  function limitOn(i, c) {
    const j = cj[c]; if (gen[j] !== cg[c] || st[j] === SINK) return HALF;
    const s = cs[c], p = st[j] === STAND ? 0 : th[j];
    if (s < 0) return HALF;
    const dot = cd[c] * (p > 0 ? sg[j] : 1);
    if (p === 0) return EPS + Math.asin(clamp((s - D - R) / ARM, 0.02, 0.95));
    if (dot > 0.35) { // leaning on a stone that goes the same way
      const q = Math.atan2(Math.sin(p) * dot, Math.max(0, Math.cos(p)));
      return q + EPS + Math.asin(clamp((s * Math.cos(q) - D - R) / ARM, -0.95, 0.95));
    }
    if (dot < -0.35) return Math.max(th[i], Math.asin(clamp((s - D) - Math.sin(p), 0.08, 1))); // head to head: a small roof
    const first = EPS + Math.asin(clamp((s - D - R) / ARM, 0.02, 0.95)); // across: it drops as the other gets out of the way
    return first + (1.33 - first) * Math.sin(p);
  }
  function hit(i, j, own) {
    const k = chain[i] + 1, dx = fx[i] * sg[i], dz = fz[i] * sg[i], dot = fx[j] * dx + fz[j] * dz;
    if (own) { trigger(j, sg[i], k, 1); click(j, k, 0.5, k & 1); return; }
    strike(j, dot >= 0 ? 1 : -1, k, Math.abs(dot) < 0.6);
  }
  /** A stone of another row is hit. Struck from the side, that row opens both ways. */
  function strike(j, s, k, both) {
    const back = s > 0 ? prev[j] : next[j];
    trigger(j, s, k, 1); click(j, k, 0.55, true);
    if (both && back >= 0) trigger(back, -s, k, 0.9);
  }
  function step(dt) {
    now += dt; crowd *= 0.98;
    if (clearing) { clearBefore = now; clearing = falling > 0; }
    for (let i = 0; i < top; i++) {
      const s = st[i];
      if (!s) continue;
      if (s === STAND) {
        if (age[i] < RISE) { const a = age[i]; age[i] += dt; dirty[i] = 1; if (a < 0 && age[i] >= 0) click(i, born[i], 0.3, false); }
        if (yaw[i] !== yawT[i]) { const d = yawT[i] - yaw[i]; yaw[i] = Math.abs(d) < 0.002 ? yawT[i] : yaw[i] + d * 0.1; dirty[i] = 1; }
        if (wob[i] > 0) { wob[i] = Math.max(0, wob[i] - dt); dirty[i] = 1; }
        if (due[i] >= 0 && now >= due[i]) { const d = (X[i] - midX) * fx[i] + (Z[i] - midZ) * fz[i]; trigger(i, d >= 0 ? 1 : -1, 12, 0.7); click(i, 4, 0.45, true); }
      } else if (s === FALL) {
        if (age[i] < RISE) age[i] += dt;
        const old = th[i]; let w = om[i] + G * Math.sin(old + 0.12) * dt, t = old + w * dt, lim = HALF;
        const link = sg[i] > 0 ? next[i] : prev[i];
        for (let c = i * NC, e = c + cn[i]; c < e; c++) {
          if (cs[c] < 0) { if (t > 0.5 && st[cj[c]] === STAND && gen[cj[c]] === cg[c]) strike(cj[c], cd[c], chain[i] + 1, true); continue; }
          const l = limitOn(i, c);
          if (t >= l && st[cj[c]] === STAND && gen[cj[c]] === cg[c]) hit(i, cj[c], cj[c] === link);
          if (l < lim) lim = l;
        }
        if (lim < old) lim = old; // contact holds a stone, it never lifts one (rings would chase themselves)
        if (t > lim) {
          if (standing(link)) hit(i, link, true); // whatever stopped it, a row never ends in the middle
          if (lim === HALF && w > 1.5) { land(i, w); w *= -0.16; } else w = Math.min((lim - old) / dt, 9);
          t = lim;
        }
        om[i] = w; th[i] = t; dirty[i] = 1;
        calm[i] = Math.abs(t - old) < 0.0008 && now - fellAt[i] > 0.1 ? calm[i] + dt : 0;
        if (calm[i] > 0.22 || now - fellAt[i] > 4) { st[i] = REST; om[i] = 0; falling--; }
      } else if (s === SINK) {
        age[i] += dt; dirty[i] = 1; if (age[i] > SINKT) freeStone(i);
      } else if (fellAt[i] < clearBefore && !finishing) { st[i] = SINK; age[i] = -0.25 * clamp((fellAt[i] - sinkFrom) / sinkSpan, 0, 1); }
    }
    while (top && !st[top - 1]) top--;
  }
  function land(i, w) {
    snd.thud(clamp(w * 0.035, 0.08, 0.3), 170, clamp(X[i] / reach, -0.8, 0.8));
    if (chain[i] > 11 && !finishing) snd.bell(snd.note(pitch(i, chain[i]) - 5), 0.75, clamp(X[i] / reach, -0.8, 0.8), 0.04);
  }

  // ---------- drawing a line ----------
  function beginStroke(x, z) {
    // What has fallen makes room, in the order it fell; a cascade still running goes as it ends.
    let a = 1e9, b = 0;
    for (let k = 0; k < top; k++) if (st[k] === REST || st[k] === FALL) { a = Math.min(a, fellAt[k]); b = Math.max(b, fellAt[k]); }
    if (a < 1e9) { keep(); sinkFrom = a; sinkSpan = Math.max(0.5, b - a); clearBefore = now; clearing = falling > 0; }
    const s = { id: ++lineId, c: colorAt, n: 0, last: -1, lx: x, lz: z, px: x, pz: z, mx: x, mz: z };
    colorAt = (colorAt + 1) % 5; // the next line starts on the next colour
    return s;
  }
  const ORDER = [0, 3, 1, 4, 2];
  function lay(s, x, z, a, delay = 0) {
    if (overlaps(x, z, a, s.n ? 0 : 0.11)) return false;
    const back = s.last >= 0 && st[s.last] === STAND && Math.hypot(X[s.last] - x, Z[s.last] - z) < 2.2 ? s.last : -1;
    const i = addStone(x, z, a, s.id, ORDER[(s.c + Math.floor(s.n / 22)) % 5], back, delay);
    if (i < 0) return false;
    if (back >= 0) { // turn the previous stone to the mean of its two neighbours
      const p = prev[back], qx = p >= 0 ? x - X[p] : x - X[back], qz = p >= 0 ? z - Z[p] : z - Z[back];
      let b = Math.atan2(qx, qz); while (b - yaw[back] > Math.PI) b -= 2 * Math.PI; while (b - yaw[back] < -Math.PI) b += 2 * Math.PI;
      turn(back, b); if (delay) yaw[back] = b;
    }
    s.last = i; s.lx = x; s.lz = z; s.n++;
    if (!delay) click(i, s.n, 0.42, false);
    return true;
  }
  /** Walk a straight bit, setting a stone each time the distance to the last one is a full gap. */
  function walk(s, x, z) {
    const dx = x - s.px, dz = z - s.pz, L = Math.hypot(dx, dz), n = Math.ceil(L / 0.06);
    for (let k = 1; k <= n; k++) {
      const qx = s.px + dx * k / n, qz = s.pz + dz * k / n, ex = qx - s.lx, ez = qz - s.lz;
      if (ex * ex + ez * ez < GAP * GAP) continue;
      const a = Math.atan2(ex, ez);
      if (!s.n) lay(s, s.lx, s.lz, a);
      lay(s, qx, qz, a, s.delay ? (s.delay += 0.017) : 0);
    }
    s.px = x; s.pz = z;
  }
  /** Quadratic curve through the midpoints of the samples: round even when the finger is fast. */
  function extend(s, x, z) {
    if (Math.hypot(x - s.mx, z - s.mz) < 0.05) return;
    const ax = s.px, az = s.pz, bx = s.mx, bz = s.mz, ex = (bx + x) / 2, ez = (bz + z) / 2;
    for (let k = 1; k <= 4; k++) { const t = k / 4, u = 1 - t; walk(s, u * u * ax + 2 * u * t * bx + t * t * ex, u * u * az + 2 * u * t * bz + t * t * ez); }
    s.mx = x; s.mz = z;
  }

  // ---------- fingers ----------
  function pick(px, py) {
    let best = -1, bd = Math.max(40, ppu * 0.8);
    for (let i = 0; i < top; i++) if (st[i] === STAND) {
      project(X[i], 0, Z[i]); const ax = ray.x, ay = ray.y; project(X[i], 1, Z[i]);
      const vx = ray.x - ax, vy = ray.y - ay, t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1), d = Math.hypot(px - ax - vx * t, py - ay - vy * t);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  const standing = (i) => i >= 0 && st[i] === STAND;
  /** A tap pushes the stone away from the finger, but never out of a row into nothing. */
  function topple(i, px, py) {
    const mid = project(X[i], 0.5, Z[i]), pushX = (mid.x - px) / ppu * 1.6, pushZ = -0.45 + (mid.y - py) / ppu * 0.5;
    const run = (to) => { let n = 0; for (let j = to[i]; standing(j) && n < 5; j = to[j]) n++; return n; }, ahead = run(next), behind = run(prev);
    let s = pushX * fx[i] + pushZ * fz[i] >= 0 ? 1 : -1;
    if ((s > 0 ? ahead : behind) < 4 && (s > 0 ? behind : ahead) > (s > 0 ? ahead : behind)) s = -s;
    trigger(i, s, 0, 1); click(i, 0, 0.6, true);
  }
  function onDown(e) {
    if (finishing || !running) return;
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {}
    touched = true; stopDemo();
    idle = 0; byItself = false;
    const p = { x0: e.clientX, y0: e.clientY, stone: pick(e.clientX, e.clientY), g: 0, s: null };
    strokes.set(e.pointerId, p);
    if (p.stone >= 0) { p.g = gen[p.stone]; wob[p.stone] = 0.4; click(p.stone, 0, 0.22, false); }
    else { ground(p.x0, p.y0); p.s = beginStroke(ray.x, ray.z); first(p.s, ray.x, ray.z); }
  }
  /** The first stone stands under the finger at once; it turns when the line gets a direction. */
  function first(s, x, z) {
    let near = -1, nd = 2.2;
    for (let i = 0; i < top; i++) if (st[i] === STAND) { const d = Math.hypot(X[i] - x, Z[i] - z); if (d < nd) { nd = d; near = i; } }
    lay(s, x, z, near < 0 ? 0.9 : Math.atan2(X[near] - x, Z[near] - z));
  }
  function onMove(e) {
    const p = strokes.get(e.pointerId); if (!p) return;
    idle = 0;
    if (!p.s) {
      if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 14) return;
      if (standing(p.stone) && next[p.stone] < 0) p.s = resumeLine(p.stone);
      else { ground(p.x0, p.y0); p.s = beginStroke(ray.x, ray.z); }
    }
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (list && list.length > 1) for (const q of list) { ground(q.clientX, q.clientY); extend(p.s, ray.x, ray.z); }
    else { ground(e.clientX, e.clientY); extend(p.s, ray.x, ray.z); }
    if (brim) { strokes.delete(e.pointerId); idle = patience(); brim = false; } // no room for more: let it go
  }
  /** Going on from the last stone of a row continues that row. */
  function resumeLine(i) {
    const s = beginStroke(X[i], Z[i]); s.id = line[i]; s.last = i; s.n = 1; s.c = ORDER.indexOf(col[i]);
    return s;
  }
  function endStroke(s) { walk(s, s.mx, s.mz); }
  function onUp(e) {
    const p = strokes.get(e.pointerId); if (!p) return;
    strokes.delete(e.pointerId); idle = 0;
    if (p.s) endStroke(p.s);
    else if (e.type === 'pointerup' && standing(p.stone) && gen[p.stone] === p.g) topple(p.stone, e.clientX, e.clientY);
  }
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
  const onRestore = () => { envRT = null; buildEnv(); shadowsDirty = redraw = true; }; // iPadOS may take the GPU away in the background
  cv.addEventListener('webglcontextrestored', onRestore);
  cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp);

  // ---------- figures that stand by themselves ----------
  /** Two joined volutes (an Euler spiral): the opening picture of the first visit. */
  function volute() {
    const s = beginStroke(0, 0), wide = vw > vh, size = Math.min((wide ? vw : vh * 0.86) / ppu * 0.43, (wide ? vh : vw) / ppu * 0.92), pts = [];
    s.delay = 0.05;
    let x = 0, z = 0;
    for (let t = 0; t < 2.75; t += 0.012) { pts.push([x, z]); x += Math.cos(1.57 * t * t) * 0.012; z += Math.sin(1.57 * t * t) * 0.012; }
    const all = pts.slice(1).reverse().map(([a, b]) => [-a, -b]).concat(pts), c = Math.cos(wide ? -0.62 : 0.85), q = Math.sin(wide ? -0.62 : 0.85);
    all.forEach(([a, b], i) => { const u = (a * c - b * q) * size, v = (a * q + b * c) * size + 0.2; if (!i) { s.px = s.lx = s.mx = u; s.pz = s.lz = s.mz = v; } else walk(s, u, v); });
  }
  function figure() {
    const by = new Map(), ids = [];
    for (let i = 0; i < top; i++) if (st[i] && st[i] !== SINK) ids.push(i);
    ids.sort((a, b) => line[a] - line[b] || born[a] - born[b]);
    for (const i of ids) { if (!by.has(line[i])) by.set(line[i], []); by.get(line[i]).push(Math.round(X[i] * 100), Math.round(Z[i] * 100), Math.round(yawT[i] * 100), col[i]); }
    return [...by.values()];
  }
  function restore(saved) {
    const lines = saved && Array.isArray(saved.lines) ? saved.lines.slice(0, MAX) : []; let n = 0;
    for (const l of lines) {
      if (!Array.isArray(l)) continue;
      const id = ++lineId; let back = -1;
      for (let k = 0; k + 3 < l.length; k += 4) {
        const x = l[k] / 100, z = l[k + 1] / 100, a = l[k + 2] / 100, c = l[k + 3];
        if (![l[k], l[k + 1], l[k + 2], c].every(Number.isFinite) || Math.abs(x) > 30 || Math.abs(z) > 30 || Math.abs(a) > 50) continue;
        if (overlaps(x, z, a, -0.04)) continue; // rounding must not cost a stone
        if (back >= 0 && Math.hypot(X[back] - x, Z[back] - z) > 2.2) back = -1;
        const i = addStone(x, z, a, id, Math.abs(Math.round(c)) % 5, back, 0.05 + Math.min(1.6, n * 0.014)); if (i < 0) return n;
        back = i; n++;
      }
    }
    return n;
  }
  function keep() { const f = figure(); let n = 0; for (const l of f) n += l.length / 4; if (n > 5) lastFig = f; }
  /** Nobody has touched it yet: a small light draws a soft wave, and the row falls by itself. */
  function demo(dt) {
    const g = ghost, u = clamp((g.t += dt * 0.42), 0, 1), e = u * u * (3 - 2 * u), a = vw / ppu * 0.3, b = Math.min(vh / ppu * 0.16, 2.6);
    const x = g.side * a * (2 * e - 1), z = 1 + b * Math.sin(e * 5.6 + 0.4);
    if (!g.s) g.s = beginStroke(x, z); else extend(g.s, x, z);
    glow.position.x = x; glow.position.z = z; glow.visible = true; glowMat.uniforms.k.value = 0.5 * Math.min(1, u * 8, (1 - u) * 8); redraw = true;
    if (u === 1) stopDemo();
  }
  function stopDemo() { if (ghost) { if (ghost.s) endStroke(ghost.s); ghost = null; glow.visible = false; idle = 0.6; redraw = true; } }

  // ---------- frame ----------
  function writeMatrices() {
    let any = false;
    for (let i = 0; i < MAX; i++) {
      if (!dirty[i]) continue;
      dirty[i] = 0; any = true;
      const o = i * 16;
      if (!st[i] || age[i] < 0 && st[i] === STAND) { for (let k = 0; k < 15; k++) M[o + k] = 0; M[o + 13] = -5; M[o + 15] = 1; continue; }
      let a = sg[i] * th[i], y = 0;
      if (wob[i] > 0) a = 0.1 * wob[i] * Math.sin(wob[i] * 34);
      if (st[i] === SINK) { const t = clamp(age[i] / SINKT, 0, 1); y = -1.05 * t * t * (3 - 2 * t); }
      else if (age[i] < RISE) { const t = clamp(age[i] / RISE, 0, 1) - 1; y = -1.06 * (1 - (1 + 2.4 * t * t * t + 1.4 * t * t)); }
      const s = Math.sin(a), c = Math.cos(a), e = a < 0 ? -1 : 1, sy = Math.sin(yaw[i]), cy = Math.cos(yaw[i]), h = e * D / 2;
      // columns: right, up', forward', origin; the foot edge is the hinge, lowered by what the bevel takes away
      M[o] = cy; M[o + 1] = 0; M[o + 2] = -sy;
      M[o + 4] = sy * s; M[o + 5] = c; M[o + 6] = cy * s;
      M[o + 8] = sy * c; M[o + 9] = -s; M[o + 10] = cy * c;
      M[o + 12] = X[i] + sy * h * (1 - c); M[o + 13] = y + h * s - R * (Math.abs(s) + c - 1); M[o + 14] = Z[i] + cy * h * (1 - c); M[o + 15] = 1;
    }
    if (any) { stones.instanceMatrix.needsUpdate = true; stones.count = mirror.count = Math.max(1, top); redraw = shadowsDirty = true; }
  }
  let was = 0;
  function director(dt) {
    // The camera leans a hair towards whatever is falling, and comes home when a wide figure is gone.
    let n = 0, x = 0, z = 0;
    if (fitT > 1 && !strokes.size && !falling && was) { const f = fitT; fitContent(); fitT = Math.min(f, fitT); placeCamera(); }
    was = falling;
    if (falling && !ctx.calm) for (let i = 0; i < top; i++) if (st[i] === FALL && now - fellAt[i] < 0.5) { n++; x += X[i]; z += Z[i]; }
    const on = n ? 1 : 0, k = 1 - Math.exp(-dt * 1.6);
    swayX += ((n ? x / n * 0.035 : 0) - swayX) * k; swayZ += ((n ? z / n * 0.035 : 0) - swayZ) * k; sway += (on - sway) * k;
    if (Math.abs(swayX - swX) + Math.abs(swayZ - swZ) + Math.abs(sway - dolly) + Math.abs(fitT - fit) > 0.0006) {
      swX += (swayX - swX) * k; swZ += (swayZ - swZ) * k; dolly += (sway - dolly) * k; fit += (fitT - fit) * k; placeCamera();
    }
  }
  const patience = () => (touched || mine ? 8 : 4); // seconds before a row falls by itself; her own wait for her
  function autoplay(dt) {
    if (ghost) return demo(dt);
    if (finishing || strokes.size || falling) { if (falling) idle = byItself ? patience() - 1.3 : 0; return; }
    idle += dt;
    if (idle < patience()) return;
    let f = -1;
    for (let i = 0; i < top; i++) if (st[i] === STAND && age[i] >= RISE && (f < 0 || born[i] < born[f])) f = i;
    if (f >= 0) { byItself = true; idle = 0; while (standing(prev[f])) f = prev[f]; trigger(f, next[f] >= 0 ? 1 : -1, 0, 0.5); click(f, 0, 0.4, true); }
    else if (!touched) ghost = { t: 0, s: null, side: ghosts++ % 2 ? -1 : 1 };
  }
  function frame(t) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const raw = (t - last) / 1000, dt = clamp(raw, 0, 0.05); last = t;
    for (acc += dt; acc >= STEP; acc -= STEP) step(STEP);
    autoplay(dt); director(dt); writeMatrices();
    if (finishing && !falling && now > finishing) settle();
    if (!redraw) { seen = slow = 0; return; }
    renderer.shadowMap.needsUpdate = shadowsDirty; shadowsDirty = redraw = false;
    renderer.render(scene, camera);
    if (!fixed && raw < 0.2) { slow += raw; if (++seen === 45) { adapt(slow / seen); seen = slow = 0; } }
  }
  /** Hold the frame rate on old tablets by giving up a little sharpness. Where that does not help (Low Power Mode is 30 fps), take it back and stop. */
  function adapt(avg) {
    if (avg < 0.0215) { before = 0; sharp = quality; return; }
    if (quality > 0.6) { before = before || avg; quality *= 0.82; } else if (before && avg > before * 0.88) { fixed = true; quality = sharp; } else return;   // all the way down before it is judged: a screen counts in whole frames
    sharpness();
  }

  // ---------- ending ----------
  function settle() { if (finishDone) { const f = finishDone; finishDone = null; f(); } }
  const later = (f, ms) => { const id = setTimeout(() => { timers.delete(id); f(); }, ms); timers.add(id); };
  function finish() {
    if (destroyed || finishing) return Promise.resolve();
    stopDemo();
    for (const p of strokes.values()) if (p.s) endStroke(p.s);
    strokes.clear();
    let n = 0, far = 1; midX = midZ = 0;
    for (let i = 0; i < top; i++) if (st[i] === STAND) { n++; midX += X[i]; midZ += Z[i]; }
    if (n) { midX /= n; midZ /= n; }
    for (let i = 0; i < top; i++) if (st[i] === STAND) far = Math.max(far, Math.hypot(X[i] - midX, Z[i] - midZ));
    for (let i = 0; i < top; i++) if (st[i] === STAND) due[i] = now + 0.1 + 0.95 * Math.hypot(X[i] - midX, Z[i] - midZ) / far;
    finishing = now + (n ? 1.5 : 1.2);
    [-5, -2, 2].forEach((k, i) => snd.bell(snd.note(k), 0.3, 0, i * 0.16));
    return new Promise((ok) => { finishDone = ok; later(settle, 2700); });
  }

  function start() { if (running || destroyed) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function pause() { running = false; cancelAnimationFrame(raf); for (const p of strokes.values()) if (p.s) endStroke(p.s); strokes.clear(); }
  function save() { keep(); return lastFig ? { v: 1, lines: lastFig } : null; }
  function destroy() {
    if (destroyed) return;
    pause(); destroyed = true; settle(); for (const id of timers) clearTimeout(id); timers.clear();
    cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onUp); cv.removeEventListener('webglcontextrestored', onRestore);
    // three shares one lookup texture between all renderers, and it would keep each of them alive.
    for (const m of [mat, tableMat]) { const u = renderer.properties.get(m).uniforms; if (u && u.dfgLUT && u.dfgLUT.value) u.dfgLUT.value.dispose(); }
    scene.environment = null; envRT.dispose(); stones.dispose(); mirror.dispose(); geo.dispose(); mat.dispose(); mirrorMat.dispose(); glowGeo.dispose(); glowMat.dispose(); tableGeo.dispose(); tableMat.dispose(); lamp.dispose();
    renderer.dispose(); renderer.forceContextLoss(); cv.remove();
  }

  resize();
  mine = restore(ctx.saved) >= 3;
  if (!mine) volute();
  fitContent(); fit = fitT; placeCamera(); writeMatrices();
  return { start, pause, resume: start, resize, finish, destroy, save };
}

export default { id: 'domino', name: 'Domino', create };
