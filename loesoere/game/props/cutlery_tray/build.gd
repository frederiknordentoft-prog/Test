extends RefCounted
const BITE := 0.85
const SHOVE := 1.0
const MAT := Defs.Mat.METAL
const WOOD := Color(0.74, 0.53, 0.3)
const FELT := Color(0.13, 0.1, 0.09)
const STEEL := Color(0.72, 0.74, 0.77)
const RED := Color(0.85, 0.1, 0.08)
const Bits := preload("res://props/plate_stack/build.gd")
const Y := -0.028                      ## the face of the bottom

## Forks, knives and spoons, each in its own room, handles towards +Z.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.44, 0.014, 0.34), Vector3(0, Y - 0.007, 0), FELT, {"bevel": 0.003})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.022, 0.028, 0.1), Vector3(0.226 * s, 0.01, 0), FELT, {"bevel": 0.008})
	k.box(Vector3(0.47, 0.075, 0.018), Vector3(0, 0, -0.17), WOOD, {"bevel": 0.006})
	k.box(Vector3(0.018, 0.075, 0.34), Vector3(-0.226, 0, 0), WOOD, {"bevel": 0.006})
	k.box(Vector3(0.014, 0.055, 0.32), Vector3(-0.073, -0.004, 0), WOOD, {"bevel": 0.004})
	# what is still there when it is worn, and what is broken off then
	k.stack(1)
	k.box(Vector3(0.115, 0.075, 0.018), Vector3(-0.1775, 0, 0.17), WOOD, {"bevel": 0.006})
	k.box(Vector3(0.21, 0.075, 0.018), Vector3(0.105, 0, 0.17), WOOD, {"bevel": 0.006})
	k.box(Vector3(0.12, 0.022, 0.018), Vector3(-0.06, -0.0265, 0.17), WOOD, {"bevel": 0.004})
	k.box(Vector3(0.018, 0.075, 0.24), Vector3(0.226, 0, -0.05), WOOD, {"bevel": 0.006})
	k.box(Vector3(0.018, 0.02, 0.1), Vector3(0.226, -0.0275, 0.125), WOOD, {"bevel": 0.004})
	k.box(Vector3(0.03, 0.02, 0.018), Vector3(0.22, -0.0275, 0.17), WOOD, {"bevel": 0.004})
	k.box(Vector3(0.014, 0.055, 0.2), Vector3(0.073, -0.004, 0.06), WOOD, {"bevel": 0.004})
	k.stack(2)      # in over the ends of the others, so no joint shows
	k.box(Vector3(0.15, 0.075, 0.018), Vector3(-0.06, 0, 0.17), WOOD, {"bevel": 0.006})
	k.box(Vector3(0.05, 0.075, 0.018), Vector3(0.21, 0, 0.17), WOOD, {"bevel": 0.006})
	k.box(Vector3(0.018, 0.075, 0.13), Vector3(0.226, 0, 0.105), WOOD, {"bevel": 0.006})
	k.box(Vector3(0.014, 0.055, 0.15), Vector3(0.073, -0.004, -0.09), WOOD, {"bevel": 0.004})
	k.main()
	for i in 3:
		var tip := [-7.0, 5.0, -3.0][i] as float
		var x := [-0.032, 0.03, 0.0][i] as float
		var y := Y + (0.01 if i < 2 else 0.026)
		fork(k, Vector3(-0.15 + x, y, 0.005 * i), Vector3(0, tip, 0))
		knife(k, Vector3(x * 0.9, y, 0.01 - 0.008 * i), Vector3(0, -tip * 0.7, 0))
		spoon(k, Vector3(0.15 + x, y, 0.006 * i), Vector3(0, tip, 0))
	k.wear()
	var raw := WOOD.lightened(0.5)
	for t: Array in [[Vector3(-0.12, 0, 0.17), Vector3(1, -0.35, 0)], [Vector3(0.0, 0, 0.17), Vector3(-1, -0.35, 0)], [Vector3(0.21, 0, 0.17), Vector3(1, -0.7, 0)], [Vector3(0.226, 0, 0.07), Vector3(0, -0.4, 1)], [Vector3(0.073, -0.006, -0.04), Vector3(0, -0.2, -1)]]:
		for i in 4:      # the splinters where it broke
			var foot: Vector3 = t[0] + Vector3.UP * (-0.018 + 0.0145 * i) - (t[1] as Vector3).slide(Vector3.UP) * 0.006
			k.rod(foot, foot + (t[1] as Vector3).normalized() * [0.045, 0.024, 0.038, 0.02][i], 0.0085, raw, {"top": 0.001, "rough": 1.0})
	Bits.crack(k, [Vector3(0.05, 0.038, 0.172), Vector3(0.09, 0.02, 0.1796), Vector3(0.13, 0.012, 0.1796), Vector3(0.16, -0.01, 0.1796)], Vector3(0, 0.3, 1), 0.012, FELT)
	k.solid_box(Vector3(0.47, 0.075, 0.35))
	k.grip_a(Vector3(-0.262, -0.006, 0), Vector3(0, 0.35, 0.94), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.262, -0.006, 0), Vector3(0, 0.35, 0.94), Vector3(-1, 0, 0))

