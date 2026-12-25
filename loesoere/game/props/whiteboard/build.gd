extends RefCounted
const BITE := 0.8
const MAT := Defs.Mat.METAL
const ALU := Color(0.68, 0.7, 0.73)
const BOARD := Color(0.95, 0.96, 0.97)
const BACK := Color(0.42, 0.45, 0.5)
const BLUE := Color(0.1, 0.25, 0.7)
const RED := Color(0.8, 0.12, 0.1)
const GREEN := Color(0.1, 0.5, 0.25)
const WALL := -0.05                    ## the face of the wall it hangs on
const W := 1.04
const H := 0.76

static func build(k: PropKit) -> void:
	k.box(Vector3(W - 0.03, H - 0.03, 0.012), Vector3(0, 0, 0.004), BOARD, {"rough": 0.25, "bevel": 0.002})
	k.box(Vector3(W - 0.03, H - 0.03, 0.01), Vector3(0, 0, -0.008), BACK, {"bevel": 0.002})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.03, H, 0.034), Vector3(s * (W - 0.03) * 0.5, 0, 0), ALU, {"metal": 0.8, "rough": 0.35, "bevel": 0.005})
		k.box(Vector3(W, 0.03, 0.034), Vector3(0, s * (H - 0.03) * 0.5, 0), ALU, {"metal": 0.8, "rough": 0.35, "bevel": 0.005})
		k.box(Vector3(0.05, H - 0.1, 0.008), Vector3(s * 0.28, 0, -0.016), BACK.darkened(0.25))
	# what the meeting got to
	for i in 4:
		k.box(Vector3(0.13 + 0.05 * ((i * 3) % 4), 0.013, 0.003), Vector3(-0.33 + 0.025 * ((i * 3) % 4), 0.25 - 0.07 * i, 0.011), BLUE if i > 0 else RED, {"bevel": 0.001})
	for i in 5:
		k.box(Vector3(0.05, 0.05 + 0.06 * ((i * 2) % 5), 0.003), Vector3(0.1 + 0.08 * i, -0.17 + 0.03 * ((i * 2) % 5), 0.011), [GREEN, BLUE, RED][i % 3], {"bevel": 0.001})
	k.box(Vector3(0.44, 0.01, 0.003), Vector3(0.26, -0.2, 0.011), BLUE, {"bevel": 0.001})
	k.box(Vector3(0.36, 0.013, 0.003), Vector3(0.26, 0.1, 0.0125), RED, {"rot": Vector3(0, 0, 22), "bevel": 0.001})
	k.box(Vector3(0.4, 0.012, 0.055), Vector3(0, -H * 0.5 + 0.005, 0.035), ALU, {"metal": 0.8, "rough": 0.35})
	for i in 3:
		k.cyl(0.009, 0.12, Vector3(-0.12 + 0.13 * i, -H * 0.5 + 0.02, 0.035), [BLUE, RED, GREEN][i], {"rot": Vector3(0, 0, 90)})
	k.wear()
	for s: Array in [[Vector3(-0.1, -0.05, 0.012), 0.42, 38.0], [Vector3(0.0, 0.08, 0.012), 0.3, -24.0], [Vector3(-0.2, -0.17, 0.012), 0.26, 74.0]]:
		k.box(Vector3(s[1], 0.012, 0.004), s[0], BACK.darkened(0.5), {"rot": Vector3(0, 0, s[2]), "bevel": 0.001})
	k.box(Vector3(0.2, 0.16, 0.02), Vector3(0.42, 0.31, 0.002), BACK.darkened(0.3), {"rot": Vector3(16, -14, 20)})
	k.mount()
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.07, 0.07, 0.022), Vector3(s * 0.4, 0.3, WALL + 0.012), ALU, {"metal": 0.8})
		k.box(Vector3(0.07, 0.07, 0.022), Vector3(s * 0.4, -0.3, WALL + 0.012), ALU, {"metal": 0.8})
	k.torn()
	for i in 4:
		k.hole(0.055 + 0.015 * (i % 2), Vector3(-0.4 if i % 2 == 0 else 0.4, 0.3 if i < 2 else -0.3, WALL + 0.002), 11 + i)
	k.box(Vector3(0.07, 0.07, 0.022), Vector3(-0.38, 0.25, WALL + 0.012), ALU, {"metal": 0.8, "rot": Vector3(0, 0, 40)})
	k.solid_box(Vector3(W, H, 0.04))
	k.grip_a(Vector3(-W * 0.5, -0.02, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5, -0.02, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 8:
		k.piece(Vector3(0.22 + 0.04 * (i % 2), 0.3, 0.014), Vector3(-0.38 + 0.25 * (i % 4), 0.18 if i < 4 else -0.18, 0), BOARD if i % 3 else BACK, {"rot": Vector3(0, 0, 9 * (i % 3) - 9), "rough": 0.25})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.03, H * 0.8, 0.034), Vector3(s * 0.5, 0, 0), ALU, {"metal": 0.8})
		k.piece(Vector3(W * 0.45, 0.03, 0.034), Vector3(s * 0.25, s * 0.36, 0), ALU, {"metal": 0.8})
