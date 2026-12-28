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
