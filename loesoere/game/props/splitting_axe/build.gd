extends RefCounted
const BITE := 2.2
const TEARS := 1.3
const MAT := Defs.Mat.METAL
const ORANGE := Color(0.98, 0.42, 0.02)
const BLACK := Color(0.1, 0.1, 0.12)
const IRON := Color(0.25, 0.27, 0.31)
const EDGE := Color(0.93, 0.94, 0.96)
const STEEL := Color(0.58, 0.61, 0.67)
const RUST := Color(0.45, 0.24, 0.12)
const TURN := -20.0                    ## the edge stands a little out from him, so the wedge is seen from above
const HEAD := 0.36
const WALL := -0.11                     ## the face of the wall it hangs on

## Five kilos of wedge on an orange shaft: edge to +X, as thick as a fist behind.
static func build(k: PropKit) -> void:
	k.rod(Vector3(0, 0.44, 0), Vector3(0, -0.14, 0), 0.023, ORANGE, {"rough": 0.45})
	k.rod(Vector3(0, -0.12, 0), _t(0.014, -0.42), 0.025, BLACK, {"rough": 0.95})
	k.ball(0.036, _t(0.018, -0.43), BLACK, {"rough": 0.95})
	for y: float in [-0.12, 0.1]:
		k.cyl(0.028, 0.03, Vector3(0, y, 0), BLACK)
	# the poll, and in front of it the wedge, thinner step by step
	_b(k, Vector3(0.075, 0.11, 0.115), -0.04, IRON, 0.014)
	_b(k, Vector3(0.018, 0.094, 0.1), -0.083, EDGE.darkened(0.3), 0.006)
	_b(k, Vector3(0.07, 0.125, 0.1), 0.025, IRON, 0.008)
	_b(k, Vector3(0.06, 0.155, 0.08), 0.08, IRON, 0.006)
	_b(k, Vector3(0.06, 0.2, 0.058), 0.13, IRON.lightened(0.1), 0.006)
	_b(k, Vector3(0.05, 0.25, 0.036), 0.175, STEEL, 0.005)
	k.ball(0.165, _t(0.2, HEAD), EDGE, {"squash": Vector3(0.36, 0.95, 0.1), "rot": Vector3(0, TURN, 0), "rough": 0.3})
	k.box(Vector3(0.06, 0.03, 0.104), _t(0.035, HEAD + 0.02), ORANGE, {"rot": Vector3(0, TURN, 0), "bevel": 0.003})
	k.point(_t(0.255, HEAD), _t(1, 0))
	k.wear()
	# the shaft has split under the head, and the edge has bites out of it
	for q: Array in [[Vector3(0.012, 0.02, 0.01), Vector3(0.055, 0.17, 0.03)], [Vector3(-0.012, 0.04, 0.012), Vector3(-0.05, 0.18, 0.02)], [Vector3(0.0, 0.0, 0.016), Vector3(0.015, 0.16, 0.05)]]:
		k.rod(q[0], q[1], 0.013, ORANGE.lightened(0.45), {"top": 0.002})
	for y: float in [-0.06, 0.03, 0.09]:
		k.box(Vector3(0.05, 0.028, 0.05), _t(0.245, HEAD + y), RUST, {"rot": Vector3(0, TURN, 45), "rough": 0.95})
	k.solid_cyl(0.028, 0.86, Vector3(0, 0.0, 0))
	k.solid_box(Vector3(0.33, 0.21, 0.08), _t(0.085, HEAD), Vector3(0, TURN, 0))
	k.center_of_mass(Vector3(0, 0.27, 0))
	k.grip_a(Vector3(0, 0.0, 0), Vector3(0, 1, 0), Basis(Vector3.UP, deg_to_rad(TURN)) * Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.32, 0), Vector3(0, 1, 0), Basis(Vector3.UP, deg_to_rad(TURN)) * Vector3(0, 0, -1))
	k.mount()
	k.box(Vector3(0.12, 0.66, 0.02), Vector3(0, 0, WALL + 0.01), BLACK.lightened(0.15), {"bevel": 0.008})
	for y: float in [0.24, -0.26]:
		for s: float in [1.0, -1.0]:
			k.rod(Vector3(0.045 * s, y, WALL + 0.02), Vector3(0.045 * s, y, 0.05), 0.011, STEEL)
	k.torn()
	k.hole(0.1, Vector3(0.02, 0.2, WALL + 0.002), 5)
	k.hole(0.11, Vector3(-0.01, -0.2, WALL + 0.002), 9)
	k.box(Vector3(0.12, 0.66, 0.02), Vector3(-0.07, 0.0, WALL + 0.02), BLACK.lightened(0.15), {"rot": Vector3(0, 0, 24), "bevel": 0.008})

static func _t(x: float, y: float) -> Vector3:
	return Basis(Vector3.UP, deg_to_rad(TURN)) * Vector3(x, y, 0)

static func _b(k: PropKit, size: Vector3, x: float, color: Color, bevel: float) -> void:
	k.box(size, _t(x, HEAD), color, {"rot": Vector3(0, TURN, 0), "bevel": bevel, "rough": 0.45, "metal": 0.15})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.044, 0.38, 0.044), Vector3(-0.03, -0.24, 0), BLACK, {"rot": Vector3(0, 0, -12)})
	k.piece(Vector3(0.042, 0.3, 0.042), Vector3(0.02, 0.12, 0), ORANGE, {"rot": Vector3(0, 0, 9)})
	k.piece(Vector3(0.012, 0.15, 0.014), Vector3(0.08, 0.0, 0.03), ORANGE.lightened(0.45), {"rot": Vector3(0, 0, 40)})
	k.piece(Vector3(0.14, 0.15, 0.1), Vector3(-0.02, 0.38, 0), IRON, {"rot": Vector3(0, 0, 10)})
	k.piece(Vector3(0.12, 0.19, 0.06), Vector3(0.12, 0.4, 0.01), IRON.lightened(0.12), {"rot": Vector3(0, 0, -14)})
	k.piece(Vector3(0.04, 0.24, 0.02), Vector3(0.22, 0.4, 0), EDGE, {"rot": Vector3(0, 0, 16)})
