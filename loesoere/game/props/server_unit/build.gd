extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"bent_plate"]
const CASE := Color(0.17, 0.18, 0.2)
const FRONT := Color(0.05, 0.05, 0.06)
const TRAY := Color(0.45, 0.47, 0.5)
const STEEL := Color(0.68, 0.7, 0.73)
const GREEN := Color(0.2, 1.0, 0.35)
const AMBER := Color(1.0, 0.55, 0.08)
const WALL := -0.27                    ## the face of the wall it is screwed to

## The front with its drives to +Z.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.44, 0.19, 0.46), Vector3(0, 0, -0.02), CASE, {"bevel": 0.008, "metal": 0.3, "rough": 0.5})
	k.box(Vector3(0.52, 0.2, 0.03), Vector3(0, 0, 0.215), FRONT, {"bevel": 0.006})
	for i in 8:
		var x := 0.048 * (i - 3.5)
		k.box(Vector3(0.04, 0.15, 0.022), Vector3(x, -0.008, 0.228), TRAY, {"bevel": 0.005, "metal": 0.3, "rough": 0.45})
		k.box(Vector3(0.024, 0.07, 0.01), Vector3(x, -0.03, 0.24), FRONT, {"bevel": 0.002})
		k.box(Vector3(0.026, 0.024, 0.012), Vector3(x, 0.045, 0.24), AMBER if i == 5 else GREEN, {"bevel": 0.003, "glow": 2.0})
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(0.232 * s, 0.065, 0.27), Vector3(0.232 * s, -0.065, 0.27), 0.013, STEEL, {"metal": 0.5, "rough": 0.35})
		for y: float in [0.065, -0.065]:
			k.rod(Vector3(0.232 * s, y, 0.22), Vector3(0.232 * s, y, 0.275), 0.013, STEEL, {"metal": 0.5, "rough": 0.35})
	# the lid: three fans in a row, slots behind them, the label
	k.box(Vector3(0.42, 0.012, 0.36), Vector3(0, 0.097, -0.05), TRAY.darkened(0.25), {"bevel": 0.003, "metal": 0.3, "rough": 0.5})
	for i in 3:
		var c := Vector3(0.132 * (i - 1), 0.104, 0.05)
		k.cyl(0.058, 0.01, c, FRONT, {"rough": 0.6})
		k.ring(0.062, 0.014, c + Vector3(0, 0.004, 0), STEEL, {"metal": 0.5, "rough": 0.4})
		for j in 5:
			k.box(Vector3(0.022, 0.006, 0.04), c + Vector3(0, 0.007, 0.03).rotated(Vector3.UP, TAU * j / 5.0), TRAY, {"rot": Vector3(0, 72 * j, 18), "bevel": 0.001})
		k.cyl(0.016, 0.02, c, STEEL)
	for i in 5:
		k.box(Vector3(0.2, 0.006, 0.014), Vector3(-0.09, 0.102, -0.09 - 0.028 * i), FRONT, {"bevel": 0.001})
	k.box(Vector3(0.13, 0.006, 0.09), Vector3(0.12, 0.103, -0.14), Color(0.95, 0.75, 0.08), {"bevel": 0.001})
	k.box(Vector3(0.09, 0.004, 0.02), Vector3(0.12, 0.107, -0.125), FRONT, {"bevel": 0.001})
	k.box(Vector3(0.06, 0.004, 0.016), Vector3(0.105, 0.107, -0.155), FRONT, {"bevel": 0.001})
	k.wear()
	k.box(Vector3(0.17, 0.012, 0.02), Vector3(0.06, 0.113, 0.0), STEEL, {"rot": Vector3(0, 35, 0), "metal": 0.6})
	k.box(Vector3(0.12, 0.03, 0.16), Vector3(-0.16, 0.1, -0.17), FRONT, {"rot": Vector3(9, 20, -12)})
	k.box(Vector3(0.04, 0.15, 0.03), Vector3(-0.075, -0.02, 0.262), TRAY, {"rot": Vector3(18, 0, 12)})
	for i in 3:
		k.rod(Vector3(-0.1 - 0.03 * i, 0.1, -0.1), Vector3(-0.13 - 0.04 * i, 0.17, -0.06 + 0.03 * i), 0.01, [Color(0.85, 0.15, 0.1), Color(0.95, 0.75, 0.08), GREEN.darkened(0.3)][i])
	k.mount()
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.05, 0.5, 0.02), Vector3(0.29 * s, 0, WALL + 0.01), STEEL, {"metal": 0.5, "bevel": 0.004})
		k.box(Vector3(0.03, 0.04, 0.4), Vector3(0.25 * s, -0.09, WALL + 0.2), STEEL, {"metal": 0.5, "bevel": 0.004})
		for i in 5:
			k.cyl(0.012, 0.01, Vector3(0.29 * s, 0.1 * (i - 2), WALL + 0.02), FRONT, {"rot": Vector3(90, 0, 0), "rough": 0.6})
	k.solid_box(Vector3(0.46, 0.2, 0.47), Vector3(0, 0, -0.02))
	k.solid_box(Vector3(0.52, 0.2, 0.05), Vector3(0, 0, 0.23))
	k.grip_a(Vector3(-0.22, -0.03, -0.2), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.22, -0.03, -0.2), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.42, 0.02, 0.3), Vector3(0, 0.1, -0.08), CASE, {"rot": Vector3(8, 10, 5)})
	k.piece(Vector3(0.02, 0.18, 0.4), Vector3(-0.23, 0, 0), CASE, {"rot": Vector3(0, 6, 12)})
	k.piece(Vector3(0.36, 0.012, 0.24), Vector3(0.03, -0.08, 0), Color(0.08, 0.35, 0.16), {"rot": Vector3(0, -9, 0)})
	k.piece(Vector3(0.24, 0.19, 0.03), Vector3(-0.13, 0, 0.23), FRONT, {"rot": Vector3(0, 12, 0)})
	for i in 4:
		k.piece(Vector3(0.04, 0.14, 0.11), Vector3(0.07 * i - 0.02, 0, 0.16 + 0.05 * (i % 2)), TRAY, {"rot": Vector3(20 * i, 17 * i, 0)})
	k.piece(Vector3(0.12, 0.03, 0.12), Vector3(0.14, 0.05, -0.08), STEEL, {"rot": Vector3(0, 30, 10)})
	k.piece(Vector3(0.03, 0.03, 0.03), Vector3(0.0, 0.05, 0.27), GREEN, {"glow": 1.5})
