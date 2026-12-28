extends RefCounted
const BITE := 0.75
const SHOVE := 1.0
const MAT := Defs.Mat.CERAMIC
const BREAKS: Array[StringName] = [&"plate_stack_plate"]
const Plates := preload("res://props/plate_stack/build.gd")
const Mugs := preload("res://props/mug_tray/build.gd")
const Cutlery := preload("res://props/cutlery_tray/build.gd")
const Bits := preload("res://props/paint_bucket/build.gd")
const TRAY := Color(0.1, 0.55, 0.48)
const WIRE := Color(0.13, 0.13, 0.15)
const GLASS := Color(0.7, 0.9, 0.97)
const CRACK := Color(0.16, 0.13, 0.12)
const Y := -0.11                       ## the face of the drip tray
const TOP := 0.0                       ## the upper wire

## Plates on edge one behind the other, a cup of cutlery, a mug and a glass upside down, in a black wire rack.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.5, 0.018, 0.38), Vector3(0, Y - 0.01, 0), TRAY, {"bevel": 0.006, "rough": 0.4})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.51, 0.034, 0.018), Vector3(0, Y, 0.185 * s), TRAY, {"bevel": 0.006, "rough": 0.4})
		k.box(Vector3(0.018, 0.034, 0.38), Vector3(0.247 * s, Y, 0), TRAY, {"bevel": 0.006, "rough": 0.4})
		k.rod(Vector3(-0.235, TOP, 0.17 * s), Vector3(0.235, TOP, 0.17 * s), 0.009, WIRE, {"rough": 0.755})
		k.rod(Vector3(0.235 * s, TOP, -0.17), Vector3(0.235 * s, TOP, 0.17), 0.009, WIRE, {"rough": 0.755})
		k.rod(Vector3(-0.235, Y + 0.035, 0.17 * s), Vector3(0.235, Y + 0.035, 0.17 * s), 0.007, WIRE, {"rough": 0.755})
		for i in 6:
			k.rod(Vector3(-0.235 + 0.094 * i, Y, 0.17 * s), Vector3(-0.235 + 0.094 * i, TOP, 0.17 * s), 0.007, WIRE, {"rough": 0.755})
		k.rod(Vector3(0.235 * s, TOP, -0.055), Vector3(0.265 * s, TOP + 0.03, -0.045), 0.009, WIRE, {"rough": 0.755})
		k.rod(Vector3(0.235 * s, TOP, 0.055), Vector3(0.265 * s, TOP + 0.03, 0.045), 0.009, WIRE, {"rough": 0.755})
		k.rod(Vector3(0.265 * s, TOP + 0.03, -0.05), Vector3(0.265 * s, TOP + 0.03, 0.05), 0.012, WIRE, {"rough": 0.755})
	k.rod(Vector3(0.05, TOP, -0.17), Vector3(0.05, TOP, 0.17), 0.008, WIRE, {"rough": 0.755})
	for i in 5:
		k.stack(1 if i < 4 else 2)          # the front one and the glass are whole until it is worn
		Plates.plate(k, Vector3(-0.094, Y + 0.145, -0.115 + 0.058 * i), Vector3(74, 0, 0), 0.128)
	k.cyl(0.036, 0.13, Vector3(0.19, Y + 0.07, 0.06), GLASS, {"top": 0.028, "rough": 0.105})
	k.main()
	# the cup of cutlery
	k.cyl(0.05, 0.12, Vector3(0.145, Y + 0.065, -0.09), Color(0.98, 0.76, 0.12), {"top": 0.056, "rough": 0.405})
	k.cyl(0.048, 0.004, Vector3(0.145, Y + 0.126, -0.09), WIRE, {"rough": 0.755})
	Cutlery.fork(k, Vector3(0.125, Y + 0.155, -0.1), Vector3(74, 14, 0))
	Cutlery.spoon(k, Vector3(0.165, Y + 0.155, -0.105), Vector3(74, -14, 0))
	Cutlery.knife(k, Vector3(0.147, Y + 0.16, -0.07), Vector3(84, 0, 0))
	# upside down: a mug and a glass
	k.cyl(0.044, 0.092, Vector3(0.105, Y + 0.05, 0.085), Mugs.MUGS[0], {"top": 0.038, "rough": 0.305})
	k.ring(0.035, 0.012, Vector3(0.105, Y + 0.096, 0.085), Mugs.MUGS[0].lightened(0.3), {"rough": 0.305})
	k.ring(0.034, 0.015, Vector3(0.105, Y + 0.05, 0.135), Mugs.MUGS[0], {"rot": Vector3(90, 90, 0), "rough": 0.305})
	k.wear()
	# the front plate has lost a third, which lies before the mug, and what stands is cracked; the glass is only a stump
	var stands := Transform3D(Basis(Vector3.RIGHT, deg_to_rad(74.0)), Vector3(-0.094, Y + 0.145, 0.117))
	wedge(k, deg_to_rad(-118.0), deg_to_rad(128.0), stands)
	for w: Array in [[[Vector2(-0.02, -0.04), Vector2(0.0, 0.0), Vector2(-0.022, 0.03), Vector2(-0.01, 0.06), Vector2(-0.03, 0.082)], 0.012], [[Vector2(0.0, 0.0), Vector2(0.03, 0.01), Vector2(0.045, 0.035), Vector2(0.07, 0.04)], 0.009]]:
		var way: Array[Vector3] = []
		for p: Vector2 in w[0]:
			way.append(stands * Vector3(p.x, 0.0, p.y))
		Bits.crack(k, way, [stands.basis.y], w[1], CRACK)
	wedge(k, deg_to_rad(130.0), deg_to_rad(188.0), Transform3D(Basis.from_euler(Vector3(0.12, -1.3, 0.0)), Vector3(0.07, Y + 0.02, 0.13)))
	wedge(k, deg_to_rad(192.0), deg_to_rad(238.0), Transform3D(Basis.from_euler(Vector3(0.1, 1.2, 0.1)), Vector3(0.225, Y + 0.02, 0.09)))
	Bits.jagged(k, 0.036, Y + 0.004, [Y + 0.05, Y + 0.02, Y + 0.075, Y + 0.03, Y + 0.09, Y + 0.035, Y + 0.06, Y + 0.02], GLASS, {"rough": 0.105}, Transform3D(Basis.IDENTITY, Vector3(0.19, 0, 0.06)))
	k.solid_box(Vector3(0.51, 0.13, 0.39), Vector3(0, Y + 0.045, 0))
	k.solid_box(Vector3(0.26, 0.16, 0.3), Vector3(-0.094, 0.08, 0))
	k.solid_box(Vector3(0.11, 0.17, 0.1), Vector3(0.145, 0.06, -0.09))
	k.center_of_mass(Vector3(0, -0.04, 0))
	k.grip_a(Vector3(-0.265, TOP + 0.03, 0), Vector3(0, 0.35, 0.94), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.265, TOP + 0.03, 0), Vector3(0, 0.35, 0.94), Vector3(-1, 0, 0))

