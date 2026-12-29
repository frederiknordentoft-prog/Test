extends RefCounted
const BITE := 1.1                     ## as a club; running it is SAW that bites
const TEARS := 2.0
const MAT := Defs.Mat.METAL
const Cone := preload("res://props/traffic_cone/build.gd")
const TEAL := Color(0.02, 0.6, 0.56)
const DARK := Color(0.12, 0.13, 0.15)
const STEEL := Color(0.7, 0.72, 0.76)
const DISC := Color(0.3, 0.27, 0.26)
const EDGE := Color(0.95, 0.5, 0.08)
const RED := Color(0.85, 0.12, 0.08)
const HUB := Vector3(0, 0.235, 0.04)
const R := 0.118

## Stands on its end as it is held: a thick teal body to hold round, a steel head, a guard, and a disc on edge beyond the fingers.
static func build(k: PropKit) -> void:
	k.cyl(0.034, 0.17, Vector3(0, 0.0, 0), TEAL, {"rough": 0.45})
	k.cyl(0.036, 0.055, Vector3(0, -0.105, 0), DARK, {"rough": 0.6})
	k.cyl(0.036, 0.02, Vector3(0, -0.05, 0), DARK)
	k.cyl(0.04, 0.05, Vector3(0, 0.1, 0), DARK, {"top": 0.036})
	k.box(Vector3(0.075, 0.075, 0.08), Vector3(0, 0.155, 0), STEEL, {"bevel": 0.014, "metal": 0.3, "rough": 0.35})
	k.box(Vector3(0.02, 0.05, 0.012), Vector3(0, 0.02, -0.034), RED, {"bevel": 0.003})
	k.rod(Vector3(-0.03, 0.155, 0), Vector3(-0.13, 0.155, 0), 0.016, DARK)
	k.cyl(0.018, 0.045, HUB + Vector3(0, 0, -0.012), STEEL, {"rot": Vector3(90, 0, 0), "metal": 0.3})
	for i in 7:                     # the guard round the half of it that is nearest the hand
		var a := deg_to_rad(110.0 + 23.3 * i)
		k.box(Vector3(0.06, 0.008, 0.05), HUB + Vector3(sin(a), cos(a), 0) * (R + 0.01) + Vector3(0, 0, 0.004), TEAL.darkened(0.25), {"rot": Vector3(0, 0, -rad_to_deg(a)), "bevel": 0.002})
	k.disc(HUB + Vector3(0, 0, 0.01), Vector3(0, 0, 1))
	k.cyl(R, 0.008, HUB + Vector3(0, 0, 0.01), EDGE, {"rot": Vector3(90, 0, 0)})
	k.cyl(R - 0.014, 0.012, HUB + Vector3(0, 0, 0.01), DISC, {"rot": Vector3(90, 0, 0)})
	k.cyl(0.022, 0.018, HUB + Vector3(0, 0, 0.012), STEEL, {"rot": Vector3(90, 0, 0), "metal": 0.3})
	k.box(Vector3(0.024, 0.075, 0.015), HUB + Vector3(0, 0.062, 0.01), RED, {"bevel": 0.002})       # its label: seen to go round
	k.main()
	k.motor("whine", Vector3(0, -0.12, 0), Vector3(0, -1, 0), false)
	k.blade(HUB, Vector3(0, 1, 0), R + 0.03)
	k.wear()
	k.box(Vector3(0.05, 0.07, 0.012), Vector3(0.012, -0.01, 0.03), Color(0.05, 0.05, 0.06), {"rot": Vector3(0, 20, 14)})
	k.solid_cyl(0.038, 0.26, Vector3(0, -0.005, 0))
	k.solid_box(Vector3(0.09, 0.08, 0.085), Vector3(0, 0.155, 0))
	k.solid_cyl(R, 0.03, HUB + Vector3(0, 0, 0.01), Vector3(90, 0, 0))
	k.center_of_mass(Vector3(0, 0.06, 0))
	k.grip_a(Vector3(0, 0.01, 0), Vector3(0, 1, 0), Vector3(0, 0, 1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.06, 0.1, 0.06), Vector3(-0.05, -0.1, 0), TEAL)
	k.piece(Vector3(0.06, 0.08, 0.05), Vector3(0.05, -0.1, 0.03), DARK)
	k.piece(Vector3(0.07, 0.06, 0.07), Vector3(0, -0.1, -0.08), STEEL, {"metal": 0.3})
	k.piece(Vector3(0.12, 0.008, 0.07), Vector3(0.02, -0.1, 0.1), EDGE)
	k.piece(Vector3(0.1, 0.008, 0.05), Vector3(-0.08, -0.1, 0.09), DISC)
