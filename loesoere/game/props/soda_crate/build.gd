extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.GLASS
const BREAKS: Array[StringName] = [&"soda_crate_bottle"]
const Bits := preload("res://props/paint_bucket/build.gd")
const RED := Color(0.72, 0.05, 0.05)
const WHITE := Color(0.95, 0.95, 0.92)
const SODA: Array[Color] = [Color(0.98, 0.42, 0.02), Color(0.1, 0.5, 0.12), Color(0.2, 0.07, 0.03)]
const SMASHED: Array[int] = [4, 6, 9, 11]
const W := 0.43
const D := 0.34

## Three by four bottles in a crate with a hole for the hand at each end.
static func build(k: PropKit) -> void:
	k.box(Vector3(W, 0.03, D), Vector3(0, -0.145, 0), RED.darkened(0.3))
	for s: float in [1.0, -1.0]:
		long_side(k, s, s < 0.0)
		end(k, s)
		for t: float in [1.0, -1.0]:
			k.box(Vector3(0.05, 0.23, 0.05), Vector3(s * (W * 0.5 - 0.022), -0.04, t * (D * 0.5 - 0.022)), RED, {"bevel": 0.014})
	k.box(Vector3(W - 0.05, 0.16, 0.012), Vector3(0, -0.05, 0.05), RED.darkened(0.45))
	k.box(Vector3(W - 0.05, 0.16, 0.012), Vector3(0, -0.05, -0.05), RED.darkened(0.45))
	for i in 12:
		k.stack(2 if i in SMASHED else 1)
		bottle(k, spot(i), SODA[(i % 4 + i / 4) % 3])
	k.box(Vector3(W, 0.03, 0.034), Vector3(0, 0.06, D * 0.5 - 0.012), RED)
	k.wear()               # four bottles are stumps, and the front edge is broken through over the label
	for i in SMASHED:
		stump(k, spot(i), SODA[(i % 4 + i / 4) % 3], i)
	for s: float in [1.0, -1.0]:
		var ends: Array[Vector2] = [Vector2(W * 0.5 * s, 0.015), Vector2(W * 0.5 * s, -0.015), Vector2(0.045 * s, -0.015), Vector2(0.06 * s, -0.004), Vector2(0.035 * s, 0.002), Vector2(0.052 * s, 0.015)]
		Bits.slab(k, ends, 0.034, RED, {}, Transform3D(Basis(Vector3.BACK, 0.09 * s), Vector3(0, 0.042, D * 0.5 - 0.012)))
	Bits.crack(k, Bits.zigzag(Vector3(-0.02, 0.0, D * 0.5 + 0.001), Vector3(-0.13, -0.14, D * 0.5 + 0.006), Vector3.BACK, 4, 0.014), [Vector3.BACK], 0.026, RED.darkened(0.8))
	k.solid_box(Vector3(W, 0.23, D), Vector3(0, -0.045, 0))
	k.solid_box(Vector3(W - 0.08, 0.1, D - 0.08), Vector3(0, 0.12, 0))
	k.center_of_mass(Vector3(0, -0.04, 0))
	k.grip_a(Vector3(-W * 0.5, -0.15, 0.125), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5, -0.15, 0.125), Vector3(0, 0, -1), Vector3(-1, 0, 0))
	k.part(1, Vector3(0, 0.1, 0))

static func spot(i: int) -> Vector3:
	return Vector3(-0.144 + 0.096 * (i % 4), -0.13, -0.098 + 0.098 * (i / 4))

## A side with the label on it, low in the middle where the bottles show.
static func long_side(k: PropKit, s: float, top := true) -> void:
	k.box(Vector3(W, 0.15, 0.022), Vector3(0, -0.075, s * (D * 0.5 - 0.011)), RED)
	if top:
		k.box(Vector3(W, 0.03, 0.034), Vector3(0, 0.06, s * (D * 0.5 - 0.012)), RED)
	k.box(Vector3(0.25, 0.09, 0.008), Vector3(0, -0.07, s * D * 0.5), WHITE, {"rough": 0.6})
	k.ball(0.034, Vector3(-0.06, -0.07, s * (D * 0.5 + 0.004)), SODA[0], {"squash": Vector3(1, 1, 0.2)})
	k.box(Vector3(0.12, 0.034, 0.008), Vector3(0.045, -0.07, s * (D * 0.5 + 0.004)), RED)
	for t: float in [1.0, -1.0]:
		k.box(Vector3(0.05, 0.08, 0.022), Vector3(t * 0.09, 0.02, s * (D * 0.5 - 0.011)), RED)

