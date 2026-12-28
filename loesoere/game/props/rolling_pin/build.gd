extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.WOOD
const Bits := preload("res://props/stand_mixer/build.gd")
const BEECH := Color(0.9, 0.7, 0.43)
const RED := Color(0.76, 0.12, 0.08)
const STEEL := Color(0.75, 0.76, 0.78)
const RAW := Color(0.98, 0.88, 0.68)
const CRACK := Color(0.24, 0.13, 0.06)

## Lies along X, as on the table. He has it by the handle at -X.
static func build(k: PropKit) -> void:
	var on := {"rot": Vector3(0, 0, 90), "rough": 0.55}
	k.cyl(0.045, 0.27, Vector3.ZERO, BEECH, on)
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(s * 0.134, 0, 0), Vector3(s * 0.148, 0, 0), 0.045, BEECH.darkened(0.2), {"top": 0.036, "rough": 0.55})
		k.rod(Vector3(s * 0.146, 0, 0), Vector3(s * 0.168, 0, 0), 0.013, STEEL, {"metal": 0.8, "rough": 0.3})
		handle(k, s)
		# a burnt groove near each end
		k.cyl(0.0457, 0.02, Vector3(s * 0.108, 0, 0), BEECH.darkened(0.5), on)
	k.wear()
	# split along the grain, and a splinter gone out of it by the end
	var skin := Bits.lathe(Transform3D(Basis(Vector3.BACK, PI * -0.5), Vector3(0.135, 0, 0)), [Vector2(0.0455, 0.0), Vector2(0.0455, -0.27)])
	Bits.sheet(k, Bits.torn_edge(PackedVector2Array([Vector2(-0.052, 0.0), Vector2(-0.092, 0.0), Vector2(-0.082, 0.07), Vector2(-0.064, 0.11), Vector2(-0.05, 0.05)]), 0.004, 4, 0.02), skin, CRACK, {"rough": 0.9}, 0.015)
	skin = Bits.lathe(Transform3D(Basis(Vector3.BACK, PI * -0.5), Vector3(0.135, 0, 0)), [Vector2(0.0465, 0.0), Vector2(0.0465, -0.27)])
	Bits.sheet(k, Bits.torn_edge(PackedVector2Array([Vector2(-0.057, 0.0), Vector2(-0.087, 0.0), Vector2(-0.077, 0.06), Vector2(-0.065, 0.09), Vector2(-0.056, 0.045)]), 0.003, 5, 0.02), skin, RAW, {"rough": 0.9}, 0.015)
	for c: Array in [[Vector2(-0.066, 0.1), Vector2(-0.05, 0.17), Vector2(-0.06, 0.26)], [Vector2(-0.05, 0.17), Vector2(-0.09, 0.235)], [Vector2(-0.03, 0.02), Vector2(-0.02, 0.12)]]:
		Bits.crack(k, skin, c, 0.0042, CRACK)
	k.solid_cyl(0.046, 0.3, Vector3.ZERO, Vector3(0, 0, 90))
	k.solid_cyl(0.022, 0.56, Vector3.ZERO, Vector3(0, 0, 90))
	k.grip_a(Vector3(-0.215, 0, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))

## The turned handle at the end `s`; `less` far nearer to the middle.
static func handle(k: PropKit, s: float, less := 0.0) -> void:
	for r: Array in [[0.162, 0.023, 0.182, 0.017], [0.18, 0.016, 0.225, 0.023], [0.223, 0.023, 0.262, 0.018]]:
		k.rod(Vector3(s * (r[0] - less), 0, 0), Vector3(s * (r[2] - less), 0, 0), r[1], RED, {"top": r[3], "rough": 0.35})
	k.ball(0.0185, Vector3(s * (0.262 - less), 0, 0), RED, {"rough": 0.35})

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		Bits.chunk(k, Vector3(0.14, 0.085, 0.085), Vector3(s * 0.1, 0, 0.025 * s), Vector3(0, 16 * s, 0), func(c: PropKit) -> void:
			c.rod(Vector3(-0.05 * s, 0, 0), Vector3(0.055 * s, 0, 0), 0.045, BEECH, {"rough": 0.55})
			c.rod(Vector3(0.055 * s, 0, 0), Vector3(0.069 * s, 0, 0), 0.045, BEECH.darkened(0.2), {"top": 0.036, "rough": 0.55})
			c.rod(Vector3(0.02 * s, 0, 0), Vector3(0.04 * s, 0, 0), 0.0457, BEECH.darkened(0.5))
			c.rod(Vector3(-0.0505 * s, 0, 0), Vector3(-0.03 * s, 0, 0), 0.042, RAW)
			Bits.splinters(c, Vector3(-0.05 * s, 0, 0), Vector3(-s, 0, 0), 0.042, RAW, int(s) + 5))
		Bits.chunk(k, Vector3(0.11, 0.04, 0.04), Vector3(s * 0.27, -0.02, -0.03 * s), Vector3(0, 28 * s, 0), func(c: PropKit) -> void:
			handle(c, s, 0.215))

	for i in 4:
		Bits.chunk(k, Vector3(0.07, 0.012, 0.014), Vector3(0.05 * i - 0.08, -0.03, 0.09 - 0.17 * (i % 2)), Vector3(0, 50 * i, 0), func(c: PropKit) -> void: c.rod(Vector3(-0.035, 0, 0), Vector3(0.04, 0, 0), 0.009, RAW, {"top": 0.001}))
