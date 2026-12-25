extends RefCounted
const MAT := Defs.Mat.METAL
const BODY := Color(0.27, 0.3, 0.32)
const GREEN := Color(0.3, 0.72, 0.16)
const DARK := Color(0.09, 0.09, 0.1)
const BRASS := Color(0.9, 0.68, 0.26)
const WHITE := Color(0.95, 0.95, 0.93)
const RED := Color(0.85, 0.1, 0.06)
const PAINT := {"rough": 0.35}
const YAW := -25.0                    ## the regulator looks this way, towards the side with the label
const FRONT := Vector3(-0.4226, 0, 0.9063)
const SIDE := Vector3(0.9063, 0, 0.4226)
const BRASS_O := {"metal": 0.25, "rough": 0.3}

## Ten litres of compressed air: a metre of steel with the green shoulder of air, a valve, and two gauges to read it by.
static func build(k: PropKit) -> void:
	k.cyl(0.09, 0.69, Vector3(0, -0.135, 0), BODY, PAINT)
	k.cyl(0.098, 0.08, Vector3(0, -0.485, 0), DARK, {"rough": 0.95})
	k.cyl(0.091, 0.05, Vector3(0, 0.165, 0), WHITE, PAINT)
	k.cyl(0.0905, 0.05, Vector3(0, 0.21, 0), GREEN, PAINT)
	k.ball(0.0905, Vector3(0, 0.23, 0), GREEN, {"squash": Vector3(1, 0.9, 1)}.merged(PAINT))
	k.cyl(0.036, 0.05, Vector3(0, 0.315, 0), DARK, {"top": 0.03})
	k.cyl(0.024, 0.07, Vector3(0, 0.365, 0), BRASS, BRASS_O)
	# the hand wheel
	k.cyl(0.05, 0.024, Vector3(0, 0.415, 0), DARK)
	for i in 6:
		var a := TAU * i / 6.0
		k.cyl(0.013, 0.026, Vector3(sin(a) * 0.046, 0.415, cos(a) * 0.046), DARK)
	k.cyl(0.018, 0.012, Vector3(0, 0.429, 0), GREEN)
	# the regulator, its two dials up towards whoever reads them
	var u := Vector3(0, 0.36, 0)
	k.rod(u, u + FRONT * 0.1, 0.02, BRASS, BRASS_O)
	k.rod(u + FRONT * 0.075 - SIDE * 0.05, u + FRONT * 0.075 + SIDE * 0.05, 0.017, BRASS, BRASS_O)
	k.rod(u + FRONT * 0.1, u + FRONT * 0.145, 0.015, DARK, {"top": 0.011})
	for s: float in [1.0, -1.0]:
		dial(k, u + FRONT * 0.09 + SIDE * 0.058 * s + Vector3(0, 0.015, 0))
	# the label with the green diamond of a harmless gas, turned a little to the side
	var out := Vector3(-0.5, 0, 0.866)
	k.box(Vector3(0.1, 0.17, 0.02), out * 0.08 + Vector3(0, -0.09, 0), WHITE, {"rot": Vector3(0, -30, 0), "bevel": 0.004, "rough": 0.36})
	k.box(Vector3(0.062, 0.062, 0.02), out * 0.084 + Vector3(0, -0.06, 0), GREEN, {"rot": Vector3(0, -30, 45), "bevel": 0.003, "rough": 0.36})
	k.box(Vector3(0.075, 0.022, 0.02), out * 0.084 + Vector3(0, -0.143, 0), DARK, {"rot": Vector3(0, -30, 0), "bevel": 0.003, "rough": 0.76})
	k.nozzle(u + FRONT * 0.145, FRONT)
	k.wear()
	k.box(Vector3(0.1, 0.022, 0.03), Vector3(-0.035, 0.05, 0.075), Color(0.75, 0.76, 0.78), {"rot": Vector3(0, -25, 28)})
	k.box(Vector3(0.1, 0.022, 0.03), Vector3(-0.04, -0.25, 0.073), Color(0.75, 0.76, 0.78), {"rot": Vector3(0, -20, -35)})
	k.box(Vector3(0.09, 0.03, 0.06), Vector3(0.045, 0.285, 0.035), DARK, {"rot": Vector3(28, 20, -30)})
	k.box(Vector3(0.03, 0.09, 0.09), Vector3(-0.078, 0.02, 0.03), BODY.darkened(0.6), {"rot": Vector3(25, -12, 0)})
	k.solid_cyl(0.1, 0.81, Vector3(0, -0.12, 0))
	k.solid_cyl(0.05, 0.15, Vector3(0, 0.355, 0))
	k.solid_box(Vector3(0.19, 0.08, 0.08), u + FRONT * 0.085, Vector3(0, YAW, 0))
	k.center_of_mass(Vector3(0, -0.08, 0))
	# as the chair: hands high up on its sides, it hangs from them valve up, and is rammed out bottom first
	k.grip_a(Vector3(-0.083, 0.27, 0), Vector3(0, 0.5, 0.866), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.083, 0.27, 0), Vector3(0, 0.5, 0.866), Vector3(-1, 0, 0))

static func dial(k: PropKit, at: Vector3) -> void:
	var n := (FRONT * cos(deg_to_rad(35)) + Vector3(0, sin(deg_to_rad(35)), 0))
	k.cyl(0.046, 0.03, at, DARK, {"rot": Vector3(55, YAW, 0)})
	k.cyl(0.039, 0.006, at + n * 0.015, WHITE, {"rot": Vector3(55, YAW, 0)})
	k.box(Vector3(0.012, 0.006, 0.05), at + n * 0.019, RED, {"rot": Vector3(55, YAW, 0), "bevel": 0.001})

static func build_broken(k: PropKit) -> void:
	for i in 5:
		var a := TAU * i / 5.0
		k.piece(Vector3(0.1, 0.24 + 0.05 * (i % 3), 0.014), Vector3(sin(a) * 0.1, -0.2 + 0.09 * (i % 3), cos(a) * 0.1), BODY, {"rot": Vector3(8, rad_to_deg(a), 14 * (i % 3 - 1))}.merged(PAINT))
	k.piece(Vector3(0.15, 0.06, 0.12), Vector3(0.02, 0.2, 0), GREEN, {"rot": Vector3(12, 20, 15)}.merged(PAINT))
	k.piece(Vector3(0.045, 0.1, 0.045), Vector3(-0.03, 0.32, 0), BRASS, {"rot": Vector3(0, 0, 25)}.merged(BRASS_O))
	k.piece(Vector3(0.075, 0.03, 0.075), Vector3(0.07, 0.34, 0.05), WHITE, {"rot": Vector3(40, 0, 0)})
	k.piece(Vector3(0.1, 0.028, 0.1), Vector3(-0.09, 0.4, 0), DARK, {"rot": Vector3(15, 0, 10)})
