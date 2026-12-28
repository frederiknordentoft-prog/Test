extends RefCounted
const BITE := 1.05
const MAT := Defs.Mat.GLASS
const FRAME := Color(0.09, 0.1, 0.11)
const WATER := Color(0.3, 0.82, 0.88)
const GRAVEL := Color(0.94, 0.78, 0.5)
const FISH := Color(1.0, 0.36, 0.03)
const WEED := Color(0.2, 0.62, 0.05)
const ROCK := Color(0.5, 0.4, 0.42)
const Bits := preload("res://props/plate_stack/build.gd")
const W := 0.62
const H := 0.38
const D := 0.3

## Open at the top: the goldfish are seen from above and through the front.
static func build(k: PropKit) -> void:
	for y: float in [-1.0, 1.0]:
		for s: float in [1.0, -1.0]:
			k.box(Vector3(W, 0.03, 0.026), Vector3(0, y * (H - 0.03) * 0.5, s * (D - 0.026) * 0.5), FRAME)
			k.box(Vector3(0.026, 0.03, D), Vector3(s * (W - 0.026) * 0.5, y * (H - 0.03) * 0.5, 0), FRAME)
	for s: float in [1.0, -1.0]:
		for t: float in [1.0, -1.0]:
			k.box(Vector3(0.02, H - 0.03, 0.02), Vector3(s * (W - 0.024) * 0.5, 0, t * (D - 0.024) * 0.5), FRAME)
	k.box(Vector3(W - 0.03, 0.02, D - 0.03), Vector3(0, -H * 0.5 + 0.012, 0), FRAME)
	k.box(Vector3(W - 0.035, 0.04, D - 0.035), Vector3(0, -H * 0.5 + 0.04, 0), GRAVEL, {"rough": 1.0})
	for i in 9:
		k.ball(0.022 + 0.005 * (i % 3), Vector3(-0.26 + 0.065 * i, -0.13, 0.05 + 0.045 * ((i * 2) % 4 - 1)), [GRAVEL.darkened(0.25), Color(0.95, 0.93, 0.88), Color(0.85, 0.5, 0.4)][i % 3], {"squash": Vector3(1, 0.7, 1), "rough": 1.0})
	# a rock with a hole, weeds in the corners
	k.ball(0.06, Vector3(0.11, -0.1, -0.05), ROCK, {"squash": Vector3(0.8, 1.2, 0.8), "rough": 1.0})
	k.ball(0.05, Vector3(0.22, -0.11, -0.04), ROCK.darkened(0.15), {"squash": Vector3(0.9, 1.1, 0.9), "rough": 1.0})
	k.ball(0.07, Vector3(0.165, -0.02, -0.05), ROCK.lightened(0.1), {"squash": Vector3(1.3, 0.55, 0.8), "rough": 1.0})
	for i in 7:
		var foot := Vector3([-0.25, -0.22, -0.19, -0.24, -0.12, 0.25, 0.27][i], -0.14, [-0.1, -0.12, -0.08, -0.04, -0.12, 0.06, 0.02][i])
		var bend := foot + Vector3(0.022 * (i % 3 - 1), 0.12 + 0.02 * (i % 2), 0.012)
		k.rod(foot, bend, 0.01, WEED, {"top": 0.02, "glow": 0.3})
		k.rod(bend, bend + Vector3(-0.03 * (i % 3 - 1), 0.12 + 0.02 * (i % 3), 0.012), 0.02, WEED, {"top": 0.004, "glow": 0.3})
	# where he is seen from: near the surface
	fish(k, Vector3(-0.09, 0.108, 0.04), 20.0, 1.3, FISH)
	fish(k, Vector3(0.14, 0.11, 0.07), 200.0, 1.2, FISH)
	fish(k, Vector3(0.02, -0.03, 0.1), -15.0, 1.0, FISH.lightened(0.12))
	fish(k, Vector3(-0.18, -0.07, 0.09), 170.0, 0.9, Color(0.95, 0.95, 0.92))
	# the filter hangs on the back
	k.box(Vector3(0.12, 0.13, 0.05), Vector3(0.18, 0.15, -D * 0.5 + 0.01), FRAME.lightened(0.12), {"bevel": 0.012})
	k.box(Vector3(W - 0.05, 0.27, D - 0.05), Vector3(0, -0.005, 0), WATER, {"alpha": 0.22, "rough": 0.05, "bevel": 0.002})
	k.box(Vector3(W - 0.03, 0.012, 0.004), Vector3(0, 0.132, D * 0.5 - 0.014), Color(0.95, 1, 1), {"alpha": 0.8, "bevel": 0.001})
	k.solid_box(Vector3(W, H, D))
	k.center_of_mass(Vector3(0, -0.05, 0))
	# under the bottom, so it is lifted clear of his face
	k.grip_a(Vector3(-0.17, -0.2, 0.11), Vector3(0, 0, -1), Vector3(0.2, 1, 0))
	k.grip_b(Vector3(0.17, -0.2, 0.11), Vector3(0, 0, -1), Vector3(-0.2, 1, 0))

