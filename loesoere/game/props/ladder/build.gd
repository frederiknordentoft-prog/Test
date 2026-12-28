extends RefCounted
const BITE := 1.05
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"ladder_half", &"ladder_half"]
const Bits := preload("res://props/paint_bucket/build.gd")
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
		k.stack(2 if i == 4 or i == 2 else 1)
		rung(k, (i - 3) * STEP)
	k.main()
	k.box(Vector3(0.006, 0.2, 0.055), at(W * 0.5 + 0.017, 0.45), ALU, {"rot": Vector3(0, TURN, 0)})
	k.wear()            # a rung torn in two and bent down, another out of the one rail, and the rails cracked where they carried
	for z: float in [1.0, -1.0]:
		k.rod(at(z * -W * 0.5, STEP), at(z * -0.1, STEP - 0.01, 0.01), 0.019, ALU, {"rough": 0.4})
		k.rod(at(z * -0.1, STEP - 0.01, 0.01), at(z * -0.03, STEP - 0.075, 0.03 * z), 0.019, ALU, {"rough": 0.4, "top": 0.012})
		k.ball(0.019, at(z * -0.1, STEP - 0.01, 0.01), ALU, {"rough": 0.4})
		for r: Array in [[W * 0.5, 0.16], [-W * 0.5, 0.1]]:
			var x: float = r[0]
			for band: Array in [[0.07, RAW, 0.0], [0.03, DARK, 0.001]]:
				Bits.crack(k, Bits.zigzag(at(x + 0.019, float(r[1]) + 0.03, (0.0415 + float(band[2])) * z), at(x - 0.024, float(r[1]) - 0.04, (0.0415 + float(band[2])) * z), at(0, 0, z), 2, 0.012), [at(0, 0, z)], band[0], band[1])
		k.rod(at(W * 0.5, 0.16, 0.03 * z), at(W * 0.5 + 0.03, 0.27, 0.045 * z), 0.011, RAW, {"top": 0.002})
	k.rod(at(-W * 0.5, -STEP), at(W * 0.5 - 0.04, -STEP - 0.09), 0.019, ALU, {"rough": 0.4})
	k.solid_box(Vector3(0.04, 2.1, 0.08), at(W * 0.5, 0), Vector3(0, TURN, 0))
	k.solid_box(Vector3(0.04, 2.1, 0.08), at(-W * 0.5, 0), Vector3(0, TURN, 0))
	k.solid_box(Vector3(W, 1.8, 0.035), Vector3.ZERO, Vector3(0, TURN, 0))
	k.grip_a(at(-W * 0.5, -0.13), Vector3(0, 1, 0), at(-1, 0))
	k.grip_b(at(-W * 0.5, -0.45), Vector3(0, 1, 0), at(-1, 0))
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
