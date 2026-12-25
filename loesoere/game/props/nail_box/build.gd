extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.WOOD
const ATTACKS := ["pot_light", "pot_heavy"]
const Bits := preload("res://props/paint_bucket/build.gd")
const RAW := Color(0.95, 0.83, 0.6)
const WOOD := Color(0.74, 0.54, 0.32)
const NAIL := Color(0.96, 0.97, 1.0)        ## the clearest colour of them all: that is what is spilt
const LABEL := Color(0.92, 0.88, 0.78)
const INK := Color(0.17, 0.17, 0.18)
const NAIL_O := {"metal": 0.1, "rough": 0.3}

## An open crate of six-inch nails, heaped, some of them standing up out of it.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.28, 0.1, 0.18), Vector3(0, -0.055, 0), Color(0.3, 0.29, 0.28))
	for s: float in [1.0, -1.0]:
		k.stack(1)
		end(k, s)
		for y: float in [-0.075, 0.015]:
			k.stack(2 if y > 0.0 and s > 0.0 else 1)
			k.box(Vector3(0.324, 0.074, 0.018), Vector3(0, y, 0.1 * s), WOOD if y > 0.0 else WOOD.darkened(0.1))
	k.stack(2)
	label(k)
	k.main()
	for i in 15:      # heaped
		var at := Vector3(-0.09 + 0.045 * (i % 5), 0.01 + 0.014 * (i / 5), -0.055 + 0.055 * (i / 5) * (1.0 if i % 2 else 0.9))
		var a := i * 2.1
		nail(k, at - Vector3(cos(a), 0.05, sin(a)) * 0.06, at + Vector3(cos(a), 0.3, sin(a) * 0.9) * 0.05)
	nail(k, Vector3(-0.06, 0.0, 0.02), Vector3(-0.12, 0.13, 0.05))
	nail(k, Vector3(0.0, 0.0, -0.03), Vector3(-0.03, 0.15, -0.05))
	nail(k, Vector3(0.05, 0.0, 0.0), Vector3(0.08, 0.14, 0.04))
	nail(k, Vector3(0.09, 0.0, -0.03), Vector3(0.18, 0.11, -0.06))
	nail(k, Vector3(0.06, 0.02, 0.05), Vector3(0.1, 0.07, 0.15))
	k.point(Vector3(0.03, 0.12, 0), Vector3(0, 1, 0))
	k.wear()             # the upper board of the front is broken off in the middle, the label with it, and the nails run out there
	for s: float in [1.0, -1.0]:
		var line: Array[Vector2] = [Vector2(0.162 * s, 0.037), Vector2(0.162 * s, -0.037)]
		line.append_array([Vector2(0.03, -0.037), Vector2(0.055, -0.02), Vector2(0.035, -0.008), Vector2(0.075, 0.006), Vector2(0.05, 0.02), Vector2(0.085, 0.037)] if s > 0.0 else [Vector2(-0.045, -0.037), Vector2(-0.02, -0.022), Vector2(-0.06, -0.01), Vector2(-0.035, 0.008), Vector2(-0.075, 0.018), Vector2(-0.055, 0.037)])
		var hang := Transform3D(Basis(Vector3.BACK, 0.0 if s > 0.0 else 0.16), Vector3(0, 0.015, 0.1) if s > 0.0 else Vector3(-0.004, -0.012, 0.106))
		Bits.slab(k, line, 0.018, WOOD, {}, hang)
		var core: Array[Vector2] = []            # the fresh wood in the break
		for p in line:
			core.append(Vector2(p.x if absf(p.x) > 0.1 else p.x - 0.012 * s, p.y * 0.98) if absf(p.x) < 0.1 else Vector2(0.1 * s, p.y * 0.98))
		Bits.slab(k, core, 0.012, RAW, {}, hang)
	Bits.slab(k, [Vector2(-0.09, 0.02), Vector2(-0.09, -0.07), Vector2(0.09, -0.07), Vector2(0.09, -0.03), Vector2(0.05, -0.045), Vector2(0.02, -0.032), Vector2(-0.02, -0.048), Vector2(-0.05, -0.02), Vector2(-0.065, -0.026)], 0.006, LABEL, {}, Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.113)))
	nail(k, Vector3(-0.02, 0.03, 0.05), Vector3(-0.015, -0.03, 0.17))
	nail(k, Vector3(0.03, 0.03, 0.06), Vector3(0.05, -0.02, 0.17))
	nail(k, Vector3(0.01, 0.0, 0.05), Vector3(0.015, 0.0, 0.16))
	Bits.crack(k, Bits.zigzag(Vector3(0.1615, 0.05, 0.06), Vector3(0.1615, -0.1, 0.035), Vector3.RIGHT, 4, 0.008), [Vector3.RIGHT], 0.02, INK)
	Bits.crack(k, Bits.zigzag(Vector3(-0.1615, 0.05, -0.05), Vector3(-0.1615, -0.1, -0.03), Vector3.LEFT, 4, 0.008), [Vector3.LEFT], 0.02, INK)
	k.solid_box(Vector3(0.324, 0.16, 0.218), Vector3(0, -0.03, 0))
	k.solid_box(Vector3(0.24, 0.07, 0.15), Vector3(0, 0.07, 0))
	k.center_of_mass(Vector3(0, -0.02, 0))
	k.grip_a(Vector3(-0.158, -0.03, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

## From its point to its head.
static func nail(k: PropKit, tip: Vector3, head: Vector3) -> void:
	var d := (head - tip).normalized()
	k.rod(head, tip + d * 0.02, 0.0075, NAIL, NAIL_O)
	k.rod(tip + d * 0.02, tip, 0.0075, NAIL, {"top": 0.001}.merged(NAIL_O))
	k.rod(head - d * 0.004, head + d * 0.005, 0.0185, NAIL, NAIL_O)

## An end with a dark hole to put the fingers in.
static func end(k: PropKit, s: float) -> void:
	k.box(Vector3(0.022, 0.16, 0.2), Vector3(0.15 * s, -0.03, 0), WOOD.lightened(0.1))
	k.box(Vector3(0.024, 0.024, 0.075), Vector3(0.151 * s, 0.018, 0), WOOD.darkened(0.6))

static func label(k: PropKit) -> void:
	k.box(Vector3(0.18, 0.09, 0.008), Vector3(0, -0.03, 0.112), LABEL, {"bevel": 0.002})
	k.box(Vector3(0.1, 0.012, 0.008), Vector3(0.012, -0.026, 0.116), INK, {"rot": Vector3(0, 0, 14), "bevel": 0.002})
	k.box(Vector3(0.01, 0.036, 0.008), Vector3(0.061, -0.014, 0.116), INK, {"rot": Vector3(0, 0, 14), "bevel": 0.002})
	k.box(Vector3(0.022, 0.006, 0.008), Vector3(-0.045, -0.04, 0.116), INK, {"rot": Vector3(0, 0, 14), "bevel": 0.002})

static func build_broken(k: PropKit) -> void:
	Bits.loose(k, Vector3(-0.02, -0.04, 0.1), Vector3(-72, 8, 0), func(o: PropKit) -> void:       # the front with the label
		o.box(Vector3(0.324, 0.074, 0.018), Vector3(0, -0.075, 0.1), WOOD.darkened(0.1))
		Bits.slab(o, [Vector2(-0.162, -0.02), Vector2(0.162, -0.02), Vector2(0.162, 0.05), Vector2(0.11, 0.05), Vector2(0.085, 0.02), Vector2(0.06, 0.035), Vector2(0.02, 0.02), Vector2(-0.162, 0.024)], 0.018, WOOD, {}, Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.1)))
		label(o))
	for i in 2:
		Bits.loose(k, Vector3([0.03, -0.09][i], [-0.05, -0.02][i], [-0.05, -0.11][i]), Vector3([70, 80][i], [-8, 25][i], 0), func(o: PropKit) -> void:
			Bits.slab(o, [Vector2(-0.162, -0.037), Vector2(0.05, -0.037), Vector2(0.1, -0.015), Vector2(0.07, 0.0), Vector2(0.13, 0.02), Vector2(0.09, 0.037), Vector2(-0.162, 0.037)], 0.018, WOOD if i else WOOD.darkened(0.1), {}, Transform3D(Basis.IDENTITY, Vector3(0, 0, -0.1))))
	for s: float in [1.0, -1.0]:
		Bits.loose(k, Vector3(0.09 * s, -0.03, 0.0), Vector3(0, 12, -68 * s), func(o: PropKit) -> void: end(o, s))
	for i in 9:
		var at := Vector3(-0.13 + 0.033 * i, -0.09 + 0.012 * (i % 3), [0.0, 0.05, -0.05][i % 3])
		var way := Vector3(cos(i * 2.2), 0.12, sin(i * 2.2)) * 0.065
		Bits.loose(k, Vector3.ZERO, Vector3.ZERO, func(o: PropKit) -> void: nail(o, at - way, at + way))
