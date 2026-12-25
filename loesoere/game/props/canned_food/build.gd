extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.METAL
const ROUND := true
const TIN := Color(0.8, 0.82, 0.85)
const LABEL := Color(0.1, 0.45, 0.25)
const CREAM := Color(0.98, 0.94, 0.82)
const TOMATO := Color(0.9, 0.13, 0.08)

## A big tin of tomatoes, 10 by 12 cm. What is seen most of it is the lid: rings and a tab to pull.
static func build(k: PropKit) -> void:
	k.cyl(0.049, 0.112, Vector3.ZERO, TIN, {"metal": 0.2, "rough": 0.35})
	for s: float in [1.0, -1.0]:
		k.cyl(0.0535, 0.012, Vector3(0, 0.056 * s, 0), TIN, {"metal": 0.2, "rough": 0.3})
	k.cyl(0.051, 0.084, Vector3.ZERO, LABEL, {"rough": 0.6})
	k.cyl(0.0517, 0.05, Vector3(0, -0.004, 0), CREAM, {"rough": 0.6})
	for i in 4:                                                 # a tomato, whichever side it is seen from
		var turn := Basis(Vector3.UP, TAU * i / 4.0)
		k.ball(0.023, turn * Vector3(0, -0.007, 0.0455), TOMATO, {"squash": Vector3(1, 0.92, 0.45), "rot": Vector3(0, 90 * i, 0)})
		k.box(Vector3(0.024, 0.008, 0.007), turn * Vector3(0, 0.014, 0.0515), LABEL, {"rot": Vector3(0, 90 * i, 0)})
	k.cyl(0.046, 0.004, Vector3(0, 0.0615, 0), Color(0.45, 0.47, 0.5))
	k.cyl(0.04, 0.005, Vector3(0, 0.063, 0), TIN, {"metal": 0.2, "rough": 0.3})
	k.ring(0.0165, 0.007, Vector3(0.006, 0.0685, 0), Color(0.3, 0.32, 0.35))
	k.box(Vector3(0.022, 0.006, 0.013), Vector3(-0.02, 0.068, 0), Color(0.3, 0.32, 0.35))
	k.wear()
	k.box(Vector3(0.05, 0.03, 0.012), Vector3(0.02, 0.012, 0.046), TIN.darkened(0.5), {"rot": Vector3(0, 24, 30)})
	k.box(Vector3(0.05, 0.022, 0.012), Vector3(-0.03, -0.02, 0.04), TIN.darkened(0.5), {"rot": Vector3(0, -36, -25)})
	k.box(Vector3(0.045, 0.01, 0.022), Vector3(-0.022, 0.062, 0.03), TIN.darkened(0.6), {"rot": Vector3(0, 36, 0)})
	k.solid_cyl(0.052, 0.124)
	k.grip_a(Vector3(-0.048, 0, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.085, 0.008, 0.085), Vector3(0.02, 0.1, -0.07), TIN, {"rot": Vector3(30, 20, 12)})
	for i in 4:
		k.piece(Vector3(0.07, 0.1, 0.008), Vector3(0, 0, 0.065).rotated(Vector3.UP, TAU * i / 4.0), [LABEL, CREAM, TIN, LABEL][i], {"rot": Vector3(-14, 90 * i, 10)})
	for i in 5:
		k.piece(Vector3(0.036, 0.032, 0.036), Vector3(0.025 * (i - 2), -0.02 + 0.03 * (i % 2), 0.02 * (i % 3)), TOMATO, {"rot": Vector3(15 * i, 30 * i, 0)})
