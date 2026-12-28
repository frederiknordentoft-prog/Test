extends RefCounted
const BITE := 0.85
const SHOVE := 0.9
const MAT := Defs.Mat.GLASS
const SHELL := Color(0.08, 0.08, 0.09)
const STEEL := Color(0.62, 0.63, 0.66)
const DESK := Color(0.02, 0.45, 0.47)
const PAGE := Color(0.95, 0.96, 0.96)
const RED := Color(0.85, 0.2, 0.13)
const GREEN := Color(0.25, 0.68, 0.2)
const DIM := Color(0.35, 0.37, 0.4)
const WALL := -0.1
const W := 0.64
const H := 0.39
const MID := 0.075                     ## the middle of the panel
const LEAN := -8.0

## A flat screen on a foot, somebody's work still on it.
static func build(k: PropKit) -> void:
	_on(k, Vector3(W, H - 0.08, 0.034), 0, -0.04, 0.0, SHELL, 0.01)
	_on(k, Vector3(W - 0.11, 0.1, 0.034), -0.055, H * 0.5 - 0.05, 0.0, SHELL, 0.01)
	_on(k, Vector3(W - 0.2, H - 0.14, 0.03), 0, -0.01, -0.03, SHELL.lightened(0.12), 0.012)
	_lit(k, Vector2(W - 0.044, 0.268), 0, -0.02, 0.0, DESK)
	_lit(k, Vector2(W - 0.132, 0.062), -0.044, 0.143, 0.0, DESK)
	# the window he was working in: a bar on top, lines of text, a chart
	_lit(k, Vector2(0.34, 0.24), -0.09, 0.03, 0.002, PAGE)
	_lit(k, Vector2(0.34, 0.032), -0.09, 0.148, 0.004, RED)
	for i in 4:
		_lit(k, Vector2(0.13 - 0.035 * (i % 2), 0.018), -0.18 - 0.0175 * (i % 2), 0.105 - 0.045 * i, 0.004, DIM)
	for i in 4:
		_lit(k, Vector2(0.028, 0.05 + 0.035 * i), -0.055 + 0.038 * i, -0.055 + 0.0175 * i, 0.004, [GREEN, RED][i % 2])
	# a smaller one, and the row of programs along the bottom
	_lit(k, Vector2(0.17, 0.13), 0.195, 0.04, 0.005, PAGE)
	_lit(k, Vector2(0.17, 0.028), 0.195, 0.091, 0.007, GREEN)
	_lit(k, Vector2(0.11, 0.018), 0.175, 0.05, 0.007, DIM)
	_lit(k, Vector2(0.13, 0.018), 0.185, 0.015, 0.007, DIM)
	_lit(k, Vector2(W - 0.044, 0.034), 0, -0.137, 0.002, Color(0.03, 0.12, 0.14))
	for i in 5:
		_lit(k, Vector2(0.022, 0.022), -0.26 + 0.034 * i, -0.137, 0.004, [PAGE, RED, GREEN][i % 3])
	# neck and foot
	k.box(Vector3(0.075, 0.23, 0.026), Vector3(0, -0.13, -0.052), STEEL, {"rot": Vector3(6, 0, 0), "bevel": 0.008, "rough": 0.4})
	k.box(Vector3(0.28, 0.022, 0.2), Vector3(0, -0.25, 0.0), STEEL, {"bevel": 0.008, "rough": 0.4})
	k.box(Vector3(0.11, 0.028, 0.07), Vector3(0, -0.24, -0.05), SHELL, {"bevel": 0.01})
	k.stack(1)
	k.box(Vector3(0.022, 0.012, 0.012), _at(0.27, -H * 0.5 + 0.011, 0.017), GREEN)
	k.stack(2)
	_on(k, Vector3(0.14, 0.11, 0.034), W * 0.5 - 0.07, H * 0.5 - 0.055, 0.0, SHELL, 0.01)
	_lit(k, Vector2(0.1, 0.062), 0.248, 0.143, 0.0, DESK)
	k.wear()
	# the corner is knocked back and hangs by a wire, with the board showing; a star of cracks and a dead patch
	_on(k, Vector3(0.1, 0.08, 0.03), W * 0.5 + 0.005, H * 0.5 - 0.085, -0.035, SHELL.lightened(0.1), 0.01, -52.0)
	_on(k, Vector3(0.09, 0.05, 0.008), W * 0.5 - 0.09, H * 0.5 - 0.075, -0.006, Color(0.12, 0.5, 0.2), 0.002, -9.0)
	k.rod(_at(W * 0.5 - 0.1, H * 0.5 - 0.06, 0.0), _at(W * 0.5 - 0.04, H * 0.5 - 0.04, 0.01), 0.005, RED)
	_lit(k, Vector2(0.13, 0.1), 0.05, -0.0, 0.009, SHELL, 24.0)
	for i in 7:
		var a := TAU * i / 7.0 + 0.3
		var far := 0.1 + 0.05 * (i % 3)
		_lit(k, Vector2(far, 0.009), 0.05 + cos(a) * far * 0.55, sin(a) * far * 0.45, 0.012, Color.WHITE, rad_to_deg(a))
	k.mount()
	shelf(k, -0.261, Vector2(0.5, 0.26), WALL)
	socket(k, Vector3(0.23, -0.42, WALL))
	cord(k, [Vector3(0.08, -0.04, -0.045), Vector3(0.18, -0.13, -0.08), Vector3(0.21, -0.3, -0.05), Vector3(0.23, -0.42, WALL + 0.05)])
	k.torn()
	shelf(k, -0.261, Vector2(0.5, 0.26), WALL)
	socket(k, Vector3(0.23, -0.42, WALL))
	k.solid_box(Vector3(W, H, 0.05), Vector3(0, MID, -0.01), Vector3(LEAN, 0, 0))
	k.solid_box(Vector3(0.08, 0.16, 0.05), Vector3(0, -0.17, -0.05))
	k.solid_box(Vector3(0.28, 0.03, 0.2), Vector3(0, -0.246, 0))
	k.center_of_mass(Vector3(0, 0.02, -0.01))
	# by the upper corners, the foot out in front of him: swung, that is what lands
	k.grip_a(_at(-W * 0.5, 0.0, -0.01), Vector3(0, 0.5, 0.866), Vector3(1, 0, 0))
	k.grip_b(_at(W * 0.5, 0.0, -0.01), Vector3(0, 0.5, 0.866), Vector3(-1, 0, 0))

