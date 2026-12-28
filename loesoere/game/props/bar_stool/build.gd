extends RefCounted
const BITE := 1.05
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"wood_stick"]
const Bits := preload("res://props/stand_mixer/build.gd")
const RED := Color(0.8, 0.07, 0.07)
const WOOD := Color(0.8, 0.58, 0.32)
const CHROME := Color(0.88, 0.9, 0.93)
const FOAM := Color(0.95, 0.78, 0.36)
const RAW := Color(0.98, 0.88, 0.68)

## 78 cm to the seat: four splayed legs, a ring to put the feet on and a round red cushion.
static func build(k: PropKit) -> void:
	for x: float in [1.0, -1.0]:
		for z: float in [1.0, -1.0]:
			k.rod(_leg(x, z, -0.375), _leg(x, z, 0.31), 0.017, WOOD, {"top": 0.023, "rough": 0.55})
			k.cyl(0.022, 0.03, _leg(x, z, -0.375), Color(0.07, 0.07, 0.07))
	k.ring(0.255, 0.03, Vector3(0, -0.14, 0), CHROME, {"metal": 0.25, "rough": 0.25})
	k.rod(_leg(1, 1, 0.12), _leg(-1, -1, 0.12), 0.012, WOOD)
	k.rod(_leg(1, -1, 0.12), _leg(-1, 1, 0.12), 0.012, WOOD)
	k.cyl(0.13, 0.03, Vector3(0, 0.3, 0), WOOD.darkened(0.3))
	k.cyl(0.182, 0.03, Vector3(0, 0.325, 0), CHROME, {"metal": 0.25, "rough": 0.25, "sides": 28})
	k.cyl(0.178, 0.035, Vector3(0, 0.352, 0), RED, {"rough": 0.4, "sides": 28})
	k.ball(0.178, Vector3(0, 0.365, 0), RED, {"rough": 0.4, "squash": Vector3(1, 0.24, 1)})
	k.ring(0.187, 0.02, Vector3(0, 0.37, 0), Color(0.96, 0.94, 0.9))
	for i in 8:
		var a := TAU * i / 8.0
		k.rod(Vector3(sin(a) * 0.03, 0.408, cos(a) * 0.03), Vector3(sin(a) * 0.16, 0.383, cos(a) * 0.16), 0.0055, RED.darkened(0.45))
	k.cyl(0.02, 0.012, Vector3(0, 0.41, 0), Color(0.96, 0.94, 0.9))
	k.wear()
	# the vinyl has burst, with the foam on its way out; one leg is splitting and another has a bite out of it
	var top := func(p: Vector2) -> Vector3: return Vector3(p.x, 0.3665 + 0.24 * sqrt(maxf(0.178 * 0.178 - p.length_squared(), 0.0)), p.y)
	for r: Array in [[Vector2(0.02, 0.08), -12.0, 0.1, 3], [Vector2(-0.075, -0.045), 65.0, 0.062, 6]]:
		var t := Transform2D(deg_to_rad(r[1]), r[0])
		var gap := PackedVector2Array([Vector2(-1.1, 0), Vector2(-0.45, -0.5), Vector2(0.4, -0.44), Vector2(1.1, 0.05), Vector2(0.45, 0.5), Vector2(-0.4, 0.45)])
		for i in gap.size():
			gap[i] = t * (gap[i] * (r[2] as float))
		Bits.sheet(k, Bits.torn_edge(gap, 0.004, r[3], 0.02), top, RED.darkened(0.75), {"rough": 0.9}, 0.02)
		for f: Array in [[-0.55, 0.05, 0.28], [-0.2, -0.05, 0.42], [0.12, 0.1, 0.36], [0.42, -0.08, 0.38], [0.72, 0.05, 0.2]]:
			var far: float = r[2]
			k.ball(far * float(f[2]), (top.call(t * (Vector2(f[0], f[1]) * far)) as Vector3) - Vector3(0, far * float(f[2]) * 0.2, 0), FOAM, {"squash": Vector3(1.15, 0.6, 0.9), "rough": 1.0})
		for i: int in [0, 3]:
			var from := t.affine_inverse() * gap[i]
			Bits.crack(k, top, [gap[i], t * (from * 1.35)], 0.004, RED.darkened(0.75))
	for l: Array in [[1.0, 1.0, 0.07, 0.4], [-1.0, 1.0, -0.02, 0.2]]:
		var from := _leg(l[0], l[1], l[2])
		var way := (_leg(l[0], l[1], (l[2] as float) - 0.2) - from).normalized()
		var side := Vector3(0, 0, 1).slide(way).normalized()
		var leg := Bits.lathe(Transform3D(Basis((-way).cross(side), -way, side).orthonormalized(), from), [Vector2(0.0205, 0.0), Vector2(0.0195, -0.2)])
		Bits.sheet(k, Bits.torn_edge(PackedVector2Array([Vector2(-0.012, 0.0), Vector2(0.004, 0.02), Vector2(0.022, 0.08), Vector2(0.012, 0.15), Vector2(-0.006, 0.11), Vector2(-0.022, 0.06)]), 0.003, 4, 0.015), leg, RAW, {"rough": 1.0}, 0.015)
		Bits.crack(k, leg, [Vector2(-0.014, -0.02), Vector2(0.0, 0.07), Vector2(0.014, 0.18)], 0.0045, WOOD.darkened(0.75))
		for i in 3:
			k.rod(leg.call(Vector2(-0.015 + 0.015 * i, 0.12 - 0.03 * i)), (leg.call(Vector2(-0.015 + 0.015 * i, 0.04)) as Vector3) + side * 0.03 + Vector3(0.012 * (i - 1), 0, 0), 0.006, RAW, {"top": 0.001})
	k.solid_cyl(0.185, 0.1, Vector3(0, 0.355, 0))
	k.solid_cyl(0.15, 0.4, Vector3(0, 0.1, 0))
	k.solid_cyl(0.24, 0.3, Vector3(0, -0.24, 0))
	k.center_of_mass(Vector3(0, 0.08, 0))
	# by the sides of the seat, the four legs out towards whoever it is
	k.grip_a(Vector3(-0.185, 0.335, 0), Vector3(0, -0.2, 0.98), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.185, 0.335, 0), Vector3(0, -0.2, 0.98), Vector3(-1, 0, 0))
	k.part(1, Vector3(0.14, -0.1, 0.14))