## So much of a plate, from one angle to another, its face up.
static func wedge(k: PropKit, from: float, to: float, xf := Transform3D.IDENTITY) -> void:
	const R := 0.128
	var line: Array[Vector2] = []
	for p: Vector2 in [Vector2(0.0, -0.013), Vector2(0.62, -0.013), Vector2(1.0, 0.004), Vector2(1.0, 0.012), Vector2(0.97, 0.017), Vector2(0.74, 0.0125), Vector2(0.66, 0.0), Vector2(0.0, 0.0)]:
		line.append(Vector2(p.x * R, p.y))
	Bits.swept(k, line, from, to, Plates.WHITE, {"rough": 0.305}, 0.14, xf)
	Bits.swept(k, [Vector2(0.82 * R, 0.013), Vector2(0.94 * R, 0.0155), Vector2(0.94 * R, 0.0178), Vector2(0.82 * R, 0.0155)], from, to, Plates.BLUE, {"rough": 0.305}, 0.14, xf)

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		Bits.loose(k, Vector3(0.05 * s, -0.01, -0.04), Vector3(0, 14 * s, 5 * s), func(o: PropKit) -> void:       # half the tray with its corner of wire
			o.box(Vector3(0.23, 0.018, 0.38), Vector3(0.13 * s, Y - 0.01, 0), TRAY, {"bevel": 0.006, "rough": 0.4})
			o.box(Vector3(0.018, 0.034, 0.38), Vector3(0.247 * s, Y, 0), TRAY, {"bevel": 0.006, "rough": 0.4})
			for z: float in [-0.17, 0.0, 0.17]:
				o.rod(Vector3(0.235 * s, Y, z), Vector3(0.235 * s, TOP, z), 0.007, WIRE)
			o.rod(Vector3(0.235 * s, TOP, -0.17), Vector3(0.235 * s, TOP, 0.17), 0.009, WIRE)
			o.rod(Vector3(0.235 * s, TOP, -0.17), Vector3(0.08 * s, TOP + 0.02, -0.18), 0.009, WIRE))
	for d: Array in [[-80.0, 95.0, Vector3(-0.17, 0.01, 0.09), Vector3(4, 35, 0)], [-60.0, 65.0, Vector3(0.02, 0.0, 0.0), Vector3(6, -100, 5)], [-95.0, 90.0, Vector3(-0.06, 0.03, 0.17), Vector3(8, 200, 0)], [-35.0, 45.0, Vector3(0.18, 0.01, 0.1), Vector3(0, 70, 8)], [-50.0, 45.0, Vector3(-0.15, 0.02, -0.17), Vector3(10, 150, 0)]]:
		Bits.loose(k, d[2], d[3], func(o: PropKit) -> void: wedge(o, deg_to_rad(d[0]), deg_to_rad(d[1])))
	Bits.loose(k, Vector3(0.12, 0.0, -0.13), Vector3(80, 0, 60), func(o: PropKit) -> void:
		o.cyl(0.05, 0.12, Vector3.ZERO, Color(0.98, 0.76, 0.12), {"top": 0.056, "rough": 0.405})
		o.cyl(0.048, 0.004, Vector3(0, 0.06, 0), WIRE))
	Bits.loose(k, Vector3(0.03, 0.02, -0.12), Vector3(0, 60, 0), func(o: PropKit) -> void: Cutlery.fork(o, Vector3.ZERO, Vector3.ZERO))
	Bits.loose(k, Vector3(0.27, 0.02, 0.02), Vector3(0, 155, 0), func(o: PropKit) -> void: Cutlery.spoon(o, Vector3.ZERO, Vector3.ZERO))
	Bits.loose(k, Vector3(0.1, 0.02, 0.2), Vector3(70, 40, 0), func(o: PropKit) -> void: Mugs.mug(o, Vector3.ZERO, Mugs.MUGS[0], 90.0, false))
