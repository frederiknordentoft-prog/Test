extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.METAL
const IRON := Color(0.11, 0.11, 0.125)
const STEEL := Color(0.86, 0.88, 0.9)
const RED := Color(0.9, 0.13, 0.1)
const PAINT := Color(0.98, 0.98, 0.96)
const RUST := Color(0.6, 0.33, 0.18)
const R := 0.225
const THICK := 0.04

## Lies flat: a hole for the bar, one on each side to put the fingers through, and what it weighs in big letters.
static func build(k: PropKit) -> void:
	sector(k, 0.03, 0.1, 0.0, TAU, THICK, IRON)
	for a: float in [-55.0, 125.0]:
		sector(k, 0.1, 0.15, deg_to_rad(a), deg_to_rad(a + 110.0), THICK, IRON)
	sector(k, 0.15, 0.2, 0.0, TAU, THICK, IRON)
	k.ring(R, 0.05, Vector3.ZERO, IRON.lightened(0.06), {"rough": 0.6})
	sector(k, 0.187, 0.199, 0.0, TAU, THICK + 0.008, RED)
	k.ring(0.052, 0.022, Vector3(0, 0.014, 0), STEEL, {"metal": 0.3, "rough": 0.3})
	k.ring(0.052, 0.022, Vector3(0, -0.014, 0), STEEL, {"metal": 0.3, "rough": 0.3})
	for up: float in [1.0, -1.0]:
		var y := up * (THICK * 0.5 + 0.002)
		# strokes: from, to, in the plane of the plate seen from +Z
		for l: Array in [[-0.045, -0.178, -0.045, -0.092], [-0.045, -0.178, -0.066, -0.16], [0.005, -0.172, 0.005, -0.098], [0.055, -0.172, 0.055, -0.098], [0.005, -0.172, 0.055, -0.172], [0.005, -0.098, 0.055, -0.098],
				[-0.058, 0.1, -0.058, 0.165], [-0.052, 0.133, -0.018, 0.1], [-0.052, 0.133, -0.018, 0.165], [0.015, 0.1, 0.015, 0.165], [0.015, 0.1, 0.055, 0.1], [0.015, 0.165, 0.055, 0.165], [0.055, 0.165, 0.055, 0.136], [0.055, 0.136, 0.038, 0.136]]:
			var a := Vector3(float(l[0]) * up, y, l[1])
			var b := Vector3(float(l[2]) * up, y, l[3])
			k.box(Vector3(0.016, 0.006, a.distance_to(b) + 0.016), (a + b) * 0.5, PAINT, {"rot": Vector3(0, rad_to_deg(atan2(b.x - a.x, b.z - a.z)), 0), "bevel": 0.001})
	k.wear()
	for i in 4:
		var a := 0.6 + i * 1.7
		k.box(Vector3(0.05 + 0.015 * (i % 2), 0.04, 0.04), Vector3(sin(a) * (R - 0.012), 0.008, cos(a) * (R - 0.012)), RUST, {"rot": Vector3(20, rad_to_deg(a) + 20, 12)})
	k.rod(Vector3(0.07, 0.023, 0.1), Vector3(0.12, 0.023, 0.17), 0.007, STEEL)
	k.rod(Vector3(-0.09, 0.023, -0.1), Vector3(-0.15, 0.023, -0.13), 0.007, STEEL)
	k.solid_cyl(R, 0.05)
	k.grip_a(Vector3(-R + 0.015, 0, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(R - 0.015, 0, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))

## A piece of a flat ring, round the Y axis from angle a to b, +Z first.
static func sector(k: PropKit, r0: float, r1: float, a: float, b: float, thick: float, color: Color) -> void:
	var n := ceili((b - a) / TAU * 40.0)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var up := Vector3.UP * thick * 0.5
	for i in n:
		var p := Vector3.BACK.rotated(Vector3.UP, lerpf(a, b, i / float(n)))
		var q := Vector3.BACK.rotated(Vector3.UP, lerpf(a, b, (i + 1.0) / n))
		for s: float in [1.0, -1.0]:
			PropKit._quad(st, [p * r0 + up * s, q * r0 + up * s, q * r1 + up * s, p * r1 + up * s], Vector3.UP * s)
		PropKit._quad(st, [p * r1 - up, q * r1 - up, q * r1 + up, p * r1 + up], (p + q).normalized())
		PropKit._quad(st, [p * r0 - up, q * r0 - up, q * r0 + up, p * r0 + up], -(p + q).normalized())
	for e: Array in [[a, -1.0], [b, 1.0]]:
		if b - a < TAU - 0.01:
			var p := Vector3.BACK.rotated(Vector3.UP, e[0])
			PropKit._quad(st, [p * r0 - up, p * r1 - up, p * r1 + up, p * r0 + up], Vector3.UP.cross(p) * float(e[1]))
	st.index()
	k._put(st.commit(), Transform3D.IDENTITY, color, {"rough": 0.65})

static func build_broken(k: PropKit) -> void:
	for i in 9:
		var a := TAU * i / 9.0
		k.piece(Vector3(0.13, THICK, 0.1), Vector3(sin(a) * 0.16, 0.012 * (i % 3), cos(a) * 0.16), RED if i % 4 == 1 else IRON, {"rot": Vector3(0, rad_to_deg(a) + 8 * (i % 3), 0)})
	k.piece(Vector3(0.08, THICK + 0.01, 0.08), Vector3(0.01, 0.03, 0), STEEL, {"metal": 0.3})
