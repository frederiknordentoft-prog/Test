extends Node
## Makes every impact sound in two layers, material and body, four variants of each, always the same ones.
##   godot --headless --path game res://tools/gen_audio.tscn
## Real recordings in audio/recorded/<material>/ win over these (see ImpactAudio).

const RATE := 32000
const VARIANTS := 4
## partials (Hz), ring (s), noise (0..1), noise ring (s), noise cut (Hz)
const MATERIAL := {
	"wood": [[190.0, 410.0, 690.0, 1130.0], 0.10, 0.7, 0.035, 2600.0],
	"metal": [[320.0, 870.0, 1710.0, 2830.0, 4210.0], 0.55, 0.35, 0.02, 7000.0],
	"glass": [[1900.0, 3100.0, 4700.0, 6900.0], 0.28, 0.8, 0.09, 11000.0],
	"ceramic": [[900.0, 1650.0, 2900.0, 4300.0], 0.13, 0.8, 0.06, 7000.0],
	"plastic": [[260.0, 610.0, 1240.0], 0.06, 0.7, 0.03, 3600.0],
	"paper": [[], 0.0, 1.0, 0.09, 4200.0],
	"fabric": [[110.0], 0.05, 0.8, 0.07, 900.0],
	"soil": [[90.0], 0.06, 0.9, 0.1, 1300.0],
}


func _ready() -> void:
	var rng := RandomNumberGenerator.new()
	for m: String in MATERIAL:
		var d: Array = MATERIAL[m]
		for v in VARIANTS:
			rng.seed = hash(m) + v
			_save("%s_%d" % [m, v], _hit(rng, d[0], d[1], d[2], d[3], d[4], 0.8))
	for v in VARIANTS:
		rng.seed = 7000 + v
		_save("body_%d" % v, _body(rng, 1.0))
		_save("heavy_%d" % v, _body(rng, 1.7))
		_save("whoosh_%d" % v, _whoosh(rng))
		_save("floor_%d" % v, _thud(rng))
		_save("step_%d" % v, _hit(rng, [130.0], 0.03, 0.6, 0.02, 1500.0, 0.35))
		_save("creak_%d" % v, _creak(rng))
		rng.seed = 9000 + v
		_save("snap_%d" % v, _snap(rng))
	_save("hiss_0", _hiss(rng))
	_save("gas_0", _gas(rng))
	_save("blast_0", _blast(rng, 1.0))
	_save("blast_1", _blast(rng, 0.85))
	rng.seed = 8100
	_save("motor_idle", _motor(rng, 34, 0.55), true)
	_save("motor_cut", _motor(rng, 112, 1.0), true)
	_save("whine_idle", _whine(rng, 0.25), true)
	_save("whine_cut", _whine(rng, 1.0), true)
	_guns(rng)
	for v in VARIANTS:
		rng.seed = 9000 + v
		_save("crash_glass_%d" % v, _crash(rng, MATERIAL["glass"], 22, 0.75))
		_save("crash_ceramic_%d" % v, _crash(rng, MATERIAL["ceramic"], 14, 0.5))
		_save("crash_wood_%d" % v, _crash(rng, MATERIAL["wood"], 9, 0.4))
		_save("can_%d" % v, _tin(rng))
		_save("zap_%d" % v, _zap(rng))
	for v in VARIANTS:
		rng.seed = 9500 + v
		_save("rip_%d" % v, _rip(rng))
	for v in VARIANTS:
		rng.seed = 11000 + v
		_save("pop_%d" % v, _pop(rng))
		_save("bang_%d" % v, _bang(rng))
	rng.seed = 12000
	_save("fuse_0", _fuse(rng))
	_save("buzz_idle", _motor(rng, 52, 0.7), true)
	_save("buzz_cut", _motor(rng, 176, 1.0), true)
	_save("flame_idle", _flame(rng, 0.0), true)
	_save("flame_cut", _flame(rng, 1.0), true)
	_save("burns", _burns(rng), true)
	get_tree().quit()


