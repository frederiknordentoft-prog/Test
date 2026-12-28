extends RefCounted
const BITE := 0.75
const SHOVE := 1.0
const MAT := Defs.Mat.PLASTIC
const WHITE := Color(0.96, 0.96, 0.94)
const RUBBER := Color(0.06, 0.06, 0.07)
const CONE := Color(0.2, 0.2, 0.22)
const STEEL := Color(0.72, 0.74, 0.77)
const SPRING := Color(0.95, 0.45, 0.08)
const RED := Color(0.85, 0.08, 0.05)
const Bits := preload("res://props/plate_stack/build.gd")
const WALL := -0.16                     ## the face it is set in
const FLAT := Vector3(90, 0, 0)

## The round kind that sits in a ceiling: white rim, open cone, a can behind and three
## spring clips. Its face is +Z.
static func build(k: PropKit) -> void:
	k.cyl(0.108, 0.075, Vector3(0, 0, -0.1), Color(0.62, 0.64, 0.67), {"rot": FLAT, "metal": 0.4, "rough": 0.45})
	k.cyl(0.075, 0.025, Vector3(0, 0, -0.146), RUBBER, {"rot": FLAT})
	k.ring(0.142, 0.036, Vector3(0, 0, -0.03), WHITE.darkened(0.15), {"rot": FLAT})
	k.cyl(0.118, 0.012, Vector3(0, 0, -0.06), WHITE.darkened(0.3), {"rot": FLAT})
	k.stack(1)
	k.ring(0.128, 0.03, Vector3(0, 0, 0.0), RUBBER, {"rot": FLAT, "rough": 0.5})
	k.ring(0.105, 0.009, Vector3(0, 0, 0.004), STEEL.darkened(0.25), {"rot": FLAT})
	for i in 5:      # its screws; the sixth goes with the piece of the rim it holds
		_screw(k, i + 1)
	k.stack(2)
	k.ring(0.165, 0.046, Vector3(0, 0, -0.004), WHITE, {"rot": FLAT, "rough": 0.4})
	_screw(k, 0)
	_funnel(k, 0.104, 0.036, 0.004, -0.05, CONE)
	_dome(k, Vector3(0, 0, -0.045))
	# worn: a piece is out of the rim, the cone has split and its dome is knocked in
	k.wear()
	_rim(k, Transform3D(Basis(Vector3.RIGHT, PI * 0.5), Vector3(0, 0, -0.004)), 58.0, 375.0)
	_funnel(k, 0.104, 0.036, 0.004, -0.05, CONE)
	_dome(k, Vector3(0.004, -0.004, -0.045))
	Bits.bend(k, Bits.dents([[Vector3(0.012, 0.012, -0.012), 0.05, Vector3(0, 0, -0.045)], [Vector3(-0.05, -0.05, -0.02), 0.045, Vector3(0, 0, -0.02)]]), 0.015)
	for i in 4:
		var a := [2.5, 3.9, 5.2, 0.9][i] as float
		var way := []
		for n in 5:
			var t := n / 4.0
			way.append((Vector3.RIGHT * lerpf(0.103, 0.05, t)).rotated(Vector3.BACK, a + 0.14 * (n % 2)) + Vector3.BACK * lerpf(0.005, -0.036, t))
		Bits.crack(k, way, func(p: Vector3) -> Vector3: return Vector3.BACK * 0.07 - p.slide(Vector3.BACK).normalized() * 0.054, 0.024, Color(0.62, 0.6, 0.57), {"rough": 0.9})
	k.main()
	for i in 3:
		var a := TAU * i / 3.0
		var d := Vector3(sin(a), cos(a), 0)
		k.box(Vector3(0.036, 0.06, 0.02), d * 0.135 + Vector3(0, 0, -0.06), SPRING, {"rot": Vector3(0, 0, -rad_to_deg(a))})
		k.box(Vector3(0.036, 0.02, 0.05), d * 0.112 + Vector3(0, 0, -0.085), SPRING, {"rot": Vector3(0, 0, -rad_to_deg(a))})
	# its two wires
	for s: float in [1.0, -1.0]:
		var c := RED if s > 0.0 else RUBBER
		var way: Array[Vector3] = [Vector3(0.07, 0.04 + 0.025 * s, -0.11), Vector3(0.15, 0.03 + 0.03 * s, -0.115), Vector3(0.19, -0.03 + 0.045 * s, -0.09), Vector3(0.18 + 0.03 * s, -0.12 + 0.03 * s, -0.06)]
		for i in 3:
			k.rod(way[i], way[i + 1], 0.01, c)
			k.ball(0.01, way[i + 1], c)
		k.rod(way[3], way[3] + Vector3(0.006 * s, -0.03, 0.01), 0.007, Color(0.9, 0.55, 0.25), {"metal": 0.4})
	k.mount()
	_box_of_ceiling(k)
	k.torn()
	_box_of_ceiling(k)
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.05, 0.03, 0.03), Vector3(0.1 * s, 0.04, -0.015), SPRING, {"rot": Vector3(0, 0, 25)})
		Bits.cord(k, [Vector3(0.02 * s, 0.03, -0.05), Vector3(0.035 * s, -0.03, 0.02), Vector3(0.05 * s, -0.14 + 0.03 * s, 0.01)], 0.009, RED if s > 0.0 else STEEL)
	k.solid_cyl(0.163, 0.04, Vector3(0, 0, -0.012), FLAT)
	k.solid_cyl(0.11, 0.125, Vector3(0, 0, -0.09), FLAT)
	k.center_of_mass(Vector3(0, 0, -0.04))
	k.grip_a(Vector3(-0.155, 0, -0.012), Vector3(0, 1, 0), Vector3(1, 0, 0))      # round the rim

