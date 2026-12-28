extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"coffee_table_half", &"coffee_table_half"]
const WALNUT := Color(0.36, 0.19, 0.1)
const OAK := Color(0.85, 0.64, 0.38)
const RAW := Color(0.96, 0.85, 0.63)
const BRASS := Color(0.9, 0.7, 0.35)
const Round := preload("res://props/floor_vase/build.gd")       ## for what is torn and worn
const RED := Color(0.82, 0.16, 0.12)
## PropKit loses boxes that share a material with something round, so theirs is a hair rougher here
const SHELF := -0.116                ## low, so he has something to hold it up by
const MID := 0.2                       ## how far out the middle of a half is

## Low and long, legs that lean out, and magazines on the shelf below.
static func build(k: PropKit) -> void:
	half(k, 1.0, 0.0, SHELF)
	half(k, -1.0, 0.0, SHELF)
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.2, 0.024, 0.15), Vector3(-0.06 * s, SHELF + 0.022, 0.115 * s), RED, {"rot": Vector3(0, 8, 0), "bevel": 0.003})
		k.box(Vector3(0.14, 0.004, 0.045), Vector3(-0.06 * s, SHELF + 0.035, 0.145 * s), Color.WHITE, {"rot": Vector3(0, 8, 0), "bevel": 0.001})
		k.box(Vector3(0.17, 0.018, 0.14), Vector3(0.17 * s, SHELF + 0.019, 0.11 * s), Color(0.2, 0.62, 0.62), {"rot": Vector3(0, -14, 0), "bevel": 0.003})
	k.wear()
	# split across the middle as far as the rim, raw wood where splinters have gone, and the rim knocked bare in two places
	var top := Transform3D(Basis(Vector3.RIGHT, -PI * 0.5), Vector3.UP * 0.2085)
	var line := [Vector2(-0.01, 0.203), Vector2(-0.035, 0.12), Vector2(0.02, 0.075), Vector2(-0.015, 0.0), Vector2(0.03, -0.06), Vector2(0.0, -0.13), Vector2(0.025, -0.203)]
	Round.crack(k, RAW, line.map(func(p: Vector2) -> Vector2: return p + Vector2(0.008, 0)), 0.03, Round.on(top))
	Round.crack(k, WALNUT.darkened(0.6), line, 0.014, Round.on(top.translated(Vector3.UP * 0.0012)))
	Round.crack(k, WALNUT.darkened(0.6), [line[2], Vector2(0.09, 0.09), Vector2(0.17, 0.062)], 0.008, Round.on(top.translated(Vector3.UP * 0.0012)))
	Round.crack(k, WALNUT.darkened(0.6), [line[4], Vector2(-0.05, -0.05), Vector2(-0.13, -0.08)], 0.008, Round.on(top.translated(Vector3.UP * 0.0012)))
	for w: Array in [[-0.2, 0.1, 5], [0.22, 0.13, 6]]:       # over the edge of it and down the front
		var bare := Round.blot(Vector2(w[0], -0.262), Vector2(w[1], 0.05), w[2], 11)
		Round.patch(k, RAW, bare.map(func(p: Vector2) -> Vector2: return Vector2(p.x, maxf(p.y, -0.2745))), Round.on(top.translated(Vector3.DOWN * 0.0035)))
		Round.patch(k, RAW, Round.blot(Vector2(w[0], 0.19), Vector2(float(w[1]) * 0.9, 0.026), w[2]), Round.on(Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.2755))))
	var at := Vector3(0.375, 0.186, 0.175)       # and off the round corner
	Round.patch(k, RAW, Round.blot(Vector2(0, -0.002), Vector2(0.09, 0.034), 7), Round.on(Transform3D(Basis(Vector3.UP, 0.7), at), 0.1012))
	Round.patch(k, RAW, Round.blot(Vector2(0.437, -0.225), Vector2(0.055, 0.05), 8), Round.on(top.translated(Vector3.DOWN * 0.0035)))
	k.solid_box(Vector3(0.95, 0.04, 0.55), Vector3(0, 0.19, 0))
	k.solid_box(Vector3(0.74, 0.04, 0.36), Vector3(0, SHELF - 0.009, 0))
	k.solid_box(Vector3(0.05, 0.38, 0.46), Vector3(0.385, -0.02, 0))
	k.solid_box(Vector3(0.05, 0.38, 0.46), Vector3(-0.385, -0.02, 0))
	k.center_of_mass(Vector3(0, 0.08, 0))
	# by the bar the shelf rests on, on his side of the middle: so his face shows under it
	k.grip_a(Vector3(-0.373, SHELF - 0.014, 0.18), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.373, SHELF - 0.014, 0.18), Vector3(0, 0, -1), Vector3(-1, 0, 0))
	k.part(1, Vector3(MID, 0, 0))
	k.part(2, Vector3(-MID, 0, 0), Vector3(0, 180, 0))

