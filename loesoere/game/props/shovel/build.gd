extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"wood_stick"]
const Stick := preload("res://props/wood_stick/build.gd")
const BLADE := Color(0.15, 0.17, 0.18)
const EDGE := Color(0.84, 0.86, 0.88)
const GRIP := Color(0.75, 0.08, 0.05)
const TURN := -50.0                     ## the hollow of the blade is up when it lies down

## Standing on its point: a hollow pointed blade, a wooden shaft and a D to hold on to.
static func build(k: PropKit) -> void:
	k.cyl(0.018, 0.86, at(0, 0.09), Stick.WOOD, {"rough": 0.6})
	# the blade, bright along the point where it has been in the ground, the sides bent up
	k.box(Vector3(0.186, 0.186, 0.018), at(0, -0.475), EDGE, {"rot": rot(0, 0, 45), "rough": 0.4})
	k.box(Vector3(0.17, 0.17, 0.022), at(0, -0.45, 0.002), BLADE, {"rot": rot(0, 0, 45), "rough": 0.6})
	k.box(Vector3(0.17, 0.23, 0.022), at(0, -0.34, 0.002), BLADE, {"rot": rot(), "rough": 0.6})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.075, 0.24, 0.02), at(s * 0.106, -0.345, 0.014), BLADE.lightened(0.16), {"rot": rot(0, -s * 32), "rough": 0.6})
		k.box(Vector3(0.115, 0.024, 0.05), at(s * 0.08, -0.226, 0.014), BLADE.lightened(0.3), {"rot": rot(0, -s * 12), "rough": 0.6})
		k.rod(at(0, 0.47), at(s * 0.062, 0.575), 0.016, GRIP)
	k.rod(at(0, -0.22, 0.006), at(0, -0.43, 0.012), 0.027, BLADE.lightened(0.16), {"top": 0.007})
	k.cyl(0.025, 0.14, at(0, -0.17), BLADE)
	k.cyl(0.023, 0.09, at(0, 0.45), GRIP)
	k.rod(at(-0.078, 0.585), at(0.078, 0.585), 0.019, GRIP)
	k.wear()
	k.box(Vector3(0.018, 0.2, 0.03), at(0.05, -0.42, 0.018), Color(0.5, 0.26, 0.12), {"rot": rot(0, 0, 28)})
	k.box(Vector3(0.09, 0.06, 0.03), at(-0.06, -0.33, 0.018), Color(0.5, 0.26, 0.12), {"rot": rot(0, 0, 15)})
	k.cyl(0.022, 0.07, at(0, 0.02), Stick.RAW, {"rot": rot(9, 0, 9)})
	k.cyl(0.021, 0.04, at(0, 0.14), Stick.RAW, {"rot": rot(-7, 0, -8)})
	k.solid_cyl(0.028, 0.85, Vector3(0, 0.1, 0))
	k.solid_box(Vector3(0.27, 0.36, 0.045), at(0, -0.43, 0.008), rot())
	k.solid_box(Vector3(0.17, 0.12, 0.04), at(0, 0.54), rot())
	k.center_of_mass(Vector3(0, -0.2, 0))
	k.grip_a(Vector3(0, 0.08, 0), Vector3(0, -1, 0), at(0, 0, -1))
	k.grip_b(Vector3(0, 0.38, 0), Vector3(0, -1, 0), at(0, 0, -1))
	k.part(1, Vector3(0, 0.25, 0), Vector3(180, 0, 0))

static func at(x: float, y: float, z := 0.0) -> Vector3:
	return Vector3(x, y, z).rotated(Vector3.UP, deg_to_rad(TURN))

static func rot(x := 0.0, y := 0.0, z := 0.0) -> Vector3:
	return Vector3(x, TURN + y, z)

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.24, 0.16, 0.022), Vector3(0, -0.2, 0), BLADE, {"rot": Vector3(0, 0, 6)})
	k.piece(Vector3(0.17, 0.17, 0.022), Vector3(0.02, -0.29, 0.03), EDGE, {"rot": Vector3(0, 0, 45)})
	k.piece(Vector3(0.036, 0.3, 0.036), Vector3(-0.06, 0.06, 0), Stick.WOOD, {"rot": Vector3(0, 0, 14)})
	k.piece(Vector3(0.16, 0.036, 0.036), Vector3(0.05, 0.38, 0), GRIP, {"rot": Vector3(0, 0, -12)})
	k.piece(Vector3(0.036, 0.13, 0.036), Vector3(0.04, 0.28, 0), GRIP, {"rot": Vector3(0, 0, 20)})
	k.piece(Vector3(0.014, 0.12, 0.012), Vector3(0.05, 0.02, 0), Stick.RAW, {"rot": Vector3(0, 0, -30)})
