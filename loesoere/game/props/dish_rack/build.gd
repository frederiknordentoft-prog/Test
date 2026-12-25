extends RefCounted
const MAT := Defs.Mat.CERAMIC
const BREAKS: Array[StringName] = [&"plate_stack_plate"]
const Plates := preload("res://props/plate_stack/build.gd")
const Mugs := preload("res://props/mug_tray/build.gd")
const Cutlery := preload("res://props/cutlery_tray/build.gd")
const TRAY := Color(0.1, 0.55, 0.48)
const WIRE := Color(0.13, 0.13, 0.15)
const GLASS := Color(0.7, 0.9, 0.97)
const Y := -0.11                       ## the face of the drip tray
const TOP := 0.0                       ## the upper wire

## Plates on edge one behind the other, a cup of cutlery, a mug and a glass upside down, in a black wire rack.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.5, 0.018, 0.38), Vector3(0, Y - 0.01, 0), TRAY, {"bevel": 0.006, "rough": 0.4})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.51, 0.034, 0.018), Vector3(0, Y, 0.185 * s), TRAY, {"bevel": 0.006, "rough": 0.4})
		k.box(Vector3(0.018, 0.034, 0.38), Vector3(0.247 * s, Y, 0), TRAY, {"bevel": 0.006, "rough": 0.4})
		k.rod(Vector3(-0.235, TOP, 0.17 * s), Vector3(0.235, TOP, 0.17 * s), 0.009, WIRE, {"rough": 0.755})
		k.rod(Vector3(0.235 * s, TOP, -0.17), Vector3(0.235 * s, TOP, 0.17), 0.009, WIRE, {"rough": 0.755})
		k.rod(Vector3(-0.235, Y + 0.035, 0.17 * s), Vector3(0.235, Y + 0.035, 0.17 * s), 0.007, WIRE, {"rough": 0.755})
		for i in 6:
			k.rod(Vector3(-0.235 + 0.094 * i, Y, 0.17 * s), Vector3(-0.235 + 0.094 * i, TOP, 0.17 * s), 0.007, WIRE, {"rough": 0.755})
		k.rod(Vector3(0.235 * s, TOP, -0.055), Vector3(0.265 * s, TOP + 0.03, -0.045), 0.009, WIRE, {"rough": 0.755})
		k.rod(Vector3(0.235 * s, TOP, 0.055), Vector3(0.265 * s, TOP + 0.03, 0.045), 0.009, WIRE, {"rough": 0.755})
		k.rod(Vector3(0.265 * s, TOP + 0.03, -0.05), Vector3(0.265 * s, TOP + 0.03, 0.05), 0.012, WIRE, {"rough": 0.755})
	k.rod(Vector3(0.05, TOP, -0.17), Vector3(0.05, TOP, 0.17), 0.008, WIRE, {"rough": 0.755})
	for i in 5:
		Plates.plate(k, Vector3(-0.094, Y + 0.145, -0.115 + 0.058 * i), Vector3(74, 0, 0), 0.128)
	# the cup of cutlery
	k.cyl(0.05, 0.12, Vector3(0.145, Y + 0.065, -0.09), Color(0.98, 0.76, 0.12), {"top": 0.056, "rough": 0.405})
	k.cyl(0.048, 0.004, Vector3(0.145, Y + 0.126, -0.09), WIRE, {"rough": 0.755})
	Cutlery.fork(k, Vector3(0.125, Y + 0.155, -0.1), Vector3(74, 14, 0))
	Cutlery.spoon(k, Vector3(0.165, Y + 0.155, -0.105), Vector3(74, -14, 0))
	Cutlery.knife(k, Vector3(0.147, Y + 0.16, -0.07), Vector3(84, 0, 0))
	# upside down: a mug and a glass
	k.cyl(0.044, 0.092, Vector3(0.105, Y + 0.05, 0.085), Mugs.MUGS[0], {"top": 0.038, "rough": 0.305})
	k.ring(0.035, 0.012, Vector3(0.105, Y + 0.096, 0.085), Mugs.MUGS[0].lightened(0.3), {"rough": 0.305})
	k.ring(0.034, 0.015, Vector3(0.105, Y + 0.05, 0.135), Mugs.MUGS[0], {"rot": Vector3(90, 90, 0), "rough": 0.305})
	k.cyl(0.036, 0.13, Vector3(0.19, Y + 0.07, 0.06), GLASS, {"top": 0.028, "rough": 0.105})
	k.wear()
	k.box(Vector3(0.11, 0.014, 0.008), Vector3(-0.055, 0.085, 0.13), WIRE, {"rot": Vector3(-16, 0, 80), "bevel": 0.001})
	k.box(Vector3(0.18, 0.014, 0.008), Vector3(-0.11, 0.04, 0.142), WIRE, {"rot": Vector3(-16, 0, 48), "bevel": 0.001})
	k.box(Vector3(0.12, 0.014, 0.008), Vector3(-0.08, 0.05, 0.142), WIRE, {"rot": Vector3(-16, 0, -20), "bevel": 0.001})
	k.box(Vector3(0.07, 0.05, 0.026), Vector3(0.12, Y, 0.187), WIRE, {"rot": Vector3(0, 0, 20)})
	k.solid_box(Vector3(0.51, 0.13, 0.39), Vector3(0, Y + 0.045, 0))
	k.solid_box(Vector3(0.26, 0.16, 0.3), Vector3(-0.094, 0.08, 0))
	k.solid_box(Vector3(0.11, 0.17, 0.1), Vector3(0.145, 0.06, -0.09))
	k.center_of_mass(Vector3(0, -0.04, 0))
	k.grip_a(Vector3(-0.265, TOP + 0.03, 0), Vector3(0, 0.35, 0.94), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.265, TOP + 0.03, 0), Vector3(0, 0.35, 0.94), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.25, 0.022, 0.37), Vector3(-0.15, Y, 0), TRAY, {"rot": Vector3(0, 9, 7)})
	k.piece(Vector3(0.25, 0.022, 0.37), Vector3(0.15, Y, 0), TRAY, {"rot": Vector3(0, -11, -7)})
	for i in 5:
		k.piece(Vector3(0.018, 0.018, 0.34), Vector3(-0.2 + 0.1 * i, -0.02, 0.03), WIRE, {"rot": Vector3(9, 37 * i, 0)})
	for i in 8:
		k.piece(Vector3(0.1, 0.014, 0.07 + 0.02 * (i % 2)), Vector3(-0.2 + 0.055 * i, 0.04, 0.1 if i % 2 else -0.09), Plates.WHITE if i % 4 else Plates.BLUE, {"rot": Vector3(8, 50 * i, 10), "rough": 0.3})
	for i in 3:
		k.piece(Vector3(0.06, 0.06, 0.012), Vector3(0.12 + 0.05 * i, 0.03, 0.15), Mugs.MUGS[i % 2], {"rot": Vector3(-50, 40 * i, 0), "rough": 0.3})
		k.piece(Vector3(0.026, 0.012, 0.17), Vector3(0.05 + 0.08 * i, 0.06, -0.16), Cutlery.STEEL if i % 2 else Cutlery.RED, {"rot": Vector3(0, 65 * i + 20, 0)})
