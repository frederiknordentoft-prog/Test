extends RefCounted
const BITE := 1.4
const MAT := Defs.Mat.METAL
const STEEL := Color(0.88, 0.9, 0.94)
const GRIP := Color(0.09, 0.09, 0.1)
const BACK := Color(0.15, 0.16, 0.19)
const RED := Color(0.82, 0.1, 0.08)
const RUST := Color(0.35, 0.24, 0.16)
const LEAN := -14.0
const LOFT := -14.0
const HEEL := Vector3(0.08, -0.515, 0)         ## where the shaft goes into the blade
const UP := Vector3(0.242, 0.97, 0)            ## along the shaft

## An iron, larger in the head than a real one: a thin shaft into the low end of a blade that grows towards the toe.
## The toe is to -X, the grooved face to +Z and tipped back, so it is seen from above; the shaft leans away from the toe.
static func build(k: PropKit) -> void:
	var r := Vector3(0, 0, LEAN)
	k.rod(HEEL, HEEL + UP * 0.85, 0.0085, STEEL, {"top": 0.0105, "rough": 0.3})
	k.cyl(0.0125, 0.27, HEEL + UP * 0.955, GRIP, {"top": 0.0175, "rough": 0.95, "rot": r})
	k.ball(0.0185, HEEL + UP * 1.09, RED, {"squash": Vector3(1, 0.5, 1), "rough": 0.5, "rot": r})
	k.cyl(0.0135, 0.075, HEEL + UP * 0.035, STEEL, {"top": 0.012, "rough": 0.3, "rot": r})
	k.cyl(0.014, 0.022, HEEL + UP * 0.083, GRIP, {"rot": r})
	# dark behind and a little larger, so the light face has an edge round it
	_plate(k, 0.007, -0.009, 0.016, BACK)
	_plate(k, 0.0, 0.004, 0.016, STEEL)
	for i in 4:
		_blade(k, Vector3(0.075 + 0.006 * (i % 2), 0.0085, 0.006), Vector2(0.125, -0.006 + 0.021 * i), 0.0125, 0.0, BACK, {"bevel": 0.001})
	_blade(k, Vector3(0.1, 0.03, 0.01), Vector2(0.115, 0.03), -0.018, -18.0, RED, {"bevel": 0.003})
	k.wear()
	k.cyl(0.0125, 0.05, HEEL + UP * 0.58, RUST, {"rough": 0.9, "rot": Vector3(9, 0, LEAN + 10)})
	k.cyl(0.0125, 0.08, HEEL + UP * 0.3, RUST, {"rough": 0.9, "rot": Vector3(-8, 0, LEAN - 9)})
	_blade(k, Vector3(0.06, 0.03, 0.036), Vector2(0.175, 0.085), 0.0, 45.0, RUST, {"bevel": 0.003})
	_blade(k, Vector3(0.04, 0.026, 0.036), Vector2(0.07, 0.064), 0.0, -60.0, RUST, {"bevel": 0.003})
	k.solid_cyl(0.018, 1.02, HEEL + UP * 0.58, r)
	k.solid_box(Vector3(0.19, 0.12, 0.035), _on(Vector2(0.1, 0.032), 0.0), Vector3(LOFT, 0, 0))
	k.center_of_mass(HEEL + UP * 0.28)
	# the toe goes first when he swings, and the face is up, where it is seen
	k.grip_a(HEEL + UP * 0.76, -UP, Vector3(0, 0, -1))
	k.grip_b(HEEL + UP * 1.0, -UP, Vector3(0, 0, -1))

## A place on the blade: `at` is (towards the toe, up the face) from the heel, `out` in front of the middle of the steel.
static func _on(at: Vector2, out: float) -> Vector3:
	return HEEL + Vector3(-at.x, 0, 0) + Vector3(0, at.y, out).rotated(Vector3.RIGHT, deg_to_rad(LOFT))

static func _blade(k: PropKit, size: Vector3, at: Vector2, out: float, turn: float, color: Color, o: Dictionary) -> void:
	k.box(size, _on(at, out), color, o.merged({"rot": Vector3(LOFT, 0, turn)}))

## The outline of the blade: a flat sole, low at the heel, high and round at the toe. The round parts have another roughness
## than the flat ones: PropKit loses the boxes of a surface that also has something round in it.
static func _plate(k: PropKit, grow: float, out: float, thick: float, color: Color) -> void:
	var o := {"rough": 0.35, "bevel": 0.003}
	var g := Vector3(grow, grow, 0) * 2.0
	_blade(k, Vector3(0.165, 0.05, thick) + g, Vector2(0.083, -0.005), out, 0.0, color, o)
	_blade(k, Vector3(0.158, 0.06, thick) + g, Vector2(0.083, 0.035), out, -31.0, color, o)
	_blade(k, Vector3(0.1, 0.08, thick) + g, Vector2(0.12, 0.03), out, 0.0, color, o)
	_blade(k, Vector3(0.065, 0.074, thick) + g, Vector2(0.157, 0.035), out, -12.0, color, o)
	for c: Array in [[0.15, 0.07, 0.035], [0.165, 0.0, 0.03]]:
		k.cyl(c[2] + grow, thick, _on(Vector2(c[0], c[1]), out), color, {"rot": Vector3(90 + LOFT, 0, 0), "rough": 0.3})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.022, 0.3, 0.022), HEEL + UP * 0.38, STEEL, {"rot": Vector3(0, 0, LEAN + 16), "rough": 0.3})
	k.piece(Vector3(0.022, 0.28, 0.022), HEEL + UP * 0.68, STEEL, {"rot": Vector3(0, 0, LEAN - 18), "rough": 0.3})
	k.piece(Vector3(0.034, 0.27, 0.034), HEEL + UP * 0.98, GRIP, {"rot": Vector3(0, 0, LEAN + 6), "rough": 0.95})
	k.piece(Vector3(0.11, 0.12, 0.026), HEEL + Vector3(-0.12, 0.2, 0), STEEL, {"rot": Vector3(LOFT, 0, 12), "rough": 0.3})
	k.piece(Vector3(0.08, 0.07, 0.026), HEEL + Vector3(-0.02, 0.18, 0.02), STEEL, {"rot": Vector3(LOFT, 0, -20), "rough": 0.3})
	k.piece(Vector3(0.09, 0.025, 0.02), HEEL + Vector3(-0.1, 0.32, 0.02), RED, {"rot": Vector3(0, 0, 24)})