## The speaker is down in a hole in it: only the rim stands out.
static func _box_of_ceiling(k: PropKit) -> void:
	var tile := Color(0.8, 0.77, 0.7)
	k.box(Vector3(0.5, 0.42, -0.056 - WALL), Vector3(0, 0, (WALL - 0.056) * 0.5), tile, {"bevel": 0.002})
	for s: float in [1.0, -1.0]:       # round the hole
		k.box(Vector3(0.135, 0.42, 0.036), Vector3(0.1825 * s, 0, -0.04), tile, {"bevel": 0.002})
		k.box(Vector3(0.24, 0.095, 0.036), Vector3(0, 0.1625 * s, -0.04), tile, {"bevel": 0.002})
	k.box(Vector3(0.23, 0.23, 0.004), Vector3(0, 0, -0.054), RUBBER, {"bevel": 0.001})

static func _screw(k: PropKit, i: int) -> void:
	k.cyl(0.0105, 0.01, Vector3(0.144, 0, 0.019).rotated(Vector3.BACK, TAU * (i + 0.5) / 6.0), STEEL.darkened(0.45), {"rot": FLAT, "sides": 8})

static func _dome(k: PropKit, at: Vector3) -> void:
	k.ball(0.042, at, STEEL.darkened(0.1), {"squash": Vector3(1, 1, 0.75), "metal": 0.3, "rough": 0.35})

## The white rim from one angle to another, lying flat before it is turned.
static func _rim(k: PropKit, xf: Transform3D, from: float, to: float) -> void:
	var line := []
	for i in 13:
		line.append([0.142 + 0.023 * cos(TAU * i / 12.0), 0.023 * sin(TAU * i / 12.0)])
	Bits.sweep(k, xf, line, from, to, WHITE, {"inside": WHITE.darkened(0.45), "thick": 0.007, "jag": 4.0, "rough": 0.4})

## Open to +Z: from `wide` at z0 in to `narrow` at z1.
static func _funnel(k: PropKit, wide: float, narrow: float, z0: float, z1: float, color: Color) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 24:
		var a := Vector3.RIGHT.rotated(Vector3.BACK, TAU * i / 24.0)
		var b := Vector3.RIGHT.rotated(Vector3.BACK, TAU * (i + 1) / 24.0)
		PropKit._quad(st, [a * wide + Vector3.BACK * z0, b * wide + Vector3.BACK * z0, b * narrow + Vector3.BACK * z1, a * narrow + Vector3.BACK * z1], (Vector3.BACK * (wide - narrow) - (a + b).normalized() * (z0 - z1)).normalized())
	k._put(st.commit(), Transform3D.IDENTITY, color, {"rough": 0.8})

## A part of the cone lying on its back, with the rubber along its edge.
static func _torn(k: PropKit, wide: float) -> void:
	Bits.sweep(k, Transform3D.IDENTITY, [[0.128, 0.054], [0.116, 0.062], [0.104, 0.054]], 0, wide, RUBBER, {"inside": RUBBER, "jag": 6.0, "rough": 0.5})
	Bits.sweep(k, Transform3D.IDENTITY, [[0.104, 0.054], [0.07, 0.027], [0.036, 0.0]], 0, wide, CONE.lightened(0.12), {"inside": CONE, "jag": 9.0, "rough": 0.8})

static func build_broken(k: PropKit) -> void:
	for p: Array in [[150.0, Vector3(-0.09, 0, -0.1), 30.0], [95.0, Vector3(0.17, 0, -0.06), -40.0], [70.0, Vector3(-0.18, 0, 0.1), 200.0]]:
		Bits.lump(k, p[1], Vector3(0, p[2], 0), func(s: PropKit) -> void:
			_rim(s, Transform3D.IDENTITY, 0.0, p[0])
			s.cyl(0.0105, 0.01, Basis(Vector3.UP, deg_to_rad(p[0] * 0.5)) * Vector3(0.144, 0.023, 0), STEEL.darkened(0.45), {"sides": 8}))
	Bits.lump(k, Vector3(0.0, 0, 0.0), Vector3(0, 100, 0), _torn.bind(215.0))
	Bits.lump(k, Vector3(0.16, 0, 0.12), Vector3(-14, -60, 0), _torn.bind(100.0))
	Bits.lump(k, Vector3(0.01, 0, 0.17), Vector3(28, 0, 8), func(s: PropKit) -> void:      # the can with the magnet, and the dome still on it
		s.cyl(0.075, 0.03, Vector3(0, 0, 0), Color(0.62, 0.64, 0.67), {"metal": 0.4, "rough": 0.45})
		s.cyl(0.05, 0.014, Vector3(0, 0.02, 0), RUBBER)
		s.ball(0.042, Vector3(0, 0.022, 0), STEEL.darkened(0.1), {"squash": Vector3(1, 0.75, 1), "metal": 0.3, "rough": 0.35}))
	for i in 2:
		k.piece(Vector3(0.036, 0.02, 0.07), Vector3(0.27 - 0.5 * i, 0.01, 0.17 - 0.33 * i), SPRING, {"rot": Vector3(0, 40 * i + 20, 0)})
		Bits.lump(k, Vector3(0.24 - 0.02 * i, 0, 0.02 + 0.03 * i), Vector3(0, 15 * i, 0), func(s: PropKit) -> void: Bits.cord(s, [Vector3(-0.08, 0, 0.05), Vector3(0.0, 0, 0.03), Vector3(0.03, 0, -0.04), Vector3(0.1, 0, -0.06)], 0.009, RUBBER if i else RED))
