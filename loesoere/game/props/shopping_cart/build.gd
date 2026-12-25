extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.METAL
const WIRE := Color(0.42, 0.46, 0.52)
const RIM := Color(0.86, 0.88, 0.9)
const RED := Color(0.85, 0.1, 0.09)
const RUBBER := Color(0.08, 0.08, 0.09)
## The basket: right half of its four corners, and how it narrows to the front (-Z) and down.
const TOP_BACK := Vector3(0.27, 0.37, 0.36)
const TOP_FRONT := Vector3(0.21, 0.31, -0.48)
const LOW_BACK := Vector3(0.235, -0.04, 0.31)
const LOW_FRONT := Vector3(0.175, 0.0, -0.4)
const FLIP := Vector3(-1, 1, 1)

## Pushed by the red bar at +Z.
static func build(k: PropKit) -> void:
	for s: Vector3 in [Vector3.ONE, FLIP]:
		for i in 9:                                             # the wires of the sides
			var t := i / 8.0
			k.rod(TOP_BACK.lerp(TOP_FRONT, t) * s, LOW_BACK.lerp(LOW_FRONT, t) * s, 0.0075, WIRE)
		for i in 3:
			var t := 0.25 + 0.27 * i
			k.rod(TOP_BACK.lerp(LOW_BACK, t) * s, TOP_FRONT.lerp(LOW_FRONT, t) * s, 0.0075, WIRE)
		k.rod(TOP_BACK * s, TOP_FRONT * s, 0.015, RIM)
		k.rod(LOW_BACK * s, LOW_FRONT * s, 0.013, RIM)
		k.rod(Vector3(0.25, 0.47, 0.47) * s, Vector3(0.235, -0.36, 0.34) * s, 0.017, RIM)       # up from the back wheel to the bar
		k.rod(Vector3(0.235, -0.36, 0.34) * s, Vector3(0.18, -0.36, -0.36) * s, 0.017, RIM)
		k.rod(Vector3(0.2, -0.36, -0.1) * s, Vector3(0.175, -0.01, -0.36) * s, 0.015, RIM)
		k.ball(0.034, TOP_FRONT * s, RED)
		for w: Vector3 in [Vector3(0.235, -0.45, 0.35), Vector3(0.18, -0.45, -0.37)]:
			k.cyl(0.06, 0.034, w * s, RUBBER, {"rot": Vector3(0, 0, 90)})
			k.cyl(0.026, 0.04, w * s, RIM, {"rot": Vector3(0, 0, 90)})
			k.box(Vector3(0.056, 0.05, 0.05), (w + Vector3(0, 0.075, 0)) * s, RED)
	for i in 5:                                                 # front, back and floor
		var x := (i - 2) / 2.0
		var f := Vector3(x, 1, 1)
		k.rod(TOP_FRONT * f, LOW_FRONT * f, 0.0075, WIRE)
		k.rod(LOW_FRONT * f, LOW_BACK * f, 0.0075, WIRE)
		k.rod(LOW_BACK * f, TOP_BACK * f, 0.0075, WIRE)
	for i in 6:
		var p := LOW_BACK.lerp(LOW_FRONT, i / 5.0)
		k.rod(p, p * FLIP, 0.0075, WIRE)
	for t: float in [0.25, 0.52, 0.79]:
		k.rod(TOP_FRONT.lerp(LOW_FRONT, t), TOP_FRONT.lerp(LOW_FRONT, t) * FLIP, 0.0075, WIRE)
	for p: Vector3 in [TOP_BACK, TOP_FRONT]:
		k.rod(p, p * FLIP, 0.015, RIM)
	for z: float in [-0.36, -0.12, 0.12, 0.34]:                 # the rack under it
		k.rod(Vector3(0.2, -0.36, z), Vector3(-0.2, -0.36, z), 0.012, RIM)
	k.rod(Vector3(0.25, 0.47, 0.47), Vector3(-0.25, 0.47, 0.47), 0.024, RED, {"rough": 0.4})
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(0.24 * s, 0.47, 0.47), Vector3(0.29 * s, 0.47, 0.47), 0.03, RUBBER)
	k.box(Vector3(0.38, 0.022, 0.17), Vector3(0, 0.22, 0.24), RED, {"rot": Vector3(16, 0, 0), "rough": 0.4})      # the child's seat
	k.wear()
	for i in 4:                                                 # wires sprung out of the side, and one from the front
		k.rod(Vector3(-0.245 + 0.004 * i, 0.3, 0.12 - 0.09 * i), Vector3(-0.36 + 0.03 * (i % 2), 0.38 - 0.04 * i, 0.06 - 0.1 * i), 0.011, Color(0.5, 0.25, 0.1))
	k.rod(Vector3(-0.12, 0.33, -0.48), Vector3(-0.03, 0.4, -0.6), 0.013, Color(0.5, 0.25, 0.1))
	k.rod(Vector3(-0.03, 0.4, -0.6), Vector3(0.08, 0.31, -0.5), 0.013, Color(0.5, 0.25, 0.1))
	k.box(Vector3(0.1, 0.055, 0.055), Vector3(0.08, 0.47, 0.47), Color(0.93, 0.9, 0.82), {"rot": Vector3(20, 0, 8)})
	k.solid_box(Vector3(0.52, 0.38, 0.84), Vector3(0, 0.17, -0.06))
	k.solid_box(Vector3(0.5, 0.17, 0.82), Vector3(0, -0.425, 0))
	k.solid_box(Vector3(0.58, 0.07, 0.07), Vector3(0, 0.47, 0.46))
	k.solid_box(Vector3(0.5, 0.36, 0.05), Vector3(0, -0.17, 0.35))
	k.center_of_mass(Vector3(0, -0.2, 0))
	k.grip_a(Vector3(0.18, 0.47, 0.48), Vector3(-1, 0.5, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(-0.18, 0.47, 0.48), Vector3(1, 0.5, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:                                # each side comes off as a frame of loose wires
		k.piece(Vector3(0.022, 0.022, 0.8), Vector3(0.3 * s, 0.3, -0.05), RIM, {"rot": Vector3(8 * s, 10 * s, 0)})
		k.piece(Vector3(0.03, 0.12, 0.12), Vector3(0.24 * s, -0.42, 0.34), RUBBER, {"rot": Vector3(0, 20 * s, 0)})
		k.piece(Vector3(0.022, 0.6, 0.022), Vector3(0.22 * s, -0.1, 0.38), RIM, {"rot": Vector3(20, 0, 25 * s)})
	for i in 6:                                                 # still crossing each other, like the basket they were
		k.piece(Vector3(0.018, 0.018, 0.6), Vector3(0.09 * (i - 2.5), 0.12 + 0.01 * i, -0.15), WIRE, {"rot": Vector3(0, 4 * (i - 2), 0)})
		k.piece(Vector3(0.48, 0.018, 0.018), Vector3(0.02 * (i % 3), 0.17, -0.4 + 0.1 * i), WIRE, {"rot": Vector3(0, 5 * (i - 3), 4)})
	k.piece(Vector3(0.52, 0.045, 0.045), Vector3(0, 0.48, 0.45), RED, {"rot": Vector3(0, 8, 6)})
	k.piece(Vector3(0.38, 0.022, 0.17), Vector3(0.02, 0.26, 0.26), RED, {"rot": Vector3(20, 12, 0)})
