extends RefCounted
const BITE := 0.95
const SHOVE := 1.0
const MAT := Defs.Mat.METAL
const ORANGE := Color(0.95, 0.36, 0.05)
const DARK := Color(0.11, 0.11, 0.13)
const STEEL := Color(0.62, 0.64, 0.67)
const LIGHT := Color(1.0, 0.97, 0.8)
const PLATE := Color(0.93, 0.93, 0.9)
const WALL := -0.29                    ## the face of the wall it is plugged into
const SOCKET := Vector3(0.46, -0.28, WALL)

## Two site floodlights on a bar on a low tripod, 1.3 m. The lamps turn a little up, so their faces are seen from above.
static func build(k: PropKit) -> void:
	k.rod(Vector3(0, -0.54, 0), Vector3(0, 0.16, 0), 0.02, DARK)
	k.rod(Vector3(0, 0.14, 0), Vector3(0, 0.37, 0), 0.015, STEEL, {"rough": 0.4})
	k.cyl(0.029, 0.06, Vector3(0, 0.17, 0), ORANGE)
	k.cyl(0.037, 0.07, Vector3(0, -0.29, 0), ORANGE)
	k.cyl(0.03, 0.04, Vector3(0, -0.49, 0), ORANGE)
	for i in 3:                                                 # one leg points away from him who carries it, none at him
		var d := Vector3(sin(TAU * i / 3.0), 0, -cos(TAU * i / 3.0))
		k.rod(Vector3(0, -0.3, 0) + d * 0.03, Vector3(0, -0.625, 0) + d * 0.25, 0.015, DARK)
		k.rod(Vector3(0, -0.49, 0) + d * 0.02, Vector3(0, -0.48, 0) + d * 0.145, 0.01, STEEL)
		k.ball(0.027, Vector3(0, -0.627, 0) + d * 0.255, ORANGE)
	k.box(Vector3(0.5, 0.032, 0.032), Vector3(0, 0.37, 0), DARK)
	for s: float in [1.0, -1.0]:
		lamp(k, Vector3(0.19 * s, 0.53, 0.01), Vector3(-26, 8 * s, 0))
	k.wear()
	crack(k, 1.0, [Vector3(-0.1, 0.075, 0), Vector3(-0.02, 0.01, 0), Vector3(0.03, 0.03, 0), Vector3(0.11, -0.07, 0)])
	crack(k, 1.0, [Vector3(-0.02, 0.01, 0), Vector3(-0.05, -0.08, 0)])
	crack(k, -1.0, [Vector3(0.03, 0.08, 0), Vector3(0.0, 0.0, 0), Vector3(-0.11, -0.02, 0)])
	k.cyl(0.024, 0.07, Vector3(0, -0.04, 0), Color(0.7, 0.68, 0.62), {"rot": Vector3(7, 0, 9)})
	k.mount()
	cord(k, [Vector3(0, -0.24, -0.02), Vector3(0.09, -0.45, -0.08), Vector3(0.2, -0.632, -0.12), Vector3(0.36, -0.632, -0.16), Vector3(0.45, -0.5, -0.24), SOCKET + Vector3(0, -0.04, 0.07)])
	socket(k, 0.0)
	k.torn()
	socket(k, 24.0)
	cord(k, [SOCKET + Vector3(0, -0.04, 0.07), Vector3(0.46, -0.45, -0.22), Vector3(0.39, -0.56, -0.2)])
	k.solid_box(Vector3(0.74, 0.25, 0.13), Vector3(0, 0.53, 0.0))
	k.solid_cyl(0.03, 0.9, Vector3(0, -0.04, 0))
	k.solid_cyl(0.27, 0.1, Vector3(0, -0.6, 0))
	k.solid_cyl(0.14, 0.18, Vector3(0, -0.46, 0))
	k.center_of_mass(Vector3(0, 0.12, 0))
	k.grip_a(Vector3(0, 0.03, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.215, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func lamp(k: PropKit, at: Vector3, rot: Vector3) -> void:
	var q := Basis.from_euler(rot * PI / 180.0)
	k.box(Vector3(0.345, 0.25, 0.06), at, ORANGE, {"rot": rot, "bevel": 0.024, "rough": 0.5})
	k.box(Vector3(0.292, 0.198, 0.02), at + q * Vector3(0, 0, 0.026), DARK, {"rot": rot, "bevel": 0.006})
	k.box(Vector3(0.25, 0.156, 0.02), at + q * Vector3(0, 0, 0.033), LIGHT, {"rot": rot, "bevel": 0.006, "glow": 0.9, "rough": 0.2})
	for i in 4:
		k.box(Vector3(0.026, 0.17, 0.034), at + q * Vector3(-0.1 + 0.066 * i, 0, -0.042), DARK, {"rot": rot})
	k.rod(at + Vector3(0, -0.16, -0.01), at + q * Vector3(0, -0.08, -0.03), 0.015, DARK)
	k.rod(at + q * Vector3(-0.06, 0.12, -0.01), at + q * Vector3(-0.06, 0.155, -0.01), 0.01, DARK)            # a handle on top
	k.rod(at + q * Vector3(0.06, 0.12, -0.01), at + q * Vector3(0.06, 0.155, -0.01), 0.01, DARK)
	k.rod(at + q * Vector3(-0.07, 0.155, -0.01), at + q * Vector3(0.07, 0.155, -0.01), 0.013, DARK)

## Across the glass of one of them, in the lamp's own plane.
static func crack(k: PropKit, s: float, way: Array) -> void:
	var q := Basis.from_euler(Vector3(-26, 8 * s, 0) * PI / 180.0)
	for i in way.size() - 1:
		k.rod(Vector3(0.19 * s, 0.53, 0.01) + q * (way[i] + Vector3(0, 0, 0.045)), Vector3(0.19 * s, 0.53, 0.01) + q * (way[i + 1] + Vector3(0, 0, 0.045)), 0.007, DARK)

static func cord(k: PropKit, way: Array) -> void:
	for i in way.size() - 1:
		k.rod(way[i], way[i + 1], 0.014, DARK)
		k.ball(0.014, way[i + 1], DARK)

static func socket(k: PropKit, askew: float) -> void:
	k.box(Vector3(0.12, 0.19, 0.012), SOCKET + Vector3(0, 0, 0.006), DARK, {"rot": Vector3(0, 0, askew)})
	k.box(Vector3(0.095, 0.165, 0.025), SOCKET + Vector3(0, 0, 0.018), PLATE, {"rot": Vector3(0, 0, askew)})
	k.box(Vector3(0.05, 0.06, 0.05), SOCKET + Vector3(0, -0.03, 0.045), ORANGE, {"rot": Vector3(0, 0, askew)})
	k.cyl(0.022, 0.012, SOCKET + Vector3(0, 0.045, 0.03), DARK, {"rot": Vector3(90, 0, 0)})

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.345, 0.25, 0.05), Vector3(0.2 * s, 0.53, 0), ORANGE, {"rot": Vector3(-26, 0, 14 * s)})
		k.piece(Vector3(0.28, 0.19, 0.022), Vector3(0.2 * s, 0.545, 0.04), DARK, {"rot": Vector3(-26, 0, 14 * s)})
		k.piece(Vector3(0.12, 0.13, 0.015), Vector3(0.13 * s, 0.32, 0.12), LIGHT, {"rot": Vector3(-50, 30 * s, 0), "glow": 0.5})
		k.piece(Vector3(0.09, 0.14, 0.015), Vector3(0.3 * s, 0.3, 0.1), LIGHT, {"rot": Vector3(-40, -20 * s, 30), "glow": 0.5})
	k.piece(Vector3(0.036, 0.5, 0.036), Vector3(0, 0.02, 0), DARK, {"rot": Vector3(0, 0, 12)})
	for i in 3:
		k.piece(Vector3(0.03, 0.4, 0.03), Vector3(0.2 * (i - 1), -0.42, 0.1 * i), DARK if i != 1 else STEEL, {"rot": Vector3(0, 0, 50 * (i - 1))})
	k.piece(Vector3(0.07, 0.07, 0.07), Vector3(0.02, -0.28, 0.05), ORANGE)
