extends RefCounted
const MAT := Defs.Mat.CERAMIC
const BREAKS: Array[StringName] = [&"plate_stack_plate"]
const ROUND := true
const WHITE := Color(0.82, 0.82, 0.8)
const BLUE := Color(0.08, 0.22, 0.75)
const N := 6
const STEP := 0.028
const SIDES := 56

## Six dinner plates with a blue rim, not quite straight on top of each other.
static func build(k: PropKit) -> void:
	for i in N:
		k.stack(i + 1)
		plate(k, Vector3(sin(i * 2.3) * 0.011, -0.07 + STEP * i, cos(i * 1.7) * 0.011), Vector3.ZERO, 0.135)
	k.wear()
	k.box(Vector3(0.13, 0.006, 0.012), Vector3(0.02, -0.068, 0.025), Color(0.15, 0.15, 0.18), {"rot": Vector3(0, 35, 0), "bevel": 0.001})
	k.box(Vector3(0.08, 0.006, 0.012), Vector3(0.015, -0.068, -0.02), Color(0.15, 0.15, 0.18), {"rot": Vector3(0, -40, 0), "bevel": 0.001})
	k.box(Vector3(0.06, 0.02, 0.034), Vector3(0.093, -0.062, 0.09), Color(0.42, 0.36, 0.3), {"rot": Vector3(0, 42, 0)})
	k.solid_cyl(0.135, 0.175, Vector3(0, 0.0, 0))
	k.grip_a(Vector3(-0.125, -0.02, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

## One plate, `r` across half of it, lying with its face up before it is turned by `rot`: a white lip, the stripe a
## little inside it, and a well that is really hollow. Turned, so it is as round as a plate.
static func plate(k: PropKit, at: Vector3, rot: Vector3, r: float, rim := BLUE) -> void:
	var xf := Transform3D(Basis.from_euler(rot * PI / 180.0), at)
	turned(k, xf, r, [[0.0, -0.013], [0.62, -0.013], [0.68, -0.008], [0.98, 0.002], [1.0, 0.004], [1.0, 0.012]], WHITE.darkened(0.55), 0.755)
	turned(k, xf, r, [[1.0, 0.012], [0.99, 0.016], [0.97, 0.017], [0.93, 0.016]], WHITE, 0.305)
	turned(k, xf, r, [[0.93, 0.016], [0.84, 0.0145]], rim, 0.305)
	turned(k, xf, r, [[0.84, 0.0145], [0.74, 0.0125]], WHITE, 0.305)
	turned(k, xf, r, [[0.74, 0.0125], [0.66, 0.0]], WHITE.darkened(0.3), 0.305)
	turned(k, xf, r, [[0.66, 0.0], [0.0, 0.0]], WHITE.darkened(0.06), 0.305)

## What a line of [part of r, height] sweeps when it is turned round Y; from the middle below, out and in again on top.
static func turned(k: PropKit, xf: Transform3D, r: float, line: Array, color: Color, rough: float) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in line.size() - 1:
		var a := Vector3(line[j][0] * r, line[j][1], 0)
		var b := Vector3(line[j + 1][0] * r, line[j + 1][1], 0)
		var n := Vector3(b.y - a.y, a.x - b.x, 0).normalized()
		for i in SIDES:
			var p := Basis(Vector3.UP, TAU * i / SIDES)
			var q := Basis(Vector3.UP, TAU * (i + 1) / SIDES)
			for v: Array in [[p, a], [q, b], [q, a], [p, a], [p, b], [q, b]]:
				st.set_normal((v[0] as Basis) * n)
				st.add_vertex((v[0] as Basis) * (v[1] as Vector3))
	k._put(st.commit(), xf, color, {"rough": rough})

static func build_broken(k: PropKit) -> void:
	for i in 9:
		var a := TAU * i / 9.0
		k.piece(Vector3(0.09, 0.012, 0.06 + 0.02 * (i % 3)), Vector3(sin(a) * 0.12, -0.04 + 0.02 * (i % 4), cos(a) * 0.12), WHITE, {"rot": Vector3(12, rad_to_deg(a), 9 * (i % 3)), "rough": 0.3})
		if i % 2 == 0:
			k.piece(Vector3(0.075, 0.014, 0.018), Vector3(sin(a) * 0.17, -0.04 + 0.02 * (i % 4), cos(a) * 0.17), BLUE, {"rot": Vector3(12, rad_to_deg(a), 0), "rough": 0.3})
