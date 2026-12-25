extends RefCounted
const BITE := 0.7
const MAT := Defs.Mat.PAPER
const BREAKS: Array[StringName] = [&"egg_tray_row"]
const Row := preload("res://props/egg_tray_row/build.gd")
const LONG := Row.PITCH * 6.0

## Thirty eggs. Every throw tears a row off the far end; the last one hangs on the edge he holds.
static func build(k: PropKit) -> void:
	var back := -LONG * 0.5
	k.box(Vector3(Row.PITCH * 5.0 + 0.012, 0.018, 0.04), Vector3(0, -0.014, back - 0.018), Row.PULP, {"bevel": 0.006, "rough": 1.0})
	for i in 6:
		k.cyl(0.013, 0.036, Vector3((i - 2.5) * Row.PITCH, 0.008, back), Row.PULP.lightened(0.12), {"top": 0.006, "rough": 1.0, "sides": 8})
	for i in 6:
		k.stack(i + 1)
		Row.row(k, Vector3(0, 0, back + (i + 0.5) * Row.PITCH), i)
	k.solid_box(Vector3(Row.PITCH * 5.0 + 0.012, 0.075, LONG + 0.03), Vector3(0, 0.004, -0.012))
	k.grip_a(Vector3(0, -0.005, back - 0.018), Vector3(0, 0, 1), Vector3(0, -1, 0))
	k.part(1, Vector3(0, 0, back + Row.PITCH * 0.5))

static func build_broken(k: PropKit) -> void:
	Row.mess(k, 4, Vector3(0, 0, 0.02))
