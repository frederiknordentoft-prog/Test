extends RefCounted
const BITE := 0.08
const SHOVE := 0.6
const MAT := Defs.Mat.FABRIC
const MATTE := Color(0.55, 0.16, 0.62)
const EDGE := Color(0.88, 0.62, 0.92)
const STRAP := Color(0.95, 0.9, 0.78)
const DARK := Color(0.2, 0.2, 0.22)
const LONG := 0.61
const BODY := 0.08
const THICK := 0.013
const FOAM := Color(0.93, 0.74, 0.95)
const Round := preload("res://props/floor_vase/build.gd")       ## for what is torn and worn
const LAPS := 100.0                   ## degrees the outermost layer takes to go in under the roll's surface

## Rolled up, 61 cm: the snail at both ends, the end of the mat lying over the roll, and the sling it is carried by.
static func build(k: PropKit) -> void:
	# boxes and cylinders must not share both colour and roughness: the boxes of such a surface are not drawn
	k.cyl(BODY, LONG - 0.006, Vector3.ZERO, MATTE, {"sides": 48, "rough": 0.95})
	k.cyl(BODY - 0.004, LONG, Vector3.ZERO, MATTE.darkened(0.6), {"sides": 48, "rough": 0.95})
	_over(k, 0.0, LONG - 0.006, THICK, MATTE)
	k.box(Vector3(0.012, LONG - 0.006, THICK + 0.002), _out(-3.0) * (BODY + THICK * 0.5), EDGE, {"rot": Vector3(0, -3, 0), "bevel": 0.003, "rough": 0.95})
	for end: float in [1.0, -1.0]:
		for i in 60:
			var a := _snail(i)
			var b := _snail(i + 1)
			k.box(Vector3(a.distance_to(b) + 0.003, 0.012, 0.011), (a + b) * 0.5 + Vector3.UP * end * (LONG * 0.5 - 0.003), EDGE, {"rot": Vector3(0, rad_to_deg(atan2(a.z - b.z, b.x - a.x)), 0), "bevel": 0.002, "rough": 0.95})
	for y: float in [0.19, -0.19]:
		k.cyl(BODY + 0.004, 0.04, Vector3(0, y, 0), STRAP, {"sides": 48})
		_over(k, y, 0.04, THICK + 0.004, STRAP)
		k.box(Vector3(0.036, 0.052, 0.018), _out(-10.0) * (BODY + 0.009) + Vector3.UP * y, DARK, {"rot": Vector3(0, -10, 0)})
	# the strap he has it over his shoulder by, slack along the side of the roll
	for i in 24:
		var a := _sling(i)
		var b := _sling(i + 1)
		var up := (b - a).normalized()
		var out := ((a + b) * Vector3(1, 0, 1)).slide(up).normalized()
		k.box(Vector3(0.034, a.distance_to(b) + 0.006, 0.008), (a + b) * 0.5, STRAP, {"rot": Basis(up.cross(out), up, out).get_euler() * 180.0 / PI, "bevel": 0.002, "rough": 0.74})
	k.wear()
	# torn: ragged rips down to the pale foam, a slit through it, and the ends of the mat nibbled
	for w: Array in [[0.07, -100.0, 0.05, 0.2, 21], [-0.13, -62.0, 0.036, 0.1, 22], [0.03, 48.0, 0.055, 0.2, 23], [-0.05, 160.0, 0.05, 0.22, 24], [-0.284, -95.0, 0.13, 0.05, 25], [0.284, -128.0, 0.12, 0.055, 26], [0.284, 25.0, 0.13, 0.05, 27], [-0.284, 140.0, 0.12, 0.05, 28]]:
		var skin := _skin.bind(float(w[1]), float(w[0]))
		var keep := func(p: Vector2) -> Vector2: return Vector2(p.x, clampf(p.y + float(w[0]), -LONG * 0.5 + 0.003, LONG * 0.5 - 0.003) - float(w[0]))
		var line := Round.blot(Vector2.ZERO, Vector2(w[2], w[3]), w[4], 13)
		Round.patch(k, FOAM, line.map(keep), skin, {"rough": 1.0})
		if absf(w[0]) < 0.2:
			var long: float = w[3]
			Round.crack(k, MATTE.darkened(0.75), [Vector2(0.004, -0.36 * long), Vector2(-0.006, -0.16 * long), Vector2(0.007, -0.04 * long), Vector2(-0.004, 0.14 * long), Vector2(0.006, 0.34 * long)], 0.011, func(p: Vector2) -> Vector3: return (skin.call(p) as Vector3) * Vector3(1.012, 1, 1.012), {"rough": 1.0})
	k.solid_cyl(BODY + 0.007, LONG)
	k.grip_a(Vector3(0, -0.02, 0.05), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.27, 0.05), Vector3(0, 1, 0), Vector3(0, 0, -1))

## The outside of the roll, `p` metres round and up from `deg` and `y`.
static func _skin(p: Vector2, deg: float, y: float) -> Vector3:
	var a := deg + rad_to_deg(p.x / BODY)
	return _out(a) * (BODY + 0.0012 + (THICK * (1.0 - a / LAPS) if a > 0.0 and a < LAPS else 0.0)) + Vector3.UP * (p.y + y)

static func _out(deg: float) -> Vector3:
	return Vector3(sin(deg_to_rad(deg)), 0, cos(deg_to_rad(deg)))

## A layer that ends at 0 degrees, `thick` over the roll there, and goes in under its surface on the way round.
static func _over(k: PropKit, y: float, high: float, thick: float, color: Color) -> void:
	for i in 20:
		var a := _out(LAPS * i / 20.0) * (BODY + thick * (1.0 - i / 20.0))
		var b := _out(LAPS * (i + 1) / 20.0) * (BODY + thick * (1.0 - (i + 1) / 20.0))
		var turn := atan2(a.z - b.z, b.x - a.x)
		k.box(Vector3(a.distance_to(b) + 0.002, high, 0.016), (a + b) * 0.5 - Vector3(sin(turn), 0, cos(turn)) * 0.008 + Vector3.UP * y, color, {"rot": Vector3(0, rad_to_deg(turn), 0), "bevel": 0.0005, "rough": 0.96 if color == MATTE else 0.74})

static func _snail(i: int) -> Vector3:
	return _out(i * 18.0) * (BODY - 0.006 - 0.0215 * i / 20.0)

static func _sling(i: int) -> Vector3:
	var t := i / 12.0 - 1.0
	return _out(-26.0 - 56.0 * t * t) * (BODY + 0.012) + Vector3.UP * 0.19 * t

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.17, 0.014, 0.2 + 0.05 * (i % 2)), Vector3(-0.18 + 0.18 * (i % 3), 0.02 * i, -0.14 if i < 3 else 0.14), MATTE if i % 3 != 1 else EDGE, {"rot": Vector3(6 * (i % 2), 14 * i - 30, 8 * (i % 3) - 8), "rough": 0.95})
	k.piece(Vector3(0.07, 0.3, 0.07), Vector3(0.05, 0.12, 0), MATTE, {"rot": Vector3(0, 20, 80)})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.22, 0.014, 0.04), Vector3(s * 0.16, 0.13, s * 0.05), STRAP, {"rot": Vector3(0, s * 40, 0)})