func _env(t: float, ring: float) -> float:
	return minf(t / 0.0015, 1.0) * exp(-t / maxf(ring, 0.001))


func _hit(rng: RandomNumberGenerator, partials: Array, ring: float, noise: float, noise_ring: float, cut: float, gain: float) -> PackedFloat32Array:
	var n := int(RATE * clampf(maxf(ring, noise_ring) * 5.0, 0.12, 1.4))
	var out := PackedFloat32Array()
	out.resize(n)
	var f: Array[float] = []
	var a: Array[float] = []
	for i in partials.size():
		f.append(float(partials[i]) * rng.randf_range(0.93, 1.07))
		a.append(rng.randf_range(0.5, 1.0) / (1.0 + i * 0.6))
	var lp := 0.0
	var k := 1.0 - exp(-TAU * cut / RATE)
	for s in n:
		var t := s / float(RATE)
		var x := 0.0
		for i in f.size():
			x += sin(TAU * f[i] * t) * a[i] * _env(t, ring / (1.0 + i * 0.35))
		lp += (rng.randf_range(-1.0, 1.0) - lp) * k
		x = x * 0.5 + lp * noise * _env(t, noise_ring) * 1.6
		out[s] = tanh(x * 1.3) * gain
	return out


## Meat and cloth: a low drop in pitch under a dull slap.
func _body(rng: RandomNumberGenerator, weight: float) -> PackedFloat32Array:
	var n := int(RATE * 0.34 * weight)
	var out := PackedFloat32Array()
	out.resize(n)
	var f0 := rng.randf_range(135.0, 160.0) / weight
	var ph := 0.0
	var lp := 0.0
	var k := 1.0 - exp(-TAU * rng.randf_range(900.0, 1300.0) / RATE)
	for s in n:
		var t := s / float(RATE)
		ph += TAU * f0 * (0.42 + 0.58 * exp(-t * 22.0)) / RATE
		lp += (rng.randf_range(-1.0, 1.0) - lp) * k
		out[s] = tanh((sin(ph) * _env(t, 0.075 * weight) * 1.5 + lp * _env(t, 0.03) * 2.2) * 1.2) * 0.95
	return out


