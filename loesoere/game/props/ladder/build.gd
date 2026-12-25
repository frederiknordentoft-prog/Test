extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"ladder_half", &"ladder_half"]
const RAIL := Color(0.82, 0.2, 0.04)
const ALU := Color(0.86, 0.88, 0.9)
const DARK := Color(0.07, 0.07, 0.08)
const RAW := Color(0.96, 0.86, 0.62)
const W := 0.4                          ## between the middles of the rails
const STEP := 0.29
const TURN := -55.0                     ## so its face, not its edge, is up when it lies down

## Seven rungs, 2.1 m: glass fibre rails, aluminium rungs.
static func build(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		rail(k, s, -1.05, 1.05)
		k.box(Vector3(0.045, 0.09, 0.1), at(s * W * 0.5, -1.03), DARK, {"rot": Vector3(0, TURN, 0)})
		k.box(Vector3(0.042, 0.05, 0.085), at(s * W * 0.5, 1.04), DARK, {"rot": Vector3(0, TURN, 0)})
	for i in 7:
		rung(k, (i - 3) * STEP)
	k.box(Vector3(0.006, 0.2, 0.055), at(W * 0.5 + 0.017, 0.45), ALU, {"rot": Vector3(0, TURN, 0)})
	k.wear()
	k.box(Vector3(0.05, 0.05, 0.09), at(W * 0.5, 0.13), RAW, {"rot": Vector3(0, TURN, 18)})
	k.box(Vector3(0.048, 0.11, 0.088), at(-W * 0.5, 0.02), RAW, {"rot": Vector3(6, TURN, -14)})
	k.rod(at(-0.12, STEP), at(0.05, STEP - 0.05, 0.02), 0.022, DARK)
	k.solid_box(Vector3(0.04, 2.1, 0.08), at(W * 0.5, 0), Vector3(0, TURN, 0))
	k.solid_box(Vector3(0.04, 2.1, 0.08), at(-W * 0.5, 0), Vector3(0, TURN, 0))
	k.solid_box(Vector3(W, 1.8, 0.035), Vector3.ZERO, Vector3(0, TURN, 0))
	k.grip_a(at(-W * 0.5, -0.13), Vector3(0, 1, 0), at(1, 0))
	k.grip_b(at(-W * 0.5, -0.45), Vector3(0, 1, 0), at(1, 0))
	k.part(1, Vector3(0, 0.52, 0))
	k.part(2, Vector3(0, -0.52, 0), Vector3(180, 0, 0))

static func at(x: float, y: float, z := 0.0) -> Vector3:
	return Vector3(x, y, z).rotated(Vector3.UP, deg_to_rad(TURN))

## An open profile: a web with a flange along each edge.
static func rail(k: PropKit, s: float, from: float, to: float) -> void:
	var y := (from + to) * 0.5
	k.box(Vector3(0.024, to - from, 0.07), at(s * W * 0.5, y), RAIL, {"rot": Vector3(0, TURN, 0)})
	for z: float in [0.034, -0.034]:
		k.box(Vector3(0.036, to - from, 0.014), at(s * W * 0.5, y, z), RAIL.darkened(0.12), {"rot": Vector3(0, TURN, 0)})

static func rung(k: PropKit, y: float) -> void:
	k.rod(at(-W * 0.5, y), at(W * 0.5, y), 0.019, ALU, {"rough": 0.4})

static func build_broken(k: PropKit) -> void:
	for i in 4:
		k.piece(Vector3(0.034, 0.3 + 0.1 * (i % 2), 0.075), Vector3(-0.2 if i % 2 == 0 else 0.2, -0.45 + 0.28 * i, 0), RAIL, {"rot": Vector3(0, 0, 8 * (i - 1.5))})
	for i in 4:
		k.piece(Vector3(0.36, 0.036, 0.036), Vector3(0.03 * (i % 2), -0.5 + 0.3 * i, 0.03), ALU, {"rot": Vector3(0, 0, 9 * (i % 3) - 9)})
