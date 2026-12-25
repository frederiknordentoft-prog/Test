extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.CERAMIC
const ROUND := true
const BREAKS: Array[StringName] = [&"fruit_bowl_apple"]
const Apple := preload("res://props/fruit_bowl_apple/build.gd")
const GLAZE := Color(0.03, 0.34, 0.36)
const RIM := Color(0.93, 0.92, 0.87)
const ORANGE := Color(0.95, 0.4, 0.02)
const PEAR := Color(0.42, 0.62, 0.08)
const BANANA := Color(0.98, 0.78, 0.08)
const GRAPE := Color(0.3, 0.07, 0.32)
const STALK := Color(0.22, 0.13, 0.06)

## 35 cm across. Every layer has an apple in it, for that is what he throws.
static func build(k: PropKit) -> void:
	k.cyl(0.075, 0.02, Vector3(0, -0.12, 0), RIM)
	k.cyl(0.085, 0.03, Vector3(0, -0.1, 0), GLAZE, {"top": 0.115, "rough": 0.25})
	for i in 20:
		var a := TAU * i / 20.0
		var out := Vector3(sin(a), 0, cos(a))
		k.box(Vector3(0.049, 0.08, 0.014), out * 0.138 + Vector3(0, -0.055, 0), GLAZE, {"rot": Vector3(38, rad_to_deg(a), 0), "rough": 0.3, "bevel": 0.002})
	k.ring(0.178, 0.022, Vector3(0, -0.02, 0), RIM, {"rough": 0.25})
	k.stack(1)
	Apple.apple(k, Vector3(-0.085, -0.035, 0.05), 0.2)
	orange(k, Vector3(0.075, -0.035, -0.07))
	k.stack(2)
	Apple.apple(k, Vector3(0.02, -0.035, -0.095), -0.2)
	pear(k, Vector3(0.015, -0.035, 0.095))
	k.stack(3)
	Apple.apple(k, Vector3(0.095, -0.03, 0.03), 0.3)
	orange(k, Vector3(-0.08, -0.03, -0.05))
	k.stack(4)
	for i in 3:
		banana(k, Vector3(-0.035 + 0.032 * i, 0.028 - 0.004 * i, 0.03 + 0.026 * i))
	k.cyl(0.018, 0.03, Vector3(-0.135, 0.06, 0.035), STALK, {"rot": Vector3(-30, 0, 50)})
	k.stack(5)
	Apple.apple(k, Vector3(0.05, 0.045, -0.035), 0.1)
	for p: Vector3 in [Vector3(-0.05, 0.03, -0.09), Vector3(-0.02, 0.045, -0.07), Vector3(-0.055, 0.055, -0.06), Vector3(-0.09, 0.03, -0.085), Vector3(-0.03, 0.03, -0.115), Vector3(-0.07, 0.03, -0.12), Vector3(-0.1, 0.01, -0.115)]:
		k.ball(0.021, p, GRAPE, {"rough": 0.35})
	k.wear()
	for i in 3:
		k.box(Vector3(0.05, 0.03, 0.03), Vector3(sin(0.5 + 2.0 * i) * 0.166, -0.022, cos(0.5 + 2.0 * i) * 0.166), Color(0.72, 0.5, 0.36), {"rot": Vector3(20, 28 + 115 * i, 24)})
	k.box(Vector3(0.018, 0.09, 0.012), Vector3(0.0, -0.06, 0.142), Color(0.72, 0.5, 0.36), {"rot": Vector3(38, 0, 28)})
	k.solid_cyl(0.165, 0.09, Vector3(0, -0.065, 0))
	k.solid_cyl(0.12, 0.09, Vector3(0, 0.025, 0))
	k.center_of_mass(Vector3(0, -0.05, 0))
	k.grip_a(Vector3(-0.14, -0.055, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.part(1, Vector3(0, 0.02, 0))

static func orange(k: PropKit, at: Vector3) -> void:
	k.ball(0.047, at, ORANGE, {"rough": 0.85})
	k.cyl(0.01, 0.006, at + Vector3(0, 0.046, 0), PEAR.darkened(0.5))

static func pear(k: PropKit, at: Vector3) -> void:
	k.ball(0.043, at, PEAR)
	k.cyl(0.036, 0.05, at + Vector3(0.0, 0.035, 0.018), PEAR, {"top": 0.02, "rot": Vector3(28, 0, 0)})
	k.ball(0.021, at + Vector3(0, 0.057, 0.03), PEAR)
	k.rod(at + Vector3(0, 0.065, 0.034), at + Vector3(0.004, 0.1, 0.05), 0.006, STALK)

## In a bow over the rim, the ends dark.
static func banana(k: PropKit, at: Vector3) -> void:
	var from := Vector3.ZERO
	for i in 7:
		var a := lerpf(-1.25, 1.25, i / 6.0)
		var to := at + Vector3(sin(a) * 0.115, 0.045 * (1.0 - cos(a)), 0.075 * cos(a) - 0.04)
		if i > 0:
			k.rod(from, to, 0.019 if i > 1 else 0.012, BANANA, {"top": 0.019 if i < 6 else 0.008})
			k.ball(0.019 if i < 6 else 0.009, to, BANANA if i < 6 else STALK)
		from = to

static func build_broken(k: PropKit) -> void:
	for i in 8:
		var a := TAU * i / 8.0
		k.piece(Vector3(0.1, 0.012, 0.07 + 0.015 * (i % 3)), Vector3(sin(a) * 0.15, -0.09 + 0.02 * (i % 3), cos(a) * 0.15), GLAZE if i % 3 else RIM, {"rot": Vector3(35, rad_to_deg(a), 10), "rough": 0.25})
	k.piece(Vector3(0.07, 0.07, 0.07), Vector3(-0.05, -0.05, 0.04), ORANGE)
	k.piece(Vector3(0.15, 0.03, 0.035), Vector3(0.04, -0.04, -0.03), BANANA, {"rot": Vector3(0, 25, 0)})
