extends RefCounted
const BITE := 1.4
const MAT := Defs.Mat.METAL
const RUBBER := Color(0.1, 0.1, 0.115)
const CHROME := Color(0.86, 0.88, 0.9)
const RED := Color(0.9, 0.13, 0.1)
const IRON := Color(0.6, 0.56, 0.52)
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
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.05, 0.03, 0.03), Vector3(s * 0.155, 0.062, s * 0.034), IRON, {"rot": Vector3(30, 0, -9 * s)})
		k.box(Vector3(0.09, 0.006, 0.012), Vector3(s * 0.12, 0.071, s * -0.026), IRON, {"rot": Vector3(0, 28 * s, 0), "bevel": 0.001})
	k.box(Vector3(0.05, 0.03, 0.028), Vector3(0.1, 0.0, 0.072), IRON, {"rot": Vector3(45, 0, 8)})
	k.solid_box(Vector3(0.12, WIDE, 0.1), Vector3(0.125, 0, 0))
	k.solid_box(Vector3(0.12, WIDE, 0.1), Vector3(-0.125, 0, 0))
	k.solid_box(Vector3(0.12, 0.07, 0.155), Vector3(0.125, 0, 0))
	k.solid_box(Vector3(0.12, 0.07, 0.155), Vector3(-0.125, 0, 0))
	k.solid_cyl(0.022, 0.14, Vector3.ZERO, Vector3(0, 0, 90))
	k.grip_a(Vector3.ZERO, Vector3(1, 0, 0), Vector3(0, -1, 0))

static func hex(k: PropKit, x: float, long: float, wide: float, color: Color) -> void:
	for i in 3:
		k.box(Vector3(long, wide, wide * 0.577), Vector3(x, 0, 0), color, {"rot": Vector3(60 * i, 0, 0), "bevel": 0.003, "rough": 0.7})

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
