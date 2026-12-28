extends RefCounted
const BITE := 0.65
const SHOVE := 0.9
const MAT := Defs.Mat.METAL
const Pot := preload("res://props/stock_pot/build.gd")
const STEEL := Color(0.78, 0.8, 0.82)
const DARK := Color(0.07, 0.07, 0.08)
const COPPER := Color(0.78, 0.4, 0.2)
const SHINE := {"metal": 0.55, "rough": 0.3}

## Lies on its rim. He has it by the handle, so it is hollow side out before him. Worn, the edge is folded up and the top knocked in.
static func build(k: PropKit) -> void:
	k.stack(1)
	_handle(k, Vector3.ZERO)
	k.stack(2)
	_dome(k, Vector2(0, 360))
	k.cyl(0.014, 0.012, Vector3(0.06, 0.0, 0.1), DARK)
	k.wear()
	_dome(k, Vector2(0, 360), Vector2.ZERO, {}, func(p: Vector3) -> Vector3:
		p = Pot.press(p, Vector3(0.13, -0.05, 0.16), 0.14, Vector3(-0.02, 0.055, -0.025))
		p = Pot.press(p, Vector3(-0.1, -0.02, 0.07), 0.085, Vector3(0.0, -0.026, 0.0))
		return Pot.press(p, Vector3(-0.06, -0.04, -0.18), 0.12, Vector3(0.01, 0.0, 0.035)))
	k.solid_cyl(0.18, 0.045, Vector3(0, -0.036, 0))
	k.solid_cyl(0.11, 0.04, Vector3(0, -0.005, 0))
	k.solid_box(Vector3(0.15, 0.04, 0.036), Vector3(0, 0.045, 0))
	k.center_of_mass(Vector3(0, -0.02, 0))
	k.grip_a(Vector3(0, 0.048, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))

## The sheet with its steps, and the copper round it.
static func _dome(k: PropKit, round: Vector2, ragged := Vector2.ZERO, o := {}, bend := Callable()) -> void:
	for c: Array in [[[Vector2(0.18, -0.045), Vector2(0.165, -0.038), Vector2(0.16, -0.028)], 0.0], [[Vector2(0.16, -0.028), Vector2(0.142, -0.016)], 0.08], [[Vector2(0.142, -0.016), Vector2(0.105, 0.001)], 0.16], [[Vector2(0.105, 0.001), Vector2(0.05, 0.012), Vector2(0.0, 0.014)], 0.32]]:
		Pot.turned(k, c[0], round, 0.0, STEEL.lightened(c[1]), {"sub": 4}.merged(SHINE).merged(o), ragged, bend)
	Pot.turned(k, [Vector2(0.0, 0.004), Vector2(0.14, -0.026), Vector2(0.18, -0.05)], round, 0.0, STEEL.darkened(0.3), {"sub": 6}.merged(SHINE).merged(o), ragged, bend)
	Pot.hoop(k, 0.181, 0.013, -0.042, round, COPPER, {"metal": 0.5, "rough": 0.35}.merged(o), bend)

## Two riveted feet, two legs and a thick black grip.
static func _handle(k: PropKit, at: Vector3) -> void:
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.045, 0.012, 0.05), at + Vector3(s * 0.082, 0.008, 0), DARK, {"rot": Vector3(0, 0, -s * 12), "rough": 0.74})
		k.rod(at + Vector3(s * 0.078, 0.008, 0), at + Vector3(s * 0.058, 0.048, 0), 0.013, DARK)
		k.ball(0.017, at + Vector3(s * 0.058, 0.048, 0), DARK)
	k.rod(at + Vector3(-0.058, 0.048, 0), at + Vector3(0.058, 0.048, 0), 0.018, DARK, {"rough": 0.5})

static func build_broken(k: PropKit) -> void:
	for c: Array in [[Vector2(-60, 58), Vector3(0.01, 0, 0.05), Vector3(6, 0, 0)], [Vector2(66, 172), Vector3(0.05, 0.0, -0.02), Vector3(0, -14, -8)], [Vector2(180, 292), Vector3(-0.05, 0.01, -0.03), Vector3(-7, 10, 6)]]:
		Pot.loose(k, c[1], c[2], func(p: PropKit) -> void: _dome(p, c[0], Vector2(0.0, 0.07), {}, func(q: Vector3) -> Vector3:
			return Pot.press(q, Vector3(sin(deg_to_rad(c[0].x)), 0, cos(deg_to_rad(c[0].x))) * 0.17, 0.1, Vector3(0, 0.03, 0))))
	Pot.loose(k, Vector3(-0.06, -0.02, 0.2), Vector3(0, -24, 0), func(p: PropKit) -> void: _handle(p, Vector3.ZERO))
	Pot.loose(k, Vector3(0.24, -0.04, 0.1), Vector3(4, 0, 0), func(p: PropKit) -> void:
		Pot.hoop(p, 0.177, 0.011, 0.0, Vector2(30, 118), COPPER, {"metal": 0.5, "rough": 0.35, "xf": Transform3D(Basis.IDENTITY, Vector3(-0.17, 0, -0.05))}))
	Pot.loose(k, Vector3(0.16, -0.04, 0.2), Vector3.ZERO, func(p: PropKit) -> void: p.cyl(0.014, 0.02, Vector3.ZERO, DARK))
