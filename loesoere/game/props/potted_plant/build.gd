extends RefCounted
const BITE := 0.7
const MAT := Defs.Mat.CERAMIC
const BREAKS: Array[StringName] = [&"plant_stem", &"pot_shard"]
const ROUND := true
const ATTACKS := ["pot_light", "pot_heavy"]
const Chair := preload("res://props/office_chair/build.gd")
const Can := preload("res://props/fire_extinguisher/build.gd")
const CLAY := Color(0.72, 0.36, 0.22)
const EARTH := Color(0.2, 0.13, 0.08)
const GREEN := Color(0.2, 0.46, 0.2)

static func build(k: PropKit) -> void:
	k.cyl(0.095, 0.2, Vector3(0, -0.2, 0), CLAY, {"top": 0.13, "rough": 0.9})
	k.cyl(0.142, 0.045, Vector3(0, -0.09, 0), CLAY, {"rough": 0.9})
	k.cyl(0.12, 0.012, Vector3(0, -0.066, 0), EARTH, {"rough": 1.0})
	foliage(k, Vector3(0, -0.07, 0))
	k.solid_cyl(0.135, 0.24, Vector3(0, -0.19, 0))
	k.solid_cyl(0.11, 0.36, Vector3(0, 0.12, 0))
	k.center_of_mass(Vector3(0, -0.15, 0))
	k.grip_a(Vector3(-0.12, -0.17, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.part(1, Vector3(0, 0.1, 0))
	k.part(2, Vector3(0.06, -0.18, 0.05))

static func foliage(k: PropKit, at: Vector3) -> void:
	k.rod(at, at + Vector3(0.01, 0.2, 0.01), 0.012, Color(0.36, 0.28, 0.16))
	for i in 13:
		var a := i * 2.4
		var r := 0.13 + 0.05 * (i % 3)
		var y := 0.14 + 0.024 * i
		var from := at + Vector3(0, 0.05 + 0.012 * i, 0)
		k.leaf(from, at + Vector3(sin(a) * r, y, cos(a) * r), 0.085, GREEN.lightened(0.05 * (i % 4)))

## The stem with its leaves and one shard are left as things; the rest of the pot, the soil and what leaves it lost are here.
static func build_broken(k: PropKit) -> void:
	Chair.loose(k, Vector3(0.2, 0.09, 0.2), Vector3(0, -0.26, 0), Vector3(6, 0, -9), func(p: PropKit) -> void:
		Can.shell(p, [Vector2(0.095, -0.04), Vector2(0.107, 0.03)], CLAY, {"torn": 0.022, "rough": 0.9, "inside": CLAY.darkened(0.2)})
		p.cyl(0.092, 0.04, Vector3(0, -0.018, 0), EARTH, {"rough": 1.0}))
	for i in 5:
		var a := 72.0 * i + 20.0
		var out := Basis(Vector3.UP, deg_to_rad(a)) * Vector3(0, 0, 0.2 + 0.03 * (i % 2))
		Chair.loose(k, Vector3(0.14, 0.13, 0.03), out + Vector3(0, -0.2 + 0.02 * (i % 3), 0), Vector3(-62 + 130 * (i % 2), a, 25 * (i % 3) - 25), func(p: PropKit) -> void:
			var xf := Transform3D(Basis.IDENTITY, Vector3(0, 0, -0.12))
			Can.shell(p, [Vector2(0.11, -0.07), Vector2(0.125, 0.05)], CLAY, {"from": -0.1, "to": 0.1, "torn": 0.008, "rough": 0.9, "inside": CLAY.darkened(0.2), "xf": xf})
			Can.shell(p, [Vector2(0.142, 0.04), Vector2(0.142, 0.075)], CLAY, {"from": -0.09, "to": 0.09, "rough": 0.9, "inside": CLAY, "xf": xf}))
	for i in 5:
		Chair.loose(k, Vector3(0.09, 0.06, 0.08), Vector3(0.07 * (i - 2), -0.23 + 0.02 * (i % 2), 0.1 * (i % 3) - 0.08), Vector3(20 * i, 70 * i, 0), func(p: PropKit) -> void:
			for j in 4:
				p.ball(0.03 - 0.004 * j, Vector3(sin(j * 2.4 + i), 0.15 * j, cos(j * 2.4 + i)) * 0.024, EARTH.lightened(0.05 * (j % 2)), {"squash": Vector3(1.2, 0.7, 0.9), "rot": Vector3(30 * j, 50 * i, 0), "rough": 1.0}))
	for i in 4:
		Chair.loose(k, Vector3(0.2, 0.04, 0.1), [Vector3(-0.17, -0.15, 0.06), Vector3(0.1, -0.12, 0.13), Vector3(0.15, -0.16, -0.12), Vector3(-0.05, -0.13, -0.13)][i], Vector3(8, 80 * i + 15, 6), func(p: PropKit) -> void:
			for j in 3:
				p.leaf(Vector3(-0.09, 0, 0), Vector3(0.1 - 0.03 * j, 0.03 * (j % 2), 0.09 * (j - 1)), 0.075, GREEN.lightened(0.06 * j))
			p.rod(Vector3(-0.13, 0, 0.01), Vector3(-0.07, 0, 0), 0.007, Color(0.36, 0.28, 0.16)))