static func _leg(x: float, z: float, y: float) -> Vector3:
	var out := lerpf(0.195, 0.095, (y + 0.39) / 0.7)
	return Vector3(x * out, y, z * out)

static func build_broken(k: PropKit) -> void:
	# the round seat in two with the foam in the break, the ring in two bows, and the four legs
	for s: float in [1.0, -1.0]:
		Bits.chunk(k, Vector3(0.18, 0.07, 0.34), Vector3(0.12 * s, 0.02, -0.13 + 0.03 * s), Vector3(0, 12 * s, 6 * s), func(c: PropKit) -> void:
			var xf := Transform3D(Basis.IDENTITY, Vector3(-0.08 * s, 0, 0))
			var a := 0.0 if s > 0.0 else PI
			Bits.turned(c, PackedVector2Array([Vector2(0, -0.03), Vector2(0.18, -0.03), Vector2(0.18, 0.0), Vector2(0, 0.0)]), a, a + PI, CHROME, {"metal": 0.25, "rough": 0.25}, xf)
			Bits.turned(c, PackedVector2Array([Vector2(0, 0.0), Vector2(0.17, 0.0), Vector2(0.165, 0.02), Vector2(0.1, 0.046), Vector2(0, 0.055)]), a - 0.02, a + PI + 0.02, FOAM, {"rough": 1.0}, xf)
			Bits.turned(c, PackedVector2Array([Vector2(0.17, 0.0), Vector2(0.184, 0.0), Vector2(0.178, 0.026), Vector2(0.145, 0.045), Vector2(0.09, 0.058), Vector2(0.02, 0.064), Vector2(0.02, 0.052), Vector2(0.1, 0.044), Vector2(0.165, 0.02)]), a + 0.05, a + PI - 0.05, RED, {"rough": 0.4}, xf)
			for i in 9:
				var p := a + PI * i / 9.0
				var q := a + PI * (i + 1) / 9.0
				c.rod(xf * Vector3(sin(p) * 0.181, 0.022, cos(p) * 0.181), xf * Vector3(sin(q) * 0.181, 0.022, cos(q) * 0.181), 0.01, Color(0.96, 0.94, 0.9))
			for i in 5:
				c.ball(0.026, xf * Vector3(0.0, 0.022, -0.12 + 0.06 * i), FOAM, {"squash": Vector3(0.9, 0.8, 1.2), "rough": 1.0}))
		Bits.chunk(k, Vector3(0.24, 0.03, 0.4), Vector3(0.3 * s, -0.01, 0.12), Vector3(0, 20 * s, 0), func(c: PropKit) -> void:
			for i in 12:
				var p := lerpf(0.15, PI - 0.15, i / 12.0)
				var q := lerpf(0.15, PI - 0.15, (i + 1) / 12.0)
				c.rod(Vector3(s * (sin(p) * 0.24 - 0.15), 0, cos(p) * 0.24), Vector3(s * (sin(q) * 0.24 - 0.15), 0, cos(q) * 0.24), 0.015, CHROME, {"metal": 0.25, "rough": 0.25}))
	for i in 4:
		Bits.chunk(k, Vector3(0.04, 0.04, 0.44 + 0.08 * (i % 2)), Vector3(-0.15 + 0.1 * i, -0.02 + 0.015 * i, 0.22 - 0.03 * (i % 2)), Vector3(0, 38 * i - 50, 0), func(c: PropKit) -> void:
			var far := 0.22 + 0.04 * (i % 2)
			c.rod(Vector3(0, 0, far), Vector3(0, 0, -far), 0.018, WOOD, {"top": 0.022, "rough": 0.55})
			c.rod(Vector3(0, 0, far - 0.01), Vector3(0, 0, far + 0.02), 0.022, Color(0.07, 0.07, 0.07))
			Bits.splinters(c, Vector3(0, 0, -far), Vector3.FORWARD, 0.02, RAW, i, 2.2))
