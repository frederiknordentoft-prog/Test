extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.METAL
const ALU := Color(0.88, 0.89, 0.91)
const TREAD := Color(0.09, 0.09, 0.1)
const GREEN := Color(0.06, 0.42, 0.16)
const FLOOR := -0.55

## Open, the steps towards +Z: three treads, a green platform and a bow above it to hold on to.
static func build(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(s * 0.225, FLOOR + 0.02, 0.33), Vector3(s * 0.19, 0.16, 0.03), 0.021, ALU)
		k.rod(Vector3(s * 0.19, 0.16, 0.03), Vector3(s * 0.175, 0.5, -0.11), 0.019, ALU)
		k.rod(Vector3(s * 0.175, 0.5, -0.11), Vector3(s * 0.12, 0.55, -0.13), 0.019, ALU)
		k.ball(0.021, Vector3(s * 0.175, 0.5, -0.11), ALU)
		k.rod(Vector3(s * 0.19, 0.13, -0.12), Vector3(s * 0.22, FLOOR + 0.02, -0.34), 0.019, ALU)
		k.cyl(0.031, 0.05, Vector3(s * 0.225, FLOOR + 0.025, 0.332), TREAD)
		k.cyl(0.031, 0.05, Vector3(s * 0.22, FLOOR + 0.025, -0.34), TREAD)
		k.rod(Vector3(s * 0.212, -0.24, 0.2), Vector3(s * 0.212, -0.18, -0.21), 0.011, GREEN)
	k.rod(Vector3(-0.13, 0.55, -0.13), Vector3(0.13, 0.55, -0.13), 0.024, GREEN)
	k.box(Vector3(0.4, 0.035, 0.27), Vector3(0, 0.15, -0.04), ALU, {"rough": 0.6})
	k.box(Vector3(0.35, 0.02, 0.22), Vector3(0, 0.165, -0.04), GREEN, {"rough": 0.6})
	for i in 3:
		var y := -0.38 + 0.175 * i
		var z := 0.33 - (y - FLOOR) * 0.42
		k.box(Vector3(0.42 - 0.012 * i, 0.036, 0.125), Vector3(0, y, z), ALU, {"bevel": 0.008, "rough": 0.6})
		k.box(Vector3(0.37, 0.02, 0.085), Vector3(0, y + 0.014, z), TREAD, {"rough": 0.6})
	k.rod(Vector3(-0.215, -0.42, -0.3), Vector3(0.215, -0.42, -0.3), 0.014, ALU)
	k.wear()
	k.box(Vector3(0.2, 0.025, 0.05), Vector3(0.08, 0.168, 0.03), TREAD, {"rot": Vector3(0, 28, 0)})
	k.box(Vector3(0.18, 0.05, 0.14), Vector3(-0.11, -0.2, 0.19), ALU.darkened(0.35), {"rot": Vector3(16, 6, 20)})
	k.rod(Vector3(0.21, -0.1, 0.15), Vector3(0.225, -0.24, 0.19), 0.027, Color(0.4, 0.26, 0.16))
	k.solid_box(Vector3(0.44, 0.78, 0.09), Vector3(0, -0.19, 0.18), Vector3(-23, 0, 0))
	k.solid_box(Vector3(0.42, 0.06, 0.27), Vector3(0, 0.15, -0.04))
	k.solid_box(Vector3(0.44, 0.72, 0.05), Vector3(0, -0.2, -0.23), Vector3(18, 0, 0))
	k.solid_box(Vector3(0.38, 0.4, 0.05), Vector3(0, 0.36, -0.05), Vector3(-22, 0, 0))
	k.center_of_mass(Vector3(0, -0.12, 0))
	# by the bow and leaning back, as a chair is held against a lion: the feet towards them, the steps up
	k.grip_a(Vector3(-0.183, 0.33, -0.04), Vector3(0, 0.5, 0.866), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.183, 0.33, -0.04), Vector3(0, 0.5, 0.866), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.37, 0.03, 0.24), Vector3(0, 0.12, -0.05), GREEN, {"rot": Vector3(0, 0, 9)})
	for i in 3:
		k.piece(Vector3(0.4, 0.035, 0.11), Vector3(0.03 * (i - 1), -0.35 + 0.17 * i, 0.25 - 0.08 * i), TREAD if i % 2 == 0 else ALU, {"rot": Vector3(0, 10 * (i - 1), 8 * (i - 1))})
	for i in 4:
		k.piece(Vector3(0.038, 0.42 + 0.08 * (i % 2), 0.038), Vector3(-0.27 if i % 2 == 0 else 0.27, -0.1, 0.2 if i < 2 else -0.2), ALU, {"rot": Vector3(-20 if i < 2 else 20, 0, 6 * (i - 1.5))})
