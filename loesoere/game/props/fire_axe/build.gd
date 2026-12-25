extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.METAL
const RED := Color(0.78, 0.07, 0.05)
const EDGE := Color(0.93, 0.94, 0.96)
const WOOD := Color(0.8, 0.58, 0.32)
const DARK := Color(0.1, 0.1, 0.11)
const WALL := -0.084                     ## the back of the case
const TURN := -20.0                    ## the edge stands a little out from the wall, so it shows from above
const HEAD := 0.35

## The edge to +X, the spike to -X.
static func build(k: PropKit) -> void:
	# the shaft swells and bends at the foot
	k.rod(Vector3(0, 0.43, 0), Vector3(0, -0.12, 0), 0.019, WOOD, {"rough": 0.55})
	k.rod(Vector3(0, -0.1, 0), _t(0.012, -0.3), 0.021, DARK, {"rough": 0.95})
	k.rod(_t(0.012, -0.29), _t(-0.012, -0.45), 0.021, DARK, {"top": 0.027, "rough": 0.95})
	k.cyl(0.024, 0.03, Vector3(0, -0.11, 0), RED)
	k.cyl(0.024, 0.03, Vector3(0, 0.2, 0), RED)
	# the head: an eye round the shaft, a blade that fans out, a spike behind
	_b(k, Vector3(0.075, 0.1, 0.056), 0.0, HEAD, RED, 0.0, 0.012)
	k.ball(0.138, _t(0.168, HEAD - 0.01), EDGE, {"squash": Vector3(0.33, 1.0, 0.11), "rot": Vector3(0, TURN, 4), "rough": 0.3})
	_b(k, Vector3(0.14, 0.09, 0.04), 0.09, HEAD, RED, 0.0, 0.006)
	_b(k, Vector3(0.13, 0.07, 0.038), 0.092, HEAD + 0.036, RED, 14.0, 0.006)
	_b(k, Vector3(0.13, 0.07, 0.038), 0.094, HEAD - 0.045, RED, -20.0, 0.006)
	_b(k, Vector3(0.07, 0.17, 0.037), 0.128, HEAD - 0.008, RED, 3.0, 0.006)
	k.rod(_t(-0.02, HEAD + 0.005), _t(-0.13, HEAD - 0.008), 0.036, RED, {"top": 0.02})
	k.rod(_t(-0.125, HEAD - 0.007), _t(-0.205, HEAD - 0.024), 0.0205, EDGE, {"top": 0.003, "metal": 0.3, "rough": 0.3})
	k.point(_t(0.215, HEAD), _t(1, 0))
	k.wear()
	_b(k, Vector3(0.05, 0.036, 0.03), 0.212, HEAD + 0.04, DARK, 50.0, 0.004)
	_b(k, Vector3(0.036, 0.03, 0.03), 0.206, HEAD - 0.06, DARK, 30.0, 0.004)
	_b(k, Vector3(0.1, 0.02, 0.042), 0.08, HEAD + 0.01, EDGE.darkened(0.3), 35.0, 0.004)
	k.cyl(0.023, 0.07, Vector3(0, 0.06, 0), Color(0.97, 0.88, 0.68), {"rot": Vector3(6, 0, 7)})
	k.cyl(0.0225, 0.03, Vector3(0, 0.27, 0), Color(0.4, 0.26, 0.14), {"rot": Vector3(-14, 0, 10)})
	k.mount()
	# an open red case with two hooks, and a sign over it
	k.box(Vector3(0.5, 1.06, 0.02), Vector3(0, 0, WALL + 0.01), Color(0.93, 0.92, 0.88), {"bevel": 0.004})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.035, 1.1, 0.12), Vector3(s * 0.25, 0, WALL + 0.06), RED, {"bevel": 0.008})
		k.box(Vector3(0.53, 0.035, 0.12), Vector3(0, s * 0.54, WALL + 0.06), RED, {"bevel": 0.008})
		k.box(Vector3(0.022, 0.03, 0.1), Vector3(s * 0.04, 0.27, WALL + 0.06), DARK)
		k.box(Vector3(0.022, 0.03, 0.09), Vector3(s * 0.042, -0.3, WALL + 0.06), DARK)
	k.box(Vector3(0.3, 0.16, 0.02), Vector3(0, 0.67, WALL + 0.01), RED, {"bevel": 0.004})
	k.box(Vector3(0.17, 0.022, 0.01), Vector3(0.0, 0.67, WALL + 0.022), Color.WHITE, {"rot": Vector3(0, 0, 35)})
	k.box(Vector3(0.05, 0.075, 0.01), Vector3(0.055, 0.685, WALL + 0.023), Color.WHITE, {"rot": Vector3(0, 0, 35)})
	k.solid_cyl(0.026, 0.86, Vector3(0, -0.02, 0))
	k.solid_box(Vector3(0.24, 0.2, 0.045), _t(0.1, HEAD), Vector3(0, TURN, 0))
	k.solid_box(Vector3(0.17, 0.05, 0.045), _t(-0.1, HEAD - 0.005), Vector3(0, TURN, 0))
	k.center_of_mass(Vector3(0, 0.22, 0))
	k.grip_a(Vector3(0, 0.0, 0), Vector3(0, 1, 0), Basis(Vector3.UP, deg_to_rad(TURN)) * Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.3, 0), Vector3(0, 1, 0), Basis(Vector3.UP, deg_to_rad(TURN)) * Vector3(0, 0, -1))

static func _t(x: float, y: float) -> Vector3:
	return Basis(Vector3.UP, deg_to_rad(TURN)) * Vector3(x, y, 0)

static func _b(k: PropKit, size: Vector3, x: float, y: float, color: Color, tilt: float, bevel: float) -> void:
	k.box(size, _t(x, y), color, {"rot": Vector3(0, TURN, tilt), "bevel": bevel, "rough": 0.4, "metal": 0.0 if color == RED else 0.3})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.036, 0.4, 0.036), Vector3(-0.03, -0.22, 0), WOOD, {"rot": Vector3(0, 0, -14)})
	k.piece(Vector3(0.036, 0.3, 0.036), Vector3(0.02, 0.17, 0), WOOD, {"rot": Vector3(0, 0, 9)})
	k.piece(Vector3(0.012, 0.13, 0.014), Vector3(0.08, 0.0, 0.03), Color(0.97, 0.88, 0.68), {"rot": Vector3(0, 0, 40)})
	k.piece(Vector3(0.16, 0.12, 0.045), Vector3(0.06, 0.38, 0), RED, {"rot": Vector3(0, 0, 12)})
	k.piece(Vector3(0.045, 0.21, 0.022), Vector3(0.17, 0.4, 0), EDGE, {"rot": Vector3(0, 0, 12), "metal": 0.3})
	k.piece(Vector3(0.14, 0.04, 0.04), Vector3(-0.12, 0.33, 0), RED, {"rot": Vector3(0, 0, 25)})
