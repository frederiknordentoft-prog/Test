extends RefCounted
const BITE := 0.75
const SHOVE := 1.0
const MAT := Defs.Mat.GLASS
const Torn := preload("res://props/desk_phone/build.gd")
const RIM := Color(0.07, 0.07, 0.08)
const FACE := Color(0.88, 0.87, 0.82)
const RED := Color(0.85, 0.08, 0.05)
const STEEL := Color(0.6, 0.61, 0.64)
const CRACK := Color(0.22, 0.27, 0.31)
const WALL := -0.05                    ## the face of the wall it hangs on
const R := 0.19

static func build(k: PropKit) -> void:
	var flat := {"rot": Vector3(90, 0, 0)}
	k.cyl(R - 0.01, 0.03, Vector3(0, 0, -0.012), RIM, flat.merged({"rough": 0.6}))
	k.cyl(R - 0.025, 0.02, Vector3(0, 0, 0.002), FACE, flat.merged({"rough": 0.4, "sides": 32}))
	k.ring(R, 0.038, Vector3(0, 0, 0.006), RIM, flat.merged({"rough": 0.3}))
	for i in 12:
		var d := Vector3.UP.rotated(Vector3.BACK, -TAU * i / 12.0)
		var big := i % 3 == 0
		k.box(Vector3(0.022 if big else 0.012, 0.038 if big else 0.024, 0.006), d * (0.125 if big else 0.132) + Vector3(0, 0, 0.013), RIM, {"rot": Vector3(0, 0, -30 * i), "bevel": 0.001})
	# ten past ten
	hand(k, 304.0, 0.082, 0.024, 0.016, RIM)
	hand(k, 60.0, 0.12, 0.018, 0.019, RIM)
	hand(k, 182.0, 0.125, 0.009, 0.022, RED)
	k.cyl(0.017, 0.016, Vector3(0, 0, 0.022), RED, flat.merged({"rough": 0.4}))
	k.wear()
	# one blow up to the right, and the glass has run from there: a hole, and crooked cracks out to the rim
	var glass := Torn.flat(Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.0285)))
	var from := Vector2(0.075, 0.06)
	Torn.slab(k, Transform3D(Basis.IDENTITY, Vector3(from.x, from.y, 0.0275)), [Vector2(-0.03, -0.006), Vector2(-0.008, -0.024), Vector2(0.012, -0.012), Vector2(0.032, -0.016), Vector2(0.02, 0.01), Vector2(0.024, 0.03), Vector2(-0.004, 0.016), Vector2(-0.02, 0.026)], 0.001, CRACK)
	for c: Array in [[Vector2(-0.03, 0.03), Vector2(-0.05, 0.075), Vector2(-0.09, 0.09)], [Vector2(-0.06, -0.01), Vector2(-0.1, 0.015), Vector2(-0.16, -0.005), Vector2(-0.225, 0.015)],
			[Vector2(-0.03, -0.05), Vector2(-0.075, -0.08), Vector2(-0.08, -0.13), Vector2(-0.12, -0.19)], [Vector2(0.01, -0.05), Vector2(-0.005, -0.1), Vector2(0.025, -0.15), Vector2(0.015, -0.19)], [Vector2(0.05, -0.02), Vector2(0.075, -0.045)], [Vector2(0.03, 0.035), Vector2(0.025, 0.07)]]:
		var line := PackedVector2Array([from])
		for p: Vector2 in c:
			line.append(from + p)
		Torn.crack(k, glass, line, 0.016, CRACK)
	for c: Array in [[Vector2(-0.025, 0.075), Vector2(-0.025, 0.02), Vector2(-0.045, -0.02), Vector2(0.0, -0.02)], [Vector2(0.0, -0.02), Vector2(0.07, -0.04), Vector2(0.09, 0.0), Vector2(0.15, 0.015)]]:
		Torn.crack(k, glass, c, 0.009, CRACK, true)
	k.mount()
	k.cyl(0.06, 0.012, Vector3(0, 0.1, WALL + 0.006), STEEL, flat)
	for a: float in [45.0, 135.0, 225.0, 315.0]:
		var d := Vector3.UP.rotated(Vector3.BACK, deg_to_rad(a))
		k.box(Vector3(0.036, 0.05, 0.012), d * (R + 0.012) + Vector3(0, 0, WALL + 0.006), STEEL, {"rot": Vector3(0, 0, a), "metal": 0.6})
		k.box(Vector3(0.03, 0.014, 0.055), d * (R + 0.004) + Vector3(0, 0, WALL + 0.03), STEEL, {"rot": Vector3(0, 0, a), "metal": 0.6})
	k.solid_cyl(R, 0.05, Vector3(0, 0, -0.003), Vector3(90, 0, 0))
	# by the rim, like a wheel: the face to whoever is in front of him
	k.grip_a(Vector3(-R + 0.015, 0, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

## From the middle and out, `deg` clockwise from twelve.
static func hand(k: PropKit, deg: float, long: float, wide: float, z: float, c: Color) -> void:
	k.box(Vector3(wide, long, 0.005), Vector3.UP.rotated(Vector3.BACK, deg_to_rad(-deg)) * (long * 0.5 - 0.012) + Vector3(0, 0, z), c, {"rot": Vector3(0, 0, -deg), "bevel": 0.001})

static func build_broken(k: PropKit) -> void:
	for i in 6:
		var d := Vector3.UP.rotated(Vector3.BACK, TAU * i / 6.0)
		k.piece(Vector3(0.17, 0.035, 0.04), d * 0.18, RIM, {"rot": Vector3(0, 0, 60 * i)})
	for i in 3:
		k.piece(Vector3(0.13, 0.15, 0.012), Vector3.UP.rotated(Vector3.BACK, TAU * i / 3.0) * 0.08, FACE, {"rot": Vector3(0, 0, 120 * i + 15)})
	k.piece(Vector3(0.024, 0.1, 0.02), Vector3(-0.05, 0.03, 0.04), RIM, {"rot": Vector3(0, 0, 55)})
	k.piece(Vector3(0.02, 0.13, 0.02), Vector3(0.05, 0.02, 0.05), RED, {"rot": Vector3(0, 0, -40)})
