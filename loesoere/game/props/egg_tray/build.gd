extends RefCounted
const BITE := 0.08
const SHOVE := 0.7
const MAT := Defs.Mat.PAPER
const BREAKS: Array[StringName] = [&"egg_tray_row"]
const Pot := preload("res://props/stock_pot/build.gd")
const Row := preload("res://props/egg_tray_row/build.gd")
const LONG := Row.PITCH * 6.0
const BACK := -LONG * 0.5
const SPILT := Vector3(0.056, 0, BACK + Row.PITCH * 0.5)      ## the one that is broken when the tray is down to its last row

## Thirty eggs. Every throw tears a row off the far end; the last one hangs on the edge he holds, torn along the front.
static func build(k: PropKit) -> void:
	k.box(Vector3(Row.PITCH * 5.0 + 0.012, 0.018, 0.04), Vector3(0, -0.014, BACK - 0.018), Row.PULP, {"bevel": 0.006, "rough": 1.0})
	for i in 6:
		_peg(k, Vector3((i - 2.5) * Row.PITCH, 0, BACK))
	k.stack(1)
	k.box(Vector3(Row.PITCH * 5.0 + 0.012, 0.02, Row.PITCH), Vector3(0, -0.014, BACK + Row.PITCH * 0.5), Row.PULP, {"bevel": 0.004, "rough": 1.0})
	for i in 5:
		_cup(k, Vector3((i - 2) * Row.PITCH, 0, SPILT.z))
		if i != 3:
			k.ball(0.0245, Vector3((i - 2) * Row.PITCH, 0.006, SPILT.z), Row.BROWN if i == 2 else Row.WHITE, {"squash": Vector3(1, 1.34, 1), "rough": 0.5})
	k.stack(2)
	k.ball(0.0245, SPILT + Vector3(0, 0.006, 0), Row.WHITE, {"squash": Vector3(1, 1.34, 1), "rough": 0.5})
	for i in 6:
		_peg(k, Vector3((i - 2.5) * Row.PITCH, 0, BACK + Row.PITCH))
	for i in range(1, 6):
		if i > 1:
			k.stack(i + 1)
		Row.row(k, Vector3(0, 0, BACK + (i + 0.5) * Row.PITCH), i)
	k.wear()
	_shell(k, SPILT + Vector3(0, 0.0, 0), Row.WHITE)
	k.ball(0.021, SPILT + Vector3(0, 0.006, 0), Row.YOLK, {"squash": Vector3(1, 0.7, 1), "rough": 0.1})
	k.ball(0.014, SPILT + Vector3(0.006, 0.002, 0.027), Row.YOLK, {"squash": Vector3(1, 0.7, 1.4), "rough": 0.1})
	_torn(k, Vector3(0, -0.012, BACK + Row.PITCH + 0.004), Row.PITCH * 5.0 + 0.012, 0.038, 0.35)
	k.solid_box(Vector3(Row.PITCH * 5.0 + 0.012, 0.075, LONG + 0.03), Vector3(0, 0.004, -0.012))
	k.grip_a(Vector3(0, -0.005, BACK - 0.018), Vector3(0, 1, 0.25), Vector3(0, 0, 1))
	k.part(1, Vector3(0, 0, BACK + Row.PITCH * 0.5))

static func _peg(k: PropKit, at: Vector3) -> void:
	k.cyl(0.013, 0.036, at + Vector3(0, 0.008, 0), Row.PULP.lightened(0.12), {"top": 0.006, "rough": 1.0, "sides": 8})

static func _cup(k: PropKit, at: Vector3) -> void:
	k.cyl(0.018, 0.032, at + Vector3(0, -0.026, 0), Row.PULP.darkened(0.15), {"top": 0.026, "rough": 1.0})

## Cardboard torn off along +Z, the rag of it hanging `down`.
static func _torn(k: PropKit, at: Vector3, wide: float, deep: float, down: float) -> void:
	var edge := PackedVector2Array([Vector2(wide * 0.5, 0), Vector2(-wide * 0.5, 0)])
	var many := roundi(wide / 0.018)
	for i in many + 1:
		edge.append(Vector2((i / float(many) - 0.5) * wide, -deep * (0.25 + 0.75 * Pot.any(i + 3.0))))
	Pot.plate(k, edge, 0.009, Row.PULP.lightened(0.22), {"rough": 1.0, "xf": Transform3D(Basis(Vector3.RIGHT, -PI * 0.5 - down), at)})

## Half an egg with a jagged edge, the hollow up.
static func _shell(k: PropKit, at: Vector3, color: Color, turn := Basis.IDENTITY) -> void:
	var line: Array = []
	for i in 7:
		line.append(Vector2(cos((i / 6.0 - 1.0) * PI * 0.5), sin((i / 6.0 - 1.0) * PI * 0.5) * 1.34) * 0.0255)
	line.append(Vector2(0.0255, 0.012))
	Pot.turned(k, line, Vector2(0, 360), 0.002, color, {"rough": 0.5, "xf": Transform3D(turn, at)}, Vector2(0.32, 0), func(p: Vector3) -> Vector3: return p)

static func build_broken(k: PropKit) -> void:
	# two pieces of the tray with the cups in them, the eggs run out flat, and shells
	for s: float in [1.0, -1.0]:
		Pot.loose(k, Vector3(s * 0.115, -0.01, -0.03 * s - 0.02), Vector3(0, 28 * s, 0), func(p: PropKit) -> void:
			p.box(Vector3(Row.PITCH * 2.2, 0.02, Row.PITCH), Vector3.ZERO, Row.PULP, {"bevel": 0.004, "rough": 1.0})
			_torn(p, Vector3(0, 0, Row.PITCH * 0.5), Row.PITCH * 2.2, 0.036, 0.0)
			for i in 2:
				p.cyl(0.024, 0.012, Vector3((i - 0.5) * Row.PITCH, 0.006, 0), Row.PULP.darkened(0.45), {"rough": 1.0})
				p.ring(0.028, 0.008, Vector3((i - 0.5) * Row.PITCH, 0.011, 0), Row.PULP.lightened(0.12), {"rough": 1.0})
			for i in 3:
				_peg(p, Vector3((i - 1) * Row.PITCH, 0.012, -Row.PITCH * 0.5))
			if s > 0.0:
				_shell(p, Vector3(-Row.PITCH * 0.5, 0.02, 0), Row.BROWN))
	for i in 3:
		Pot.loose(k, [Vector3(-0.03, -0.018, 0.07), Vector3(0.09, -0.018, 0.1), Vector3(0.0, -0.018, -0.09)][i], Vector3(0, 70 * i, 0), func(p: PropKit) -> void:
			Pot.puddle(p, Vector2(0.06, 0.047) * (1.0 - 0.12 * i), Color(1.0, 0.98, 0.9), i * 3.0, {"alpha": 0.72})
			p.ball(0.022, Vector3(0.006, 0.003, 0), Row.YOLK, {"squash": Vector3(1, 0.45, 1), "rough": 0.08}))
	for i in 5:
		Pot.loose(k, [Vector3(0.035, 0.0, 0.03), Vector3(-0.1, 0.0, 0.07), Vector3(0.15, 0.0, 0.05), Vector3(-0.07, 0.0, -0.1), Vector3(0.07, 0.0, -0.1)][i], Vector3(24 - 90 * (i % 2), 70 * i, 20), func(p: PropKit) -> void: _shell(p, Vector3.ZERO, Row.BROWN if i == 1 else Row.WHITE))
