extends RefCounted
const BITE := 0.75
const SHOVE := 1.0
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"wood_stick"]
const Bits := preload("res://props/stand_mixer/build.gd")
const BEECH := Color(0.87, 0.7, 0.46)
const EDGE := Color(0.62, 0.42, 0.22)
const RED := Color(0.72, 0.1, 0.07)
const CRUST := Color(0.72, 0.42, 0.14)
const CHEESE := Color(0.98, 0.79, 0.27)
const SAUCE := Color(0.8, 0.17, 0.05)
const SALAMI := Color(0.6, 0.09, 0.07)
const BASIL := Color(0.16, 0.45, 0.12)
const CHAR := Color(0.13, 0.07, 0.04)
const SHAFT_TOP := Transform3D(Vector3(1, 0, 0), Vector3(0, 0, -1), Vector3(0, 1, 0), Vector3(0, 0, -0.12))   ## its line runs on to +Z, +Z of it is up
const MID := Vector3(0, 0, 0.42)       ## the middle of the blade

## Lies as it lies on the counter: the blade to +Z with a baked-on pizza, one slice short, on it.
## (Boxes are a hair rougher than the rest: PropKit loses a box that shares its surface with something round.)
static func build(k: PropKit) -> void:
	k.cyl(0.195, 0.018, MID, BEECH, {"sides": 28})
	k.ring(0.203, 0.02, MID, EDGE)
	k.box(Vector3(0.11, 0.018, 0.14), Vector3(0, 0, 0.22), BEECH, {"bevel": 0.002, "rough": 0.8})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.07, 0.018, 0.19), Vector3(s * 0.065, 0, 0.24), BEECH, {"rot": Vector3(0, s * 38, 0), "bevel": 0.002, "rough": 0.8})
		k.box(Vector3(0.024, 0.024, 0.2), Vector3(s * 0.093, 0, 0.215), EDGE, {"rot": Vector3(0, s * 38, 0), "rough": 0.8})
	k.rod(Vector3(0, 0, 0.3), Vector3(0, 0, -0.46), 0.02, EDGE.lightened(0.12), {"top": 0.018})
	k.box(Vector3(0.06, 0.036, 0.12), Vector3(0, 0, 0.2), EDGE, {"bevel": 0.012, "rough": 0.8})
	k.rod(Vector3(0, 0, -0.44), Vector3(0, 0, -0.63), 0.023, RED, {"rough": 0.9})
	k.ball(0.028, Vector3(0, 0, -0.635), EDGE)
	var on := Transform3D(Basis.IDENTITY, MID + Vector3.UP * 0.009)
	k.stack(1)
	pizza(k, on, 100, 325)
	k.stack(2)
	pizza(k, on, 35, 100)          # there until the last blow
	k.wear()
	# another slice has gone, the board is burnt black where it lay, and split; so is the shaft
	var board := Bits.lathe(Transform3D(Basis.IDENTITY, MID + Vector3.UP * 0.0105), [])
	Bits.sheet(k, Bits.blob(0.062, 0.35, 6, Vector2(0.1, 0.07), Vector2(1.0, 1.0)), board, CHAR.lightened(0.15), {"rough": 1.0})
	Bits.sheet(k, Bits.blob(0.03, 0.4, 9, Vector2(0.015, 0.13)), board, CHAR.lightened(0.15), {"rough": 1.0})
	Bits.crack(k, board, [Vector2(0.03, 0.03), Vector2(0.09, 0.075), Vector2(0.14, 0.13)], 0.005, Color(0.03, 0.02, 0.01))
	Bits.crack(k, board, [Vector2(-0.01, 0.185), Vector2(0.01, 0.1), Vector2(0.03, 0.03)], 0.005, Color(0.03, 0.02, 0.01))
	Bits.sheet(k, Bits.blob(0.035, 0.35, 2, Vector2(-0.085, -0.03)), Bits.lathe(Transform3D(Basis.IDENTITY, on.origin + Vector3.UP * 0.0265), []), CHAR.lightened(0.05), {"rough": 1.0})
	Bits.sheet(k, Bits.blob(0.022, 0.35, 5, Vector2(-0.03, 0.09)), Bits.lathe(Transform3D(Basis.IDENTITY, on.origin + Vector3.UP * 0.0265), []), CHAR.lightened(0.05), {"rough": 1.0})
	for i in 5:
		k.ball(0.007 + 0.002 * (i % 2), on.origin + Vector3(0.05 + 0.025 * i, 0.004, 0.15 - 0.05 * ((i * 2) % 4)), CRUST)
	var shaft := Bits.lathe(SHAFT_TOP, [Vector2(0.0195, 0.0), Vector2(0.0195, -0.22)])
	Bits.sheet(k, Bits.torn_edge(PackedVector2Array([Vector2(-0.02, 0.05), Vector2(0.02, 0.06), Vector2(0.016, 0.12), Vector2(0.0, 0.17), Vector2(-0.016, 0.11)]), 0.003, 3, 0.012), shaft, Color(0.98, 0.88, 0.68), {"rough": 0.9}, 0.012)
	for c: Array in [[Vector2(-0.018, 0.0), Vector2(-0.016, 0.1), Vector2(0.004, 0.2)], [Vector2(0.02, 0.03), Vector2(0.018, 0.13)]]:
		Bits.crack(k, shaft, c, 0.004, CHAR)
	k.solid_box(Vector3(0.36, 0.045, 0.36), MID + Vector3.UP * 0.008)
	k.solid_cyl(0.024, 0.92, Vector3(0, 0, -0.2), Vector3(90, 0, 0))
	k.center_of_mass(Vector3(0, 0, 0.2))
	k.grip_a(Vector3(0, 0, -0.18), Vector3(0, 0, 1), Vector3(0, -1, 0))
	k.grip_b(Vector3(0, 0, -0.5), Vector3(0, 0, 1), Vector3(0, -1, 0))
	k.part(1, Vector3(0, 0, -0.25), Vector3(90, 0, 0))

