extends RefCounted
const BITE := 1.15
const MAT := Defs.Mat.METAL
const STEEL := Color(0.72, 0.75, 0.8)
const PINK := Color(0.95, 0.33, 0.52)
const BERRY := Color(0.85, 0.05, 0.07)
const LEAF := Color(0.2, 0.55, 0.15)
const LABEL := Color(1.0, 0.95, 0.84)
const CREAM := Color(0.97, 0.92, 0.82)
const RIPPLE := Color(0.9, 0.42, 0.52)
const DARK := Color(0.13, 0.12, 0.14)
const SPOUT := Vector3(0, 0.17, 0.985)     ## the way the spout points
const TIP := Vector3(0, 0.165, 0.135)      ## where the cream begins

## A litre of whipped cream: pink head, the spout out to +Z with a big swirl on it, the lever down the back, the
## gas cartridge out to the side, strawberries all the way round.
static func build(k: PropKit) -> void:
	k.cyl(0.066, 0.024, Vector3(0, -0.198, 0), PINK, {"rough": 0.4})
	k.cyl(0.063, 0.23, Vector3(0, -0.075, 0), STEEL, {"metal": 0.5, "rough": 0.3})
	k.cyl(0.066, 0.13, Vector3(0, -0.108, 0), LABEL)
	k.cyl(0.063, 0.06, Vector3(0, 0.07, 0), STEEL, {"top": 0.04, "metal": 0.5, "rough": 0.3})
	for i in 4:
		berry(k, Basis(Vector3.UP, deg_to_rad(-28.0 + 90.0 * i)))
	# the head
	k.cyl(0.05, 0.034, Vector3(0, 0.112, 0), PINK, {"rough": 0.4})
	k.cyl(0.044, 0.04, Vector3(0, 0.147, 0), PINK, {"top": 0.03, "rough": 0.4})
	k.rod(Vector3(0, 0.142, 0.025), TIP - SPOUT * 0.03, 0.02, STEEL, {"metal": 0.5, "rough": 0.3})
	k.rod(TIP - SPOUT * 0.045, TIP + SPOUT * 0.01, 0.03, PINK, {"top": 0.022, "rough": 0.4})
	k.rod(Vector3(-0.035, 0.13, 0), Vector3(-0.075, 0.13, 0), 0.026, PINK, {"rough": 0.4})
	k.rod(Vector3(-0.07, 0.13, 0), Vector3(-0.135, 0.13, 0), 0.021, STEEL, {"metal": 0.5, "rough": 0.3})
	k.ball(0.021, Vector3(-0.135, 0.13, 0), STEEL, {"metal": 0.5, "rough": 0.3})
	var lever := [Vector3(0, 0.168, 0.02), Vector3(0, 0.18, -0.045), Vector3(0, 0.165, -0.09), Vector3(0, 0.12, -0.115), Vector3(0, 0.06, -0.12)]
	for i in 4:
		k.rod(lever[i], lever[i + 1], 0.013, STEEL, {"metal": 0.5, "rough": 0.3})
		k.ball(0.013, lever[i + 1], STEEL, {"metal": 0.5, "rough": 0.3})
	swirl(k)
	k.nozzle(TIP + SPOUT * 0.04, Vector3(0, 0, 1))
	k.wear()
	k.box(Vector3(0.05, 0.03, 0.024), Vector3(-0.01, 0.035, 0.056), DARK, {"rot": Vector3(0, -10, 24), "rough": 0.8})
	k.box(Vector3(0.022, 0.13, 0.02), Vector3(0.022, -0.09, 0.059), DARK, {"rot": Vector3(0, 20, 24), "rough": 0.8})
	k.box(Vector3(0.022, 0.1, 0.02), Vector3(-0.057, -0.08, 0.031), DARK, {"rot": Vector3(0, -62, -18), "rough": 0.8})
	k.solid_cyl(0.064, 0.3, Vector3(0, -0.06, 0))
	k.solid_box(Vector3(0.06, 0.09, 0.24), Vector3(0, 0.145, 0.02))
	k.center_of_mass(Vector3(0, -0.04, 0))
	k.grip_a(Vector3(0, -0.02, -0.06), Vector3(0, 1, 0), Vector3(0, 0, 1))

