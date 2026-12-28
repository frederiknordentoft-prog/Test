extends RefCounted
const BITE := 1.5
const MAT := Defs.Mat.GLASS
const DATA := {"navn": "Spejlskår", "kg": 0.8, "greb": "ONE_HAND", "faeste": "NONE", "slag": 2, "kast_ms": 14.0, "traek": "FAST+DISARM", "pris_kr": 10}
const Mirror := preload("res://props/mirror/build.gd")

## A bit of the frame to hold on to, and what is left of the glass in it: a long point.
static func build(k: PropKit) -> void:
	k.rod(Vector3(0, -0.24, 0), Vector3(0, -0.06, 0), 0.023, Mirror.GOLD, {"metal": 0.2, "rough": 0.4})
	k.ball(0.028, Vector3(0, -0.24, 0), Mirror.GOLD.lightened(0.3), {"metal": 0.2})
	k.ball(0.028, Vector3(0, -0.06, 0), Mirror.GOLD.lightened(0.3), {"metal": 0.2})
	spike(k, [Vector2(-0.05, -0.06), Vector2(0.055, -0.05), Vector2(0.06, 0.06), Vector2(0.015, 0.29), Vector2(-0.035, 0.12)], 0.016, Mirror.GLASS)
	spike(k, [Vector2(-0.02, -0.03), Vector2(0.01, -0.03), Vector2(0.022, 0.2), Vector2(0.01, 0.22)], 0.02, Mirror.SHINE)
	k.wear()
	k.box(Vector3(0.09, 0.012, 0.024), Vector3(0.005, 0.05, 0), Mirror.SHADE, {"rot": Vector3(0, 0, 32)})
	k.box(Vector3(0.06, 0.012, 0.024), Vector3(0.02, 0.1, 0), Mirror.SHADE, {"rot": Vector3(0, 0, -40)})
	k.solid_cyl(0.028, 0.2, Vector3(0, -0.16, 0))
	k.solid_box(Vector3(0.1, 0.32, 0.03), Vector3(0.005, 0.11, 0))
	k.grip_a(Vector3(0, -0.15, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

## A flat plate with these corners.
static func spike(k: PropKit, at: Array[Vector2], thick: float, color: Color) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var z := Vector3.BACK * thick * 0.5
	for i in at.size():
		var a := Vector3(at[i].x, at[i].y, 0)
		var b := Vector3(at[(i + 1) % at.size()].x, at[(i + 1) % at.size()].y, 0)
		PropKit._quad(st, [a - z, b - z, b + z, a + z], (b - a).cross(Vector3.BACK).normalized())
		for s: float in [1.0, -1.0]:
			PropKit._tri(st, Vector3(at[0].x, at[0].y, 0) + z * s, a + z * s, b + z * s, Vector3.BACK * s)
	k._put(st.commit(), Transform3D.IDENTITY, color, {"rough": 0.15})

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.05, 0.05 + 0.02 * (i % 3), 0.008), Vector3(0.03 * (i % 3 - 1), 0.05 * i - 0.05, 0.01 * (i % 2)), [Mirror.GLASS, Mirror.SHINE][i % 2], {"rot": Vector3(0, 0, 37 * i), "rough": 0.15})
	k.piece(Vector3(0.045, 0.18, 0.045), Vector3(0, -0.17, 0), Mirror.GOLD, {"metal": 0.2})
