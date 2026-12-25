extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.PLASTIC
const SHELL := Color(0.93, 0.9, 0.82)
const KEY := Color(0.07, 0.07, 0.08)
const SOFT := Color(0.42, 0.43, 0.45)      ## the keys that are not letters
const WALL := -0.097
const TILT := 6.0
const STEP := 0.031

## Lies as on a desk, the space bar to +Z. The keys are half again as big as real ones, and fewer: they must show from the ceiling.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.5, 0.022, 0.19), Vector3.ZERO, SHELL, {"rot": Vector3(TILT, 0, 0), "bevel": 0.008, "rough": 0.5})
	k.box(Vector3(0.46, 0.018, 0.03), Vector3(0, 0.006, -0.088), SHELL.darkened(0.12), {"rot": Vector3(TILT, 0, 0), "bevel": 0.006})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.05, 0.03, 0.022), Vector3(s * 0.19, -0.004, -0.075), SHELL.darkened(0.3))
	for r in 5:
		var n := 11
		for c in n:
			if r == 4 and c > 1 and c < 9 or r in [2, 3] and c == 10:
				continue
			_key(k, -0.215 + STEP * c, r, 1.0, SOFT if c == 0 or c == 10 or r == 4 else KEY)
		for c in 3:
			if not (r == 4 and c == 1):
				_key(k, 0.158 + STEP * c, r, 1.0, SOFT if r == 0 else KEY)
	_key(k, -0.215 + STEP * 5, 4, 7.0, KEY)                    # space
	k.box(Vector3(0.027, 0.017, STEP * 2 - 0.005), _at(-0.215 + STEP * 10, 0.017, STEP * 0.5 + 0.012), SOFT, {"rot": Vector3(TILT, 0, 0), "bevel": 0.004})   # return
	k.wear()
	for q: Array in [[-0.15, 1], [-0.12, 2], [0.0, 1], [0.03, 3], [0.19, 2]]:
		k.box(Vector3(0.033, 0.02, 0.033), _at(roundf((float(q[0]) + 0.215) / STEP) * STEP - 0.215 if float(q[0]) < 0.15 else 0.189, 0.018, STEP * (int(q[1]) - 2) + 0.012), SHELL.darkened(0.2), {"rot": Vector3(TILT, 0, 0), "bevel": 0.002})
	k.box(Vector3(0.012, 0.03, 0.19), _at(0.075, 0.012, 0), KEY, {"rot": Vector3(TILT, 14, 0)})
	k.box(Vector3(0.06, 0.02, 0.05), _at(0.235, 0.01, 0.075), SHELL.darkened(0.45), {"rot": Vector3(-10, 30, 14)})
	k.mount()
	_socket(k, Vector3(0.06, -0.38, WALL))
	k.rod(Vector3(0, 0.01, -0.09), Vector3(0.005, -0.05, -0.075), 0.009, KEY)
	k.rod(Vector3(0.005, -0.05, -0.075), Vector3(0.045, -0.29, -0.06), 0.009, KEY)
	k.rod(Vector3(0.045, -0.29, -0.06), Vector3(0.06, -0.38, WALL + 0.05), 0.009, KEY)
	k.solid_box(Vector3(0.5, 0.036, 0.19), Vector3(0, 0.004, 0), Vector3(TILT, 0, 0))
	k.grip_a(Vector3(-0.185, 0, 0.02), Vector3(1, 0, 0), Vector3(0, 0, 1))

static func _at(x: float, y: float, z: float) -> Vector3:
	return Basis(Vector3.RIGHT, deg_to_rad(TILT)) * Vector3(x, y, z)

static func _key(k: PropKit, x: float, row: int, wide: float, color: Color) -> void:
	k.box(Vector3(STEP * wide - 0.006, 0.017, STEP - 0.006), _at(x, 0.017, STEP * (row - 2) + 0.012), color, {"rot": Vector3(TILT, 0, 0), "bevel": 0.004, "rough": 0.6})

static func _socket(k: PropKit, at: Vector3) -> void:
	k.box(Vector3(0.1, 0.1, 0.018), at + Vector3(0, 0, 0.009), Color(0.96, 0.96, 0.94), {"bevel": 0.005})
	k.cyl(0.036, 0.008, at + Vector3(0, 0, 0.02), Color(0.6, 0.6, 0.58), {"rot": Vector3(90, 0, 0)})
	k.cyl(0.026, 0.045, at + Vector3(0, 0, 0.035), KEY, {"rot": Vector3(90, 0, 0), "top": 0.018})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.2, 0.022, 0.18), Vector3(-0.15, 0, 0), SHELL, {"rot": Vector3(6, 16, 5)})
	k.piece(Vector3(0.17, 0.022, 0.17), Vector3(0.14, 0, 0.01), SHELL, {"rot": Vector3(6, -20, -6)})
	k.piece(Vector3(0.09, 0.02, 0.05), Vector3(0.0, 0.03, 0.09), Color(0.2, 0.42, 0.28), {"rot": Vector3(0, 40, 0)})
	k.piece(Vector3(0.18, 0.018, 0.026), Vector3(-0.05, 0.05, 0.12), KEY, {"rot": Vector3(0, -12, 0)})
	for i in 16:
		k.piece(Vector3(0.027, 0.02, 0.027), Vector3(-0.22 + 0.06 * (i % 8), 0.035 + 0.01 * (i % 3), -0.06 + 0.07 * (i / 8) + 0.015 * (i % 2)), SOFT if i % 5 == 0 else KEY, {"rot": Vector3(0, 33 * i, 0)})
