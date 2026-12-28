extends RefCounted
const BITE := 0.1
const SHOVE := 0.8
const MAT := Defs.Mat.PLASTIC
const GREEN := Color(0.2, 0.78, 0.25)
const TUBES: Array[Color] = [GREEN, Color(0.95, 0.42, 0.08), Color(0.62, 0.2, 0.75)]
const DARK := Color(0.1, 0.1, 0.12)
const STEEL := Color(0.75, 0.76, 0.78)
const HALF := 0.33                    ## from the middle to the rings the tubes are clipped to
const STEPS := 28
const THICK := 0.019

## Three rubber tubes between two handles that are triangles of webbing: that is what tells it from a skipping rope.
static func build(k: PropKit) -> void:
	k.no_tail()
	for j in 3:
		for i in STEPS:
			var on := (_tube(j, i + 1) - _tube(j, i)).normalized() * 0.002
			k.rod(_tube(j, i) - on, _tube(j, i + 1) + on, THICK, TUBES[j], {"rough": 0.35})
	for s: float in [1.0, -1.0]:
		k.cyl(0.042, 0.05, Vector3(0, 0, s * (HALF + 0.005)), DARK, {"rot": Vector3(90, 0, 0)})
		k.ring(0.038, 0.016, Vector3(0, 0, s * (HALF + 0.05)), STEEL, {"metal": 0.8, "rough": 0.3})
		for x: float in [1.0, -1.0]:
			var a := Vector3(x * 0.008, 0, s * (HALF + 0.06))
			var b := Vector3(x * 0.09, 0, s * (HALF + 0.18))
			k.box(Vector3(0.03, 0.03, a.distance_to(b) + 0.02), (a + b) * 0.5, DARK, {"rot": Vector3(0, rad_to_deg(atan2(b.x - a.x, b.z - a.z)), 0), "bevel": 0.004, "rough": 0.9})
			k.cyl(0.034, 0.026, Vector3(x * 0.09, 0, s * (HALF + 0.185)), GREEN, {"rot": Vector3(0, 0, 90)})
		k.cyl(0.029, 0.16, Vector3(0, 0, s * (HALF + 0.185)), DARK.lightened(0.12), {"rot": Vector3(0, 0, 90), "rough": 1.0})
	k.wear()
	# worn through: the rubber has gone pale and cracked across
	for w: Array in [[0, 9], [1, 17], [2, 12], [1, 6]]:
		k.rod(_tube(w[0], int(w[1]) - 1), _tube(w[0], int(w[1]) + 2), THICK + 0.002, Color(0.95, 0.94, 0.88))
		for i: int in [-1, 1]:
			var at := _tube(w[0], w[1]).lerp(_tube(w[0], int(w[1]) + 1), 0.5 + 0.7 * i)
			var on := (_tube(w[0], int(w[1]) + 1) - _tube(w[0], w[1])).normalized()
			k.rod(at - on * 0.005, at + on * 0.005, THICK + 0.005, DARK)
	k.solid_box(Vector3(0.24, 0.05, HALF * 2.0))
	for s: float in [1.0, -1.0]:
		k.solid_box(Vector3(0.2, 0.06, 0.21), Vector3(0, 0, s * (HALF + 0.11)))
	k.grip_a(Vector3(0, 0, HALF + 0.03), Vector3(0, 0, -1), Vector3(0, -1, 0))

static func _tube(j: int, i: int) -> Vector3:
	var t := i / float(STEPS)
	var out := sin(t * PI)
	return Vector3((j - 1) * (0.016 + 0.062 * out) + sin(t * TAU) * 0.055, 0.004 * j - 0.004, lerpf(HALF, -HALF, t))

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.16, 0.04, 0.04), Vector3(0.03 * s, 0, s * 0.43), DARK, {"rot": Vector3(0, 12, 0)})
		k.piece(Vector3(0.03, 0.026, 0.13), Vector3(0.07 * s, 0, s * 0.36), DARK, {"rot": Vector3(0, 35 * s, 0)})
		k.piece(Vector3(0.03, 0.026, 0.13), Vector3(-0.05 * s, 0, s * 0.35), DARK, {"rot": Vector3(0, -30 * s, 0)})
	for i in 9:
		k.piece(Vector3(0.036, 0.036, 0.17), Vector3(0.11 * (i % 3 - 1), 0.01 * (i % 2), 0.19 * (i / 3 - 1)), TUBES[i % 3], {"rot": Vector3(0, [25, -18, 40, -35][i % 4], 0), "rough": 0.35})