## Swims along +X before it is turned.
static func fish(k: PropKit, at: Vector3, turn: float, big: float, color: Color) -> void:
	var b := Basis(Vector3.UP, deg_to_rad(turn)).scaled(Vector3.ONE * big)
	k.ball(0.05 * big, at, color, {"squash": Vector3(1.05, 0.62, 0.5), "rot": Vector3(0, turn, 0), "rough": 0.4, "glow": 0.35})
	for s: float in [1.0, -1.0]:
		k.rod(at + b * Vector3(-0.04, 0, 0), at + b * Vector3(-0.09, 0.02 * s, 0.022 * s), 0.008 * big, color, {"top": 0.02 * big, "rough": 0.4, "glow": 0.35})
		k.ball(0.009 * big, at + b * Vector3(0.032, 0.012, 0.019 * s), Color(0.02, 0.02, 0.02), {"rough": 0.3})
	k.rod(at + b * Vector3(-0.015, 0.02, 0), at + b * Vector3(-0.03, 0.048, 0), 0.018 * big, color.lightened(0.15), {"top": 0.006 * big})
	k.ball(0.03 * big, at + b * Vector3(0.012, 0.001, 0), Color(1, 0.97, 0.9), {"squash": Vector3(0.45, 1.06, 0.88), "rot": Vector3(0, turn, 0)})

static func build_broken(k: PropKit) -> void:
	for i in 10:
		k.piece(Vector3(0.13 + 0.03 * (i % 3), 0.1 + 0.03 * (i % 2), 0.008), Vector3(-0.27 + 0.13 * (i % 5), 0.02 * (i % 3), 0.17 if i < 5 else -0.13), WATER.lightened(0.45), {"rot": Vector3(-70 + 25 * (i % 3), 33 * i, 0), "rough": 0.05})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(W * 0.9, 0.03, 0.026), Vector3(0, 0, 0.24 * s), FRAME, {"rot": Vector3(0, 7 * s, 0)})
		k.piece(Vector3(0.026, 0.03, D), Vector3(0.38 * s, 0, 0), FRAME, {"rot": Vector3(0, 9, 0)})
	for i in 4:       # they lie on their sides in what is left of the water
		Bits.lump(k, [Vector3(-0.17, 0.006, 0.05), Vector3(0.03, 0.006, 0.09), Vector3(0.16, 0.006, 0.02), Vector3(-0.03, 0.006, -0.05)][i], Basis(Vector3.UP, [0.5, 2.6, -0.4, 3.4][i]) * Basis(Vector3.RIGHT, PI * 0.42), fish.bind(Vector3.ZERO, 0.0, 1.3 - 0.1 * i, [FISH, FISH, FISH.lightened(0.12), Color(0.95, 0.95, 0.92)][i]))
	for i in 2:
		Bits.lump(k, [Vector3(-0.07, 0, 0.03), Vector3(0.22, 0, 0.1)][i], Vector3(0, 40 * i, 0), func(s: PropKit) -> void: Bits.blot(s, Transform3D.IDENTITY, Vector2(0.52, 0.32) * (1.0 - 0.4 * i), WATER.darkened(0.25), 3 + i, {"alpha": 0.55, "rough": 0.05}))
	Bits.lump(k, Vector3(0.2, 0, -0.07), Vector3(0, 20, 0), func(s: PropKit) -> void:
		s.ball(0.06, Vector3.ZERO, ROCK, {"squash": Vector3(1.2, 0.8, 0.9), "rough": 1.0})
		s.ball(0.045, Vector3(0.05, 0.0, 0.02), ROCK.lightened(0.1), {"squash": Vector3(1.2, 0.8, 0.9), "rough": 1.0}))
	for i in 2:       # the gravel in heaps
		Bits.lump(k, [Vector3(-0.08, 0, -0.09), Vector3(0.09, 0, -0.02)][i], Vector3(0, 70 * i, 0), func(s: PropKit) -> void:
			Bits.blot(s, Transform3D.IDENTITY, Vector2(0.2, 0.13) * (1.0 - 0.25 * i), GRAVEL, 5 + i, {"high": 0.022, "rough": 1.0})
			for j in 6:
				s.ball(0.013 + 0.004 * (j % 3), Vector3(0.035 * j - 0.09, 0.012, 0.04 * sin(j * 2.1)), [GRAVEL.darkened(0.25), Color(0.95, 0.93, 0.88), Color(0.85, 0.5, 0.4)][j % 3], {"rough": 1.0}))
	Bits.lump(k, Vector3(-0.27, 0.003, 0.02), Vector3(0, 25, 0), func(s: PropKit) -> void:
		for i in 3:
			Bits.cord(s, [Vector3(0.02 * i, 0, 0.08), Vector3(0.03 * i - 0.02, 0.004, 0.0), Vector3(0.045 * i - 0.03, 0, -0.09 - 0.02 * (i % 2))], 0.01, WEED, {"glow": 0.3}))
