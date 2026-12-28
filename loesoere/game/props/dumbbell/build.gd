extends RefCounted
const BITE := 1.5
const MAT := Defs.Mat.METAL
const RUBBER := Color(0.1, 0.1, 0.115)
const CHROME := Color(0.86, 0.88, 0.9)
const RED := Color(0.9, 0.13, 0.1)
const IRON := Color(0.47, 0.47, 0.5)       ## under the rubber
const Round := preload("res://props/floor_vase/build.gd")       ## for what is torn and worn
const WIDE := 0.14                     ## a head from flat to flat

## Lies on a flat of its heads, the bar along X: short, with a six-sided block on each end.
static func build(k: PropKit) -> void:
	k.cyl(0.017, 0.16, Vector3.ZERO, CHROME, {"rot": Vector3(0, 0, 90), "metal": 0.3, "rough": 0.3})
	k.cyl(0.0205, 0.075, Vector3.ZERO, CHROME.darkened(0.12), {"rot": Vector3(0, 0, 90), "metal": 0.3, "rough": 0.6})
	for s: float in [1.0, -1.0]:
		hex(k, s * 0.12, 0.1, WIDE, RUBBER)
		hex(k, s * 0.124, 0.124, WIDE - 0.035, RUBBER.lightened(0.05))
		hex(k, s * 0.081, 0.024, WIDE + 0.004, RED)
		k.cyl(0.04, 0.128, Vector3(s * 0.131, 0, 0), CHROME, {"rot": Vector3(0, 0, 90), "metal": 0.3, "rough": 0.3})
		for up: float in [1.0, -1.0]:
			eight(k, Vector3(s * 0.133, up * WIDE * 0.5, 0))
	k.wear()
	# the rubber chipped off along the edges down to the iron, and scratched on the slanting flats
	for w: Array in [[1.0, 60.0, 0.15, 0.03, 0.05], [1.0, 60.0, 0.098, -0.03, 0.036], [-1.0, 60.0, 0.146, 0.032, 0.055], [-1.0, 0.0, 0.158, -0.03, 0.036], [1.0, 0.0, 0.16, 0.036, 0.03], [-1.0, -60.0, 0.12, 0.03, 0.05], [1.0, 120.0, 0.13, 0.03, 0.05], [-1.0, 180.0, 0.15, 0.03, 0.045]]:
		for over in 2:       # round the edge and on to the next flat
			var s := signf(w[3]) if over else 1.0
			var turn := deg_to_rad(float(w[1]) - 60.0 * s * over)
			var up := (WIDE * 0.577 - absf(w[3])) * -s if over else float(w[3])
			var line := Round.blot(Vector2(0, up), Vector2(w[4], 0.028), int(w[1]) + int(1000 * w[2]) + over).map(func(p: Vector2) -> Vector2: return Vector2(p.x, clampf(p.y, -0.0395, 0.0395)))
			Round.patch(k, IRON, line, flank(float(w[0]) * float(w[2]), turn), {"metal": 0.2, "rough": 0.6})
	for s: float in [1.0, -1.0]:
		Round.crack(k, IRON, [Vector2(-0.028, 0.012), Vector2(0.0, 0.002), Vector2(0.03, -0.016)], 0.005, flank(s * 0.13, PI / 3.0))
		Round.crack(k, IRON, [Vector2(-0.02, -0.004), Vector2(0.004, -0.014), Vector2(0.022, -0.026)], 0.004, flank(s * 0.13, PI / 3.0))
	k.solid_box(Vector3(0.12, WIDE, 0.1), Vector3(0.125, 0, 0))
	k.solid_box(Vector3(0.12, WIDE, 0.1), Vector3(-0.125, 0, 0))
	k.solid_box(Vector3(0.12, 0.07, 0.155), Vector3(0.125, 0, 0))
	k.solid_box(Vector3(0.12, 0.07, 0.155), Vector3(-0.125, 0, 0))
	k.solid_cyl(0.022, 0.14, Vector3.ZERO, Vector3(0, 0, 90))
	k.grip_a(Vector3.ZERO, Vector3(1, 0, 0), Vector3(0, -1, 0))

static func hex(k: PropKit, x: float, long: float, wide: float, color: Color) -> void:
	for i in 3:
		k.box(Vector3(long, wide, wide * 0.577), Vector3(x, 0, 0), color, {"rot": Vector3(60 * i, 0, 0), "bevel": 0.003, "rough": 0.7})

## One of the six flats of a head round `x`, `turn` from the one that is up.
static func flank(x: float, turn: float) -> Callable:
	return Round.on(Transform3D(Basis(Vector3.RIGHT, turn - PI * 0.5), Vector3(x, 0, 0) + Vector3.UP.rotated(Vector3.RIGHT, turn) * (WIDE * 0.5 + 0.0012)))

## What it weighs, in white on the flat that is up.
static func eight(k: PropKit, at: Vector3) -> void:
	for i in 3:
		k.box(Vector3(0.042, 0.006, 0.012), at + Vector3(0, 0, 0.026 * (i - 1)), Color.WHITE, {"bevel": 0.001})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.012, 0.006, 0.064), at + Vector3(0.016 * s, 0, 0), Color.WHITE, {"bevel": 0.001})

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.1, 0.12, 0.07), Vector3(s * 0.15, 0, 0.045), RUBBER, {"rot": Vector3(0, 15 * s, 0)})
		k.piece(Vector3(0.1, 0.12, 0.055), Vector3(s * 0.15, 0, -0.05), RUBBER, {"rot": Vector3(0, -20 * s, 0)})
		k.piece(Vector3(0.024, 0.11, 0.1), Vector3(s * 0.075, 0, 0), RED)
	k.piece(Vector3(0.15, 0.035, 0.035), Vector3(0, 0.05, 0), CHROME, {"metal": 0.3})
