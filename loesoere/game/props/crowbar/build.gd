extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.METAL
const RED := Color(0.8, 0.07, 0.05)
const STEEL := Color(0.88, 0.89, 0.91)
const STEEL_O := {"metal": 0.2, "rough": 0.3}
const PAINT_O := {"rough": 0.4}
const HOOK := Vector3(0.07, 0.36, 0)       ## the middle of the bend
const R := 0.017
const YAW := -45.0                          ## the bends point this way round, and so do the knuckles

## 95 cm, painted red, bare at both ends: a hook with a split claw at the top, a bent flat edge at the bottom.
static func build(k: PropKit) -> void:
	k.cyl(R, 0.78, Vector3(0, -0.03, 0), RED, {"sides": 6}.merged(PAINT_O))
	var last := Vector3(0, 0.36, 0)
	for i in 6:
		var a := PI * (1.0 - (i + 1) / 6.5)
		var next := t(HOOK + Vector3(cos(a), sin(a), 0) * 0.07)
		k.rod(last, next, R, RED, PAINT_O)
		k.ball(R, next, RED, PAINT_O)
		last = next
	# the claw spreads from the hook's end down and a little out, a notch between its two teeth
	k.box(Vector3(0.024, 0.045, 0.044), t(Vector3(0.143, 0.355, 0)), STEEL, {"rot": Vector3(0, YAW, 8)}.merged(STEEL_O))
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.018, 0.07, 0.021), t(Vector3(0.151, 0.31, 0.018 * s)), STEEL, {"rot": Vector3(-9.0 * s, YAW, 10)}.merged(STEEL_O))
	k.rod(Vector3(0, -0.41, 0), t(Vector3(-0.022, -0.455, 0)), R, RED, PAINT_O)
	k.ball(R, Vector3(0, -0.415, 0), RED, PAINT_O)
	k.box(Vector3(0.028, 0.05, 0.042), t(Vector3(-0.034, -0.472, 0)), STEEL, {"rot": Vector3(0, YAW, -30)}.merged(STEEL_O))
	k.box(Vector3(0.02, 0.062, 0.052), t(Vector3(-0.05, -0.5, 0)), STEEL, {"rot": Vector3(0, YAW, -30)}.merged(STEEL_O))
	k.wear()
	for d: Array in [[0.27, 8.0, 0.06], [0.14, -10.0, 0.04], [0.02, 6.0, 0.05]]:
		k.cyl(R + 0.003, d[2], Vector3(0, d[0], 0), STEEL.darkened(0.25), {"rot": Vector3(d[1], 0, -float(d[1])), "sides": 6}.merged(STEEL_O))
	k.box(Vector3(0.05, 0.02, 0.036), t(Vector3(0.05, 0.432, 0)), Color(0.45, 0.23, 0.1), {"rot": Vector3(0, YAW, 14)})
	k.solid_cyl(0.02, 0.88, Vector3(0, -0.04, 0))
	k.solid_box(Vector3(0.16, 0.05, 0.04), t(Vector3(0.07, 0.425, 0)), Vector3(0, YAW, 0))
	k.solid_box(Vector3(0.035, 0.12, 0.05), t(Vector3(0.147, 0.34, 0)), Vector3(0, YAW, 0))
	k.solid_box(Vector3(0.035, 0.1, 0.05), t(Vector3(-0.045, -0.49, 0)), Vector3(0, YAW, -30))
	k.center_of_mass(Vector3(0.01, 0.03, 0))
	k.grip_a(Vector3(0, -0.06, 0), Vector3(0, 1, 0), t(Vector3(0, 0, -1)))
	k.grip_b(Vector3(0, -0.35, 0), Vector3(0, 1, 0), t(Vector3(0, 0, -1)))

static func t(v: Vector3) -> Vector3:
	return v.rotated(Vector3.UP, deg_to_rad(YAW))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.034, 0.36, 0.034), Vector3(0.02, 0.12, 0), RED, {"rot": Vector3(0, 0, -14)}.merged(PAINT_O))
	k.piece(Vector3(0.034, 0.34, 0.034), Vector3(-0.02, -0.26, 0), RED, {"rot": Vector3(0, 0, 10)}.merged(PAINT_O))
	k.piece(Vector3(0.1, 0.034, 0.034), Vector3(0.07, 0.4, 0), RED, {"rot": Vector3(0, 0, 20)}.merged(PAINT_O))
	k.piece(Vector3(0.034, 0.08, 0.034), Vector3(0.15, 0.36, 0), RED, {"rot": Vector3(0, 0, 25)}.merged(PAINT_O))
	k.piece(Vector3(0.02, 0.09, 0.022), Vector3(0.18, 0.27, 0.03), STEEL, {"rot": Vector3(10, 0, 20)}.merged(STEEL_O))
	k.piece(Vector3(0.02, 0.09, 0.022), Vector3(0.16, 0.26, -0.03), STEEL, {"rot": Vector3(-10, 0, 5)}.merged(STEEL_O))
	k.piece(Vector3(0.02, 0.08, 0.054), Vector3(-0.09, -0.47, 0), STEEL, {"rot": Vector3(0, 0, -30)}.merged(STEEL_O))
