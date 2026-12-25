extends RefCounted
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"desk_phone_handset"]
const RED := Color(0.72, 0.06, 0.05)
const DARK := Color(0.05, 0.05, 0.06)
const CREAM := Color(0.93, 0.9, 0.8)
const TILT := Vector3(16, 0, 0)            ## the keys slope towards whoever dials
const WALL := -0.14                        ## the face of the wall its socket sits on

static func build(k: PropKit) -> void:
	k.box(Vector3(0.25, 0.035, 0.24), Vector3(0, -0.05, 0), RED.darkened(0.25), {"bevel": 0.012})
	k.box(Vector3(0.23, 0.075, 0.2), Vector3(0, -0.012, 0.004), RED, {"rot": TILT, "bevel": 0.022, "rough": 0.35})
	var face := Transform3D(Basis.from_euler(TILT * PI / 180.0), Vector3(0, -0.012, 0.004))
	k.box(Vector3(0.15, 0.014, 0.135), face * Vector3(0, 0.038, 0.027), DARK, {"rot": TILT, "bevel": 0.004})
	for i in 12:
		k.box(Vector3(0.034, 0.018, 0.024), face * Vector3(0.045 * (i % 3 - 1), 0.049, -0.02 + 0.031 * (i / 3)), CREAM, {"rot": TILT, "bevel": 0.005, "rough": 0.5})
	# the cradle: a horn at each end, and the handset across it
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.035, 0.06, 0.06), Vector3(0.062 * s, 0.03, -0.075), RED, {"bevel": 0.012, "rough": 0.35})
	handset(k, Vector3(0, 0.066, -0.075), RED)
	cord(k, Vector3(-0.135, 0.02, -0.07), Vector3(-0.15, -0.055, 0.0), Vector3(-0.11, -0.05, 0.1))
	k.wear()
	k.box(Vector3(0.13, 0.012, 0.022), face * Vector3(0.05, 0.06, 0.03), Color(0.95, 0.75, 0.7), {"rot": Vector3(16, 38, 0)})
	k.box(Vector3(0.07, 0.03, 0.05), Vector3(0.09, -0.02, 0.09), DARK, {"rot": Vector3(10, 30, 20)})
	k.box(Vector3(0.05, 0.02, 0.045), Vector3(0.05, 0.1, -0.075), CREAM, {"rot": Vector3(0, 25, 0)})
	k.mount()
	socket(k, Vector3(0.24, -0.1, WALL))
	k.rod(Vector3(0.24, -0.1, WALL + 0.05), Vector3(0.17, -0.13, WALL + 0.045), 0.011, DARK, {"rough": 0.6})
	k.rod(Vector3(0.17, -0.13, WALL + 0.045), Vector3(0.09, -0.055, WALL + 0.02), 0.011, DARK, {"rough": 0.6})
	k.solid_box(Vector3(0.25, 0.1, 0.24), Vector3(0, -0.02, 0))
	k.solid_box(Vector3(0.3, 0.06, 0.07), Vector3(0, 0.06, -0.075))
	k.grip_a(Vector3(-0.1, -0.035, 0.03), Vector3(1, 0, 0), Vector3(0, -1, 0))
	k.part(1, Vector3(0, 0.07, -0.075), Vector3(0, 0, 90))

static func handset(k: PropKit, at: Vector3, c: Color) -> void:
	k.box(Vector3(0.19, 0.032, 0.042), at + Vector3(0, 0.022, 0), c, {"bevel": 0.012, "rough": 0.3})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.075, 0.034, 0.046), at + Vector3(0.108 * s, 0.013, 0), c, {"rot": Vector3(0, 0, -20 * s), "bevel": 0.013, "rough": 0.3})
		k.cyl(0.036, 0.035, at + Vector3(0.122 * s, -0.012, 0), DARK, {"top": 0.028, "rough": 0.6})

static func socket(k: PropKit, at: Vector3) -> void:
	k.box(Vector3(0.11, 0.11, 0.016), at + Vector3(0, 0, 0.008), CREAM, {"bevel": 0.006})
	k.box(Vector3(0.05, 0.05, 0.045), at + Vector3(0, 0, 0.035), DARK, {"bevel": 0.01})

## Curled: thick and thin by turns along a bow of three points.
static func cord(k: PropKit, a: Vector3, b: Vector3, c: Vector3) -> void:
	var was := a
	for i in range(1, 15):
		var t := i / 14.0
		var p := a.lerp(b, t).lerp(b.lerp(c, t), t)
		k.rod(was, p, 0.016 if i % 2 else 0.009, DARK, {"rough": 0.6})
		was = p

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.23, 0.035, 0.11), Vector3(0, -0.05, 0.07), RED, {"rot": Vector3(0, 12, 0)})
	k.piece(Vector3(0.12, 0.05, 0.1), Vector3(-0.08, -0.02, -0.07), RED, {"rot": Vector3(0, -20, 6)})
	k.piece(Vector3(0.11, 0.04, 0.09), Vector3(0.09, -0.03, -0.08), RED.darkened(0.25), {"rot": Vector3(8, 25, 0)})
	k.piece(Vector3(0.14, 0.014, 0.12), Vector3(0.01, 0.02, 0.05), DARK, {"rot": Vector3(16, -14, 0)})
	for i in 5:
		k.piece(Vector3(0.034, 0.02, 0.026), Vector3(0.05 * (i - 2), 0.05, 0.06 * (i % 3) - 0.02), CREAM, {"rot": Vector3(0, 31 * i, 0)})
