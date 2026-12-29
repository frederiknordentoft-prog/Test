extends RefCounted
const BITE := 2.4
const SHOVE := 0.6
const TEARS := 3.0
const TOUGH := 900.0
const MAT := Defs.Mat.METAL
const ATTACKS := ["blade_light", "blade_heavy"]
const STEEL := Color(0.62, 0.68, 0.76)
const EDGE := Color(0.93, 0.95, 0.97)
const GOLD := Color(0.95, 0.72, 0.14)
const RED := Color(0.82, 0.07, 0.1)
const BLACK := Color(0.08, 0.08, 0.1)
const FOOT := -0.16                    ## of the blade
const LONG := 0.98
const STEPS := 9

## A metre of steel with a slow bend in it, edge to +X, and a long red handle with black diamonds, for both hands.
static func build(k: PropKit) -> void:
	k.rod(Vector3(-0.012, -0.58, 0), Vector3(0, FOOT, 0), 0.021, RED, {"rough": 0.9})
	for i in 6:
		k.box(Vector3(0.034, 0.034, 0.048), Vector3(-0.01, -0.54 + 0.066 * i, 0), BLACK, {"rot": Vector3(0, 0, 45), "bevel": 0.003})
	k.cyl(0.027, 0.03, Vector3(-0.012, -0.585, 0), GOLD, {"metal": 0.3, "rough": 0.35})
	k.cyl(0.062, 0.018, Vector3(0, FOOT, 0), GOLD, {"metal": 0.3, "rough": 0.35})
	k.cyl(0.026, 0.05, Vector3(0, FOOT + 0.03, 0), GOLD, {"metal": 0.3, "rough": 0.35})
	for i in STEPS:
		var a := _on(i / float(STEPS))
		var b := _on((i + 1.0) / STEPS)
		var deg := rad_to_deg(atan2(a.x - b.x, b.y - a.y))
		var tip := 1.0 if i < STEPS - 1 else 0.6
		k.box(Vector3(0.03 * tip, a.distance_to(b) + 0.006, 0.016), (a + b) * 0.5 - Vector3(0.012, 0, 0), STEEL, {"rot": Vector3(0, 0, deg), "bevel": 0.002, "metal": 0.3, "rough": 0.3})
		k.box(Vector3(0.026 * tip, a.distance_to(b) + 0.004, 0.009), (a + b) * 0.5 + Vector3(0.014 * tip, 0, 0), EDGE, {"rot": Vector3(0, 0, deg), "bevel": 0.002, "rough": 0.25})
	var end := _on(1.0)
	k.rod(end - Vector3(0.0, 0.01, 0), end + Vector3(-0.022, 0.05, 0), 0.014, EDGE, {"top": 0.002, "rough": 0.25})
	k.wear()
	for t: float in [0.25, 0.46, 0.7, 0.86]:           # bites out of the edge
		k.box(Vector3(0.034, 0.034, 0.024), _on(t) + Vector3(0.026, 0, 0), BLACK, {"rot": Vector3(0, 0, 45), "bevel": 0.001})
	k.box(Vector3(0.05, 0.02, 0.05), Vector3(0, -0.36, 0), Color(0.86, 0.8, 0.66), {"rot": Vector3(0, 0, 18)})
	k.solid_cyl(0.026, 0.44, Vector3(0, -0.38, 0))
	k.solid_box(Vector3(0.06, LONG * 0.52, 0.03), _on(0.25))
	k.solid_box(Vector3(0.06, LONG * 0.52, 0.03), _on(0.76), Vector3(0, 0, 7))
	k.center_of_mass(Vector3(0, 0.02, 0))
	k.grip_a(Vector3(0, -0.24, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.5, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

## So far up the blade, 0..1: it bends back.
static func _on(t: float) -> Vector3:
	return Vector3(-0.13 * t * t, FOOT + 0.02 + LONG * t, 0)

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.042, 0.4, 0.042), Vector3(0, -0.38, 0), RED, {"rot": Vector3(0, 0, 6)})
	k.piece(Vector3(0.12, 0.02, 0.12), Vector3(0.05, FOOT, 0.02), GOLD, {"metal": 0.3, "rough": 0.35})
	k.piece(Vector3(0.05, 0.3, 0.014), Vector3(0, 0.02, 0), EDGE, {"rot": Vector3(0, 0, -8), "rough": 0.25})
	k.piece(Vector3(0.05, 0.26, 0.014), Vector3(-0.04, 0.34, 0.02), STEEL, {"rot": Vector3(0, 0, 14), "metal": 0.3})
	k.piece(Vector3(0.045, 0.24, 0.014), Vector3(-0.1, 0.62, -0.02), EDGE, {"rot": Vector3(0, 0, 4), "rough": 0.25})
