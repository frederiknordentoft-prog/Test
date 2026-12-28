extends RefCounted
const BITE := 0.2
const SHOVE := 0.8
const WINDS := true
const MAT := Defs.Mat.PLASTIC
const RED := Color(0.9, 0.12, 0.12)
const WHITE := Color(0.96, 0.95, 0.92)
const DARK := Color(0.1, 0.1, 0.12)
const CORE := Color(0.82, 0.72, 0.52)       ## the cotton inside it
const THICK := 0.017
const STEPS := 84

## Coiled on the floor with both handles side by side, the way it is held when nobody skips.
static func build(k: PropKit) -> void:
	k.no_tail()
	for i in STEPS:
		var on := (_way(i + 1) - _way(i)).normalized() * 0.002
		k.rod(_way(i) - on, _way(i + 1) + on, THICK, RED if i / 4 % 2 == 0 else WHITE, {"rough": 0.5})
	for s: float in [1.0, -1.0]:
		var from := Vector3(s * 0.036, 0, 0.2)
		var on := Vector3(s * 0.2, 0, 1.0).normalized()
		k.rod(from - on * 0.035, from + on * 0.012, 0.018, RED, {"top": 0.028})
		k.rod(from, from + on * 0.2, 0.027, DARK, {"top": 0.031, "rough": 0.9})
		for z: float in [0.02, 0.17]:
			k.rod(from + on * (z - 0.014), from + on * (z + 0.014), 0.034, WHITE)
		k.ball(0.036, from + on * 0.205, RED)
	k.wear()
	# frayed: the braid is worn off the cotton, and ends of it curl up along the rope
	for i: int in [9, 28, 45, 59, 72]:
		for j in 3:
			k.rod(_way(i + j), _way(i + j + 1) + (_way(i + j + 1) - _way(i + j)) * 0.12, THICK + [0.0015, 0.003, 0.003][j], CORE, {"top": THICK + [0.003, 0.003, 0.0015][j], "rough": 1.0})
		for j in 6:
			var end := j % 2
			var on: Vector3 = (_way(i + 4) - _way(i - 1)).normalized() * (1.0 if end else -1.0)
			var out := on.cross(Vector3.UP).rotated(on, 0.35 + 1.05 * (j / 2))
			var p := _way(i + 3 * (1 - end)) + out * THICK * 0.9
			for s in 3:       # over the bare spot and up off the rope
				var q: Vector3 = p + on * 0.019 + out * float([0.003, 0.004, 0.007][s]) + on.cross(out) * 0.005 * (j - 2.5)
				k.rod(p, q, 0.005 - 0.0008 * s, [RED, WHITE, CORE][j / 2], {"rough": 1.0})
				p = q
	k.solid_box(Vector3(0.48, 0.055, 0.46), Vector3(0, 0.0, -0.07))
	k.solid_box(Vector3(0.17, 0.06, 0.24), Vector3(0, 0, 0.3))
	k.grip_a(Vector3(0, 0, 0.3), Vector3(0, 0, -1), Vector3(0, -1, 0))

## Twice round and a little narrower the second time, from the one handle to the other.
static func _way(i: int) -> Vector3:
	var t := i / float(STEPS)
	var a := t * TAU * 2.0
	var r := lerpf(0.235, 0.175, t) * lerpf(1.0, 0.0, pow(absf(t * 2.0 - 1.0), 14.0))
	var mouth := Vector3(lerpf(-0.03, 0.03, t), 0, 0.17)
	var round_ := Vector3(-sin(a) * r, lerpf(-0.012, 0.012, smoothstep(0.4, 0.6, t)), -0.07 + cos(a) * r)
	return round_.lerp(mouth, pow(absf(t * 2.0 - 1.0), 14.0))

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.054, 0.054, 0.18), Vector3(s * 0.07, 0, 0.27), DARK, {"rot": Vector3(0, s * 14, 0)})
		k.piece(Vector3(0.062, 0.062, 0.04), Vector3(s * 0.1, 0, 0.38), RED, {"rot": Vector3(0, s * 14, 0)})
	for i in 14:
		var a := TAU * i / 14.0
		k.piece(Vector3(0.09, 0.034, 0.034), Vector3(sin(a) * (0.2 + 0.03 * (i % 2)), 0.01 * (i % 3), -0.07 + cos(a) * 0.22), RED if i % 2 == 0 else WHITE, {"rot": Vector3(0, rad_to_deg(a) + 12 * (i % 3), 0)})
