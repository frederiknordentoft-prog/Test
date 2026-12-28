extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.METAL
const Bits := preload("res://props/paint_bucket/build.gd")
const ALU := Color(0.88, 0.89, 0.91)
const TREAD := Color(0.09, 0.09, 0.1)
const GREEN := Color(0.06, 0.42, 0.16)
const FLOOR := -0.55

## Open, the steps towards +Z: three treads, a green platform and a bow above it to hold on to.
static func build(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(s * 0.225, FLOOR + 0.02, 0.33), Vector3(s * 0.19, 0.16, 0.03), 0.021, ALU)
		k.rod(Vector3(s * 0.19, 0.16, 0.03), Vector3(s * 0.175, 0.5, -0.11), 0.019, ALU)
		k.rod(Vector3(s * 0.175, 0.5, -0.11), Vector3(s * 0.12, 0.55, -0.13), 0.019, ALU)
		k.ball(0.021, Vector3(s * 0.175, 0.5, -0.11), ALU)
		k.rod(Vector3(s * 0.19, 0.13, -0.12), Vector3(s * 0.22, FLOOR + 0.02, -0.34), 0.019, ALU)
		k.cyl(0.031, 0.05, Vector3(s * 0.225, FLOOR + 0.025, 0.332), TREAD)
		k.cyl(0.031, 0.05, Vector3(s * 0.22, FLOOR + 0.025, -0.34), TREAD)
		k.rod(Vector3(s * 0.212, -0.24, 0.2), Vector3(s * 0.212, -0.18, -0.21), 0.011, GREEN)
	k.rod(Vector3(-0.13, 0.55, -0.13), Vector3(0.13, 0.55, -0.13), 0.024, GREEN)
	k.box(Vector3(0.4, 0.035, 0.27), Vector3(0, 0.15, -0.04), ALU, {"rough": 0.6})
	k.box(Vector3(0.35, 0.02, 0.22), Vector3(0, 0.165, -0.04), GREEN, {"rough": 0.6})
	for i in 3:
		k.stack(2 if i == 1 else 1)
		var y := -0.38 + 0.175 * i
		var z := 0.33 - (y - FLOOR) * 0.42
		k.box(Vector3(0.42 - 0.012 * i, 0.036, 0.125), Vector3(0, y, z), ALU, {"bevel": 0.008, "rough": 0.6})
		k.box(Vector3(0.37, 0.02, 0.085), Vector3(0, y + 0.014, z), TREAD, {"rough": 0.6})
	k.main()
	k.rod(Vector3(-0.215, -0.42, -0.3), Vector3(0.215, -0.42, -0.3), 0.014, ALU)
	k.wear()            # the middle step has broken and hangs from the legs, and the platform is cracked in from the edge
	for s: float in [1.0, -1.0]:
		var hang := Transform3D(Basis(Vector3.BACK, 0.4 * s) * Basis(Vector3.RIGHT, PI * 0.5), Vector3(0.204 * s, -0.205, 0.185))
		Bits.slab(k, [Vector2(0.0, -0.0625), Vector2(0.0, 0.0625), Vector2(-0.17 * s, 0.0625), Vector2(-0.2 * s, 0.03), Vector2(-0.165 * s, 0.01), Vector2(-0.195 * s, -0.025), Vector2(-0.17 * s, -0.0625)], 0.034, ALU, {"rough": 0.6}, hang)
		Bits.slab(k, [Vector2(-0.022 * s, -0.042), Vector2(-0.022 * s, 0.042), Vector2(-0.155 * s, 0.042), Vector2(-0.18 * s, 0.026), Vector2(-0.148 * s, 0.008), Vector2(-0.176 * s, -0.022), Vector2(-0.155 * s, -0.042)], 0.042, TREAD, {"rough": 0.6}, hang)
	Bits.crack(k, Bits.zigzag(Vector3(0.06, 0.1755, 0.07), Vector3(-0.07, 0.1755, -0.11), Vector3.UP, 4, 0.018), [Vector3.UP], 0.03, TREAD)
	Bits.crack(k, Bits.zigzag(Vector3(0.02, 0.1755, 0.0), Vector3(0.12, 0.1755, -0.09), Vector3.UP, 2, 0.012), [Vector3.UP], 0.018, TREAD)
	k.solid_box(Vector3(0.44, 0.78, 0.09), Vector3(0, -0.19, 0.18), Vector3(-23, 0, 0))
	k.solid_box(Vector3(0.42, 0.06, 0.27), Vector3(0, 0.15, -0.04))
	k.solid_box(Vector3(0.44, 0.72, 0.05), Vector3(0, -0.2, -0.23), Vector3(18, 0, 0))
	k.solid_box(Vector3(0.38, 0.4, 0.05), Vector3(0, 0.36, -0.05), Vector3(-22, 0, 0))
	k.center_of_mass(Vector3(0, -0.12, 0))
	# by the bow and leaning back, as a chair is held against a lion: the feet towards them, the steps up
	k.grip_a(Vector3(-0.183, 0.33, -0.04), Vector3(0, -0.55, 0.83), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.183, 0.33, -0.04), Vector3(0, -0.55, 0.83), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.37, 0.03, 0.24), Vector3(0, 0.12, -0.05), GREEN, {"rot": Vector3(0, 0, 9)})
	for i in 3:
		k.piece(Vector3(0.4, 0.035, 0.11), Vector3(0.03 * (i - 1), -0.35 + 0.17 * i, 0.25 - 0.08 * i), TREAD if i % 2 == 0 else ALU, {"rot": Vector3(0, 10 * (i - 1), 8 * (i - 1))})
	for i in 4:
		k.piece(Vector3(0.038, 0.42 + 0.08 * (i % 2), 0.038), Vector3(-0.27 if i % 2 == 0 else 0.27, -0.1, 0.2 if i < 2 else -0.2), ALU, {"rot": Vector3(-20 if i < 2 else 20, 0, 6 * (i - 1.5))})
