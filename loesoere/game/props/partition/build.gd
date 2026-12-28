extends RefCounted
const BITE := 0.45
const SHOVE := 0.95
const MAT := Defs.Mat.FABRIC
const BREAKS: Array[StringName] = [&"metal_tube"]
const FELT := Color(0.86, 0.38, 0.16)
const ALU := Color(0.82, 0.83, 0.85)
const DARK := Color(0.14, 0.14, 0.16)
const PAPER := Color(0.97, 0.97, 0.95)
const WALL := -0.28                             ## the face of the wall one end is clipped to
const HALF := 0.66                              ## low enough to look over with it in his hands
const POST := 0.27                              ## the two posts it folds round
const WING := 0.42
const FOLD := 32.0

## Three felt screens in a zigzag: the left one comes forward, the right one goes back to the wall.
static func build(k: PropKit) -> void:
	screen(k, Vector3.ZERO, 0.0, POST * 2.0 - 0.05, 0.05)      # clear of the posts, so there is room for his fingers
	var out := Vector3(cos(deg_to_rad(FOLD)), 0, -sin(deg_to_rad(FOLD))) * WING
	for s: float in [1.0, -1.0]:
		screen(k, Vector3(POST * s, 0, 0) + out * s * 0.5, FOLD, WING - 0.04)
		for p: Vector3 in [Vector3(POST * s, 0, 0), Vector3(POST * s, 0, 0) + out * s]:
			k.cyl(0.023, HALF * 2.0 - 0.05, p + Vector3(0, 0.01, 0), ALU, {"rough": 0.35})
			k.cyl(0.028, 0.025, p + Vector3(0, HALF - 0.012, 0), DARK)
			k.box(Vector3(0.06, 0.03, 0.3), p + Vector3(0, -HALF + 0.015, 0.1 if p.z < -0.1 else 0.0), DARK, {"rough": 0.7, "rot": Vector3(0, FOLD * 0.5, 0), "bevel": 0.01})
	# what hangs on it: a month, notes
	k.box(Vector3(0.2, 0.26, 0.012), Vector3(-0.08, 0.34, 0.026), PAPER, {"bevel": 0.002})
	k.box(Vector3(0.2, 0.06, 0.016), Vector3(-0.08, 0.44, 0.027), Color(0.75, 0.1, 0.1), {"bevel": 0.002})
	for i in 6:
		k.box(Vector3(0.036, 0.036, 0.012), Vector3(-0.14 + 0.06 * (i % 3), 0.35 - 0.065 * (i / 3), 0.03), Color(0.45, 0.47, 0.5), {"bevel": 0.002})
	for n: Array in [[Vector3(0.13, 0.42, 0.026), Color(0.98, 0.9, 0.4), 6.0], [Vector3(0.15, 0.29, 0.026), Color(0.55, 0.85, 0.5), -8.0]]:
		k.box(Vector3(0.09, 0.09, 0.012), n[0], n[1], {"rot": Vector3(0, 0, n[2]), "bevel": 0.002})
	k.wear()
	var tear := Color(0.95, 0.85, 0.66)
	for t: Array in [[Vector3(0.05, 0.02, 0.026), 0.5, 58.0], [Vector3(-0.08, -0.06, 0.026), 0.3, 40.0], [Vector3(0.1, 0.12, 0.026), 0.2, 80.0]]:
		k.box(Vector3(t[1], 0.035, 0.014), t[0], tear, {"rot": Vector3(0, 0, t[2]), "bevel": 0.003})
	var left := Vector3(-POST, 0, 0) - out * 0.5
	k.box(Vector3(0.3, 0.05, 0.05), left + Vector3(0, 0.3, 0), tear, {"rot": Vector3(0, FOLD, 48), "bevel": 0.004})
	k.box(Vector3(0.2, 0.08, 0.055), left + Vector3(0.02, HALF - 0.09, 0), DARK, {"rot": Vector3(0, FOLD, -9)})
	k.box(Vector3(0.2, 0.05, 0.05), Vector3(POST, 0.1, 0) + out * 0.5, tear, {"rot": Vector3(0, FOLD, -38), "bevel": 0.004})
	k.mount()
	var end := Vector3(POST, 0, 0) + out
	for y: float in [0.5, 0.0, -0.5]:
		k.box(Vector3(0.26, 0.11, 0.014), Vector3(end.x, y, WALL + 0.007), DARK.lightened(0.15))
		for s: float in [1.0, -1.0]:
			k.cyl(0.013, 0.01, Vector3(end.x + 0.095 * s, y, WALL + 0.016), ALU, {"rot": Vector3(90, 0, 0)})
		k.box(Vector3(0.05, 0.05, end.z - WALL), Vector3(end.x, y, (end.z + WALL) * 0.5), DARK.lightened(0.15))
		k.cyl(0.038, 0.09, Vector3(end.x, y, end.z), DARK, {"rough": 0.6})          # the collar round the post
	k.solid_box(Vector3(POST * 2.0, HALF * 2.0, 0.05))
	for s: float in [1.0, -1.0]:
		k.solid_box(Vector3(WING, HALF * 2.0, 0.05), Vector3(POST * s, 0, 0) + out * s * 0.5, Vector3(0, FOLD, 0))
	# he stands behind the middle one with a post in each hand
	k.grip_a(Vector3(-POST, 0.4, -0.015), Vector3(0, 1, 0), Vector3(0, 0, 1))
	k.grip_b(Vector3(POST, 0.4, -0.015), Vector3(0, 1, 0), Vector3(0, 0, 1))
	k.part(1, Vector3(POST, 0.2, 0))

static func screen(k: PropKit, at: Vector3, turn: float, wide: float, gap := 0.0) -> void:
	var o := {"rot": Vector3(0, turn, 0), "rough": 1.0, "bevel": 0.01}
	k.box(Vector3(wide - gap * 2.0, 0.83, 0.042), at + Vector3(0, 0.215, 0), FELT, o)
	k.box(Vector3(wide - gap * 2.0, 0.37, 0.042), at + Vector3(0, -0.41, 0), FELT.darkened(0.35), o)
	for y: float in [HALF - 0.035, -0.212, -HALF + 0.07]:
		k.box(Vector3(wide, 0.03, 0.05), at + Vector3(0, y, 0), ALU, {"rot": Vector3(0, turn, 0), "rough": 0.4, "bevel": 0.006})

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.36, 0.42, 0.04), Vector3(-0.42 + 0.42 * (i % 3), 0.35 if i < 3 else -0.15, 0.05 * (i % 2)), FELT if i < 4 else FELT.darkened(0.35), {"rot": Vector3(0, 20 - 20 * (i % 3), 11 * (i % 3) - 9), "rough": 1.0})
	for i in 4:
		k.piece(Vector3(0.04, 0.8, 0.04), Vector3(-0.6 + 0.4 * i, 0.3 - 0.4 * (i % 2), -0.06), ALU, {"rot": Vector3(0, 0, 14 * i - 20)})
	k.piece(Vector3(0.2, 0.26, 0.012), Vector3(-0.08, 0.35, 0.1), PAPER, {"rot": Vector3(0, 0, 12)})
	k.piece(Vector3(0.06, 0.03, 0.3), Vector3(-0.3, -0.62, 0), DARK)
	k.piece(Vector3(0.06, 0.03, 0.3), Vector3(0.3, -0.62, 0), DARK)
