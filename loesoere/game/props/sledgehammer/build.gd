extends RefCounted
const BITE := 1.6
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"wood_stick"]
const Stick := preload("res://props/wood_stick/build.gd")
const IRON := Color(0.13, 0.14, 0.16)
const FACE := Color(0.72, 0.74, 0.78)
const TAPE := Color(0.72, 0.08, 0.05)
const TURN := -60.0                      ## which way the head lies: seen whole both when it stands and when it lies down
const HEAD := -0.4

## Standing on its head: 22 cm of iron on a thick shaft.
static func build(k: PropKit) -> void:
	k.cyl(0.022, 0.86, Vector3(0, 0.0, 0), Stick.WOOD, {"top": 0.018, "rough": 0.6})
	k.cyl(0.0235, 0.24, Vector3(0, 0.33, 0), TAPE, {"rough": 0.95})
	k.ball(0.026, Vector3(0, 0.45, 0), TAPE)
	k.cyl(0.032, 0.05, Vector3(0, HEAD + 0.08, 0), IRON, {"top": 0.024})
	k.box(Vector3(0.09, 0.1, 0.1), at(0), IRON, {"rot": Vector3(0, TURN, 0), "bevel": 0.014, "rough": 0.6})
	for s: float in [1.0, -1.0]:
		k.rod(at(s * 0.04), at(s * 0.095), 0.053, IRON, {"top": 0.056})
		k.rod(at(s * 0.09), at(s * 0.112), 0.056, FACE, {"top": 0.056, "rough": 0.35})
		k.rod(at(s * 0.112), at(s * 0.122), 0.056, FACE, {"top": 0.042, "rough": 0.35})
	k.cyl(0.024, 0.02, Vector3(0, HEAD - 0.05, 0), Stick.RAW)
	k.wear()
	k.cyl(0.026, 0.06, Vector3(0, -0.2, 0), Stick.RAW, {"rot": Vector3(8, 0, 9)})
	k.cyl(0.025, 0.04, Vector3(0, -0.08, 0), Stick.RAW, {"rot": Vector3(-7, 0, -8)})
	k.box(Vector3(0.05, 0.06, 0.03), at(0.09) + Vector3(0, 0.04, 0), Color(0.45, 0.24, 0.12), {"rot": Vector3(20, TURN, 24)})
	k.box(Vector3(0.05, 0.03, 0.115), at(-0.02), Color(0.45, 0.24, 0.12), {"rot": Vector3(0, TURN, 20)})
	k.solid_cyl(0.028, 0.84, Vector3(0, 0.04, 0))
	k.solid_box(Vector3(0.24, 0.105, 0.105), at(0), Vector3(0, TURN, 0))
	k.center_of_mass(Vector3(0, -0.3, 0))
	k.grip_a(Vector3(0, 0.02, 0), Vector3(0, -1, 0), at(1) - at(0))
	k.grip_b(Vector3(0, 0.32, 0), Vector3(0, -1, 0), at(1) - at(0))
	k.part(1, Vector3(0, 0.2, 0), Vector3(180, 0, 0))

## Along the head.
static func at(x: float) -> Vector3:
	return Vector3(x, 0, 0).rotated(Vector3.UP, deg_to_rad(TURN)) + Vector3(0, HEAD, 0)

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.1, 0.1, 0.1), Vector3(s * 0.065, -0.38, 0), IRON, {"rot": Vector3(0, 0, 9 * s)})
		k.piece(Vector3(0.022, 0.1, 0.1), Vector3(s * 0.14, -0.37, 0.01), FACE, {"rot": Vector3(0, 0, 14 * s)})
	k.piece(Vector3(0.042, 0.28, 0.042), Vector3(0.02, -0.12, 0), Stick.WOOD, {"rot": Vector3(0, 0, 10)})
	k.piece(Vector3(0.046, 0.2, 0.046), Vector3(-0.03, 0.2, 0), TAPE, {"rot": Vector3(0, 0, -16)})
	k.piece(Vector3(0.015, 0.12, 0.012), Vector3(0.06, 0.05, 0), Stick.RAW, {"rot": Vector3(0, 0, 35)})