## The pizza from one angle to another (degrees from +Z towards +X), lying on `xf`: sauce, cheese, crust and what is on it.
static func pizza(k: PropKit, xf: Transform3D, from: float, to: float) -> void:
	var a := deg_to_rad(from)
	var b := deg_to_rad(to)
	Bits.slab(k, Bits.pie(0.165, a, b), 0.0, 0.013, SAUCE, {}, xf)
	Bits.slab(k, Bits.pie(0.152, a + 0.03, b - 0.03), 0.005, 0.018, CHEESE, {}, xf * Transform3D(Basis.IDENTITY, Vector3(sin((a + b) * 0.5), 0, cos((a + b) * 0.5)) * (0.008 if b - a < 2.0 else 0.0)))
	var n := maxi(roundi((to - from) / 24.0), 1)
	for i in n:
		var c := lerpf(a, b, i / float(n))
		var d := lerpf(a, b, (i + 1.0) / n)
		k.rod(xf * Vector3(sin(c) * 0.158, 0.012, cos(c) * 0.158), xf * Vector3(sin(d) * 0.158, 0.012, cos(d) * 0.158), 0.0175, CRUST.lightened(0.08 * (i % 2)))
	for i in 7:
		var at := 68.0 + 42.0 * i
		if at > from and at < to:
			var r := 0.105 if i % 2 == 0 else 0.062
			k.cyl(0.025, 0.012, xf * Vector3(sin(deg_to_rad(at)) * r, 0.018, cos(deg_to_rad(at)) * r), SALAMI, {"sides": 12, "rot": xf.basis.get_euler() * 180.0 / PI})
	for i in 3:
		var at := 90.0 + 95.0 * i
		if at > from and at < to:
			k.box(Vector3(0.022, 0.01, 0.04), xf * Vector3(sin(deg_to_rad(at)) * 0.112, 0.021, cos(deg_to_rad(at)) * 0.112), BASIL, {"rot": Vector3(0, 70 * i, 0), "rough": 0.8})

static func build_broken(k: PropKit) -> void:
	# the board split down the middle, the shaft and its red end, and the pizza slice by slice
	for s: float in [1.0, -1.0]:
		Bits.chunk(k, Vector3(0.18, 0.02, 0.36), Vector3(0.14 * s, 0, 0.36), Vector3(0, -14 * s, 0), func(c: PropKit) -> void:
			var half := PackedVector2Array()
			for i in 13:
				half.append(Vector2(sin(PI * i / 12.0) * 0.195 * s - 0.09 * s, cos(PI * i / 12.0) * 0.195))
			for i in 7:
				half.append(Vector2((0.012 if i % 2 else -0.012) - 0.09 * s, -0.17 + 0.05 * i))
			Bits.slab(c, half, -0.009, 0.009, BEECH)
			for i in 12:
				c.rod(Vector3(half[i].x, 0, half[i].y), Vector3(half[i + 1].x, 0, half[i + 1].y), 0.011, EDGE))
	for i in 4:
		Bits.chunk(k, Vector3(0.13, 0.03, 0.15), Vector3([-0.17, 0.02, 0.19, 0.04][i], 0.03, [0.33, 0.26, 0.38, 0.47][i]), Vector3(6, [100, -100, 20, 160][i], 0), func(c: PropKit) -> void:
			var mid := 68.0 + 84.0 * (i % 4)
			pizza(c, Transform3D(Basis(Vector3.UP, deg_to_rad(-mid)), Vector3(0, -0.01, -0.09)), mid - 30.0, mid + 30.0))
	Bits.chunk(k, Vector3(0.036, 0.036, 0.36), Vector3(-0.03, 0, -0.04), Vector3(0, 12, 0), func(c: PropKit) -> void:
		c.rod(Vector3(0, 0, -0.17), Vector3(0, 0, 0.17), 0.019, EDGE.lightened(0.12))
		Bits.splinters(c, Vector3(0, 0, -0.17), Vector3.FORWARD, 0.018, Color(0.98, 0.88, 0.68), 3, 2.0)
		Bits.splinters(c, Vector3(0, 0, 0.17), Vector3.BACK, 0.018, Color(0.98, 0.88, 0.68), 4, 2.0))
	Bits.chunk(k, Vector3(0.05, 0.05, 0.24), Vector3(0.03, 0, -0.36), Vector3(0, -18, 0), func(c: PropKit) -> void:
		c.rod(Vector3(0, 0, 0.06), Vector3(0, 0, -0.12), 0.023, RED, {"rough": 0.9})
		c.ball(0.028, Vector3(0, 0, -0.12), EDGE)
		c.rod(Vector3(0, 0, 0.05), Vector3(0, 0, 0.12), 0.019, EDGE.lightened(0.12))
		Bits.splinters(c, Vector3(0, 0, 0.12), Vector3.BACK, 0.018, Color(0.98, 0.88, 0.68), 5, 2.0))