## One end of it, the way `s` points, moved `dx`.
static func half(k: PropKit, s: float, dx: float, shelf := -0.046) -> void:
	k.box(Vector3(0.395, 0.036, 0.55), Vector3(s * 0.1775 + dx, 0.186, 0), WALNUT, {"bevel": 0.006, "rough": 0.51})
	k.box(Vector3(0.2, 0.036, 0.35), Vector3(s * 0.375 + dx, 0.186, 0), WALNUT, {"bevel": 0.006, "rough": 0.51})
	k.box(Vector3(0.375, 0.012, 0.41), Vector3(s * 0.1725 + dx, 0.202, 0), OAK, {"bevel": 0.002, "rough": 0.46})
	k.box(Vector3(0.05, 0.012, 0.31), Vector3(s * 0.385 + dx, 0.202, 0), OAK, {"bevel": 0.002, "rough": 0.46})
	for t: float in [1.0, -1.0]:
		k.cyl(0.1, 0.036, Vector3(s * 0.375 + dx, 0.186, t * 0.175), WALNUT, {"rough": 0.5})
		k.cyl(0.05, 0.012, Vector3(s * 0.36 + dx, 0.202, t * 0.155), OAK, {"rough": 0.45})
		k.box(Vector3(0.4, 0.004, 0.012), Vector3(s * 0.2 + dx, 0.2075, t * 0.07), WALNUT, {"bevel": 0.001, "rough": 0.6})
		var top := Vector3(s * 0.33 + dx, 0.17, t * 0.18)
		var foot := Vector3(s * 0.415 + dx, -0.208, t * 0.255)
		k.rod(foot, top, 0.015, WALNUT, {"top": 0.028})
		k.rod(foot, foot.lerp(top, 0.2), 0.018, BRASS, {"top": 0.021, "metal": 0.2, "rough": 0.4})
	k.rod(Vector3(s * 0.388 + dx, shelf - 0.014, 0.23), Vector3(s * 0.388 + dx, shelf - 0.014, -0.23), 0.016, WALNUT)
	for i in 5:
		k.box(Vector3(0.395, 0.018, 0.058), Vector3(s * 0.1875 + dx, shelf, 0.075 * (i - 2)), OAK, {"bevel": 0.004})

