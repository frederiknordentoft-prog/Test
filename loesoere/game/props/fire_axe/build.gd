extends RefCounted
const BITE := 1.65
const TEARS := 1.4
const MAT := Defs.Mat.METAL
const RED := Color(0.78, 0.07, 0.05)
const EDGE := Color(0.93, 0.94, 0.96)
const WOOD := Color(0.8, 0.58, 0.32)
const PALE := Color(0.97, 0.88, 0.68)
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
	_b(k, Vector3(0.14, 0.09, 0.04), 0.09, HEAD, RED, 0.0, 0.006)
	_b(k, Vector3(0.13, 0.07, 0.038), 0.092, HEAD + 0.036, RED, 14.0, 0.006)
	_b(k, Vector3(0.13, 0.07, 0.038), 0.094, HEAD - 0.045, RED, -20.0, 0.006)
	_b(k, Vector3(0.07, 0.17, 0.037), 0.128, HEAD - 0.008, RED, 3.0, 0.006)
	k.rod(_t(-0.125, HEAD - 0.007), _t(-0.205, HEAD - 0.024), 0.0205, EDGE, {"top": 0.003, "metal": 0.3, "rough": 0.3})
	k.point(_t(0.215, HEAD), _t(1, 0))
	k.stack(1)
	k.rod(_t(-0.02, HEAD + 0.005), _t(-0.13, HEAD - 0.008), 0.036, RED, {"top": 0.02})
	k.stack(2)
	k.ball(0.138, _t(0.168, HEAD - 0.01), EDGE, {"squash": Vector3(0.33, 1.0, 0.11), "rot": Vector3(0, TURN, 4), "rough": 0.3})
	# the edge is gone in two places, and the shaft splits under the head
	k.wear()
	_chipped(k)
	for q: Array in [[Vector3(0.012, 0.07, 0), Vector3(0.06, 0.18, 0.01)], [Vector3(0.006, 0.08, 0.012), Vector3(0.03, 0.2, 0.045)], [Vector3(-0.012, 0.09, 0.006), Vector3(-0.055, 0.17, 0.012)]]:
		k.rod(q[0], q[1], 0.014, PALE, {"top": 0.002})
	k.rod(Vector3(0.004, 0.05, 0.016), Vector3(-0.004, 0.18, 0.016), 0.006, Color(0.3, 0.18, 0.09))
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

## The edge with two bites out of it and a corner off: thinner from the steel out, and closed along the edge.
static func _chipped(k: PropKit) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var line: Array[Vector2] = []         # how high, and how much is gone there
	for q: Array in [[-0.138, 0], [-0.12, 0], [-0.09, 0], [-0.07, 0], [-0.052, 0.03], [-0.036, 0], [-0.01, 0], [0.018, 0], [0.034, 0.02], [0.044, 0.036], [0.062, 0], [0.085, 0], [0.095, 0.012], [0.105, 0.03]]:
		line.append(Vector2(q[0], q[1]))
	for i in line.size() - 1:
		var p: Array[Vector3] = []
		for q: Vector2 in [line[i], line[i + 1]]:
			var half := 0.0455 * sqrt(maxf(1.0 - pow(q.x / 0.138, 2.0), 0.0))
			p.append(Vector3(0.168 - half, q.x - 0.01, 0))
			p.append(Vector3(0.168 + half - q.y, q.x - 0.01, 0))
		var in_ := Vector3(0, 0, 0.0165)
		var out := Vector3(0, 0, 0.007)
		for quad: Array in [[p[0] + in_, p[2] + in_, p[3] + out, p[1] + out], [p[1] - out, p[3] - out, p[2] - in_, p[0] - in_], [p[1] + out, p[3] + out, p[3] - out, p[1] - out]]:
			st.set_smooth_group(-1)
			for j: int in [0, 1, 2, 0, 2, 3]:
				st.add_vertex(quad[j])
	st.generate_normals()
	k._put(st.commit(), Transform3D(Basis(Vector3.UP, deg_to_rad(TURN)), Vector3(0, HEAD, 0)), EDGE, {"rough": 0.3})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.036, 0.4, 0.036), Vector3(-0.03, -0.22, 0), WOOD, {"rot": Vector3(0, 0, -14)})
	k.piece(Vector3(0.036, 0.3, 0.036), Vector3(0.02, 0.17, 0), WOOD, {"rot": Vector3(0, 0, 9)})
	k.piece(Vector3(0.012, 0.13, 0.014), Vector3(0.08, 0.0, 0.03), PALE, {"rot": Vector3(0, 0, 40)})
	k.piece(Vector3(0.16, 0.12, 0.045), Vector3(0.06, 0.38, 0), RED, {"rot": Vector3(0, 0, 12)})
	k.piece(Vector3(0.045, 0.21, 0.022), Vector3(0.17, 0.4, 0), EDGE, {"rot": Vector3(0, 0, 12), "metal": 0.3})
	k.piece(Vector3(0.14, 0.04, 0.04), Vector3(-0.12, 0.33, 0), RED, {"rot": Vector3(0, 0, 25)})
