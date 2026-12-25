extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"wood_stick", &"wood_stick"]
const Stick := preload("res://props/wood_stick/build.gd")
const BRISTLE := Color(0.72, 0.2, 0.14)

## Standing on its bristles; he has it by the other end.
static func build(k: PropKit) -> void:
	k.cyl(0.0145, 1.38, Vector3(0, 0.07, 0), Stick.WOOD, {"rough": 0.6})
	k.ball(0.017, Vector3(0, 0.76, 0), BRISTLE)
	k.cyl(0.022, 0.09, Vector3(0, -0.6, 0), Color(0.15, 0.15, 0.16))
	k.box(Vector3(0.4, 0.045, 0.06), Vector3(0, -0.645, 0), Stick.WOOD.darkened(0.25), {"bevel": 0.01})
	for i in 9:
		for j in 2:
			k.box(Vector3(0.041, 0.1, 0.028), Vector3(-0.176 + 0.044 * i, -0.71, -0.018 + 0.036 * j), BRISTLE.lightened(0.07 * ((i + j) % 3)), {"rot": Vector3(-9 + 18 * j, 0, (i - 4) * 2.5), "rough": 1.0, "bevel": 0.002})
	k.wear()
	k.cyl(0.018, 0.04, Vector3(0, 0.08, 0), Stick.RAW, {"rot": Vector3(9, 0, 10)})
	k.cyl(0.017, 0.07, Vector3(0, 0.0, 0), Stick.RAW, {"rot": Vector3(-8, 0, -6)})
	k.solid_cyl(0.025, 1.4, Vector3(0, 0.06, 0))
	k.solid_box(Vector3(0.4, 0.14, 0.08), Vector3(0, -0.69, 0))
	k.grip_a(Vector3(0, 0.36, 0), Vector3(0, -1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, 0.64, 0), Vector3(0, -1, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0, 0.4, 0), Vector3(180, 0, 0))
	k.part(2, Vector3(0, -0.27, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.4, 0.045, 0.06), Vector3(0, -0.645, 0), Stick.WOOD.darkened(0.25))
	for i in 7:
		k.piece(Vector3(0.045, 0.09, 0.03), Vector3(-0.17 + 0.055 * i, -0.7, 0.02 * (i % 2)), BRISTLE)
	k.piece(Vector3(0.012, 0.12, 0.01), Vector3(0.01, 0.05, 0), Stick.RAW)