## An end with the hole for the hand.
static func end(k: PropKit, s: float) -> void:
	k.box(Vector3(0.022, 0.15, D), Vector3(s * (W * 0.5 - 0.011), -0.075, 0), RED)
	k.box(Vector3(0.034, 0.034, D), Vector3(s * (W * 0.5 - 0.012), 0.06, 0), RED)

static func bottle(k: PropKit, at: Vector3, color: Color) -> void:
	k.cyl(0.039, 0.19, at + Vector3(0, 0.095, 0), color, {"rough": 0.12})
	k.cyl(0.039, 0.065, at + Vector3(0, 0.222, 0), color, {"top": 0.015, "rough": 0.12})
	k.cyl(0.015, 0.045, at + Vector3(0, 0.27, 0), color, {"rough": 0.12})
	k.cyl(0.021, 0.018, at + Vector3(0, 0.297, 0), WHITE)

## What is left in the crate of one: the bottom of it with its points up.
static func stump(k: PropKit, at: Vector3, color: Color, n: int) -> void:
	var tops: Array[float] = []
	for i in 9:
		tops.append(0.13 + (0.055 if i % 2 else 0.0) + 0.02 * ((i * 2 + n) % 3))
	Bits.jagged(k, 0.039, 0.0, tops, color, {"rough": 0.12}, Transform3D(Basis.IDENTITY, at))
	k.cyl(0.033, 0.07, at + Vector3(0, 0.035, 0), color.darkened(0.55), {"rough": 0.12})

static func build_broken(k: PropKit) -> void:
	Bits.loose(k, Vector3(0, -0.02, 0.09), Vector3(-65, 6, 0), func(o: PropKit) -> void: long_side(o, 1.0))
	Bits.loose(k, Vector3(0.02, -0.02, -0.08), Vector3(-30, -7, 0), func(o: PropKit) -> void: long_side(o, -1.0))
	for s: float in [1.0, -1.0]:
		Bits.loose(k, Vector3(0.09 * s, -0.02, 0.01), Vector3(0, 9, -35 * s), func(o: PropKit) -> void:
			end(o, s)
			for t: float in [1.0, -1.0]:
				o.box(Vector3(0.05, 0.23, 0.05), Vector3(s * (W * 0.5 - 0.022), -0.04, t * (D * 0.5 - 0.022)), RED, {"bevel": 0.014}))
	Bits.loose(k, Vector3(-0.06, -0.09, 0.03), Vector3(90, 60, 0), func(o: PropKit) -> void: bottle(o, Vector3.ZERO, SODA[0]))      # one got away with it
	for i in 3:
		Bits.loose(k, [Vector3(0.12, -0.1, 0.06), Vector3(0.0, -0.1, -0.08), Vector3(-0.15, -0.1, -0.06)][i], [Vector3(80, -50, 0), Vector3(75, 100, 0), Vector3(70, 20, 0)][i], func(o: PropKit) -> void: stump(o, Vector3.ZERO, SODA[(i + 1) % 3], i))
		Bits.loose(k, [Vector3(0.07, -0.3, -0.06), Vector3(0.03, -0.3, 0.08), Vector3(-0.13, -0.3, 0.08)][i], [Vector3(85, 140, 0), Vector3(80, -40, 0), Vector3(85, 250, 0)][i], func(o: PropKit) -> void:      # a neck with its cap on
			o.cyl(0.039, 0.065, Vector3(0, 0.222, 0), SODA[(i + 1) % 3], {"top": 0.015, "rough": 0.12})
			o.cyl(0.015, 0.045, Vector3(0, 0.27, 0), SODA[(i + 1) % 3], {"rough": 0.12})
			o.cyl(0.021, 0.018, Vector3(0, 0.297, 0), WHITE)
			Bits.jagged(o, 0.039, -0.19, [-0.165, -0.13, -0.17, -0.15, -0.175, -0.14, -0.17, -0.16], SODA[(i + 1) % 3], {"rough": 0.12}, Transform3D(Basis(Vector3.RIGHT, PI), Vector3.ZERO)))