## The cream on the spout: coil upon coil to a point, strawberry in the folds.
static func swirl(k: PropKit) -> void:
	var lean := 80.0
	for c: Array in [[0.0, 0.064, 0.042, 7.0], [0.029, 0.053, 0.038, -7.0], [0.056, 0.04, 0.034, 7.0], [0.08, 0.026, 0.025, -7.0]]:
		k.ring(c[1], c[2], TIP + SPOUT * (0.016 + c[0]), CREAM, {"rot": Vector3(lean + c[3], 0, 0), "rough": 0.9})
	k.rod(TIP + SPOUT * 0.012, TIP + SPOUT * 0.1, 0.058, RIPPLE, {"top": 0.016, "rough": 0.8})
	k.rod(TIP + SPOUT * 0.09, TIP + SPOUT * 0.125, 0.017, CREAM, {"top": 0.003, "rough": 0.9})

static func berry(k: PropKit, b: Basis) -> void:
	var turn := rad_to_deg(b.get_euler().y)
	k.ball(0.035, b * Vector3(0, -0.1, 0.053), BERRY, {"squash": Vector3(1.05, 0.85, 0.65), "rot": Vector3(0, turn, 0), "rough": 0.4})
	k.ball(0.035, b * Vector3(0, -0.12, 0.053), BERRY, {"squash": Vector3(0.65, 1.15, 0.6), "rot": Vector3(0, turn, 0), "rough": 0.4})
	for d: Vector2 in [Vector2(-0.017, -0.1), Vector2(0.017, -0.1), Vector2(0, -0.125)]:
		k.box(Vector3(0.006, 0.009, 0.008), b * Vector3(d.x, d.y, 0.074), LABEL, {"rot": Vector3(0, turn, 0), "rough": 0.8})
	for s: float in [-1.0, 0.0, 1.0]:
		k.box(Vector3(0.016, 0.036, 0.018), b * Vector3(s * 0.016, -0.069, 0.067), LEAF, {"rot": Vector3(0, turn, -52.0 * s), "rough": 0.8})

static func build_broken(k: PropKit) -> void:
	for i in 4:
		var a := TAU * i / 4.0
		k.piece(Vector3(0.085, 0.17, 0.012), Vector3(sin(a) * 0.06, -0.05, cos(a) * 0.06), STEEL if i % 2 else LABEL, {"rot": Vector3(14, rad_to_deg(a), 8), "metal": 0.4, "rough": 0.3})
	k.piece(Vector3(0.085, 0.07, 0.085), Vector3(0.03, 0.11, 0), PINK, {"rot": Vector3(0, 20, 14)})
	k.piece(Vector3(0.04, 0.04, 0.1), Vector3(0.05, 0.13, 0.13), PINK)
	k.piece(Vector3(0.026, 0.026, 0.16), Vector3(-0.02, 0.17, -0.11), STEEL, {"rot": Vector3(-20, 14, 0), "metal": 0.5})
	k.piece(Vector3(0.1, 0.042, 0.042), Vector3(-0.15, 0.08, 0.03), STEEL, {"rot": Vector3(0, 30, 0), "metal": 0.5})
	for i in 2:
		k.piece(Vector3(0.07, 0.045, 0.06), Vector3(0.12 * i - 0.07, 0.02, 0.18), CREAM, {"rot": Vector3(0, 40 * i, 0)})
	k.piece(Vector3(0.055, 0.06, 0.04), Vector3(0.15, -0.08, 0.1), BERRY, {"rot": Vector3(-30, 20, 0)})
