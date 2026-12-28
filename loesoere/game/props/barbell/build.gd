extends RefCounted
const BITE := 1.45
const MAT := Defs.Mat.METAL
const ATTACKS := ["bar_light", "bar_heavy"]          # its plates are too wide for a pole's
const HELD_AS := &"bar"
const CHROME := Color(0.86, 0.88, 0.9)
const GRIP := Color(0.36, 0.37, 0.4)
const RED := Color(0.86, 0.12, 0.1)
const BLACK := Color(0.09, 0.09, 0.1)
const LONG := 1.7
const Round := preload("res://props/floor_vase/build.gd")       ## for what is torn and worn
const Flat := preload("res://props/weight_plate/build.gd")
const PLATE := 0.2                     ## radius of the big plate
const IN := 0.55                       ## where the first plate begins

## Lies on its plates, the bar along X.
static func build(k: PropKit) -> void:
	var lie := Vector3(0, 0, 90)
	k.cyl(0.016, LONG, Vector3.ZERO, CHROME, {"rot": lie, "metal": 0.3, "rough": 0.3})
	for x: float in [-0.3, 0.3]:
		k.cyl(0.0185, 0.3, Vector3(x, 0, 0), GRIP, {"rot": lie, "rough": 0.9})
	for s: float in [1.0, -1.0]:
		k.cyl(0.026, LONG * 0.5 - IN + 0.04, Vector3(s * (IN - 0.04 + LONG * 0.5) * 0.5, 0, 0), CHROME, {"rot": lie, "metal": 0.3, "rough": 0.3})
		k.cyl(0.042, 0.025, Vector3(s * (IN - 0.025), 0, 0), CHROME, {"rot": lie, "metal": 0.3, "rough": 0.3})
		plate(k, s * (IN + 0.03), PLATE, 0.05, RED)
		plate(k, s * (IN + 0.079), PLATE * 0.76, 0.036, BLACK)
		k.cyl(0.044, 0.045, Vector3(s * (IN + 0.125), 0, 0), RED, {"rot": lie})
		k.box(Vector3(0.022, 0.03, 0.05), Vector3(s * (IN + 0.125), 0.05, 0), BLACK, {"rough": 0.6})
	k.wear()
	for s: float in [1.0, -1.0]:
		for i in 3:
			var a := 0.5 + s * 0.3 + i * 2.1
			var rim := Round.on(Transform3D(Basis(Vector3.BACK, -PI * 0.5) * Basis(Vector3.UP, a), Vector3(s * (IN + 0.03), 0, 0)), PLATE + 0.0015)
			Round.patch(k, Color(0.55, 0.53, 0.52), Round.blot(Vector2.ZERO, Vector2(0.11, 0.045), i + 3), rim, {"rough": 0.6})       # painted red, and knocked bare
		k.cyl(0.0195, 0.06, Vector3(s * 0.08, 0, 0), Color(0.5, 0.26, 0.12), {"rot": Vector3(0, 6 * s, 90)})
	k.solid_cyl(0.022, LONG, Vector3.ZERO, lie)
	for s: float in [1.0, -1.0]:
		k.solid_cyl(PLATE, 0.05, Vector3(s * (IN + 0.03), 0, 0), lie)
		k.solid_cyl(PLATE * 0.76, 0.05, Vector3(s * (IN + 0.08), 0, 0), lie)
	k.grip_a(Vector3(0.02, 0, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))
	k.grip_b(Vector3(-0.42, 0, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))

## A plate with a raised rim and a steel hub.
static func plate(k: PropKit, x: float, r: float, thick: float, color: Color) -> void:
	var lie := Vector3(0, 0, 90)
	k.cyl(r - 0.03, thick * 0.6, Vector3(x, 0, 0), color.darkened(0.25), {"rot": lie, "sides": 32})
	for s: float in [1.0, -1.0]:
		k.ring(r, 0.034, Vector3(x + s * (thick * 0.5 - 0.017), 0, 0), color, {"rot": lie})
	k.cyl(r - 0.001, maxf(thick - 0.034, 0.006), Vector3(x, 0, 0), color, {"rot": lie, "sides": 32})
	k.cyl(0.055, thick + 0.006, Vector3(x, 0, 0), CHROME, {"rot": lie, "metal": 0.3, "rough": 0.3})

## The bar snapped in two, the plates off it: a red one whole and one in halves, and the two black ones.
static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		Round.chunk(k, Vector3(LONG * 0.48, 0.05, 0.05), Vector3(LONG * 0.25, 0, 0), Vector3(s * LONG * 0.25, 0.02, 0.05 * s), Vector3(0, 90 - s * 90 + 14, 3), func(own: PropKit) -> void:
			var lie := Vector3(0, 0, 90)
			own.cyl(0.018, 0.5, Vector3(0.3, 0, 0), GRIP, {"rot": lie, "rough": 0.9})
			own.cyl(0.026, 0.32, Vector3(0.69, 0, 0), CHROME, {"rot": lie, "metal": 0.3, "rough": 0.3})
			own.cyl(0.042, 0.025, Vector3(0.53, 0, 0), CHROME, {"rot": lie, "metal": 0.3, "rough": 0.3})
			own.rod(Vector3(0.06, 0, 0), Vector3(-0.0, 0.012, 0.012), 0.017, CHROME, {"top": 0.004, "metal": 0.3}))
	Round.chunk(k, Vector3(0.05, 0.37, 0.37), Vector3.ZERO, Vector3(0.6, -0.02, 0.24), Vector3(0, 0, 94), func(own: PropKit) -> void: plate(own, 0.0, PLATE, 0.05, RED))
	Round.chunk(k, Vector3(0.05, 0.28, 0.28), Vector3.ZERO, Vector3(-0.28, 0.0, 0.3), Vector3(0, 0, 84), func(own: PropKit) -> void: plate(own, 0.0, PLATE * 0.76, 0.036, BLACK))
	Round.chunk(k, Vector3(0.05, 0.28, 0.28), Vector3.ZERO, Vector3(0.24, 0.0, -0.22), Vector3(0, 0, 95), func(own: PropKit) -> void: plate(own, 0.0, PLATE * 0.76, 0.036, BLACK))
	for i in 2:
		var a := PI * i
		Round.chunk(k, Vector3(0.34, 0.05, 0.16), Vector3.BACK.rotated(Vector3.UP, a) * 0.1, Vector3([-0.6, -0.5][i], 0.0, [0.2, -0.16][i]), Vector3(0, [28, 50][i], 0), func(own: PropKit) -> void:
			Flat.bitten(own, [[0.03], [0.055, 0.056, CHROME], [0.09, 0.03, RED.darkened(0.25)], [0.13, 0.03, RED.darkened(0.25)], [0.168, 0.03, RED.darkened(0.25)], [PLATE, 0.05, RED]], a - 1.5, a + 1.5, i))