func _thud(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var out := _body(rng, 2.0)
	var lp := 0.0
	for s in out.size():
		var t := s / float(RATE)
		lp += (rng.randf_range(-1.0, 1.0) - lp) * 0.08
		out[s] = clampf(out[s] * 0.8 + lp * exp(-t * 9.0) * 0.9, -1.0, 1.0)
	return out


func _whoosh(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n := int(RATE * 0.26)
	var out := PackedFloat32Array()
	out.resize(n)
	var lp := 0.0
	var hp := 0.0
	var peak := rng.randf_range(0.45, 0.6)
	for s in n:
		var x := s / float(n)
		var e := exp(-pow((x - peak) / 0.19, 2.0))
		var cut := lerpf(350.0, 1900.0, e)
		lp += (rng.randf_range(-1.0, 1.0) - lp) * (1.0 - exp(-TAU * cut / RATE))
		hp += (lp - hp) * 0.02
		out[s] = (lp - hp) * e * 1.5
	return out


func _creak(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n := int(RATE * 0.22)
	var out := PackedFloat32Array()
	out.resize(n)
	var f := rng.randf_range(240.0, 330.0)
	var ph := 0.0
	for s in n:
		var x := s / float(n)
		ph += TAU * f * (1.0 + 0.35 * x) / RATE
		var saw := fposmod(ph / TAU, 1.0) * 2.0 - 1.0
		out[s] = tanh(saw * sin(ph * 0.043) * 2.0) * sin(x * PI) * 0.35
	return out


## Steel that gives: two dry cracks right after one another, a ring that drops as the metal bends, and grit out of the joint.
func _snap(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n := int(RATE * 0.42)
	var out := PackedFloat32Array()
	out.resize(n)
	var second := rng.randf_range(0.028, 0.045)
	var f := rng.randf_range(640.0, 820.0)
	var ph: Array[float] = [0.0, 0.0, 0.0]
	var times: Array[float] = [1.0, 2.37, 4.13]
	var lp := 0.0
	for s in n:
		var t := s / float(RATE)
		var u := t - second
		var w := rng.randf_range(-1.0, 1.0)
		lp += (w - lp) * 0.55
		var crack := _env(t, 0.004) + (_env(u, 0.009) * 1.3 if u > 0.0 else 0.0)
		var ring := 0.0
		for i in 3:
			ph[i] += TAU * f * times[i] * (0.62 + 0.38 * exp(-maxf(u, 0.0) * 26.0)) / RATE
			ring += sin(ph[i]) * _env(t if u < 0.0 else u, 0.085 / (1.0 + i * 0.7)) / (1.0 + i * 0.5)
		var grit := w * (exp(-maxf(u, 0.0) * 14.0) if u > 0.0 and rng.randf() < 0.1 else 0.0)
		out[s] = tanh((lp * crack * 3.2 + ring * 0.9 + grit * 0.7) * 1.3) * 0.95
	return out


## A limb torn out of its joint: the plate shrieks as it is drawn out, the bolt goes with a clang, and the loose wires crackle after it.
func _rip(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n := int(RATE * 0.75)
	var out := PackedFloat32Array()
	out.resize(n)
	var goes := rng.randf_range(0.085, 0.11)
	var f := rng.randf_range(520.0, 640.0)
	var ph := 0.0
	var lp := 0.0
	var on := 0.0
	var clang: Array[float] = [210.0, 533.0, 1187.0, 2310.0, 3870.0]
	for s in n:
		var t := s / float(RATE)
		var u := t - goes
		var w := rng.randf_range(-1.0, 1.0)
		lp += (w - lp) * 0.6
		ph += TAU * f * (1.0 + 2.6 * minf(t / goes, 1.0)) * (1.0 + 0.09 * lp) / RATE
		var shriek := (fposmod(ph / TAU, 1.0) * 2.0 - 1.0 + lp * 0.8) * minf(t / 0.004, 1.0) * (0.75 if u < 0.0 else exp(-u * 45.0))
		var ring := 0.0
		if u > 0.0:
			for i in 5:
				ring += sin(TAU * clang[i] * (1.0 + 0.05 * exp(-u * 30.0)) * u) * _env(u, 0.2 / (1.0 + i * 0.6)) / (1.0 + i * 0.35)
			if s % 260 == 0:
				on = 1.0 if rng.randf() < 0.3 else 0.0
		var crackle := w * on * exp(-u * 4.5) if u > 0.03 else 0.0
		out[s] = tanh((shriek * 0.9 + ring * 1.5 + lp * (_env(u, 0.012) * 3.0 if u > 0.0 else 0.0) + crackle * 0.55) * 1.2) * 0.95 * minf(1.0, (n - s) / 1500.0)
	return out


## It breaks, and the pieces come down: one hard blow and `many` small ones after it, higher and weaker the later they are.
func _crash(rng: RandomNumberGenerator, d: Array, many: int, over: float) -> PackedFloat32Array:
	var out := _hit(rng, d[0], d[1] * 0.8, d[2], d[3] * 1.6, d[4], 0.9)
	out.resize(int(RATE * (over + 0.35)))
	for i in many:
		var at := over * pow(rng.randf(), 1.6)
		var up := rng.randf_range(1.0, 1.7)
		var bit := _hit(rng, (d[0] as Array).map(func(f: float) -> float: return f * up), d[1] * 0.3, d[2] * 0.7, d[3] * 0.4, d[4], rng.randf_range(0.15, 0.5) * (1.0 - 0.6 * at / over))
		var from := int(at * RATE)
		for s in mini(bit.size(), out.size() - from):
			out[from + s] = clampf(out[from + s] + bit[s], -1.0, 1.0)
	return out


## A full tin against something hard: short and hollow, and once more as it rolls over.
func _tin(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var out := _hit(rng, [520.0, 1340.0, 2450.0], 0.07, 0.5, 0.012, 5000.0, 0.8)
	var again := _hit(rng, [560.0, 1410.0, 2600.0], 0.04, 0.4, 0.008, 5000.0, 0.35)
	var from := int(RATE * rng.randf_range(0.07, 0.12))
	out.resize(maxi(out.size(), from + again.size()))
	for s in again.size():
		out[from + s] = clampf(out[from + s] + again[s], -1.0, 1.0)
	return out


## A light tube that goes out: mains hum that stutters and dies.
func _zap(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n := int(RATE * 0.42)
	var out := PackedFloat32Array()
	out.resize(n)
	var on := 1.0
	for s in n:
		if s % 700 == 0:
			on = 1.0 if rng.randf() < 0.65 else 0.1
		var t := s / float(RATE)
		out[s] = tanh((sin(TAU * 100.0 * t) + sin(TAU * 1300.0 * t) * 0.4) * 3.0 + rng.randf_range(-1.0, 1.0)) * on * exp(-t * 7.0) * 0.4
	return out


func _hiss(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n := int(RATE * 0.4)
	var out := PackedFloat32Array()
	out.resize(n)
	var lp := 0.0
	for s in n:
		var w := rng.randf_range(-1.0, 1.0)
		lp += (w - lp) * 0.25
		out[s] = (w - lp) * 0.4 * minf(1.0, minf(s, n - s) / 800.0)
	return out


## A valve that has let go: it starts at once and climbs until the bottle leaves, 0.8 s.
func _gas(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n := int(RATE * 1.1)
	var out := PackedFloat32Array()
	out.resize(n)
	var lp := 0.0
	var lp2 := 0.0
	var ph := 0.0
	for s in n:
		var x := float(s) / n
		var w := rng.randf_range(-1.0, 1.0)
		lp += (w - lp) * lerpf(0.55, 0.9, x)
		lp2 += (lp - lp2) * 0.12
		ph += TAU * lerpf(900.0, 2300.0, x * x) / RATE
		out[s] = tanh((lp - lp2) * lerpf(0.5, 1.3, x) + sin(ph) * 0.16 * x) * 0.75 * minf(1.0, minf(s / 300.0, (n - s) / 2500.0))
	return out


## A crack, a low thump that falls, and rubble after it.
func _blast(rng: RandomNumberGenerator, low: float) -> PackedFloat32Array:
	var n := int(RATE * 1.3)
	var out := PackedFloat32Array()
	out.resize(n)
	var lp := 0.0
	var ph := 0.0
	for s in n:
		var t := float(s) / RATE
		var w := rng.randf_range(-1.0, 1.0)
		lp += (w - lp) * lerpf(0.5, 0.04, minf(t * 3.0, 1.0))
		ph += TAU * low * (34.0 + 90.0 * exp(-t * 14.0)) / RATE
		var rubble := lp * 1.6 * exp(-t * 3.2) * (0.6 + 0.4 * sin(t * 47.0) * sin(t * 71.0))
		out[s] = tanh(w * exp(-t * 90.0) * 1.2 + sin(ph) * 2.2 * exp(-t * 4.5) + rubble) * 0.95 * minf(1.0, (n - s) / 3000.0)
	return out


func _guns(rng: RandomNumberGenerator) -> void:
	for v in VARIANTS:
		rng.seed = 8200 + v
		_save("shot_pistol_%d" % v, _shot(rng, 150.0, 0.045, 0.3, 0.62))
		_save("click_%d" % v, _hit(rng, [1450.0, 3300.0], 0.012, 0.5, 0.004, 7000.0, 0.4))
		var brass := _hit(rng, [4100.0, 6300.0, 8800.0], 0.07, 0.2, 0.004, 11000.0, 0.22)
		var late := PackedFloat32Array()
		late.resize(int(RATE * rng.randf_range(0.36, 0.46)))      # it has to come down first
		late.append_array(brass)
		_save("casing_%d" % v, late)
		_save("shot_shotgun_%d" % v, _shot(rng, 105.0, 0.085, 0.5, 0.78))
		var rack := _hit(rng, [620.0, 1500.0, 2700.0], 0.03, 0.8, 0.02, 6000.0, 0.45)
		rack.resize(int(RATE * 0.13))
		rack.append_array(_hit(rng, [760.0, 1800.0, 3100.0], 0.035, 0.8, 0.016, 6500.0, 0.6))
		_save("pump_%d" % v, rack)
		_save("shot_nail_%d" % v, _nail(rng))


## A puff of air, a clack, and the nail that is in.
func _nail(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var out := _hit(rng, [310.0, 840.0, 2100.0], 0.022, 1.1, 0.008, 5200.0, 0.5)
	for s in out.size():
		out[s] += rng.randf_range(-1.0, 1.0) * 0.16 * exp(-s / float(RATE) * 55.0)
	return out


## Short, dry and heavy: a crack, a thump that falls from `low` Hz, and next to no room after it.
func _shot(rng: RandomNumberGenerator, low: float, crack: float, long: float, gain: float) -> PackedFloat32Array:
	var n := int(RATE * long)
	var out := PackedFloat32Array()
	out.resize(n)
	var lp := 0.0
	var ph := 0.0
	var f := low * rng.randf_range(0.95, 1.05)
	for s in n:
		var t := s / float(RATE)
		var w := rng.randf_range(-1.0, 1.0)
		lp += (w - lp) * lerpf(0.7, 0.08, minf(t / crack, 1.0))
		ph += TAU * f * (0.35 + 0.65 * exp(-t * 30.0)) / RATE
		out[s] = tanh((w * exp(-t * 260.0) * 0.9 + lp * 2.0 * exp(-t / crack) + sin(ph) * 1.8 * exp(-t * 15.0)) * 1.3) * gain * minf(1.0, (n - s) / 1200.0)
	return out


## A small two-stroke, a second of it that goes round: `pops` bangs, no two alike, through a tin silencer.
func _motor(rng: RandomNumberGenerator, pops: int, hard: float) -> PackedFloat32Array:
	var n := RATE
	var out := PackedFloat32Array()
	out.resize(n)
	var each := n / pops
	for k in pops:
		var loud := rng.randf_range(0.75, 1.0)
		var tone := rng.randf_range(0.96, 1.04)
		var lp := 0.0
		for s in each * 3:                   # it rings on into the next
			var t := float(s) / RATE
			lp += (rng.randf_range(-1.0, 1.0) - lp) * 0.35
			var v := (sin(TAU * 95.0 * tone * t) * 0.9 + sin(TAU * 310.0 * tone * t) * 0.5 * hard + sin(TAU * 780.0 * tone * t) * 0.28 * hard + lp * 0.9) * exp(-t * (38.0 + 45.0 * hard))
			var i := (k * each + s) % n
			out[i] += v * loud
	for s in n:
		out[s] = tanh(out[s] * 1.3) * 0.6
	return out


## An electric one with a disc on it, half a second that goes round: only whole numbers of hertz x 2, so it does not click.
func _whine(rng: RandomNumberGenerator, hard: float) -> PackedFloat32Array:
	var n := RATE / 2
	var out := PackedFloat32Array()
	out.resize(n)
	var grit := PackedFloat32Array()
	for s in n:
		grit.append(rng.randf_range(-1.0, 1.0))
	for s in n:
		var t := float(s) / RATE
		var v := 0.0
		for h: Array in [[220.0, 0.5], [440.0, 0.35], [886.0, 0.3], [1330.0, 0.22 * hard], [2218.0, 0.2 * hard], [3546.0, 0.12 * hard]]:
			v += sin(TAU * float(h[0]) * t) * float(h[1])
		out[s] = tanh((v + (grit[s] - grit[(s + 1) % n]) * 0.22 * hard) * (0.8 + 0.2 * sin(TAU * 50.0 * t))) * 0.5
	return out


## A ball leaves its paper tube.
func _pop(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var out := _hit(rng, [150.0, 300.0], 0.05, 0.9, 0.04, 1800.0, 0.8)
	var up := _whoosh(rng)
	out.resize(maxi(out.size(), up.size()))
	for s in up.size():
		out[s] = clampf(out[s] + up[s] * 0.5, -1.0, 1.0)
	return out


## And bursts: a dry crack that drops, and a handful of small ones after it.
func _bang(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n := int(RATE * 0.5)
	var out := PackedFloat32Array()
	out.resize(n)
	var lp := 0.0
	var ph := 0.0
	var f := rng.randf_range(80.0, 110.0)
	var spit := 0.0
	for s in n:
		var t := s / float(RATE)
		var w := rng.randf_range(-1.0, 1.0)
		lp += (w - lp) * lerpf(0.7, 0.15, minf(t * 8.0, 1.0))
		ph += TAU * (f + 160.0 * exp(-t * 40.0)) / RATE
		if t > 0.05 and rng.randf() < 0.0016:
			spit = rng.randf_range(0.3, 0.8)
		spit *= 0.985
		out[s] = tanh((lp * 2.2 * exp(-t * 26.0) + sin(ph) * 1.4 * exp(-t * 20.0) + w * spit * exp(-t * 6.0)) * 1.2) * 0.85
	return out


## Sputters for 0.8 s, quicker and quicker.
func _fuse(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n := int(RATE * 0.85)
	var out := PackedFloat32Array()
	out.resize(n)
	var lp := 0.0
	var loud := 0.0
	for s in n:
		var x := float(s) / n
		var w := rng.randf_range(-1.0, 1.0)
		lp += (w - lp) * 0.3
		if rng.randf() < lerpf(0.002, 0.008, x):
			loud = rng.randf_range(0.4, 1.0)
		loud = maxf(loud * 0.996, 0.22)
		out[s] = (w - lp) * loud * 0.7 * minf(1.0, minf(s, n - s) / 500.0)
	return out


## Noise that goes round without a click: the end of it fades into what came before the beginning.
func _round(rng: RandomNumberGenerator, n: int, cut: float) -> PackedFloat32Array:
	var over := n / 5
	var raw := PackedFloat32Array()
	var lp := 0.0
	for s in n + over:
		lp += (rng.randf_range(-1.0, 1.0) - lp) * cut
		raw.append(lp)
	var out := raw.slice(over)
	for s in over:
		var x := float(s) / over
		out[n - over + s] = raw[n + s] * (1.0 - x) + raw[s] * x
	return out


## Gas that burns at a nozzle: a thin hiss, and a deep flutter under it when it is wide open.
func _flame(rng: RandomNumberGenerator, wide: float) -> PackedFloat32Array:
	var n := RATE
	var thin := _round(rng, n, 0.5)
	var deep := _round(rng, n, 0.045)
	for s in n:
		var t := s / float(RATE)
		var flutter := 0.75 + 0.15 * sin(TAU * 17.0 * t) + 0.1 * sin(TAU * 29.0 * t)
		thin[s] = tanh(thin[s] * lerpf(0.5, 0.35, wide) + deep[s] * 5.5 * wide * flutter) * 0.6
	return thin


## Cardboard on fire: a low murmur with cracks in it.
func _burns(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n := RATE * 2
	var out := _round(rng, n, 0.05)
	for s in n:
		out[s] *= 1.6
	for i in 26:
		var bit := _hit(rng, [rng.randf_range(900.0, 2400.0)], 0.01, 0.9, 0.008, 6000.0, rng.randf_range(0.2, 0.7))
		var from := rng.randi() % n
		for s in mini(bit.size(), 1500):
			out[(from + s) % n] = clampf(out[(from + s) % n] + bit[s], -1.0, 1.0)
	return out


func _save(file: String, data: PackedFloat32Array, round := false) -> void:
	var bytes := PackedByteArray()
	bytes.resize(data.size() * 2)
	for i in data.size():
		bytes.encode_s16(i * 2, int(clampf(data[i], -1.0, 1.0) * 32000.0))
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = RATE
	w.data = bytes
	if round:
		w.loop_mode = AudioStreamWAV.LOOP_FORWARD
		w.loop_end = data.size()
	DirAccess.make_dir_recursive_absolute("res://audio/generated")
	ResourceSaver.save(w, "res://audio/generated/%s.res" % file)
