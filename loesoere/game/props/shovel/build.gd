extends RefCounted
const BITE := 1.35
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"wood_stick"]
const Stick := preload("res://props/wood_stick/build.gd")
const Bits := preload("res://props/paint_bucket/build.gd")
const Broom := preload("res://props/broom/build.gd")
const RUST := Color(0.5, 0.24, 0.1)
const BLADE := Color(0.15, 0.17, 0.18)
const EDGE := Color(0.84, 0.86, 0.88)
const GRIP := Color(0.75, 0.08, 0.05)
const TURN := -50.0                     ## the hollow of the blade is up when it lies down

## Standing on its point: a hollow pointed blade, a wooden shaft and a D to hold on to.
static func build(k: PropKit) -> void:
	k.stack(1)
	k.cyl(0.023, 0.09, at(0, 0.45), GRIP)
	k.stack(2)
	k.cyl(0.018, 0.86, at(0, 0.09), Stick.WOOD, {"rough": 0.6})
	# the blade, bright along the point where it has been in the ground, the sides bent up
	k.box(Vector3(0.186, 0.186, 0.018), at(0, -0.475), EDGE, {"rot": rot(0, 0, 45), "rough": 0.4})
	k.box(Vector3(0.17, 0.17, 0.022), at(0, -0.45, 0.002), BLADE, {"rot": rot(0, 0, 45), "rough": 0.6})
	k.main()
	k.box(Vector3(0.17, 0.23, 0.022), at(0, -0.34, 0.002), BLADE, {"rot": rot(), "rough": 0.6})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.075, 0.24, 0.02), at(s * 0.106, -0.345, 0.014), BLADE.lightened(0.16), {"rot": rot(0, -s * 32), "rough": 0.6})
		k.box(Vector3(0.115, 0.024, 0.05), at(s * 0.08, -0.226, 0.014), BLADE.lightened(0.3), {"rot": rot(0, -s * 12), "rough": 0.6})
	handle(k)
	k.rod(at(0, -0.22, 0.006), at(0, -0.43, 0.012), 0.027, BLADE.lightened(0.16), {"top": 0.007})
	k.cyl(0.025, 0.14, at(0, -0.17), BLADE)
	k.wear()            # the point is bitten to pieces, rust has eaten into the blade, and the shaft gives
	var xf := Transform3D(Basis(Vector3.UP, deg_to_rad(TURN)), Vector3.ZERO)
	Bits.slab(k, [Vector2(-0.131, -0.475), Vector2(-0.085, -0.521), Vector2(-0.062, -0.505), Vector2(-0.056, -0.55), Vector2(-0.022, -0.584), Vector2(-0.004, -0.55), Vector2(0.022, -0.575), Vector2(0.075, -0.531), Vector2(0.078, -0.5), Vector2(0.1, -0.506), Vector2(0.131, -0.475), Vector2(0.09, -0.44), Vector2(-0.09, -0.44)], 0.018, EDGE, {"rough": 0.4}, xf)
	Bits.slab(k, [Vector2(-0.12, -0.45), Vector2(-0.075, -0.495), Vector2(-0.06, -0.485), Vector2(-0.045, -0.525), Vector2(-0.02, -0.545), Vector2(-0.003, -0.525), Vector2(0.02, -0.548), Vector2(0.06, -0.51), Vector2(0.07, -0.482), Vector2(0.09, -0.48), Vector2(0.12, -0.45), Vector2(0.085, -0.41), Vector2(-0.085, -0.41)], 0.022, BLADE, {"rough": 0.6}, xf * Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.002)))
	for r: Array in [[-0.048, -0.43, 0.05, 0.7], [0.045, -0.36, 0.036, 2.0], [0.02, -0.5, 0.028, 4.0]]:
		rust(k, xf * Transform3D(Basis.IDENTITY, Vector3(r[0], r[1], 0.0135)), r[2], r[3])
	var pts := Bits.zigzag(Vector3(-0.004, -0.55, 0.0145), Vector3(-0.035, -0.36, 0.0145), Vector3.BACK, 4, 0.011)
	var way: Array[Vector3] = []
	for p in pts:
		way.append(xf * p)
	Bits.crack(k, way, [xf.basis.z], 0.024, Color(0.03, 0.03, 0.03))
	Broom.broken_shaft(k, -0.34, -0.03, 0.52, 0.018)
	k.solid_cyl(0.028, 0.85, Vector3(0, 0.1, 0))
	k.solid_box(Vector3(0.27, 0.36, 0.045), at(0, -0.43, 0.008), rot())
	k.solid_box(Vector3(0.17, 0.12, 0.04), at(0, 0.54), rot())
	k.center_of_mass(Vector3(0, -0.2, 0))
	k.grip_a(Vector3(0, 0.08, 0), Vector3(0, -1, 0), at(0, 0, -1))
	k.grip_b(Vector3(0, 0.38, 0), Vector3(0, -1, 0), at(0, 0, -1))
	k.part(1, Vector3(0, 0.25, 0), Vector3(180, 0, 0))

