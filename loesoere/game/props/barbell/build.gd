extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.METAL
const CHROME := Color(0.86, 0.88, 0.9)
const GRIP := Color(0.36, 0.37, 0.4)
const RED := Color(0.86, 0.12, 0.1)
const BLACK := Color(0.09, 0.09, 0.1)
const LONG := 1.7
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
			k.box(Vector3(0.056, 0.035, 0.06), Vector3(s * (IN + 0.03), cos(a) * PLATE * 0.96, sin(a) * PLATE * 0.96), Color(0.55, 0.53, 0.52), {"rot": Vector3(rad_to_deg(a) + 25, 0, 0)})
		k.cyl(0.0195, 0.06, Vector3(s * 0.08, 0, 0), Color(0.5, 0.26, 0.12), {"rot": Vector3(0, 6 * s, 90)})
	k.solid_cyl(0.022, LONG, Vector3.ZERO, lie)
	for s: float in [1.0, -1.0]:
		k.solid_cyl(PLATE, 0.05, Vector3(s * (IN + 0.03), 0, 0), lie)
		k.solid_cyl(PLATE * 0.76, 0.05, Vector3(s * (IN + 0.08), 0, 0), lie)
	k.grip_a(Vector3(-0.12, 0, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))
	k.grip_b(Vector3(-0.42, 0, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))

## A plate with a raised rim and a steel hub.
static func plate(k: PropKit, x: float, r: float, thick: float, color: Color) -> void:
	var lie := Vector3(0, 0, 90)
	k.cyl(r - 0.03, thick * 0.6, Vector3(x, 0, 0), color.darkened(0.25), {"rot": lie, "sides": 32})
	for s: float in [1.0, -1.0]:
		k.ring(r, 0.034, Vector3(x + s * (thick * 0.5 - 0.017), 0, 0), color, {"rot": lie})
	k.cyl(r - 0.001, maxf(thick - 0.034, 0.006), Vector3(x, 0, 0), color, {"rot": lie, "sides": 32})
	k.cyl(0.055, thick + 0.006, Vector3(x, 0, 0), CHROME, {"rot": lie, "metal": 0.3, "rough": 0.3})

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(LONG * 0.46, 0.034, 0.034), Vector3(s * LONG * 0.25, 0, 0.1 * s), CHROME, {"rot": Vector3(0, 12 * s, 0), "metal": 0.3})
		for i in 4:
			var a := TAU * (i + 0.5) / 4.0
			k.piece(Vector3(0.05, 0.17, 0.17), Vector3(s * (IN + 0.04 * (i % 2)), sin(a) * 0.1, cos(a) * 0.1), BLACK if i == 1 else RED, {"rot": Vector3(12 * i, 0, 0)})
