extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"coffee_table_half", &"coffee_table_half"]
const WALNUT := Color(0.36, 0.19, 0.1)
const OAK := Color(0.85, 0.64, 0.38)
const RAW := Color(0.96, 0.85, 0.63)
const BRASS := Color(0.9, 0.7, 0.35)
const RED := Color(0.82, 0.16, 0.12)
## PropKit loses boxes that share a material with something round, so theirs is a hair rougher here
const MID := 0.2                       ## how far out the middle of a half is

## Low and long, legs that lean out, and magazines on the shelf below.
static func build(k: PropKit) -> void:
	half(k, 1.0, 0.0)
	half(k, -1.0, 0.0)
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.2, 0.024, 0.15), Vector3(-0.06 * s, -0.024, 0.115 * s), RED, {"rot": Vector3(0, 8, 0), "bevel": 0.003})
		k.box(Vector3(0.14, 0.004, 0.045), Vector3(-0.06 * s, -0.011, 0.145 * s), Color.WHITE, {"rot": Vector3(0, 8, 0), "bevel": 0.001})
		k.box(Vector3(0.17, 0.018, 0.14), Vector3(0.17 * s, -0.027, 0.11 * s), Color(0.2, 0.62, 0.62), {"rot": Vector3(0, -14, 0), "bevel": 0.003})
	k.wear()
	var from := Vector3(0.03, 0.212, -0.275)
	for p: Vector3 in [Vector3(-0.04, 0.212, -0.15), Vector3(0.03, 0.212, -0.05), Vector3(-0.03, 0.212, 0.06), Vector3(0.05, 0.212, 0.16), Vector3(0.0, 0.212, 0.275)]:
		k.rod(from, p, 0.011, WALNUT.darkened(0.6))
		from = p
	k.box(Vector3(0.1, 0.012, 0.05), Vector3(0.05, 0.21, 0.09), RAW, {"rot": Vector3(0, 60, 0)})
	k.box(Vector3(0.09, 0.012, 0.04), Vector3(-0.06, 0.21, -0.1), RAW, {"rot": Vector3(0, 50, 0)})
	k.box(Vector3(0.12, 0.03, 0.06), Vector3(0.41, 0.2, 0.23), RAW, {"rot": Vector3(0, 45, 0)})
	k.solid_box(Vector3(0.95, 0.04, 0.55), Vector3(0, 0.19, 0))
	k.solid_box(Vector3(0.74, 0.04, 0.36), Vector3(0, -0.055, 0))
	k.solid_box(Vector3(0.05, 0.38, 0.46), Vector3(0.385, -0.02, 0))
	k.solid_box(Vector3(0.05, 0.38, 0.46), Vector3(-0.385, -0.02, 0))
	k.center_of_mass(Vector3(0, 0.08, 0))
	k.grip_a(Vector3(-0.365, -0.06, 0), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.365, -0.06, 0), Vector3(0, 0, -1), Vector3(-1, 0, 0))
	k.part(1, Vector3(MID, 0, 0))
	k.part(2, Vector3(-MID, 0, 0), Vector3(0, 180, 0))

## One end of it, the way `s` points, moved `dx`.
static func half(k: PropKit, s: float, dx: float) -> void:
	k.box(Vector3(0.395, 0.036, 0.55), Vector3(s * 0.1775 + dx, 0.186, 0), WALNUT, {"bevel": 0.006, "rough": 0.51})
	k.box(Vector3(0.2, 0.036, 0.35), Vector3(s * 0.375 + dx, 0.186, 0), WALNUT, {"bevel": 0.006, "rough": 0.51})
	k.box(Vector3(0.375, 0.012, 0.41), Vector3(s * 0.1725 + dx, 0.202, 0), OAK, {"bevel": 0.002, "rough": 0.46})
	k.box(Vector3(0.05, 0.012, 0.31), Vector3(s * 0.385 + dx, 0.202, 0), OAK, {"bevel": 0.002, "rough": 0.46})
	for t: float in [1.0, -1.0]:
		k.cyl(0.1, 0.036, Vector3(s * 0.375 + dx, 0.186, t * 0.175), WALNUT, {"rough": 0.5})
		k.cyl(0.05, 0.012, Vector3(s * 0.36 + dx, 0.202, t * 0.155), OAK, {"rough": 0.45})
		k.box(Vector3(0.4, 0.004, 0.012), Vector3(s * 0.2 + dx, 0.2075, t * 0.07), WALNUT, {"bevel": 0.001, "rough": 0.6})
		var top := Vector3(s * 0.33 + dx, 0.17, t * 0.18)
		var foot := Vector3(s * 0.415 + dx, -0.208, t * 0.255)
		k.rod(foot, top, 0.015, WALNUT, {"top": 0.028})
		k.rod(foot, foot.lerp(top, 0.2), 0.018, BRASS, {"top": 0.021, "metal": 0.2, "rough": 0.4})
	k.rod(Vector3(s * 0.38 + dx, -0.06, 0.22), Vector3(s * 0.38 + dx, -0.06, -0.22), 0.016, WALNUT)
	for i in 5:
		k.box(Vector3(0.395, 0.018, 0.058), Vector3(s * 0.1825 + dx, -0.046, 0.075 * (i - 2)), OAK, {"bevel": 0.004})

static func build_broken(k: PropKit) -> void:
	for i in 5:
		k.piece(Vector3(0.16, 0.016, 0.05), Vector3(0.1 * (i - 2), -0.05, 0.08 * (i % 3 - 1)), OAK, {"rot": Vector3(0, 25 * i, 0)})
	for i in 4:
		k.piece(Vector3(0.03, 0.012, 0.13), Vector3(0.03 * (i - 2), 0.18, 0.12 * (i - 1.5)), RAW, {"rot": Vector3(0, 50 * i, 0)})
	k.piece(Vector3(0.2, 0.02, 0.15), Vector3(-0.12, 0.0, 0.12), RED)
	k.piece(Vector3(0.17, 0.018, 0.14), Vector3(0.13, 0.0, -0.1), Color(0.2, 0.62, 0.62))