static func _at(x: float, y: float, z: float) -> Vector3:
	return Vector3(0, MID, 0) + Basis(Vector3.RIGHT, deg_to_rad(LEAN)) * Vector3(x, y, z)

static func _on(k: PropKit, size: Vector3, x: float, y: float, z: float, color: Color, bevel: float, turn := 0.0) -> void:
	k.box(size, _at(x, y, z), color, {"rot": Vector3(LEAN, 0, turn), "bevel": bevel, "rough": 0.5})

## Something on the screen; it shines a little.
static func _lit(k: PropKit, size: Vector2, x: float, y: float, z: float, color: Color, turn := 0.0) -> void:
	k.box(Vector3(size.x, size.y, 0.004), _at(x, y, 0.0175 + z), color, {"rot": Vector3(LEAN, 0, turn), "bevel": 0.001, "rough": 0.3, "glow": 0.25})

## The shelf it stands on, top at `y`: `size` is how wide and how far out. It stays when the thing is taken.
static func shelf(k: PropKit, y: float, size: Vector2, wall: float) -> void:
	k.box(Vector3(size.x, 0.026, size.y), Vector3(0, y - 0.013, wall + size.y * 0.5), Color(0.55, 0.36, 0.2), {"bevel": 0.005})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.03, 0.12, 0.012), Vector3(s * size.x * 0.36, y - 0.086, wall + 0.006), STEEL)
		k.rod(Vector3(s * size.x * 0.36, y - 0.13, wall + 0.012), Vector3(s * size.x * 0.36, y - 0.026, wall + size.y * 0.7), 0.01, STEEL)

static func socket(k: PropKit, at: Vector3) -> void:
	k.box(Vector3(0.1, 0.1, 0.018), at + Vector3(0, 0, 0.009), Color(0.96, 0.96, 0.94), {"bevel": 0.005})
	k.cyl(0.036, 0.008, at + Vector3(0, 0, 0.02), Color(0.6, 0.6, 0.58), {"rot": Vector3(90, 0, 0)})
	k.cyl(0.026, 0.045, at + Vector3(0, 0, 0.035), SHELL, {"rot": Vector3(90, 0, 0), "top": 0.018})

static func cord(k: PropKit, way: Array[Vector3]) -> void:
	for i in way.size() - 1:
		k.rod(way[i], way[i + 1], 0.01, SHELL)
		k.ball(0.01, way[i], SHELL)

static func build_broken(k: PropKit) -> void:
	for i in 4:
		k.piece(Vector3(0.2, 0.15, 0.012), Vector3(-0.2 + 0.13 * i, 0.12 - 0.1 * (i % 2), 0.02), [DESK, PAGE, DESK, SHELL][i], {"rot": Vector3(0, 0, 21 * i - 20), "rough": 0.3})
	k.piece(Vector3(0.4, 0.05, 0.03), Vector3(-0.08, 0.25, 0), SHELL, {"rot": Vector3(0, 0, 8)})
	k.piece(Vector3(0.05, 0.3, 0.03), Vector3(0.3, 0.08, 0), SHELL, {"rot": Vector3(0, 0, -14)})
	k.piece(Vector3(0.28, 0.022, 0.2), Vector3(0, -0.24, 0), STEEL)
	k.piece(Vector3(0.075, 0.2, 0.026), Vector3(0.02, -0.12, -0.04), STEEL, {"rot": Vector3(0, 0, 18)})
	for i in 5:
		k.piece(Vector3(0.05 + 0.01 * (i % 3), 0.04, 0.005), Vector3(-0.2 + 0.1 * i, -0.08, 0.06), Color(0.8, 0.9, 0.95), {"rot": Vector3(0, 0, 37 * i), "rough": 0.05})
