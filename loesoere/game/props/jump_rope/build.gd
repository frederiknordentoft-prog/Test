extends RefCounted
const BITE := 0.8
const MAT := Defs.Mat.PLASTIC
const RED := Color(0.9, 0.12, 0.12)
const WHITE := Color(0.96, 0.95, 0.92)
const DARK := Color(0.1, 0.1, 0.12)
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
	# frayed through to the core: dark bands with loose threads
	for a: Array in [[13, 40.0], [35, -35.0], [58, 20.0], [70, 60.0]]:
		var at := _way(a[0])
		var on := (_way(int(a[0]) + 1) - at).normalized()
		k.rod(at - on * 0.03, at + on * 0.03, THICK + 0.004, DARK)
		for j in 3:
			k.rod(at, at + on.rotated(Vector3.UP, deg_to_rad(float(a[1]) + 60.0 * j)) * 0.065, 0.008, WHITE.darkened(0.15), {"top": 0.003})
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
