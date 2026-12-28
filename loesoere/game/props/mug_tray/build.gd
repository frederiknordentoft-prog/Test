extends RefCounted
const BITE := 0.85
const SHOVE := 1.0
const MAT := Defs.Mat.CERAMIC
const BREAKS: Array[StringName] = [&"mug_tray_mug"]
const TRAY := Color(0.2, 0.12, 0.08)
const EDGE := Color(0.72, 0.5, 0.27)
const COFFEE := Color(0.33, 0.21, 0.09)
const SPILT := Color(0.07, 0.025, 0.01)
const WHITE := Color(0.82, 0.81, 0.78)
const MUGS: Array[Color] = [Color(0.85, 0.13, 0.1), Color(0.98, 0.76, 0.12), Color(0.82, 0.81, 0.78), Color(0.12, 0.5, 0.28)]
const Bits := preload("res://props/plate_stack/build.gd")
const Y := -0.055                      ## the face of the tray

## Eight mugs of coffee; half of them go with the first throw.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.5, 0.016, 0.34), Vector3(0, Y - 0.008, 0), TRAY, {"bevel": 0.005})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.018, 0.04, 0.34), Vector3(0.252 * s, Y + 0.006, 0), EDGE, {"rot": Vector3(0, 0, -12 * s), "bevel": 0.006})
		for z: float in [-0.055, 0.055]:
			k.rod(Vector3(0.255 * s, Y + 0.02, z), Vector3(0.275 * s, Y + 0.055, z), 0.01, EDGE, {"rough": 0.755})
		k.rod(Vector3(0.275 * s, Y + 0.055, -0.065), Vector3(0.275 * s, Y + 0.055, 0.065), 0.013, EDGE, {"rough": 0.755})
	_rim(k, -0.17, -0.26, 0.26)
	_rim(k, 0.17, -0.26, 0.02)
	_rim(k, 0.17, 0.15, 0.26)
	k.stack(2)                         # this one goes with the first throw
	_rim(k, 0.17, 0.005, 0.165)
	for i in 8:
		k.stack(1 if i in [0, 2, 5, 7] else 2)
		var x := -0.18 + 0.115 * (i % 4)
		mug(k, Vector3(x + 0.004, Y + 0.048, -0.075 if i < 4 else 0.075), MUGS[(i * 3 + i / 4) % 4], [35.0, -50.0, 60.0, -30.0][(i + i / 4) % 4])
	k.wear()
	# the front edge is broken out, and what was spilled has run out through there
	for way: Array in [[0.02, 1.0], [0.15, -1.0]]:
		for i in 3:
			k.rod(Vector3(way[0] - 0.006 * way[1], Y - 0.004 + 0.011 * i, 0.171), Vector3(way[0] + way[1] * [0.034, 0.016, 0.026][i], Y - 0.004 + 0.012 * i, 0.171), 0.0085, EDGE.lightened(0.45), {"top": 0.001, "rough": 1.0})
	Bits.blot(k, Transform3D(Basis.IDENTITY, Vector3(0.07, Y, 0.1)), Vector2(0.2, 0.12), SPILT, 3, {"rough": 0.06, "high": 0.003})
	Bits.blot(k, Transform3D(Basis.IDENTITY, Vector3(0.085, Y, 0.145)), Vector2(0.09, 0.055), SPILT, 6, {"rough": 0.06, "high": 0.003})
	Bits.blot(k, Transform3D(Basis.IDENTITY, Vector3(-0.03, Y, 0.0)), Vector2(0.06, 0.045), SPILT, 1, {"rough": 0.06, "high": 0.003})
	k.solid_box(Vector3(0.52, 0.04, 0.36), Vector3(0, Y, 0))
	k.solid_box(Vector3(0.46, 0.1, 0.26), Vector3(0, 0.01, 0))
	k.grip_a(Vector3(-0.275, Y + 0.055, 0), Vector3(0, 0.35, 0.94), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.275, Y + 0.055, 0), Vector3(0, 0.35, 0.94), Vector3(-1, 0, 0))

## The long edge at `z`, from one place along it to another.
static func _rim(k: PropKit, z: float, from: float, to: float) -> void:
	k.box(Vector3(to - from, 0.04, 0.018), Vector3((from + to) * 0.5, Y + 0.006, z), EDGE, {"rot": Vector3(12 * signf(z), 0, 0), "bevel": 0.006})

