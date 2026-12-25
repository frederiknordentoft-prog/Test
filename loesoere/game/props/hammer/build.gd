extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.METAL
const WOOD := Color(0.78, 0.44, 0.16)
const GRIP := Color(0.75, 0.1, 0.07)
const IRON := Color(0.15, 0.16, 0.18)
const BRIGHT := Color(0.86, 0.88, 0.92)
const IRON_O := {"metal": 0.3, "rough": 0.4}
const BRIGHT_O := {"metal": 0.2, "rough": 0.3}
const IRON_B := {"metal": 0.3, "rough": 0.41}   ## boxes: a surface of their own, for in one with rods they are lost (PropKit)
const BRIGHT_B := {"metal": 0.2, "rough": 0.31}
const YAW := -65.0                              ## the head points this way round, and so do the knuckles: seen from the side both standing and lying
const Y := 0.14                                 ## the middle of the head

## A claw hammer: a dark cheek between a bright bell with a flat face and a bright claw, one wedge with a V cut in it.
static func build(k: PropKit) -> void:
	k.cyl(0.017, 0.15, Vector3(0, -0.105, 0), GRIP, {"top": 0.015})
	k.ball(0.02, Vector3(0, -0.175, 0), GRIP, {"squash": Vector3(1, 0.6, 1)})
	k.cyl(0.014, 0.17, Vector3(0, 0.05, 0), WOOD, {"top": 0.0125})
	k.box(Vector3(0.028, 0.02, 0.026), Vector3(0, 0.168, 0), WOOD.lightened(0.25), {"rot": Vector3(0, YAW, 0)})
	k.box(Vector3(0.05, 0.05, 0.042), Vector3(0, Y, 0), IRON, {"bevel": 0.007, "rot": Vector3(0, YAW, 0)}.merged(IRON_B))
	k.rod(t(0.02), t(0.05), 0.016, IRON, IRON_O)
	k.rod(t(0.048), t(0.06), 0.017, BRIGHT, {"top": 0.026}.merged(BRIGHT_O))
	k.rod(t(0.06), t(0.09), 0.026, BRIGHT, BRIGHT_O)
	k._put(claw(), Transform3D(Basis(Vector3.UP, deg_to_rad(YAW)), Vector3(0, Y, 0)), BRIGHT, BRIGHT_B)
	k.wear()
	k.box(Vector3(0.036, 0.03, 0.036), Vector3(0, 0.07, 0), Color(0.12, 0.12, 0.13), {"rot": Vector3(0, 0, 14)})
	k.box(Vector3(0.034, 0.03, 0.035), Vector3(0, 0.045, 0), Color(0.12, 0.12, 0.13), {"rot": Vector3(0, 0, -12)})
	k.box(Vector3(0.03, 0.02, 0.054), t(0.075), Color(0.55, 0.27, 0.12), {"rot": Vector3(0, YAW, 25)})
	k.solid_cyl(0.018, 0.33, Vector3(0, -0.02, 0))
	k.solid_box(Vector3(0.12, 0.048, 0.045), t(0.03), Vector3(0, YAW, 0))
	k.solid_box(Vector3(0.085, 0.032, 0.05), t(-0.062, -0.006), Vector3(0, YAW, 20))
	k.center_of_mass(Vector3(0, 0.09, 0))
	k.grip_a(Vector3(0, -0.11, 0), Vector3(0, 1, 0), Vector3(0, 0, -1).rotated(Vector3.UP, deg_to_rad(YAW)))

## A place on the head: that far out towards the face (minus: the claw), that far up.
static func t(out: float, up := 0.0) -> Vector3:
	return Vector3(out, Y + up, 0).rotated(Vector3.UP, deg_to_rad(YAW))

## Thick at the cheek, thin at the tips, bent gently down, and split in two from the middle out.
static func claw() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for s: float in [1.0, -1.0]:
		var last: Array[Vector3] = []
		for i in 9:
			var u := i / 8.0
			var top := Vector3(-0.018 - 0.092 * u, 0.02 - 0.052 * u * u, 0)
			var low := top + Vector3(0.012 * u, -1, 0) * lerpf(0.036, 0.007, sqrt(u))
			var inner := Vector3(0, 0, maxf(u - 0.35, 0.0) * 0.022 * s)
			var outer := Vector3(0, 0, lerpf(0.018, 0.03, u) * s)
			var now: Array[Vector3] = [top + inner, top + outer, low + outer, low + inner]
			if i > 0:
				for j in 4:
					var q := [last[j], last[(j + 1) % 4], now[(j + 1) % 4], now[j]]
					var n := (last[(j + 1) % 4] - last[j]).cross(now[j] - last[j]).normalized() * -s
					PropKit._quad(st, q, n)
			if i == 8:
				PropKit._quad(st, now, Vector3.LEFT)
			last = now
	return st.commit()

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.05, 0.045, 0.042), Vector3(0, 0.12, 0), IRON, IRON_O)
	k.piece(Vector3(0.045, 0.05, 0.05), Vector3(0.065, 0.13, 0.01), BRIGHT, BRIGHT_O)
	k.piece(Vector3(0.075, 0.018, 0.018), Vector3(-0.07, 0.13, 0.025), BRIGHT, {"rot": Vector3(0, 15, 30)}.merged(BRIGHT_O))
	k.piece(Vector3(0.075, 0.018, 0.018), Vector3(-0.075, 0.12, -0.03), BRIGHT, {"rot": Vector3(0, -20, 30)}.merged(BRIGHT_O))
	k.piece(Vector3(0.028, 0.1, 0.026), Vector3(0.01, 0.04, 0.02), WOOD, {"rot": Vector3(0, 0, 25)})
	k.piece(Vector3(0.018, 0.08, 0.014), Vector3(-0.03, 0.03, 0.03), WOOD.lightened(0.3), {"rot": Vector3(0, 0, -35)})
	k.piece(Vector3(0.033, 0.15, 0.033), Vector3(0, -0.1, 0), GRIP, {"rot": Vector3(0, 0, -8)})
