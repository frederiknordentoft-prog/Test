extends RefCounted
const BITE := 0.8
const SHOVE := 1.15
const MAT := Defs.Mat.METAL
const BODY := Color(0.09, 0.09, 0.11)
const LEVER := Color(0.4, 0.68, 0.1)       ## the strongest: what flies about when it is struck takes it too
const STEEL := Color(0.62, 0.64, 0.68)
const PAPER := Color(0.97, 0.97, 0.95)
const Chair := preload("res://props/office_chair/build.gd")
const HINGE := Vector3(0, -0.02, 0.012)
const BOW: Array[float] = [62.0, 42.0, 24.0, 10.0, -2.0, -12.0]      ## the lever, bit by bit from the hinge: degrees it rises
const BIT := 0.032
const HOLE := 0.055                        ## from the middle, m

## One broad lever bowed up and back over a low foot, two steel pins under its front, and right under them a sheet with
## the two holes they have just made.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.27, 0.022, 0.19), Vector3(0, -0.063, -0.045), BODY, {"bevel": 0.008})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.022, 0.055, 0.07), Vector3(s * 0.106, -0.034, 0.0), BODY, {"bevel": 0.006})
	k.cyl(0.011, 0.234, HINGE, STEEL, {"rot": Vector3(0, 0, 90), "rough": 0.3, "sides": 16})
	k.box(Vector3(0.25, 0.006, 0.12), Vector3(0, -0.05, 0.078), PAPER, {"bevel": 0.001})
	for s: float in [1.0, -1.0]:
		k.cyl(0.021, 0.004, Vector3(s * HOLE, -0.0465, 0.052), BODY, {"rough": 0.9, "sides": 20})
	k.stack(1)
	_pin(k, -1.0)
	k.stack(2)
	_pin(k, 1.0)
	_lever(k, Transform3D.IDENTITY)
	# knocked crooked on its hinge, one pin gone, a hinge cheek bare
	k.wear()
	_lever(k, Transform3D(Basis.from_euler(Vector3(0.1, 0.2, 0.24)), Vector3(0.012, 0.004, 0.004)))
	k.cyl(0.0165, 0.045, Vector3(HOLE + 0.03, -0.036, 0.11), STEEL, {"rot": Vector3(0, 35, 90), "rough": 0.3, "sides": 16})
	k.solid_box(Vector3(0.26, 0.045, 0.215), Vector3(0, -0.0525, -0.02))
	k.solid_box(Vector3(0.2, 0.05, 0.13), Vector3(0, 0.03, -0.075), Vector3(18, 0, 0))
	k.center_of_mass(Vector3(0, -0.03, 0))
	# round the back edge of lever and foot near the one end, as one would squeeze it: the green side turned out from him
	k.grip_a(Vector3(-0.075, -0.005, -0.11), Vector3(1, 0, 0), Vector3(0, 0, 1))

static func _pin(k: PropKit, s: float) -> void:
	k.cyl(0.0145, 0.05, Vector3(s * HOLE, -0.014, 0.04), STEEL, {"rough": 0.3, "sides": 16})

static func _lever(k: PropKit, xf: Transform3D) -> void:
	var at := HINGE + Vector3(0, 0.004, 0.022)
	for i in BOW.size():
		var way := Basis(Vector3.RIGHT, deg_to_rad(BOW[i])) * Vector3.FORWARD
		var turn := xf.basis * Basis(Vector3.RIGHT, deg_to_rad(BOW[i]))
		k.box(Vector3(0.2, 0.02, BIT + 0.008), xf * (at + way * BIT * 0.5), LEVER, {"rot": turn.get_euler() * 180.0 / PI, "bevel": 0.002, "rough": 0.4})
		at += way * BIT
	k.cyl(0.0125, 0.22, xf * at, LEVER, {"rot": (xf.basis * Basis(Vector3.BACK, PI * 0.5)).get_euler() * 180.0 / PI, "rough": 0.4, "sides": 16})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.13, 0.022, 0.19), Vector3(-0.09, -0.06, 0), BODY, {"rot": Vector3(0, 12, 0)})
	k.piece(Vector3(0.12, 0.022, 0.18), Vector3(0.09, -0.06, 0.02), BODY, {"rot": Vector3(0, -16, 0)})
	Chair.loose(k, Vector3(0.22, 0.1, 0.17), Vector3(-0.02, 0.02, -0.16), Vector3(10, 28, 8), func(p: PropKit) -> void: _lever(p, Transform3D(Basis.IDENTITY, Vector3(0, -0.03, 0.06))))
	for s: float in [1.0, -1.0]:
		Chair.loose(k, Vector3(0.03, 0.05, 0.03), Vector3(s * 0.06, -0.03, 0.03), Vector3(80, 35 * s, 0), func(p: PropKit) -> void: p.cyl(0.0145, 0.05, Vector3.ZERO, STEEL, {"rough": 0.3}))
	Chair.loose(k, Vector3(0.25, 0.01, 0.15), Vector3(0.02, -0.06, 0.2), Vector3(0, -14, 0), func(p: PropKit) -> void:
		p.box(Vector3(0.25, 0.005, 0.15), Vector3.ZERO, PAPER, {"bevel": 0.001})
		for s: float in [1.0, -1.0]:
			p.cyl(0.021, 0.004, Vector3(s * HOLE, 0.003, -0.045), BODY, {"rough": 0.9}))
	for i in 14:
		k.piece(Vector3(0.024, 0.008, 0.024), Vector3(-0.18 + 0.06 * (i % 7), -0.02, 0.11 + 0.17 * (i / 7) + 0.014 * (i % 2)), LEVER if i % 3 else PAPER, {"rot": Vector3(0, 25 * i, 0)})
