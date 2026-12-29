extends RefCounted
const BITE := 1.1                     ## as a club
const MAT := Defs.Mat.METAL
const TEARS := 2.4                    ## all of it in one place takes an arm along
const WOOD := Color(0.8, 0.36, 0.1)
const STEEL := Color(0.2, 0.22, 0.26)
const DARK := Color(0.09, 0.09, 0.11)
const RED := Color(0.88, 0.1, 0.08)
const BRASS := Color(0.95, 0.68, 0.18)
const YELLOW := Color(0.98, 0.76, 0.08)
const WALL := -0.075

## Across on the wall, the barrel to +X. The wood under it is what he works it with.
static func build(k: PropKit) -> void:
	k.rod(Vector3(-0.08, 0.02, 0), Vector3(0.54, 0.02, 0), 0.022, STEEL, {"metal": 0.3, "rough": 0.35})
	k.rod(Vector3(-0.08, -0.028, 0), Vector3(0.44, -0.028, 0), 0.019, STEEL, {"metal": 0.3, "rough": 0.35})
	k.box(Vector3(0.24, 0.1, 0.056), Vector3(-0.12, -0.004, 0), DARK, {"bevel": 0.01})
	k.box(Vector3(0.1, 0.075, 0.046), Vector3(-0.26, -0.035, 0), WOOD, {"rot": Vector3(0, 0, 22), "bevel": 0.016})
	k.box(Vector3(0.23, 0.11, 0.05), Vector3(-0.41, -0.065, 0), WOOD, {"rot": Vector3(0, 0, 10), "bevel": 0.018, "rough": 0.5})
	k.box(Vector3(0.022, 0.13, 0.054), Vector3(-0.525, -0.085, 0), RED, {"rot": Vector3(0, 0, 10), "bevel": 0.006})
	k.rod(Vector3(-0.2, -0.055, 0), Vector3(-0.13, -0.095, 0), 0.007, DARK)
	k.rod(Vector3(-0.13, -0.095, 0), Vector3(-0.08, -0.05, 0), 0.007, DARK)
	for i in 4:                     # what goes in it, on the side of it
		k.cyl(0.014, 0.05, Vector3(-0.19 + 0.045 * i, 0.012, 0.036), RED)
		k.cyl(0.0145, 0.016, Vector3(-0.19 + 0.045 * i, -0.018, 0.036), BRASS, {"metal": 0.4})
	k.ball(0.009, Vector3(0.52, 0.048, 0), BRASS)
	k.slide()
	k.rod(Vector3(0.13, -0.03, 0), Vector3(0.33, -0.03, 0), 0.036, WOOD, {"rough": 0.5})
	for i in 5:
		k.rod(Vector3(0.155 + 0.036 * i, -0.03, 0), Vector3(0.163 + 0.036 * i, -0.03, 0), 0.0385, WOOD.darkened(0.45))
	k.main()
	k.nozzle(Vector3(0.545, 0.02, 0), Vector3(1, 0, 0))
	k.wear()
	k.box(Vector3(0.12, 0.05, 0.012), Vector3(-0.4, -0.06, 0.026), Color(0.95, 0.8, 0.5), {"rot": Vector3(0, 0, 30)})
	k.rod(Vector3(0.24, 0.02, 0), Vector3(0.36, 0.02, 0), 0.0235, Color(0.4, 0.18, 0.08))
	k.mount()                       # a yellow board that is seen from the door
	k.box(Vector3(1.22, 0.32, 0.02), Vector3(0, -0.02, WALL + 0.01), YELLOW, {"bevel": 0.004})
	k.box(Vector3(1.22, 0.035, 0.024), Vector3(0, 0.125, WALL + 0.012), DARK, {"bevel": 0.002})
	k.box(Vector3(1.22, 0.035, 0.024), Vector3(0, -0.165, WALL + 0.012), DARK, {"bevel": 0.002})
	for x: float in [-0.3, 0.4]:
		k.box(Vector3(0.03, 0.02, 0.09), Vector3(x, -0.075 if x < 0.0 else -0.055, WALL + 0.055), DARK)
	k.main()
	k.solid_box(Vector3(0.62, 0.09, 0.05), Vector3(0.23, -0.008, 0))
	k.solid_box(Vector3(0.2, 0.1, 0.056), Vector3(-0.14, -0.004, 0))
	k.solid_box(Vector3(0.32, 0.12, 0.05), Vector3(-0.38, -0.058, 0), Vector3(0, 0, 10))
	k.center_of_mass(Vector3(-0.05, -0.01, 0))
	k.grip_a(Vector3(-0.255, -0.035, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))
	k.grip_b(Vector3(0.23, -0.03, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.3, 0.05, 0.05), Vector3(0.35, 0, 0), STEEL, {"metal": 0.3})
	k.piece(Vector3(0.22, 0.08, 0.05), Vector3(0.05, 0, 0.02), DARK)
	k.piece(Vector3(0.2, 0.06, 0.06), Vector3(0.16, 0, -0.1), WOOD)
	k.piece(Vector3(0.25, 0.1, 0.05), Vector3(-0.35, 0, 0), WOOD)
	k.piece(Vector3(0.05, 0.03, 0.03), Vector3(-0.05, 0, 0.1), RED)
