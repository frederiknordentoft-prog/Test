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
	_save("hiss_0", _hiss(rng))
	_save("gas_0", _gas(rng))
	_save("blast_0", _blast(rng, 1.0))
	_save("blast_1", _blast(rng, 0.85))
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


func _save(file: String, data: PackedFloat32Array) -> void:
	var bytes := PackedByteArray()
	bytes.resize(data.size() * 2)
	for i in data.size():
		bytes.encode_s16(i * 2, int(clampf(data[i], -1.0, 1.0) * 32000.0))
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = RATE
	w.data = bytes
	DirAccess.make_dir_recursive_absolute("res://audio/generated")
	ResourceSaver.save(w, "res://audio/generated/%s.res" % file)
