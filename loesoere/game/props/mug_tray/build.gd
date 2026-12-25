extends RefCounted
const MAT := Defs.Mat.CERAMIC
const BREAKS: Array[StringName] = [&"mug_tray_mug"]
const TRAY := Color(0.2, 0.12, 0.08)
const EDGE := Color(0.72, 0.5, 0.27)
const COFFEE := Color(0.25, 0.12, 0.05)
const WHITE := Color(0.82, 0.81, 0.78)
const MUGS: Array[Color] = [Color(0.85, 0.13, 0.1), Color(0.98, 0.76, 0.12), Color(0.82, 0.81, 0.78), Color(0.12, 0.5, 0.28)]
const Y := -0.055                      ## the face of the tray

## Eight mugs of coffee; half of them go with the first throw.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.5, 0.016, 0.34), Vector3(0, Y - 0.008, 0), TRAY, {"bevel": 0.005})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.52, 0.04, 0.018), Vector3(0, Y + 0.006, 0.17 * s), EDGE, {"rot": Vector3(12 * s, 0, 0), "bevel": 0.006})
		k.box(Vector3(0.018, 0.04, 0.34), Vector3(0.252 * s, Y + 0.006, 0), EDGE, {"rot": Vector3(0, 0, -12 * s), "bevel": 0.006})
		for z: float in [-0.055, 0.055]:
			k.rod(Vector3(0.255 * s, Y + 0.02, z), Vector3(0.275 * s, Y + 0.055, z), 0.01, EDGE, {"rough": 0.755})
		k.rod(Vector3(0.275 * s, Y + 0.055, -0.065), Vector3(0.275 * s, Y + 0.055, 0.065), 0.013, EDGE, {"rough": 0.755})
	for i in 8:
		k.stack(1 if i in [0, 2, 5, 7] else 2)
		var x := -0.18 + 0.115 * (i % 4)
		mug(k, Vector3(x + 0.004, Y + 0.048, -0.075 if i < 4 else 0.075), MUGS[(i * 3 + i / 4) % 4], [35.0, -50.0, 60.0, -30.0][(i + i / 4) % 4])
	k.wear()
	k.cyl(0.05, 0.004, Vector3(-0.05, Y + 0.002, -0.07), COFFEE.lightened(0.15), {"rough": 0.755})
	k.cyl(0.036, 0.004, Vector3(0.0, Y + 0.002, -0.03), COFFEE.lightened(0.15), {"rough": 0.755})
	k.box(Vector3(0.2, 0.006, 0.014), Vector3(0.1, Y + 0.002, 0.08), EDGE, {"rot": Vector3(0, 28, 0), "bevel": 0.001})
	k.box(Vector3(0.09, 0.05, 0.03), Vector3(0.13, Y + 0.01, 0.17), TRAY.darkened(0.4), {"rot": Vector3(0, 0, 18)})
	k.solid_box(Vector3(0.52, 0.04, 0.36), Vector3(0, Y, 0))
	k.solid_box(Vector3(0.46, 0.1, 0.26), Vector3(0, 0.01, 0))
	k.grip_a(Vector3(-0.275, Y + 0.055, 0), Vector3(0, 0.35, 0.94), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.275, Y + 0.055, 0), Vector3(0, 0.35, 0.94), Vector3(-1, 0, 0))

## `at` is the middle of it, 9.5 cm high, `turn` the way its handle points.
static func mug(k: PropKit, at: Vector3, color: Color, turn: float, full := true) -> void:
	k.cyl(0.037, 0.092, at, color, {"top": 0.044, "rough": 0.305})
	k.ring(0.046, 0.011, at + Vector3(0, 0.044, 0), color.lightened(0.25), {"rough": 0.305})
	k.cyl(0.036, 0.003, at + Vector3(0, 0.0462, 0), COFFEE if full else color.darkened(0.6), {"rough": 0.205})
	k.ring(0.034, 0.015, at + Basis(Vector3.UP, deg_to_rad(turn)) * Vector3(0.05, 0, 0), color, {"rot": Vector3(90, turn, 0), "rough": 0.305})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.24, 0.018, 0.33), Vector3(-0.15, Y, 0), TRAY, {"rot": Vector3(0, 12, 9)})
	k.piece(Vector3(0.24, 0.018, 0.33), Vector3(0.15, Y, 0), TRAY, {"rot": Vector3(0, -8, -9)})
	k.piece(Vector3(0.4, 0.035, 0.02), Vector3(0.02, Y, 0.2), EDGE, {"rot": Vector3(0, 9, 0)})
	for i in 10:
		k.piece(Vector3(0.06, 0.07 + 0.02 * (i % 2), 0.012), Vector3(-0.2 + 0.045 * i, 0.0, 0.1 if i % 2 else -0.07), MUGS[i % 4], {"rot": Vector3(-60 + 20 * (i % 3), 47 * i, 0), "rough": 0.3})