## What the two halves he has now have lost: a piece of the edge, a corner, a leg, slats of the shelf, and the magazines.
static func build_broken(k: PropKit) -> void:
	Round.chunk(k, Vector3(0.36, 0.036, 0.2), Vector3(0, 0.186, 0.17), Vector3(0.12, 0, 0.12), Vector3(0, -18, 0), func(own: PropKit) -> void:
		own.box(Vector3(0.3, 0.036, 0.075), Vector3(0, 0.186, 0.2375), WALNUT, {"bevel": 0.006, "rough": 0.51})
		for i in 4:
			var z := 0.18 - 0.036 * i
			own.box(Vector3([0.34, 0.27, 0.3, 0.2][i], 0.036, 0.037), Vector3([0.015, -0.02, 0.01, -0.03][i], 0.185, z), WALNUT, {"bevel": 0.002, "rough": 0.51})
			own.box(Vector3([0.34, 0.27, 0.3, 0.2][i] - 0.012, 0.012, 0.036), Vector3([0.015, -0.02, 0.01, -0.03][i], 0.202, z), OAK, {"bevel": 0.001, "rough": 0.46})
			own.box(Vector3(0.05, 0.02, 0.02), Vector3([0.19, 0.11, 0.17, 0.07][i], 0.186, z), RAW, {"rot": Vector3(0, 20 - 14 * i, 0), "bevel": 0.002})
			own.box(Vector3(0.05, 0.02, 0.02), Vector3([-0.16, -0.16, -0.14, -0.13][i], 0.186, z), RAW, {"rot": Vector3(0, 14 * i - 25, 0), "bevel": 0.002})
		own.box(Vector3(0.27, 0.004, 0.012), Vector3(-0.01, 0.208, 0.126), WALNUT, {"bevel": 0.001, "rough": 0.6}))
	Round.chunk(k, Vector3(0.2, 0.036, 0.2), Vector3(0.375, 0.186, 0.175), Vector3(-0.27, 0, -0.1), Vector3(0, 130, 0), func(own: PropKit) -> void:
		own.cyl(0.1, 0.036, Vector3(0.375, 0.186, 0.175), WALNUT, {"rough": 0.5})
		own.box(Vector3(0.11, 0.036, 0.1), Vector3(0.32, 0.186, 0.225), WALNUT, {"bevel": 0.003, "rough": 0.51})
		own.box(Vector3(0.12, 0.012, 0.1), Vector3(0.31, 0.202, 0.155), OAK, {"bevel": 0.002, "rough": 0.46})
		own.cyl(0.05, 0.012, Vector3(0.36, 0.202, 0.155), OAK, {"rough": 0.45})
		for i in 4:
			own.box(Vector3(0.05, 0.02, 0.024), Vector3(0.255 - 0.012 * (i % 2), 0.186, 0.25 - 0.036 * i), RAW, {"rot": Vector3(0, 18 - 15 * i, 0), "bevel": 0.002}))
	Round.chunk(k, Vector3(0.05, 0.38, 0.05), Vector3(0, -0.02, 0), Vector3(-0.1, 0.0, 0.2), Vector3(86, 62, 0), func(own: PropKit) -> void:
		own.rod(Vector3(0, -0.208, 0), Vector3(0, 0.17, 0), 0.015, WALNUT, {"top": 0.028})
		own.rod(Vector3(0, -0.208, 0), Vector3(0, -0.13, 0), 0.018, BRASS, {"top": 0.021, "metal": 0.2, "rough": 0.4})
		own.rod(Vector3(0, 0.16, 0), Vector3(0.012, 0.2, 0), 0.024, RAW, {"top": 0.004}))
	for i in 3:
		k.piece(Vector3([0.26, 0.2, 0.17][i], 0.018, 0.058), Vector3([-0.05, 0.2, -0.22][i], -0.005, [-0.06, -0.14, 0.09][i]), OAK, {"rot": Vector3(0, [35, -50, -15][i], 0)})
	for i in 4:
		k.piece(Vector3(0.018, 0.012, 0.09), Vector3([0.05, -0.12, 0.3, -0.02][i], 0.0, [-0.17, 0.05, 0.0, 0.28][i]), RAW, {"rot": Vector3(0, 50 * i, 0)})
	for i in 2:
		Round.chunk(k, Vector3(0.17, 0.02, 0.13), Vector3.ZERO, [Vector3(-0.14, 0.03, -0.2), Vector3(0.31, 0.0, -0.01)][i], Vector3(5, [12, -70][i], 0), func(own: PropKit) -> void:
			own.box(Vector3(0.17, 0.014, 0.13), Vector3.ZERO, [RED, Color(0.2, 0.62, 0.62)][i], {"bevel": 0.002})
			own.box(Vector3(0.12, 0.004, 0.035), Vector3(0, 0.007, 0.03), Color.WHITE, {"bevel": 0.001}))
