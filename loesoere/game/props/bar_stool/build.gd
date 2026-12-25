extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"wood_stick"]
const RED := Color(0.8, 0.07, 0.07)
const WOOD := Color(0.8, 0.58, 0.32)
const CHROME := Color(0.88, 0.9, 0.93)
const FOAM := Color(0.95, 0.85, 0.5)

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
	k.box(Vector3(0.16, 0.016, 0.045), Vector3(0.05, 0.4, 0.06), FOAM, {"rot": Vector3(12, 32, 0)})
	k.box(Vector3(0.09, 0.016, 0.03), Vector3(-0.07, 0.4, -0.02), FOAM, {"rot": Vector3(0, -40, 5)})
	k.cyl(0.026, 0.07, _leg(1, 1, 0.0), Color(0.96, 0.86, 0.66), {"rot": Vector3(-14, 0, 16)})
	k.cyl(0.026, 0.06, _leg(-1, 1, -0.05), Color(0.96, 0.86, 0.66), {"rot": Vector3(-12, 0, -18)})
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
	for i in 3:
		k.piece(Vector3(0.036, 0.5 + 0.08 * (i % 2), 0.036), Vector3(-0.2 + 0.2 * i, -0.1, 0.08 * (i % 2)), WOOD, {"rot": Vector3(8 * i, 0, 12 - 12 * i)})
	k.piece(Vector3(0.2, 0.06, 0.3), Vector3(-0.11, 0.33, 0), RED, {"rot": Vector3(0, 0, 14)})
	k.piece(Vector3(0.16, 0.06, 0.28), Vector3(0.12, 0.32, 0), RED, {"rot": Vector3(6, 12, -10)})
	k.piece(Vector3(0.1, 0.05, 0.12), Vector3(0.02, 0.28, 0.17), FOAM)
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.3, 0.026, 0.026), Vector3(0.12 * s, -0.12, 0.24 * s), CHROME, {"rot": Vector3(0, 24 * s, 6)})
