extends RefCounted
const BITE := 1.25
const SHOVE := 1.4
const Torn := preload("res://props/desk_phone/build.gd")
const MAT := Defs.Mat.METAL
const STEEL := Color(0.88, 0.9, 0.94)
const GRIP := Color(0.09, 0.09, 0.1)
const BACK := Color(0.15, 0.16, 0.19)
const RED := Color(0.82, 0.1, 0.08)
const LEAN := -14.0
const LOFT := -14.0
const HEEL := Vector3(0.08, -0.515, 0)         ## where the shaft goes into the blade
const UP := Vector3(0.242, 0.97, 0)            ## along the shaft

## An iron, larger in the head than a real one: a thin shaft into the low end of a blade that grows towards the toe.
## The toe is to -X, the grooved face to +Z and tipped back, so it is seen from above; the shaft leans away from the toe.
static func build(k: PropKit) -> void:
	var r := Vector3(0, 0, LEAN)
	k.rod(HEEL, HEEL + UP * 0.85, 0.0085, STEEL, {"top": 0.0105, "rough": 0.3})
	grip(k)
	head(k)
	k.wear()
	# the tube has burst in two places: it stands out in bows round a dark slit
	for at: float in [0.3, 0.58]:
		for s: float in [1.0, -1.0]:
			var side := Vector3(UP.y, -UP.x, 0) * s
			var was := HEEL + UP * (at - 0.07)
			for e: Array in [[-0.02, 0.016], [0.025, 0.021], [0.07, 0.0]]:
				var p := HEEL + UP * (at + float(e[0])) + side * float(e[1])
				k.rod(was, p, 0.0085, STEEL, {"rough": 0.3})
				k.ball(0.0085, p, STEEL, {"rough": 0.3})
				was = p
		k.rod(HEEL + UP * (at - 0.05), HEEL + UP * (at + 0.055), 0.0125, BACK, {"rough": 0.95})
	# and the blade has gone from its upper edge
	var steel := Torn.flat(Transform3D(Basis(Vector3.RIGHT, deg_to_rad(LOFT)), _on(Vector2.ZERO, 0.017)))
	Torn.crack(k, steel, [Vector2(-0.1, 0.09), Vector2(-0.108, 0.06), Vector2(-0.092, 0.04), Vector2(-0.105, 0.01), Vector2(-0.095, -0.015)], 0.02, BACK)
	Torn.crack(k, steel, [Vector2(-0.092, 0.04), Vector2(-0.06, 0.03), Vector2(-0.045, 0.01)], 0.012, BACK)
	Torn.slab(k, Transform3D(Basis(Vector3.RIGHT, deg_to_rad(LOFT)), _on(Vector2.ZERO, 0.014)), [Vector2(-0.195, 0.02), Vector2(-0.2, 0.05), Vector2(-0.172, 0.045)], 0.005, BACK)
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

static func grip(k: PropKit) -> void:
	var r := Vector3(0, 0, LEAN)
	k.cyl(0.0125, 0.27, HEEL + UP * 0.955, GRIP, {"top": 0.0175, "rough": 0.95, "rot": r})
	k.ball(0.0185, HEEL + UP * 1.09, RED, {"squash": Vector3(1, 0.5, 1), "rough": 0.5, "rot": r})

static func head(k: PropKit) -> void:
	var r := Vector3(0, 0, LEAN)
	k.cyl(0.0135, 0.075, HEEL + UP * 0.035, STEEL, {"top": 0.012, "rough": 0.3, "rot": r})
	k.cyl(0.014, 0.022, HEEL + UP * 0.083, GRIP, {"rot": r})
	# dark behind and a little larger, so the light face has an edge round it
	_plate(k, 0.007, -0.009, 0.016, BACK)
	_plate(k, 0.0, 0.004, 0.016, STEEL)
	for i in 4:
		_blade(k, Vector3(0.075 + 0.006 * (i % 2), 0.0085, 0.006), Vector2(0.125, -0.006 + 0.021 * i), 0.0125, 0.0, BACK, {"bevel": 0.001})
	_blade(k, Vector3(0.1, 0.03, 0.01), Vector2(0.115, 0.03), -0.018, -18.0, RED, {"bevel": 0.003})

## The head off with a stump, the shaft in crooked bits, and the grip.
static func build_broken(k: PropKit) -> void:
	Torn.lump(k, Vector3(0.21, 0.13, 0.04), HEEL + Vector3(-0.1, 0.03, 0), Vector3(-0.08, 0.0, 0.07), Vector3(-58, 14, 0), func(o: PropKit) -> void:
		head(o)
		o.rod(HEEL, HEEL + UP * 0.16, 0.0095, STEEL, {"rough": 0.3})
		o.rod(HEEL + UP * 0.16, HEEL + UP * 0.19 + Vector3(0.02, 0, 0), 0.0095, STEEL, {"top": 0.003, "rough": 0.3}))
	Torn.lump(k, Vector3(0.04, 0.32, 0.04), HEEL + UP * 0.95, Vector3(0.06, 0.0, -0.09), Vector3(0, 16, 104), func(o: PropKit) -> void:
		grip(o)
		o.rod(HEEL + UP * 0.83, HEEL + UP * 0.77, 0.01, STEEL, {"rough": 0.3})
		o.rod(HEEL + UP * 0.77, HEEL + UP * 0.71 + Vector3(0.03, 0, 0), 0.01, STEEL, {"top": 0.003, "rough": 0.3}))
	for s: float in [1.0, -1.0]:
		Torn.lump(k, Vector3(0.3, 0.025, 0.06), Vector3.ZERO, Vector3(0.09 * s, -0.01, -0.01 + 0.03 * s), Vector3(0, -24 * s, 0), func(o: PropKit) -> void:
			o.rod(Vector3(-0.15, 0, 0.02), Vector3(0.03 * s, 0, -0.02), 0.0105, STEEL, {"rough": 0.3})
			o.ball(0.0105, Vector3(0.03 * s, 0, -0.02), STEEL, {"rough": 0.3})
			o.rod(Vector3(0.03 * s, 0, -0.02), Vector3(0.14, 0, 0.03), 0.0105, STEEL, {"rough": 0.3, "top": 0.004}))
	Torn.lump(k, Vector3(0.05, 0.02, 0.05), Vector3.ZERO, Vector3(0.05, -0.02, 0.1), Vector3.ZERO, func(o: PropKit) -> void:
		Torn.slab(o, Transform3D(Torn.UPWARD, Vector3.ZERO), [Vector2(-0.025, -0.015), Vector2(0.02, -0.02), Vector2(0.01, 0.025)], 0.016, STEEL, {"rough": 0.3}))