## `at` is the middle of it, 9.5 cm high, `turn` the way its handle points.
static func mug(k: PropKit, at: Vector3, color: Color, turn: float, full := true) -> void:
	k.cyl(0.037, 0.092, at, color, {"top": 0.044, "rough": 0.305})
	k.ring(0.046, 0.011, at + Vector3(0, 0.044, 0), color.lightened(0.25), {"rough": 0.305})
	k.cyl(0.036, 0.003, at + Vector3(0, 0.0462, 0), COFFEE if full else color.darkened(0.6), {"rough": 0.205})
	k.ring(0.034, 0.015, at + Basis(Vector3.UP, deg_to_rad(turn)) * Vector3(0.05, 0, 0), color, {"rot": Vector3(90, turn, 0), "rough": 0.305})

## Half a mug or less: its side from one angle to another, with a part of the bottom.
static func _shard(k: PropKit, color: Color, from: float, to: float, handle: bool) -> void:
	var line := []
	for i in 5:
		line.append([lerpf(0.037, 0.044, i / 4.0), -0.046 + 0.023 * i])
	Bits.sweep(k, Transform3D.IDENTITY, line, from, to, color, {"inside": color.lightened(0.35), "thick": 0.006, "jag": 14.0, "rough": 0.305})
	Bits.sweep(k, Transform3D.IDENTITY, [[0.036, -0.04], [0.0, -0.04]], from, to, color.lightened(0.2), {"inside": color, "rough": 0.305})
	if handle:
		k.ring(0.034, 0.015, Basis(Vector3.UP, deg_to_rad((from + to) * 0.5)) * Vector3(0.052, 0, 0), color, {"rot": Vector3(90, (from + to) * 0.5, 0), "rough": 0.305})

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:      # the tray broken across, its edge still on both halves
		Bits.lump(k, Vector3(0.155 * s, 0, -0.03), Vector3(0, 11 * s, 3 * s), func(p: PropKit) -> void:
			p.box(Vector3(0.24, 0.016, 0.32), Vector3.ZERO, TRAY, {"bevel": 0.005})
			p.box(Vector3(0.018, 0.04, 0.34), Vector3(0.122 * s, 0.012, 0), EDGE, {"rot": Vector3(0, 0, -12 * s), "bevel": 0.006})
			p.box(Vector3(0.22, 0.04, 0.018), Vector3(0.015 * s, 0.012, -0.165), EDGE, {"rot": Vector3(-12, 0, 0), "bevel": 0.006})
			for i in 5:
				p.box(Vector3(0.02 + 0.012 * (i % 3), 0.012, 0.05), Vector3(-0.12 * s, 0, -0.12 + 0.06 * i), TRAY.lightened(0.18), {"rot": Vector3(0, 35 * (i % 2) - 15, 0)}))
	Bits.lump(k, Vector3(0.02, 0, 0.25), Vector3(0, 9, 0), func(p: PropKit) -> void: p.box(Vector3(0.36, 0.036, 0.018), Vector3.ZERO, EDGE, {"bevel": 0.006}))
	for i in 9:
		var c := MUGS[[0, 1, 2, 3, 0, 1, 3, 2, 0][i]]
		var part: Array = [[-100, 110, true], [-80, 95, true], [-130, 95, true], [-90, 80, true], [0, 100, false], [0, 85, false], [0, 110, false], [0, 75, false], [0, 60, false]][i]
		Bits.lump(k, [Vector3(-0.2, 0.028, -0.06), Vector3(0.2, 0.028, 0.03), Vector3(0.09, 0.02, -0.12), Vector3(-0.05, 0.02, 0.07), Vector3(-0.25, 0.028, 0.08), Vector3(0.25, 0.028, -0.09), Vector3(0.16, 0, 0.2), Vector3(-0.13, 0.026, -0.16), Vector3(-0.2, 0, 0.21)][i],
			[Vector3(0, 40, 80), Vector3(0, -120, 84), Vector3(8, 20, 5), Vector3(0, 160, 85), Vector3(0, 70, 90), Vector3(0, 10, -90), Vector3(0, -40, 90), Vector3(0, 130, -88), Vector3(0, 30, 90)][i], _shard.bind(c, part[0], part[1], part[2]))
	for i in 3:
		Bits.lump(k, [Vector3(0.0, 0, 0.17), Vector3(0.1, 0, 0.29), Vector3(-0.13, 0, 0.27)][i], Vector3(0, 60 * i, 0), func(p: PropKit) -> void: Bits.blot(p, Transform3D.IDENTITY, [Vector2(0.24, 0.13), Vector2(0.09, 0.06), Vector2(0.06, 0.05)][i], COFFEE, 3 + 2 * i, {"rough": 0.08}))