## Flat on the blade, eaten in at the edges.
static func rust(k: PropKit, xf: Transform3D, r: float, seed_no: float) -> void:
	for ring: Array in [[1.0, 0.0, RUST], [0.6, 0.001, RUST.darkened(0.35)]]:
		var line: Array[Vector2] = []
		for i in 20:
			var a := TAU * i / 20.0
			line.append(Vector2.RIGHT.rotated(a) * r * float(ring[0]) * (0.85 + 0.17 * sin(a * 2.0 + seed_no) + 0.09 * sin(a * 5.0 + seed_no * 2.0)))
		Bits.slab(k, line, 0.001, ring[2], {"rough": 1.0}, xf * Transform3D(Basis.IDENTITY, Vector3(0, 0, ring[1])))

## Built with its flat side the way TURN says, lying on its back that far round.
static func lying(round_: float) -> Basis:
	return Basis(Vector3.UP, deg_to_rad(round_)) * Basis(Vector3.RIGHT, deg_to_rad(-84.0)) * Basis(Vector3.UP, deg_to_rad(-TURN))

## The D.
static func handle(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.rod(at(0, 0.47), at(s * 0.062, 0.575), 0.016, GRIP)
	k.rod(at(-0.078, 0.585), at(0.078, 0.585), 0.019, GRIP)

static func at(x: float, y: float, z := 0.0) -> Vector3:
	return Vector3(x, y, z).rotated(Vector3.UP, deg_to_rad(TURN))

static func rot(x := 0.0, y := 0.0, z := 0.0) -> Vector3:
	return Vector3(x, TURN + y, z)

static func build_broken(k: PropKit) -> void:
	var tear: Array[Vector2] = [Vector2(0.0, -0.6065), Vector2(-0.02, -0.54), Vector2(0.018, -0.49), Vector2(-0.022, -0.43), Vector2(0.015, -0.37), Vector2(-0.012, -0.31), Vector2(0.02, -0.215)]
	var flat := Transform3D(Basis(Vector3.UP, deg_to_rad(TURN)), Vector3.ZERO)
	for s: float in [1.0, -1.0]:
		var half: Array[Vector2] = [Vector2(0.131 * s, -0.215), Vector2(0.131 * s, -0.475)]
		half.append_array(tear)
		var rim: Array[Vector2] = [Vector2(0.133 * s, -0.473), Vector2(0.133 * s, -0.435), Vector2(-0.01, -0.575 if s > 0.0 else -0.572), Vector2(0.0, -0.609)]
		Bits.loose(k, Vector3(0.08, 0.33, 0.08) if s > 0.0 else Vector3(-0.08, 0.32, 0.03), lying(16.0 if s > 0.0 else -14.0), func(o: PropKit) -> void:
			Bits.slab(o, half, 0.022, BLADE, {"rough": 0.6}, flat)
			Bits.slab(o, rim, 0.026, EDGE, {"rough": 0.4}, flat)
			o.box(Vector3(0.05, 0.23, 0.02), at(s * 0.112, -0.345, 0.018), BLADE.lightened(0.16), {"rot": rot(0, -s * 32), "rough": 0.6}))
	Bits.loose(k, Vector3(-0.17, 0.0, -0.16), Vector3(-82, 0, 0) + Vector3(0, 40, 0), func(o: PropKit) -> void:        # the socket with what is left of the shaft in it
		o.cyl(0.027, 0.16, at(0, -0.17), BLADE.lightened(0.16), {"top": 0.025})
		o.cyl(0.018, 0.2, at(0, 0.0), Stick.WOOD, {"rough": 0.6})
		Broom.stump(o, at(0, 0.09), 0.018, 1.0))
	Bits.loose(k, Vector3(0.18, -0.55, -0.19), lying(-55.0), func(o: PropKit) -> void:
		o.cyl(0.023, 0.09, at(0, 0.45), GRIP)
		handle(o)
		o.cyl(0.018, 0.1, at(0, 0.38), Stick.WOOD, {"rough": 0.6})
		Broom.stump(o, at(0, 0.34), 0.018, -1.0))
	for i in 3:
		Bits.loose(k, Vector3([-0.03, 0.27, -0.27][i], -0.08, [-0.16, 0.02, 0.1][i]), Vector3(80, 50 * i, 0), func(o: PropKit) -> void: o.rod(Vector3(0, -0.06, 0), Vector3(0, 0.06, 0), 0.009, Stick.RAW, {"top": 0.002}))