static func _handle(k: PropKit, at: Vector3, rot: Vector3, b: Basis) -> void:
	k.box(Vector3(0.024, 0.014, 0.13), at + b * Vector3(0, 0, 0.075), RED, {"rot": rot, "bevel": 0.005})
	k.box(Vector3(0.012, 0.01, 0.09), at + b * Vector3(0, 0, -0.02), STEEL, {"rot": rot, "bevel": 0.002, "rough": 0.3})

static func fork(k: PropKit, at: Vector3, rot: Vector3) -> void:
	var b := Basis.from_euler(rot * PI / 180.0)
	_handle(k, at, rot, b)
	k.box(Vector3(0.05, 0.01, 0.034), at + b * Vector3(0, 0, -0.072), STEEL, {"rot": rot, "bevel": 0.004, "rough": 0.3})
	for i in 3:
		k.box(Vector3(0.01, 0.009, 0.056), at + b * Vector3(-0.02 + 0.02 * i, 0, -0.115), STEEL, {"rot": rot, "bevel": 0.003, "rough": 0.3})

static func knife(k: PropKit, at: Vector3, rot: Vector3) -> void:
	var b := Basis.from_euler(rot * PI / 180.0)
	_handle(k, at, rot, b)
	k.box(Vector3(0.028, 0.008, 0.12), at + b * Vector3(0.004, 0, -0.07), STEEL, {"rot": rot, "bevel": 0.002, "rough": 0.3})
	k.cyl(0.018, 0.008, at + b * Vector3(0.0, 0, -0.128), STEEL, {"rot": rot, "rough": 0.305, "sides": 14})

static func spoon(k: PropKit, at: Vector3, rot: Vector3) -> void:
	var b := Basis.from_euler(rot * PI / 180.0)
	_handle(k, at, rot, b)
	k.ball(0.03, at + b * Vector3(0, 0, -0.1), STEEL, {"rot": rot, "squash": Vector3(0.95, 0.3, 1.4), "rough": 0.305})
	k.ball(0.021, at + b * Vector3(0, 0.0045, -0.1), STEEL.darkened(0.4), {"rot": rot, "squash": Vector3(0.95, 0.3, 1.4), "rough": 0.305})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.2, 0.014, 0.32), Vector3(-0.12, -0.04, 0), FELT, {"rot": Vector3(0, 9, 5)})
	k.piece(Vector3(0.018, 0.07, 0.33), Vector3(-0.25, 0, 0.02), WOOD, {"rot": Vector3(0, 8, 30)})
	k.piece(Vector3(0.018, 0.07, 0.33), Vector3(0.25, 0, 0), WOOD, {"rot": Vector3(0, -10, -30)})
	k.piece(Vector3(0.4, 0.07, 0.018), Vector3(0.03, 0, 0.21), WOOD, {"rot": Vector3(-50, 6, 0)})
	k.piece(Vector3(0.014, 0.05, 0.3), Vector3(0.05, 0, 0), WOOD, {"rot": Vector3(0, 35, 70)})
	for i in 7:
		var turn := 50.0 * i
		var at := Vector3(-0.2 + 0.065 * i, 0.03, 0.05 if i % 2 else -0.08)
		k.piece(Vector3(0.024, 0.014, 0.12), at, RED, {"rot": Vector3(0, turn, 0)})
		k.piece(Vector3(0.032, 0.01, 0.12), at + Basis(Vector3.UP, deg_to_rad(turn)) * Vector3(0, 0, -0.12), STEEL, {"rot": Vector3(0, turn, 0), "rough": 0.3})
