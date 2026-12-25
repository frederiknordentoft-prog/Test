extends RefCounted
const BITE := 0.7
const MAT := Defs.Mat.CERAMIC
const BREAKS: Array[StringName] = [&"plant_stem", &"pot_shard"]
const ROUND := true
const ATTACKS := ["pot_light", "pot_heavy"]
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

static func build_broken(k: PropKit) -> void:
	for i in 9:
		var a := TAU * i / 9.0
		k.piece(Vector3(0.09, 0.012 + 0.004 * (i % 3), 0.06 + 0.012 * (i % 4)), Vector3(sin(a) * 0.1, -0.2 + 0.03 * (i % 4), cos(a) * 0.1), CLAY, {"rot": Vector3(70, rad_to_deg(a), 0), "rough": 0.9})
	for i in 6:
		k.piece(Vector3(0.06, 0.045, 0.055), Vector3(0.04 * (i - 3), -0.15, 0.03 * (i % 3)), EARTH, {"rough": 1.0})
